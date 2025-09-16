import { TRPCError } from "@trpc/server";
// import type { PrismaClient } from "@prisma/client";

export async function createPlatformPlan(
    ctx: { prisma: any /* PrismaClient */; user: { id: string } | null },
    input: {
        name: string;
        description: string;
        price: number;
        duration: number;
        gymLimit: number;
        features?: string[];
        status?: string;
    }
) {
    const { prisma, user } = ctx;
    if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

    // Use your actual unique key for User.
    // Based on your error, `clerkId` is unique (NOT userId).
    const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { id: true, platformRoles: true }, // platformRoles is an enum
    });

    if (!dbUser) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "User not found" });
    }

    // Since platformRoles is an enum, just compare directly.
    if (dbUser.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Not an admin" });
    }

    const plan = await prisma.platformPlan.create({
        data: {
            name: input.name.trim(),
            description: input.description,
            price: input.price,
            duration: input.duration,
            gymLimit: input.gymLimit,
            features: input.features ?? [],
            status: input.status ?? "ACTIVE",
        },
    });

    return plan;
}
