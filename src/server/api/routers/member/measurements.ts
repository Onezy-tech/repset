import {
  createMeasurement,
  deleteMeasurement,
  getHeightAndWeight,
  getLatestMeasurements,
  getMeasurements,
  saveHeightAndWeight,
  updateMeasurement
} from "@/server/services/member/measurementService";
import { ApiResponse } from "@/types/types";
import { PermissionLevel } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { featureGuards, protectedProcedure, router } from "../../trpc";

/**
 * Input validation schemas
 */
const createMeasurementInput = z.object({
  memberProfileId: z.string().min(1, "Member profile ID is required"),
  typeCode: z.string().min(1, "Measurement type code is required"),
  value: z.number().min(0, "Value must be non-negative"),
  unit: z.string().optional(),
  note: z.string().optional(),
  recordedAt: z.date().optional(),
});

const getMeasurementsInput = z.object({
  memberProfileId: z.string().min(1, "Member profile ID is required"),
  typeCodes: z.array(z.string()).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
});

const getLatestMeasurementsInput = z.object({
  memberProfileId: z.string().min(1, "Member profile ID is required"),
  typeCodes: z.array(z.string()).min(1, "At least one type code is required"),
});

const updateMeasurementInput = z.object({
  measurementId: z.string().min(1, "Measurement ID is required"),
  value: z.number().min(0).optional(),
  unit: z.string().optional(),
  note: z.string().optional(),
  recordedAt: z.date().optional(),
});

const deleteMeasurementInput = z.object({
  measurementId: z.string().min(1, "Measurement ID is required"),
});

const getHeightWeightInput = z.object({
  memberProfileId: z.string().min(1, "Member profile ID is required"),
});

const saveHeightWeightInput = z.object({
  memberProfileId: z.string().min(1, "Member profile ID is required"),
  height: z.object({
    value: z.number().min(0),
    unit: z.string().optional(),
  }).optional(),
  weight: z.object({
    value: z.number().min(0),
    unit: z.string().optional(),
  }).optional(),
});

const bulkCreateMeasurementsInput = z.object({
  memberProfileId: z.string().min(1, "Member profile ID is required"),
  measurements: z.array(z.object({
    typeCode: z.string().min(1),
    value: z.number().min(0),
    unit: z.string().optional(),
    note: z.string().optional(),
  })),
  recordedAt: z.date().optional(),
});

/**
 * Member measurements related API endpoints
 */
export const memberMeasurementsRouter = router({
  /**
   * Create a new measurement entry
   */
  create: protectedProcedure
    .use(featureGuards.memberMeasurements())
    .input(createMeasurementInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        const measurement = await createMeasurement(ctx, input);

        return {
          success: true,
          data: measurement,
          message: "Measurement created successfully",
        } as ApiResponse<typeof measurement>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in create measurement:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create measurement",
        });
      }
    }),

  /**
   * Get measurements for a member profile
   */
  getMeasurements: protectedProcedure
    .use(featureGuards.memberMeasurements({ minimumLevel: PermissionLevel.READ }))
    .input(getMeasurementsInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        const measurements = await getMeasurements(ctx, {
          memberProfileId: input.memberProfileId,
          typeCodes: input.typeCodes,
          limit: input.limit,
        });

        return {
          success: true,
          data: {
            measurements,
            total: measurements.length,
            hasMore: input.limit ? measurements.length === input.limit : false,
          },
          message: "Measurements fetched successfully",
        } as ApiResponse<{
          measurements: typeof measurements;
          total: number;
          hasMore: boolean;
        }>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getMeasurements:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch measurements",
        });
      }
    }),

  /**
   * Get the latest measurement for each type
   */
  getLatest: protectedProcedure
    .use(featureGuards.memberMeasurements({ minimumLevel: PermissionLevel.READ }))
    .input(getLatestMeasurementsInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("❌ No user in context for getLatest measurements");
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        const measurements = await getLatestMeasurements(
          ctx,
          input.memberProfileId,
          input.typeCodes
        );

        return {
          success: true,
          data: { measurements },
          message: "Latest measurements fetched successfully",
        } as ApiResponse<{ measurements: typeof measurements }>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("❌ Error in getLatest measurements:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch latest measurements",
        });
      }
    }),

  /**
   * Update a measurement entry
   */
  update: protectedProcedure
    .use(featureGuards.memberMeasurements())
    .input(updateMeasurementInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        const { measurementId, ...updateData } = input;
        const measurement = await updateMeasurement(ctx, measurementId, updateData);

        return {
          success: true,
          data: measurement,
          message: "Measurement updated successfully",
        } as ApiResponse<typeof measurement>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in update measurement:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update measurement",
        });
      }
    }),

  /**
   * Delete a measurement entry (soft delete)
   */
  delete: protectedProcedure
    .use(featureGuards.memberMeasurements())
    .input(deleteMeasurementInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        const measurement = await deleteMeasurement(ctx, input.measurementId);

        return {
          success: true,
          data: measurement,
          message: "Measurement deleted successfully",
        } as ApiResponse<typeof measurement>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in delete measurement:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to delete measurement",
        });
      }
    }),

  /**
   * Get height and weight measurements
   */
  getHeightWeight: protectedProcedure
    .use(featureGuards.memberMeasurements({ minimumLevel: PermissionLevel.READ }))
    .input(getHeightWeightInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        const heightWeight = await getHeightAndWeight(ctx, input.memberProfileId);

        return {
          success: true,
          data: heightWeight,
          message: "Height and weight fetched successfully",
        } as ApiResponse<typeof heightWeight>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getHeightWeight:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch height and weight",
        });
      }
    }),

  /**
   * Save height and weight measurements
   */
  saveHeightWeight: protectedProcedure
    .use(featureGuards.memberMeasurements())
    .input(saveHeightWeightInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        const { memberProfileId, ...data } = input;
        const measurements = await saveHeightAndWeight(ctx, memberProfileId, data);

        return {
          success: true,
          data: { measurements },
          message: "Height and weight saved successfully",
        } as ApiResponse<{ measurements: typeof measurements }>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in saveHeightWeight:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to save height and weight",
        });
      }
    }),

  /**
   * Create multiple measurements at once (for bulk entry like from measurement form)
   */
  createBulk: protectedProcedure
    .use(featureGuards.memberMeasurements())
    .input(bulkCreateMeasurementsInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        const { memberProfileId, measurements, recordedAt } = input;

        // Create all measurements
        const createdMeasurements = await Promise.all(
          measurements.map((measurement) =>
            createMeasurement(ctx, {
              memberProfileId,
              typeCode: measurement.typeCode,
              value: measurement.value,
              unit: measurement.unit,
              note: measurement.note,
              recordedAt: recordedAt,
            })
          )
        );

        return {
          success: true,
          data: { measurements: createdMeasurements },
          message: `${createdMeasurements.length} measurements created successfully`,
        } as ApiResponse<{ measurements: typeof createdMeasurements }>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in createBulk measurements:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create bulk measurements",
        });
      }
    }),

  /**
   * Get measurement statistics for dashboard/charts
   */
  getStats: protectedProcedure
    .use(featureGuards.memberMeasurements({ minimumLevel: PermissionLevel.READ }))
    .input(z.object({
      memberProfileId: z.string().min(1),
      typeCodes: z.array(z.string()).optional(),
      days: z.number().int().min(1).max(365).default(90), // Last N days
    }))
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        const { memberProfileId, typeCodes, days } = input;
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        // Get measurements from the last N days
        const measurements = await ctx.prisma.measurement.findMany({
          where: {
            memberProfileId,
            isDeleted: false,
            recordedAt: {
              gte: cutoffDate,
            },
            ...(typeCodes && {
              type: {
                code: {
                  in: typeCodes,
                },
              },
            }),
          },
          include: {
            type: true,
          },
          orderBy: {
            recordedAt: 'asc',
          },
        });

        // Group by type and calculate stats
        const statsByType = measurements.reduce((acc, measurement) => {
          const typeCode = measurement.type.code;
          if (!acc[typeCode]) {
            acc[typeCode] = {
              typeCode,
              typeName: measurement.type.name,
              unit: measurement.unit || measurement.type.unit,
              measurements: [],
              latest: null,
              previous: null,
              change: 0,
              trend: 'stable' as const,
            };
          }

          acc[typeCode].measurements.push({
            value: measurement.value.toNumber(),
            date: measurement.recordedAt.toISOString(),
          });

          return acc;
        }, {} as Record<string, any>);

        // Calculate latest, previous, and trend for each type
        Object.values(statsByType).forEach((stat: any) => {
          if (stat.measurements.length > 0) {
            const sortedMeasurements = stat.measurements.sort((a: any, b: any) =>
              new Date(b.date).getTime() - new Date(a.date).getTime()
            );

            stat.latest = sortedMeasurements[0];
            if (sortedMeasurements.length > 1) {
              stat.previous = sortedMeasurements[1];
              stat.change = stat.latest.value - stat.previous.value;
              stat.trend = stat.change > 0 ? 'up' : stat.change < 0 ? 'down' : 'stable';
            }
          }
        });

        return {
          success: true,
          data: { statsByType, totalDays: days },
          message: "Measurement statistics fetched successfully",
        } as ApiResponse<{ statsByType: typeof statsByType; totalDays: number }>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getStats:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch measurement statistics",
        });
      }
    }),
});
