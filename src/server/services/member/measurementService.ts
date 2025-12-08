import { prisma } from "@/db";
import { TRPCError } from "@trpc/server";

interface ServiceContext {
  prisma: typeof prisma;
  user: {
    id: string;
    clerkId: string;
  };
}

interface CreateMeasurementInput {
  memberProfileId: string;
  typeCode: string;
  value: number;
  unit?: string;
  note?: string;
  recordedAt?: Date;
}

interface GetMeasurementsInput {
  memberProfileId: string;
  typeCodes?: string[];
  limit?: number;
}

/**
 * Create a new measurement entry
 */
export async function createMeasurement(
  ctx: ServiceContext,
  input: CreateMeasurementInput
) {
  try {
    // Input validation
    if (!input.memberProfileId || input.memberProfileId.trim() === '') {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Member profile ID is required",
      });
    }

    if (!input.typeCode || input.typeCode.trim() === '') {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Measurement type code is required",
      });
    }

    if (typeof input.value !== 'number' || isNaN(input.value)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Valid measurement value is required",
      });
    }

    // Verify that the member profile exists and belongs to the user
    const memberProfile = await ctx.prisma.memberProfile.findFirst({
      where: {
        id: input.memberProfileId,
        userId: ctx.user.id, // Ensure the user owns this profile
      },
    });

    if (!memberProfile) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Member profile not found or access denied",
      });
    }

    // Get or create the measurement type
    let measurementType = await ctx.prisma.measurementType.findUnique({
      where: { code: input.typeCode },
    });

    if (!measurementType) {
      // Create the measurement type if it doesn't exist
      const defaultMeasurementTypes: Record<string, { name: string; unit: string; description: string }> = {
        HEIGHT: { name: 'Height', unit: 'cm', description: 'Body height measurement' },
        WEIGHT: { name: 'Weight', unit: 'kg', description: 'Body weight measurement' },
        BODY_FAT: { name: 'Body Fat Percentage', unit: '%', description: 'Body fat percentage measurement' },
        MUSCLE_MASS: { name: 'Muscle Mass', unit: 'kg', description: 'Muscle mass measurement' },
        BMI: { name: 'Body Mass Index', unit: 'kg/m²', description: 'Body Mass Index calculation' },
        WAIST: { name: 'Waist Circumference', unit: 'cm', description: 'Waist circumference measurement' },
        CHEST: { name: 'Chest Circumference', unit: 'cm', description: 'Chest circumference measurement' },
        ARM: { name: 'Arm Circumference', unit: 'cm', description: 'Arm circumference measurement' },
        THIGH: { name: 'Thigh Circumference', unit: 'cm', description: 'Thigh circumference measurement' },
        NECK: { name: 'Neck Circumference', unit: 'cm', description: 'Neck circumference measurement' },
        HIPS: { name: 'Hips Circumference', unit: 'cm', description: 'Hips circumference measurement' },
        BICEP: { name: 'Bicep Circumference', unit: 'cm', description: 'Bicep circumference measurement' },
        FOREARM: { name: 'Forearm Circumference', unit: 'cm', description: 'Forearm circumference measurement' },
        CALF: { name: 'Calf Circumference', unit: 'cm', description: 'Calf circumference measurement' },
      };

      const typeConfig = defaultMeasurementTypes[input.typeCode];
      if (!typeConfig) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Unknown measurement type: ${input.typeCode}`,
        });
      }

      measurementType = await ctx.prisma.measurementType.create({
        data: {
          code: input.typeCode,
          name: typeConfig.name,
          unit: typeConfig.unit,
          description: typeConfig.description,
        },
      });
    }

    // Validate the measurement value
    if (input.value < 0) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Measurement value cannot be negative",
      });
    }

    if (input.value > 99999999.99) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Measurement value is too large. Maximum allowed value is 99,999,999.99",
      });
    }

    // Create the measurement with unique timestamp to preserve history in IST
    let recordedAt = input.recordedAt || new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));

    // Check if a measurement already exists for this exact timestamp
    // If so, add seconds to make it unique while preserving history
    let attempts = 0;
    const maxAttempts = 60; // 60 attempts = 1 minute max adjustment

    while (attempts < maxAttempts) {
      const existingMeasurement = await ctx.prisma.measurement.findFirst({
        where: {
          memberProfileId: input.memberProfileId,
          typeId: measurementType.id,
          recordedAt: recordedAt,
          isDeleted: false,
        },
      });

      if (!existingMeasurement) {
        break; // Timestamp is unique, we can proceed
      }

      // Add 1 second to avoid conflicts (much safer than milliseconds)
      recordedAt = new Date(recordedAt.getTime() + 1000);
      attempts++;
    }

    if (attempts >= maxAttempts) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Unable to create unique timestamp for measurement. Too many measurements at the same time.",
      });
    }

    // Use upsert to handle duplicate timestamps gracefully
    // This allows updating existing measurements or creating new ones
    const uniqueConstraint = {
      memberProfileId_typeId_recordedAt: {
        memberProfileId: input.memberProfileId,
        typeId: measurementType.id,
        recordedAt: recordedAt,
      },
    };

    const measurement = await ctx.prisma.measurement.upsert({
      where: uniqueConstraint,
      update: {
        value: Number(input.value),
        unit: input.unit || measurementType.unit,
        note: input.note || null,
        isDeleted: false, // Ensure it's not marked as deleted
        updatedAt: new Date(),
      },
      create: {
        memberProfileId: input.memberProfileId,
        typeId: measurementType.id,
        value: Number(input.value),
        unit: input.unit || measurementType.unit,
        note: input.note || null,
        recordedAt: recordedAt,
      },
      include: {
        type: true,
      },
    });

    return measurement;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in createMeasurement:", error);
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error details:", {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : 'No stack trace',
      input: input
    });

    if (error instanceof TRPCError) {
      throw error;
    }

    // Provide more specific error message based on the error type
    let errorMessage = "Failed to create measurement";
    if (error instanceof Error) {
      if (error.message.includes('Unique constraint')) {
        errorMessage = "A measurement with these details already exists. Please try again with different values or time.";
      } else if (error.message.includes('Foreign key')) {
        errorMessage = "Invalid measurement type or member profile.";
      } else {
        errorMessage = `Failed to create measurement: ${error.message}`;
      }
    }

    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: errorMessage,
    });
  }
}

/**
 * Get measurements for a member profile
 */
export async function getMeasurements(
  ctx: ServiceContext,
  input: GetMeasurementsInput
) {
  try {
    const measurements = await ctx.prisma.measurement.findMany({
      where: {
        memberProfileId: input.memberProfileId,
        isDeleted: false,
        ...(input.typeCodes && {
          type: {
            code: {
              in: input.typeCodes,
            },
          },
        }),
      },
      include: {
        type: true,
      },
      orderBy: {
        recordedAt: 'desc',
      },
      ...(input.limit && { take: input.limit }),
    });

    return measurements;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getMeasurements:", error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to fetch measurements",
    });
  }
}

/**
 * Get the latest measurement for each type
 */
export async function getLatestMeasurements(
  ctx: ServiceContext,
  memberProfileId: string,
  typeCodes: string[]
) {
  try {
    const measurements = await Promise.all(
      typeCodes.map(async (typeCode) => {
        const measurement = await ctx.prisma.measurement.findFirst({
          where: {
            memberProfileId,
            isDeleted: false,
            type: {
              code: typeCode,
            },
          },
          include: {
            type: true,
          },
          orderBy: {
            recordedAt: 'desc',
          },
        });

        return measurement;
      })
    );

    return measurements.filter(Boolean);
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getLatestMeasurements:", error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to fetch latest measurements",
    });
  }
}

/**
 * Update a measurement entry
 */
export async function updateMeasurement(
  ctx: ServiceContext,
  measurementId: string,
  input: {
    value?: number;
    unit?: string;
    note?: string;
    recordedAt?: Date;
  }
) {
  try {
    // Verify the measurement belongs to the user
    const existingMeasurement = await ctx.prisma.measurement.findFirst({
      where: {
        id: measurementId,
        memberProfile: {
          userId: ctx.user.id,
        },
      },
    });

    if (!existingMeasurement) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Measurement not found",
      });
    }

    const measurement = await ctx.prisma.measurement.update({
      where: { id: measurementId },
      data: input,
      include: {
        type: true,
      },
    });

    return measurement;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in updateMeasurement:", error);
    if (error instanceof TRPCError) {
      throw error;
    }
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to update measurement",
    });
  }
}

/**
 * Delete a measurement entry (soft delete)
 */
export async function deleteMeasurement(
  ctx: ServiceContext,
  measurementId: string
) {
  try {
    // Verify the measurement belongs to the user
    const existingMeasurement = await ctx.prisma.measurement.findFirst({
      where: {
        id: measurementId,
        memberProfile: {
          userId: ctx.user.id,
        },
      },
    });

    if (!existingMeasurement) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Measurement not found",
      });
    }

    const measurement = await ctx.prisma.measurement.update({
      where: { id: measurementId },
      data: { isDeleted: true },
    });

    return measurement;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in deleteMeasurement:", error);
    if (error instanceof TRPCError) {
      throw error;
    }
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to delete measurement",
    });
  }
}

/**
 * Get height and weight for display purposes
 */
export async function getHeightAndWeight(
  ctx: ServiceContext,
  memberProfileId: string
) {
  try {
    const latestMeasurements = await getLatestMeasurements(
      ctx,
      memberProfileId,
      ['HEIGHT', 'WEIGHT']
    );

    const height = latestMeasurements.find(m => m?.type.code === 'HEIGHT');
    const weight = latestMeasurements.find(m => m?.type.code === 'WEIGHT');

    return {
      height: height ? {
        value: height.value.toNumber(),
        unit: height.unit,
        recordedAt: height.recordedAt,
      } : null,
      weight: weight ? {
        value: weight.value.toNumber(),
        unit: weight.unit,
        recordedAt: weight.recordedAt,
      } : null,
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getHeightAndWeight:", error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to fetch height and weight",
    });
  }
}

/**
 * Save height and weight measurements
 */
export async function saveHeightAndWeight(
  ctx: ServiceContext,
  memberProfileId: string,
  input: {
    height?: { value: number; unit?: string };
    weight?: { value: number; unit?: string };
  }
) {
  try {
    const results = [];

    if (input.height) {
      const heightMeasurement = await createMeasurement(ctx, {
        memberProfileId,
        typeCode: 'HEIGHT',
        value: input.height.value,
        unit: input.height.unit || 'cm',
      });
      results.push(heightMeasurement);
    }

    if (input.weight) {
      const weightMeasurement = await createMeasurement(ctx, {
        memberProfileId,
        typeCode: 'WEIGHT',
        value: input.weight.value,
        unit: input.weight.unit || 'kg',
      });
      results.push(weightMeasurement);
    }

    return results;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in saveHeightAndWeight:", error);
    if (error instanceof TRPCError) {
      throw error;
    }
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to save height and weight",
    });
  }
}
