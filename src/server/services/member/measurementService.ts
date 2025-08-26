import { TRPCError } from "@trpc/server";
import { prisma } from "@/db";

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

    // Create the measurement
    const measurement = await ctx.prisma.measurement.create({
      data: {
        memberProfileId: input.memberProfileId,
        typeId: measurementType.id,
        value: input.value,
        unit: input.unit || measurementType.unit,
        note: input.note,
        recordedAt: input.recordedAt || new Date(),
      },
      include: {
        type: true,
      },
    });

    return measurement;
  } catch (error) {
    console.error("Error in createMeasurement:", error);
    if (error instanceof TRPCError) {
      throw error;
    }
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to create measurement",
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
    console.error("Error in getMeasurements:", error);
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
    console.error("Error in getLatestMeasurements:", error);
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
    console.error("Error in updateMeasurement:", error);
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
    console.error("Error in deleteMeasurement:", error);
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
    console.error("Error in getHeightAndWeight:", error);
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
    console.error("Error in saveHeightAndWeight:", error);
    if (error instanceof TRPCError) {
      throw error;
    }
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to save height and weight",
    });
  }
}
