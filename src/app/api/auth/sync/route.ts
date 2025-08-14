import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/db"; // your existing prisma client path

export async function POST() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { ok: false, error: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    // Pull fresh user from Clerk
    const client = await clerkClient();
    const clerkUser = await client.users.getUser(userId);

    const primaryEmail =
      clerkUser.emailAddresses?.find(
        (e) => e.id === clerkUser.primaryEmailAddressId
      )?.emailAddress ?? clerkUser.emailAddresses?.[0]?.emailAddress;

    // Data mapped to your Prisma schema
    const data = {
      clerkId: clerkUser.id,
      email: primaryEmail!,
      name:
        `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() ||
        clerkUser.username ||
        primaryEmail,
      username: clerkUser.username ?? null,
      imageUrl: clerkUser.imageUrl ?? null,
      // platformRoles is enum Role; default USER on create.
    };

    // Idempotent upsert keyed by clerkId (and ensure email stays unique)
    await prisma.user.upsert({
      where: { clerkId: clerkUser.id },
      create: { ...data, platformRoles: "USER" },
      update: {
        // keep email in sync only if different and not colliding
        email: data.email,
        name: data.name,
        imageUrl: data.imageUrl,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("auth/sync error", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
