import { alertingSystem } from "@/server/services/monitoring/alertingSystem";
import { inviteMonitoringService } from "@/server/services/monitoring/inviteMonitoring";
import { metricsTracker } from "@/server/services/monitoring/metricsTracker";
import { ServiceContext } from "@/types/service";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { openaiMetricsAggregator } from "../../../../lib/monitoring/openai-metrics-aggregator";
import { openaiUsageTracker } from "../../../../lib/monitoring/openai-usage-tracker";
import { router, secureAdminProcedure, secureSuperAdminProcedure } from "../../trpc";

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

export const monitoringRouter = router({
  /**
   * Get comprehensive invite metrics - ADMIN can view their gym, SUPERADMIN can view all
   */
  getMetrics: secureAdminProcedure
    .input(
      z.object({
        gymId: z.string().optional(),
        timeRange: timeRangeSchema.optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        // Create ServiceContext from tRPC context - user is guaranteed to exist due to secureAdminProcedure
        const serviceContext: ServiceContext = {
          prisma: ctx.prisma,
          user: {
            id: ctx.user!.id,
            clerkId: ctx.user!.clerkId,
            platformRoles: ctx.user!.platformRoles,
          },
        };
        const metrics = await inviteMonitoringService.getInviteMetrics(
          serviceContext,
          input.gymId,
          input.timeRange
        );

        return {
          success: true,
          data: metrics,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error getting invite metrics:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get invite metrics",
        });
      }
    }),

  /**
   * Get active alerts - ADMIN can view their gym, SUPERADMIN can view all
   */
  getAlerts: secureAdminProcedure
    .input(
      z.object({
        gymId: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const alerts = inviteMonitoringService.getActiveAlerts(input.gymId);

        return {
          success: true,
          data: alerts,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error getting alerts:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get alerts",
        });
      }
    }),

  /**
   * Process and send alerts
   */
  processAlerts: secureSuperAdminProcedure
    .input(
      z.object({
        gymId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Create ServiceContext from tRPC context - user is guaranteed to exist due to secureSuperAdminProcedure
        const serviceContext: ServiceContext = {
          prisma: ctx.prisma,
          user: {
            id: ctx.user!.id,
            clerkId: ctx.user!.clerkId,
            platformRoles: ctx.user!.platformRoles,
          },
        };
        const result = await alertingSystem.processAlerts(serviceContext, input.gymId);

        return {
          success: true,
          data: result,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error processing alerts:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to process alerts",
        });
      }
    }),

  /**
   * Resolve an alert - ADMIN can resolve their gym alerts, SUPERADMIN can resolve all
   */
  resolveAlert: secureAdminProcedure
    .input(
      z.object({
        alertId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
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
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error resolving alert:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to resolve alert",
        });
      }
    }),

  /**
   * Update alert thresholds
   */
  updateAlertThresholds: secureSuperAdminProcedure
    .input(alertThresholdsSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        inviteMonitoringService.updateAlertThresholds(input);

        return {
          success: true,
          data: inviteMonitoringService.getAlertThresholds(),
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error updating alert thresholds:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update alert thresholds",
        });
      }
    }),

  /**
   * Get current alert thresholds - ADMIN and SUPERADMIN access
   */
  getAlertThresholds: secureAdminProcedure
    .query(async ({ ctx }) => {
      try {
        const thresholds = inviteMonitoringService.getAlertThresholds();

        return {
          success: true,
          data: thresholds,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error getting alert thresholds:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get alert thresholds",
        });
      }
    }),

  /**
   * Generate daily metrics summary - ADMIN can view their gym, SUPERADMIN can view all
   */
  getDailySummary: secureAdminProcedure
    .input(
      z.object({
        date: z.date().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        // Create ServiceContext from tRPC context - user is guaranteed to exist due to secureAdminProcedure
        const serviceContext: ServiceContext = {
          prisma: ctx.prisma,
          user: {
            id: ctx.user!.id,
            clerkId: ctx.user!.clerkId,
            platformRoles: ctx.user!.platformRoles,
          },
        };
        const summary = await metricsTracker.generateDailySummary(serviceContext, input.date);

        return {
          success: true,
          data: summary,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error generating daily summary:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to generate daily summary",
        });
      }
    }),

  /**
   * Get alerting system configuration
   */
  getAlertingConfig: secureSuperAdminProcedure
    .query(async ({ ctx }) => {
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
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error getting alerting config:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get alerting configuration",
        });
      }
    }),

  /**
   * Send test alert
   */
  sendTestAlert: secureSuperAdminProcedure
    .input(
      z.object({
        channelId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const sent = await alertingSystem.sendTestAlert(input.channelId);

        return {
          success: true,
          data: { sent },
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error sending test alert:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to send test alert",
        });
      }
    }),

  // ============================================================================
  // OpenAI Monitoring Endpoints
  // ============================================================================

  /**
   * Get OpenAI usage metrics - SUPERADMIN only (system-wide)
   */
  getOpenAIMetrics: secureSuperAdminProcedure
    .input(
      z.object({
        timeRange: z.object({
          start: z.date(),
          end: z.date(),
        }).optional(),
        userId: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const metrics = input.userId
          ? openaiUsageTracker.getUserUsageMetrics(input.userId, input.timeRange)
          : openaiUsageTracker.getUsageMetrics(input.timeRange);

        return {
          success: true,
          data: metrics,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error getting OpenAI metrics:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get OpenAI metrics",
        });
      }
    }),

  /**
   * Get OpenAI performance summary - SUPERADMIN only (system-wide)
   */
  getOpenAIPerformanceSummary: secureSuperAdminProcedure
    .query(async ({ ctx }) => {
      try {
        const summary = openaiUsageTracker.getPerformanceSummary();

        return {
          success: true,
          data: summary,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error getting OpenAI performance summary:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get OpenAI performance summary",
        });
      }
    }),

  /**
   * Get recent OpenAI errors for debugging - SUPERADMIN only (system-wide)
   */
  getOpenAIRecentErrors: secureSuperAdminProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const errors = openaiUsageTracker.getRecentErrors(input.limit);

        return {
          success: true,
          data: errors,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error getting OpenAI recent errors:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get OpenAI recent errors",
        });
      }
    }),

  /**
   * Get OpenAI cost breakdown by model - SUPERADMIN only (system-wide)
   */
  getOpenAICostBreakdown: secureSuperAdminProcedure
    .input(
      z.object({
        timeRange: z.object({
          start: z.date(),
          end: z.date(),
        }).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        const metrics = openaiUsageTracker.getUsageMetrics(input.timeRange);

        // Transform model usage into cost breakdown
        const costBreakdown = Object.entries(metrics.modelUsage).map(([model, usage]) => {
          const modelUsage = usage as { requests: number; tokens: number; cost: number };
          return {
            model,
            requests: modelUsage.requests,
            tokens: modelUsage.tokens,
            cost: modelUsage.cost,
            percentage: metrics.estimatedTotalCost > 0 ? (modelUsage.cost / metrics.estimatedTotalCost) * 100 : 0,
          };
        }).sort((a, b) => b.cost - a.cost);

        return {
          success: true,
          data: {
            totalCost: metrics.estimatedTotalCost,
            breakdown: costBreakdown,
            period: input.timeRange,
          },
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error getting OpenAI cost breakdown:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get OpenAI cost breakdown",
        });
      }
    }),

  /**
   * Clear OpenAI usage data (for privacy compliance)
   */
  clearOpenAIUsageData: secureSuperAdminProcedure
    .mutation(async ({ ctx }) => {
      try {
        openaiUsageTracker.clearUsageData();
        openaiMetricsAggregator.clearSnapshots();

        return {
          success: true,
          data: { cleared: true, clearedAt: new Date() },
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error clearing OpenAI usage data:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to clear OpenAI usage data",
        });
      }
    }),
});