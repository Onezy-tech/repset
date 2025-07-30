// src/server/services/user/getOrCreateAdminProfile.ts
import { prisma } from "@/db";

interface ServiceContext {
  prisma: typeof prisma;
  user: {
    id: string;
    clerkId: string;
  };
}

export async function getOrCreateAdminProfile(ctx: ServiceContext) {
  const { user } = ctx;

  // Check if an admin profile already exists
  let adminProfile = await ctx.prisma.adminProfile.findFirst({
    where: {
      userId: user.id,
    },
    include: {
      user: true,
    },
  });

  // If no profile exists, create one
  if (!adminProfile) {
    adminProfile = await ctx.prisma.adminProfile.create({
      data: {
        userId: user.id,
      },
      include: {
        user: true,
      },
    });
  }

  return adminProfile;
}
