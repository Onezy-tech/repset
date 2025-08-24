import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { inviteMonitoringService } from "@/server/services/monitoring/inviteMonitoring";
import { alertingSystem } from "@/server/services/monitoring/alertingSystem";
import { metricsTracker } from "@/server/services/monitoring/metricsTracker";
import { TRPCError } from "@trpc/server";

const timeRangeSchema = z.object({
  start: z.date(),
  end: z.date(),
}).optional();

const alertThresholdsSchema = z.object({
  lowAcceptanceRate: z.number().min(0).max(100).optional(),
  highExpirationRate: z.number().min(0).max(100).optional(),
  maxFailuresPerHour: z.number().min(1).optional(),
  maxPendingInvites: z.number().min(1).optional(),
  slowAcceptanceTime: z.number().min(1).optional(),
});

export const monitoringRouter = createTRPCRouter({
  /**
   * Get comprehensive invite metrics
   */
  getMetrics: protectedProcedure
    .input(
      z.object({
        gymId: z.string().optional(),
        timeRange: timeRangeSchema.optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      // Check if user has admin permissions
      if (ctx.user.platformRoles !== "ADMIN" && ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can access invite metrics",
        });
      }

      try {
        const metrics = await inviteMonitoringService.getInviteMetrics(
          ctx,
          input.gymId,
          input.timeRange
        );

        return {
          success: true,
          data: metrics,
        };
      } catch (error) {
        console.error("Error getting invite metrics:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get invite metrics",
        });
      }
    }),

  /**
   * Get active alerts
   */
  getAlerts: protectedProcedure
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
          message: "Only admins can access alerts",
        });
      }

      try {
        const alerts = inviteMonitoringService.getActiveAlerts(input.gymId);
        
        return {
          success: true,
          data: alerts,
        };
      } catch (error) {
        console.error("Error getting alerts:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get alerts",
        });
      }
    }),

  /**
   * Process and send alerts
   */
  processAlerts: protectedProcedure
    .input(
      z.object({
        gymId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Only super admins can trigger alert processing
      if (ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only super admins can process alerts",
        });
      }

      try {
        const result = await alertingSystem.processAlerts(ctx, input.gymId);
        
        return {
          success: true,
          data: result,
        };
      } catch (error) {
        console.error("Error processing alerts:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to process alerts",
        });
      }
    }),

  /**
   * Resolve an alert
   */
  resolveAlert: protectedProcedure
    .input(
      z.object({
        alertId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Check if user has admin permissions
      if (ctx.user.platformRoles !== "ADMIN" && ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can resolve alerts",
        });
      }

      try {
        const resolved = inviteMonitoringService.resolveAlert(input.alertId);
        
        if (!resolved) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Alert not found",
          });
        }

        return {
          success: true,
          data: { resolved: true },
        };
      } catch (error) {
        console.error("Error resolving alert:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to resolve alert",
        });
      }
    }),

  /**
   * Update alert thresholds
   */
  updateAlertThresholds: protectedProcedure
    .input(alertThresholdsSchema)
    .mutation(async ({ ctx, input }) => {
      // Only super admins can update alert thresholds
      if (ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only super admins can update alert thresholds",
        });
      }

      try {
        inviteMonitoringService.updateAlertThresholds(input);
        
        return {
          success: true,
          data: inviteMonitoringService.getAlertThresholds(),
        };
      } catch (error) {
        console.error("Error updating alert thresholds:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update alert thresholds",
        });
      }
    }),

  /**
   * Get current alert thresholds
   */
  getAlertThresholds: protectedProcedure
    .query(async ({ ctx }) => {
      // Check if user has admin permissions
      if (ctx.user.platformRoles !== "ADMIN" && ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can access alert thresholds",
        });
      }

      try {
        const thresholds = inviteMonitoringService.getAlertThresholds();
        
        return {
          success: true,
          data: thresholds,
        };
      } catch (error) {
        console.error("Error getting alert thresholds:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get alert thresholds",
        });
      }
    }),

  /**
   * Generate daily metrics summary
   */
  getDailySummary: protectedProcedure
    .input(
      z.object({
        date: z.date().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      // Check if user has admin permissions
      if (ctx.user.platformRoles !== "ADMIN" && ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can access daily summaries",
        });
      }

      try {
        const summary = await metricsTracker.generateDailySummary(ctx, input.date);
        
        return {
          success: true,
          data: summary,
        };
      } catch (error) {
        console.error("Error generating daily summary:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to generate daily summary",
        });
      }
    }),

  /**
   * Get alerting system configuration
   */
  getAlertingConfig: protectedProcedure
    .query(async ({ ctx }) => {
      // Only super admins can access alerting configuration
      if (ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only super admins can access alerting configuration",
        });
      }

      try {
        const channels = Array.from(alertingSystem.getChannels().entries()).map(([id, channel]) => ({
          id,
          ...channel,
        }));

        const rules = Array.from(alertingSystem.getRules().entries()).map(([id, rule]) => ({
          ...rule,
        }));

        return {
          success: true,
          data: {
            channels,
            rules,
          },
        };
      } catch (error) {
        console.error("Error getting alerting config:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get alerting configuration",
        });
      }
    }),

  /**
   * Send test alert
   */
  sendTestAlert: protectedProcedure
    .input(
      z.object({
        channelId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Only super admins can send test alerts
      if (ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only super admins can send test alerts",
        });
      }

      try {
        const sent = await alertingSystem.sendTestAlert(input.channelId);
        
        return {
          success: true,
          data: { sent },
        };
      } catch (error) {
        console.error("Error sending test alert:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to send test alert",
        });
      }
    }),
});