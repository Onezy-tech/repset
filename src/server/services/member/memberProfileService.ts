import { prisma } from "@/db";
import type { UpdateMemberProfileInput } from "@/server/api/routers/member/memberProfileSchema";
import { TRPCError } from "@trpc/server";
import { getHeightAndWeight, saveHeightAndWeight } from "./measurementService";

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

    // Get height and weight from measurements
    const heightAndWeight = await getHeightAndWeight(ctx, memberProfile.id);

    return {
      ...memberProfile,
      height: heightAndWeight.height
        ? `${heightAndWeight.height.value} ${heightAndWeight.height.unit}`
        : null,
      weight: heightAndWeight.weight
        ? `${heightAndWeight.weight.value} ${heightAndWeight.weight.unit}`
        : null,
    };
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
    const memberProfile = await getMemberProfile(ctx);

    // Extract height and weight from input
    const { height, weight, ...profileData } = input;

    // Convert string date to Date object if provided
    const updateData = {
      ...profileData,
      dateOfBirth: profileData.dateOfBirth
        ? new Date(profileData.dateOfBirth)
        : undefined,
    };

    // Update the member profile (excluding height and weight)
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

    // Handle height and weight measurements
    const measurementInput: {
      height?: { value: number; unit?: string };
      weight?: { value: number; unit?: string };
    } = {};

    if (height) {
      console.log("Processing height input:", height);
      // Parse height string (e.g., "170 cm", "5'6\"", "170")
      const heightMatch = height.match(/(\d+(?:\.\d+)?)\s*(cm|m|ft|in|'|")?/i);
      if (heightMatch && heightMatch[1]) {
        const value = parseFloat(heightMatch[1]);
        console.log("Parsed height value:", value);

        if (isNaN(value) || !isFinite(value)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Invalid height format: "${height}". Please enter a valid number.`,
          });
        }

        let unit = heightMatch[2]?.toLowerCase() || "cm";

        // Convert to cm if needed
        let finalValue = value;
        if (unit === "m") {
          finalValue = value * 100;
          unit = "cm";
        } else if (unit === "ft" || unit === "'") {
          finalValue = value * 30.48;
          unit = "cm";
        } else if (unit === "in" || unit === '"') {
          finalValue = value * 2.54;
          unit = "cm";
        }

        // Validate height range (reasonable human height: 30cm to 300cm)
        if (finalValue < 30 || finalValue > 300) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Invalid height: ${finalValue}cm. Height must be between 30cm and 300cm.`,
          });
        }

        measurementInput.height = { value: finalValue, unit };
      }
    }

    if (weight) {
      console.log("Processing weight input:", weight);
      // Parse weight string (e.g., "70 kg", "154 lbs", "70")
      const weightMatch = weight.match(/(\d+(?:\.\d+)?)\s*(kg|lbs|lb)?/i);
      if (weightMatch && weightMatch[1]) {
        const value = parseFloat(weightMatch[1]);
        console.log("Parsed weight value:", value);

        if (isNaN(value) || !isFinite(value)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Invalid weight format: "${weight}". Please enter a valid number.`,
          });
        }

        let unit = weightMatch[2]?.toLowerCase() || "kg";

        // Convert to kg if needed
        let finalValue = value;
        if (unit === "lbs" || unit === "lb") {
          finalValue = value * 0.453592;
          unit = "kg";
        }

        // Validate weight range (reasonable human weight: 1kg to 1000kg)
        if (finalValue < 1 || finalValue > 1000) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Invalid weight: ${finalValue}kg. Weight must be between 1kg and 1000kg.`,
          });
        }

        measurementInput.weight = { value: finalValue, unit };
      }
    }

    // Save measurements if any were provided
    if (measurementInput.height || measurementInput.weight) {
      await saveHeightAndWeight(ctx, memberProfile.id, measurementInput);
    }

    // Return updated profile with latest height and weight
    return await getMemberProfile(ctx);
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
        createdAt: "desc", // Most recent first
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
