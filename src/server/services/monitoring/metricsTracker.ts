import { ServiceContext } from "@/server/types/serviceContext";
import { inviteMonitoringService } from "./inviteMonitoring";

/**
 * Metrics tracking utilities for invite system
 * This service provides easy-to-use functions for tracking metrics throughout the invite flow
 */
export class MetricsTracker {
  private static instance: MetricsTracker;

  private constructor() {}

  public static getInstance(): MetricsTracker {
    if (!MetricsTracker.instance) {
      MetricsTracker.instance = new MetricsTracker();
    }
    return MetricsTracker.instance;
  }

  /**
   * Track pre-population transaction start
   */
  public trackPrePopulationStart(inviteId: string, gymId: string, email: string): {
    startTime: number;
    trackSuccess: (details: { createdRecords: any }) => Promise<void>;
    trackFailure: (error: Error, failedStep?: string) => Promise<void>;
  } {
    const startTime = Date.now();
    
    console.log(`[METRICS] Pre-population started for invite ${inviteId} (${email})`);

    return {
      startTime,
      trackSuccess: async (details: { createdRecords: any }) => {
        const duration = Date.now() - startTime;
        await inviteMonitoringService.logPrePopulationSuccess(
          { prisma: {} } as ServiceContext, // Minimal context for logging
          inviteId,
          {
            gymId,
            email,
            createdRecords: details.createdRecords,
            duration,
          }
        );
      },
      trackFailure: async (error: Error, failedStep?: string) => {
        const duration = Date.now() - startTime;
        await inviteMonitoringService.logPrePopulationFailure(
          { prisma: {} } as ServiceContext, // Minimal context for logging
          inviteId,
          {
            gymId,
            email,
            errorMessage: error.message,
            errorStack: error.stack,
            failedStep,
            duration,
          }
        );
      },
    };
  }

  /**
   * Track invite acceptance
   */
  public async trackInviteAcceptance(
    ctx: ServiceContext,
    inviteId: string,
    success: boolean,
    details: {
      gymId: string;
      email: string;
      userId?: string;
      createdAt: Date;
      errorMessage?: string;
      errorType?: 'EXPIRED' | 'EMAIL_MISMATCH' | 'CLERK_ID_CONFLICT' | 'OTHER';
    }
  ): Promise<void> {
    const acceptanceTime = Date.now() - details.createdAt.getTime();

    if (success && details.userId) {
      await inviteMonitoringService.logInviteAcceptanceSuccess(ctx, inviteId, {
        gymId: details.gymId,
        email: details.email,
        userId: details.userId,
        acceptanceTime,
      });
    } else if (!success && details.errorMessage && details.errorType) {
      await inviteMonitoringService.logInviteAcceptanceFailure(ctx, inviteId, {
        gymId: details.gymId,
        email: details.email,
        errorMessage: details.errorMessage,
        errorType: details.errorType,
      });
    }
  }

  /**
   * Track invite expiration
   */
  public async trackInviteExpiration(
    ctx: ServiceContext,
    inviteId: string,
    details: {
      gymId: string;
      email: string;
      createdAt: Date;
      hadPrePopulatedRecords: boolean;
    }
  ): Promise<void> {
    const timeToExpiration = Date.now() - details.createdAt.getTime();
    
    console.log(`[METRICS] Invite expired: ${inviteId} (${details.email}) after ${Math.round(timeToExpiration / (1000 * 60 * 60))} hours`, {
      inviteId,
      gymId: details.gymId,
      email: details.email,
      hadPrePopulatedRecords: details.hadPrePopulatedRecords,
      timeToExpiration: `${Math.round(timeToExpiration / (1000 * 60 * 60))} hours`,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Track cleanup operations
   */
  public async trackCleanupOperation(
    operation: 'EXPIRED_INVITES' | 'ORPHANED_RECORDS',
    success: boolean,
    details: {
      recordsProcessed: number;
      recordsCleaned: number;
      errors: string[];
      duration: number;
    }
  ): Promise<void> {
    console.log(`[METRICS] Cleanup operation ${operation} ${success ? 'completed' : 'failed'}:`, {
      operation,
      success,
      recordsProcessed: details.recordsProcessed,
      recordsCleaned: details.recordsCleaned,
      errorCount: details.errors.length,
      duration: `${details.duration}ms`,
      timestamp: new Date().toISOString(),
    });

    if (details.errors.length > 0) {
      console.error(`[METRICS] Cleanup errors for ${operation}:`, details.errors);
    }
  }

  /**
   * Track email sending
   */
  public async trackEmailSent(
    type: 'INVITE' | 'REMINDER' | 'EXPIRATION_NOTICE',
    success: boolean,
    details: {
      inviteId: string;
      email: string;
      gymId: string;
      errorMessage?: string;
    }
  ): Promise<void> {
    console.log(`[METRICS] Email ${type} ${success ? 'sent successfully' : 'failed'} for invite ${details.inviteId}:`, {
      type,
      success,
      inviteId: details.inviteId,
      email: details.email,
      gymId: details.gymId,
      errorMessage: details.errorMessage,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Track database transaction performance
   */
  public trackTransaction<T>(
    operationName: string,
    operation: () => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();
    
    return operation()
      .then((result) => {
        const duration = Date.now() - startTime;
        console.log(`[METRICS] Transaction ${operationName} completed in ${duration}ms`);
        return result;
      })
      .catch((error) => {
        const duration = Date.now() - startTime;
        console.error(`[METRICS] Transaction ${operationName} failed after ${duration}ms:`, error.message);
        throw error;
      });
  }

  /**
   * Generate daily metrics summary
   */
  public async generateDailySummary(ctx: ServiceContext, date: Date = new Date()): Promise<{
    date: string;
    invitesSent: number;
    invitesAccepted: number;
    invitesExpired: number;
    prePopulationSuccessRate: number;
    averageAcceptanceTime: number;
    topIssues: string[];
  }> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const metrics = await inviteMonitoringService.getInviteMetrics(ctx, undefined, {
      start: startOfDay,
      end: endOfDay,
    });

    const topIssues: string[] = [];
    
    if (metrics.acceptanceRate < 50) {
      topIssues.push(`Low acceptance rate: ${metrics.acceptanceRate.toFixed(1)}%`);
    }
    
    if (metrics.expirationRate > 30) {
      topIssues.push(`High expiration rate: ${metrics.expirationRate.toFixed(1)}%`);
    }
    
    if (metrics.prePopulationFailureRate > 5) {
      topIssues.push(`Pre-population failures: ${metrics.prePopulationFailureRate.toFixed(1)}%`);
    }

    if (metrics.averageAcceptanceTime > 72) {
      topIssues.push(`Slow acceptance: ${metrics.averageAcceptanceTime.toFixed(1)} hours average`);
    }

    const summary = {
      date: date.toISOString().split('T')[0] || "",
      invitesSent: metrics.totalInvitesSent,
      invitesAccepted: metrics.totalInvitesAccepted,
      invitesExpired: metrics.totalInvitesExpired,
      prePopulationSuccessRate: metrics.prePopulationSuccessRate,
      averageAcceptanceTime: metrics.averageAcceptanceTime,
      topIssues,
    };

    console.log(`[METRICS] Daily summary for ${summary.date}:`, summary);
    
    return summary;
  }
}

// Export singleton instance
export const metricsTracker = MetricsTracker.getInstance();