import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { cleanupMaintenanceJob } from "@/server/services/scheduled/cleanupMaintenanceJob";
import { getCleanupStats } from "@/server/services/gym/member/invites/cleanupExpiredInvites";
import { TRPCError } from "@trpc/server";

const cleanupOptionsSchema = z.object({
  dryRun: z.boolean().optional().default(false),
  batchSize: z.number().min(1).max(500).optional().default(100),
  maxAge: z.number().min(1).max(365).optional().default(90),
  cleanupOrphaned: z.boolean().optional().default(true),
});

export const cleanupMaintenanceRouter = createTRPCRouter({
  /**
   * Get cleanup statistics for a specific gym or all gyms
   */
  getStats: protectedProcedure
    .input(
      z.object({
        gymId: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      // Check if user has admin permissions
      if (ctx.user.platformRoles !== "ADMIN" && ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can access cleanup statistics",
        });
      }

      try {
        const stats = await getCleanupStats(ctx, input.gymId);
        return {
          success: true,
          data: stats,
        };
      } catch (error) {
        console.error("Error getting cleanup stats:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get cleanup statistics",
        });
      }
    }),

  /**
   * Run cleanup maintenance job
   */
  runCleanup: protectedProcedure
    .input(cleanupOptionsSchema)
    .mutation(async ({ ctx, input }) => {
      // Only super admins can run cleanup
      if (ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only super admins can run cleanup maintenance",
        });
      }

      try {
        const result = await cleanupMaintenanceJob.run(input);
        
        if (!result.success) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: result.error || "Cleanup job failed",
          });
        }

        return {
          success: true,
          data: result.result,
        };
      } catch (error) {
        console.error("Error running cleanup:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to run cleanup",
        });
      }
    }),

  /**
   * Run a dry-run of the cleanup to see what would be cleaned up
   */
  dryRun: protectedProcedure
    .input(cleanupOptionsSchema.omit({ dryRun: true }))
    .mutation(async ({ ctx, input }) => {
      // Check if user has admin permissions
      if (ctx.user.platformRoles !== "ADMIN" && ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can run cleanup dry-run",
        });
      }

      try {
        const result = await cleanupMaintenanceJob.dryRun(input);
        
        if (!result.success) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: result.error || "Cleanup dry-run failed",
          });
        }

        return {
          success: true,
          data: result.result,
        };
      } catch (error) {
        console.error("Error running cleanup dry-run:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to run cleanup dry-run",
        });
      }
    }),

  /**
   * Run emergency cleanup with aggressive settings
   */
  emergencyCleanup: protectedProcedure
    .mutation(async ({ ctx }) => {
      // Only super admins can run emergency cleanup
      if (ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only super admins can run emergency cleanup",
        });
      }

      try {
        const result = await cleanupMaintenanceJob.emergencyCleanup();
        
        if (!result.success) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: result.error || "Emergency cleanup failed",
          });
        }

        return {
          success: true,
          data: result.result,
        };
      } catch (error) {
        console.error("Error running emergency cleanup:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Failed to run emergency cleanup",
        });
      }
    }),

  /**
   * Check if cleanup job is currently running
   */
  getJobStatus: protectedProcedure
    .query(async ({ ctx }) => {
      // Check if user has admin permissions
      if (ctx.user.platformRoles !== "ADMIN" && ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can check cleanup job status",
        });
      }

      return {
        success: true,
        data: {
          isRunning: cleanupMaintenanceJob.isJobRunning(),
          timestamp: new Date().toISOString(),
        },
      };
    }),
});