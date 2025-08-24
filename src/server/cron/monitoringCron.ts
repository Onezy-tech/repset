import { prisma } from "@/db";
import { alertingSystem } from "@/server/services/monitoring/alertingSystem";
import { metricsTracker } from "@/server/services/monitoring/metricsTracker";
import { ServiceContext } from "@/server/types/serviceContext";

/**
 * Cron job function to handle monitoring and alerting
 * This should be called regularly (e.g., every 15-30 minutes) by your cron scheduler
 *
 * Example usage with node-cron:
 * ```typescript
 * import cron from 'node-cron';
 * import { runMonitoringCron } from './src/server/cron/monitoringCron';
 *
 * // Run every 30 minutes
 * cron.schedule('0,30 * * * *', runMonitoringCron);
 * ```
 */
export async function runMonitoringCron(): Promise<void> {
  console.log("[MONITORING-CRON] Starting monitoring and alerting job...");

  try {
    const startTime = Date.now();

    // Create service context for the job (system context)
    const ctx: ServiceContext = {
      prisma,
      requestId: `monitoring-cron-${Date.now()}`,
      user: { id: "system" }, // System user for scheduled jobs
    };

    // Process alerts for all gyms
    const alertResult = await alertingSystem.processAlerts(ctx);

    const duration = Date.now() - startTime;

    console.log(`[MONITORING-CRON] Monitoring job completed in ${duration}ms`);
    console.log(`[MONITORING-CRON] Results:`, {
      alertsGenerated: alertResult.alertsGenerated,
      alertsSent: alertResult.alertsSent,
      errors: alertResult.errors.length,
    });

    if (alertResult.errors.length > 0) {
      console.error(
        "[MONITORING-CRON] Errors during monitoring:",
        alertResult.errors
      );
    }
  } catch (error) {
    console.error(
      "[MONITORING-CRON] Unexpected error in monitoring cron:",
      error
    );
  }
}

/**
 * Daily monitoring summary job
 * This should be called once per day to generate daily summaries
 *
 * Example usage with node-cron:
 * ```typescript
 * import cron from 'node-cron';
 * import { runDailyMonitoringSummary } from './src/server/cron/monitoringCron';
 *
 * // Run daily at 1:00 AM
 * cron.schedule('0 1 * * *', runDailyMonitoringSummary);
 * ```
 */
export async function runDailyMonitoringSummary(): Promise<void> {
  console.log("[MONITORING-CRON] Starting daily monitoring summary...");

  try {
    const startTime = Date.now();

    // Create service context for the job (system context)
    const ctx: ServiceContext = {
      prisma,
      requestId: `daily-summary-${Date.now()}`,
      user: { id: "system" },
    };

    // Generate summary for yesterday
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const summary = await metricsTracker.generateDailySummary(ctx, yesterday);

    const duration = Date.now() - startTime;

    console.log(`[MONITORING-CRON] Daily summary completed in ${duration}ms`);
    console.log(`[MONITORING-CRON] Summary for ${summary.date}:`, summary);

    // If there are significant issues, trigger additional alerts
    if (summary.topIssues.length > 0) {
      console.warn(
        `[MONITORING-CRON] Daily summary identified ${summary.topIssues.length} issues:`,
        summary.topIssues
      );

      // Could trigger additional alerting here if needed
      // await alertingSystem.sendDailySummaryAlert(summary);
    }
  } catch (error) {
    console.error(
      "[MONITORING-CRON] Unexpected error in daily monitoring summary:",
      error
    );
  }
}

/**
 * Weekly monitoring health check
 * This should be called once per week to perform comprehensive health checks
 *
 * Example usage with node-cron:
 * ```typescript
 * import cron from 'node-cron';
 * import { runWeeklyMonitoringHealthCheck } from './src/server/cron/monitoringCron';
 *
 * // Run weekly on Mondays at 2:00 AM
 * cron.schedule('0 2 * * 1', runWeeklyMonitoringHealthCheck);
 * ```
 */
export async function runWeeklyMonitoringHealthCheck(): Promise<void> {
  console.log("[MONITORING-CRON] Starting weekly monitoring health check...");

  try {
    const startTime = Date.now();

    // Create service context for the job (system context)
    const ctx: ServiceContext = {
      prisma,
      requestId: `weekly-health-check-${Date.now()}`,
      user: { id: "system" },
    };

    // Get metrics for the past week
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const now = new Date();

    // Generate summaries for each day of the past week
    const dailySummaries = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      try {
        const summary = await metricsTracker.generateDailySummary(ctx, date);
        dailySummaries.push(summary);
      } catch (error) {
        console.error(
          `[MONITORING-CRON] Error generating summary for ${
            date.toISOString().split("T")[0]
          }:`,
          error
        );
      }
    }

    // Analyze weekly trends
    const weeklyAnalysis = analyzeWeeklyTrends(dailySummaries);

    const duration = Date.now() - startTime;

    console.log(
      `[MONITORING-CRON] Weekly health check completed in ${duration}ms`
    );
    console.log(`[MONITORING-CRON] Weekly analysis:`, weeklyAnalysis);

    // Test alerting system
    console.log("[MONITORING-CRON] Testing alerting system...");
    const testResult = await alertingSystem.sendTestAlert("console");
    console.log(
      `[MONITORING-CRON] Alerting system test: ${
        testResult ? "PASSED" : "FAILED"
      }`
    );
  } catch (error) {
    console.error(
      "[MONITORING-CRON] Unexpected error in weekly health check:",
      error
    );
  }
}

/**
 * Analyze weekly trends from daily summaries
 */
function analyzeWeeklyTrends(dailySummaries: any[]): {
  averageAcceptanceRate: number;
  averageExpirationRate: number;
  totalInvitesSent: number;
  totalInvitesAccepted: number;
  trends: {
    acceptanceRateTrend: "IMPROVING" | "DECLINING" | "STABLE";
    inviteVolumeTrend: "INCREASING" | "DECREASING" | "STABLE";
  };
  recommendations: string[];
} {
  if (dailySummaries.length === 0) {
    return {
      averageAcceptanceRate: 0,
      averageExpirationRate: 0,
      totalInvitesSent: 0,
      totalInvitesAccepted: 0,
      trends: {
        acceptanceRateTrend: "STABLE",
        inviteVolumeTrend: "STABLE",
      },
      recommendations: ["No data available for analysis"],
    };
  }

  // Calculate averages
  const totalInvitesSent = dailySummaries.reduce(
    (sum, day) => sum + day.invitesSent,
    0
  );
  const totalInvitesAccepted = dailySummaries.reduce(
    (sum, day) => sum + day.invitesAccepted,
    0
  );
  const averageAcceptanceRate =
    totalInvitesSent > 0 ? (totalInvitesAccepted / totalInvitesSent) * 100 : 0;
  const averageExpirationRate =
    (dailySummaries.reduce((sum, day) => sum + day.invitesExpired, 0) /
      totalInvitesSent) *
    100;

  // Analyze trends (compare first half vs second half of the week)
  const firstHalf = dailySummaries.slice(
    0,
    Math.floor(dailySummaries.length / 2)
  );
  const secondHalf = dailySummaries.slice(
    Math.floor(dailySummaries.length / 2)
  );

  const firstHalfAcceptanceRate =
    (firstHalf.reduce(
      (sum, day) => sum + day.invitesAccepted / Math.max(day.invitesSent, 1),
      0
    ) /
      firstHalf.length) *
    100;
  const secondHalfAcceptanceRate =
    (secondHalf.reduce(
      (sum, day) => sum + day.invitesAccepted / Math.max(day.invitesSent, 1),
      0
    ) /
      secondHalf.length) *
    100;

  const firstHalfVolume =
    firstHalf.reduce((sum, day) => sum + day.invitesSent, 0) / firstHalf.length;
  const secondHalfVolume =
    secondHalf.reduce((sum, day) => sum + day.invitesSent, 0) /
    secondHalf.length;

  const acceptanceRateTrend =
    secondHalfAcceptanceRate > firstHalfAcceptanceRate + 5
      ? "IMPROVING"
      : secondHalfAcceptanceRate < firstHalfAcceptanceRate - 5
      ? "DECLINING"
      : "STABLE";

  const inviteVolumeTrend =
    secondHalfVolume > firstHalfVolume * 1.2
      ? "INCREASING"
      : secondHalfVolume < firstHalfVolume * 0.8
      ? "DECREASING"
      : "STABLE";

  // Generate recommendations
  const recommendations: string[] = [];

  if (averageAcceptanceRate < 60) {
    recommendations.push(
      "Low acceptance rate - consider improving invite messaging or follow-up process"
    );
  }

  if (averageExpirationRate > 25) {
    recommendations.push(
      "High expiration rate - consider shortening invite expiration time or increasing reminders"
    );
  }

  if (acceptanceRateTrend === "DECLINING") {
    recommendations.push(
      "Acceptance rate is declining - investigate recent changes to invite process"
    );
  }

  if (inviteVolumeTrend === "DECREASING") {
    recommendations.push(
      "Invite volume is decreasing - may indicate reduced marketing or business growth"
    );
  }

  if (recommendations.length === 0) {
    recommendations.push("System is performing well - continue monitoring");
  }

  return {
    averageAcceptanceRate,
    averageExpirationRate,
    totalInvitesSent,
    totalInvitesAccepted,
    trends: {
      acceptanceRateTrend,
      inviteVolumeTrend,
    },
    recommendations,
  };
}

/**
 * Setup function to initialize monitoring cron jobs
 * Call this in your application startup
 */
export function setupMonitoringCron(): void {
  console.log("[MONITORING-CRON] Monitoring cron setup completed");
  console.log("[MONITORING-CRON] Available functions:");
  console.log(
    "  - runMonitoringCron(): Regular monitoring and alerting (every 30 minutes)"
  );
  console.log(
    "  - runDailyMonitoringSummary(): Daily summary generation (daily at 1:00 AM)"
  );
  console.log(
    "  - runWeeklyMonitoringHealthCheck(): Weekly health check (weekly on Mondays at 2:00 AM)"
  );
  console.log("[MONITORING-CRON] Recommended schedules:");
  console.log("  - Monitoring: 0,30 * * * * (every 30 minutes)");
  console.log("  - Daily summary: 0 1 * * * (daily at 1:00 AM)");
  console.log("  - Weekly health check: 0 2 * * 1 (Mondays at 2:00 AM)");
}
