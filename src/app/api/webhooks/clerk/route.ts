import { Webhook } from "svix";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/db";
import { getEmailNotificationService } from "@/server/services/email/emailNotificationService";

// Configure the route segment to handle raw body
export const runtime = "nodejs";
export const maxDuration = 30;

type ClerkUser = {
  id: string;
  email_addresses: { email_address: string }[];
  first_name?: string;
  last_name?: string;
  image_url?: string;
};

export async function POST(req: NextRequest) {
  // --- 1. Read raw body and headers
  const body = await req.text();
  const headers = req.headers;

  const svixId = headers.get("svix-id");
  const svixTimestamp = headers.get("svix-timestamp");
  const svixSignature = headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    console.error("❌ Missing svix headers");
    return NextResponse.json(
      { error: "Missing svix headers" },
      { status: 400 }
    );
  }

  // --- 2. Verify Svix signature (HMAC)
  let evt: any;
  try {
    const wh = new Webhook(process.env.CLERK_WEBHOOK_SIGNING_SECRET!);
    evt = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    });
  } catch (err) {
    console.error("❌ Invalid webhook signature:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // --- 3. Parse user data
  const eventType = evt.type as string;
  const user = evt.data as ClerkUser;
  const clerkId = user.id;
  const email = user.email_addresses?.[0]?.email_address;
  const name =
    [user.first_name, user.last_name].filter(Boolean).join(" ") || null;
  const imageUrl = user.image_url || null;

  console.log(`Received Clerk event: ${user}`);

  if (!clerkId) {
    return NextResponse.json(
      { error: "User id or email missing" },
      { status: 400 }
    );
  }

  // --- 4. Handle each Clerk event
  try {
    if (eventType === "user.created" || eventType === "user.updated") {
      // Create or update the user in your database
      const user = await prisma.user.upsert({
        where: { clerkId },
        create: { clerkId, email, name, imageUrl },
        update: { email, name, imageUrl },
      });
      
      // Send welcome email for new users
      if (eventType === "user.created") {
        try {
          const emailService = getEmailNotificationService();
          await emailService.sendWelcomeEmail(user.id);
          console.log('Welcome email sent to new user:', email);
        } catch (error) {
          console.error('Failed to send welcome email:', error);
          // Don't fail the webhook if email fails
        }
      }
      
      console.info(`✅ User ${eventType}: ${clerkId}`);
      return NextResponse.json({ ok: true, type: eventType }, { status: 200 });
    }

    if (eventType === "user.deleted") {
      await prisma.user.deleteMany({ where: { clerkId } });
      console.info(`🟠 User deleted: ${clerkId}`);
      return NextResponse.json({ ok: true, type: eventType }, { status: 200 });
    }

    // Unknown/unsupported event type
    console.info(`ℹ️ Unhandled event: ${eventType}`);
    return NextResponse.json({ ok: true, ignored: eventType }, { status: 200 });
  } catch (error: any) {
    // Unique constraint error
    if (error.code === "P2002") {
      return NextResponse.json({ error: "Duplicate user" }, { status: 409 });
    }
    // Record not found on delete
    if (error.code === "P2025") {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    console.error("❌ DB error in Clerk webhook:", error);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
