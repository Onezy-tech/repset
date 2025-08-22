import { TRPCError } from "@trpc/server";
import { prisma } from "@/db";
import type { UpdateMemberProfileInput } from "@/server/api/routers/member/memberProfileSchema";

interface ServiceContext {
  prisma: typeof prisma;
  user: {
    id: string;
    clerkId: string;
  };
}

/**
 * Get or create member profile for the authenticated user
 */
export async function getMemberProfile(ctx: ServiceContext) {
  const { user } = ctx;

  try {
    // Check if member profile already exists
    let memberProfile = await ctx.prisma.memberProfile.findUnique({
      where: {
        userId: user.id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            imageUrl: true,
          },
        },
      },
    });

    // If no profile exists, create one
    if (!memberProfile) {
      memberProfile = await ctx.prisma.memberProfile.create({
        data: {
          userId: user.id,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              imageUrl: true,
            },
          },
        },
      });
    }

    return memberProfile;
  } catch (error) {
    console.error("Error in getMemberProfile:", error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to fetch member profile",
    });
  }
}

/**
 * Update member profile
 */
export async function updateMemberProfile(
  ctx: ServiceContext,
  input: UpdateMemberProfileInput
) {
  const { user } = ctx;

  try {
    // Ensure member profile exists
    await getMemberProfile(ctx);

    // Convert string date to Date object if provided
    const updateData = {
      ...input,
      dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : undefined,
    };

    // Update the member profile
    const updatedProfile = await ctx.prisma.memberProfile.update({
      where: {
        userId: user.id,
      },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            imageUrl: true,
          },
        },
      },
    });

    return updatedProfile;
  } catch (error) {
    console.error("Error in updateMemberProfile:", error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to update member profile",
    });
  }
}

/**
 * Get member profile with gym subscriptions and activity stats
 */
export async function getMemberProfileWithStats(ctx: ServiceContext) {
  const { user } = ctx;

  try {
    const memberProfile = await getMemberProfile(ctx);

    // Get gym subscriptions (all statuses)
    const gymSubscriptions = await ctx.prisma.gymSubscription.findMany({
      where: {
        memberProfileId: memberProfile.id,
      },
      include: {
        plan: {
          include: {
            gym: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc', // Most recent first
      },
    });

    // Get attendance stats
    const attendanceCount = await ctx.prisma.attendance.count({
      where: {
        userId: user.id,
        checkInAt: {
          gte: new Date(new Date().getFullYear(), 0, 1), // This year
        },
      },
    });

    // Get class registration stats
    const classCount = await ctx.prisma.classRegistration.count({
      where: {
        userId: user.id,
        status: "ATTENDED",
        createdAt: {
          gte: new Date(new Date().getFullYear(), 0, 1), // This year
        },
      },
    });

    // Determine fitness level (simplified logic)
    let fitnessLevel = "Beginner";
    if (attendanceCount > 50 || classCount > 20) {
      fitnessLevel = "Advanced";
    } else if (attendanceCount > 20 || classCount > 10) {
      fitnessLevel = "Intermediate";
    }

    return {
      profile: memberProfile,
      stats: {
        checkins: attendanceCount,
        classes: classCount,
        level: fitnessLevel,
        since: memberProfile.createdAt,
      },
      gymSubscriptions,
    };
  } catch (error) {
    console.error("Error in getMemberProfileWithStats:", error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to fetch member profile with stats",
    });
  }
}
