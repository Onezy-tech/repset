import { ServiceContext } from "@/server/types/serviceContext";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import {  InviteStatus, PaymentStatus, SubscriptionStatus  } from "@/lib/prisma/generated/client";

export interface InviteMetrics {
  totalInvitesSent: number;
  totalInvitesAccepted: number;
  totalInvitesExpired: number;
  totalInvitesPending: number;
  acceptanceRate: number;
  expirationRate: number;
  averageAcceptanceTime: number; // in hours
  prePopulationSuccessRate: number;
  prePopulationFailureRate: number;
  recentFailures: InviteFailure[];
}

export interface InviteFailure {
  inviteId: string;
  email: string;
  gymId: string;
  gymName: string;
  failureType: 'PRE_POPULATION' | 'ACCEPTANCE' | 'EXPIRATION' | 'CLEANUP';
  errorMessage: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface AlertThresholds {
  lowAcceptanceRate: number; // Alert if acceptance rate falls below this percentage
  highExpirationRate: number; // Alert if expiration rate exceeds this percentage
  maxFailuresPerHour: number; // Alert if failures exceed this count per hour
  maxPendingInvites: number; // Alert if pending invites exceed this count
  slowAcceptanceTime: number; // Alert if average acceptance time exceeds this (in hours)
}

export interface MonitoringAlert {
  id: string;
  type: 'LOW_ACCEPTANCE_RATE' | 'HIGH_EXPIRATION_RATE' | 'HIGH_FAILURE_RATE' | 'TOO_MANY_PENDING' | 'SLOW_ACCEPTANCE';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  message: string;
  details: Record<string, any>;
  timestamp: Date;
  gymId?: string;
  resolved: boolean;
}

/**
 * Comprehensive monitoring service for member invite system
 */
export class InviteMonitoringService {
  private static instance: InviteMonitoringService;
  private alerts: MonitoringAlert[] = [];
  private alertThresholds: AlertThresholds = {
    lowAcceptanceRate: 60, // Alert if acceptance rate < 60%
    highExpirationRate: 25, // Alert if expiration rate > 25%
    maxFailuresPerHour: 10, // Alert if > 10 failures per hour
    maxPendingInvites: 100, // Alert if > 100 pending invites
    slowAcceptanceTime: 168, // Alert if average acceptance time > 7 days (168 hours)
  };

  private constructor() {}

  public static getInstance(): InviteMonitoringService {
    if (!InviteMonitoringService.instance) {
      InviteMonitoringService.instance = new InviteMonitoringService();
    }
    return InviteMonitoringService.instance;
  }

  /**
   * Log successful pre-population transaction
   */
  public async logPrePopulationSuccess(
    ctx: ServiceContext,
    inviteId: string,
    details: {
      gymId: string;
      email: string;
      createdRecords: {
        userId?: string;
        memberProfileId?: string;
        subscriptionId?: string;
        paymentId?: string;
      };
      duration: number;
    }
  ): Promise<void> {
    try {
      console.log(`[INVITE-MONITOR] Pre-population SUCCESS for invite ${inviteId}:`, {
        inviteId,
        email: details.email,
        gymId: details.gymId,
        createdRecords: details.createdRecords,
        duration: details.duration,
        timestamp: new Date().toISOString(),
      });

      // Store success metrics in database or external monitoring system
      // This could be extended to send to services like DataDog, New Relic, etc.
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('[INVITE-MONITOR] Error logging pre-population success:', error);
    }
  }

  /**
   * Log failed pre-population transaction
   */
  public async logPrePopulationFailure(
    ctx: ServiceContext,
    inviteId: string,
    details: {
      gymId: string;
      email: string;
      errorMessage: string;
      errorStack?: string;
      failedStep?: string;
      duration: number;
    }
  ): Promise<void> {
    try {
      const failure: InviteFailure = {
        inviteId,
        email: details.email,
        gymId: details.gymId,
        gymName: 'Unknown', // Could be fetched if needed
        failureType: 'PRE_POPULATION',
        errorMessage: details.errorMessage,
        timestamp: new Date(),
        metadata: {
          failedStep: details.failedStep,
          duration: details.duration,
          errorStack: details.errorStack,
        },
      };

      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`[INVITE-MONITOR] Pre-population FAILURE for invite ${inviteId}:`, {
        ...failure,
        timestamp: failure.timestamp.toISOString(),
      });

      // Check if this triggers any alerts
      await this.checkFailureRateAlert(ctx, details.gymId);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('[INVITE-MONITOR] Error logging pre-population failure:', error);
    }
  }

  /**
   * Log successful invite acceptance
   */
  public async logInviteAcceptanceSuccess(
    ctx: ServiceContext,
    inviteId: string,
    details: {
      gymId: string;
      email: string;
      userId: string;
      acceptanceTime: number; // Time from creation to acceptance in milliseconds
    }
  ): Promise<void> {
    try {
      const acceptanceTimeHours = details.acceptanceTime / (1000 * 60 * 60);
      console.log(`[INVITE-MONITOR] Invite acceptance SUCCESS for invite ${inviteId}:`, {
        inviteId,
        email: details.email,
        gymId: details.gymId,
        userId: details.userId,
        acceptanceTime: `${acceptanceTimeHours.toFixed(2)} hours`,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('[INVITE-MONITOR] Error logging invite acceptance success:', error);
    }
  }

  /**
   * Log failed invite acceptance
   */
  public async logInviteAcceptanceFailure(
    ctx: ServiceContext,
    inviteId: string,
    details: {
      gymId: string;
      email: string;
      errorMessage: string;
      errorType: 'EXPIRED' | 'EMAIL_MISMATCH' | 'CLERK_ID_CONFLICT' | 'OTHER';
    }
  ): Promise<void> {
    try {
      const failure: InviteFailure = {
        inviteId,
        email: details.email,
        gymId: details.gymId,
        gymName: 'Unknown',
        failureType: 'ACCEPTANCE',
        errorMessage: details.errorMessage,
        timestamp: new Date(),
        metadata: {
          errorType: details.errorType,
        },
      };

      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`[INVITE-MONITOR] Invite acceptance FAILURE for invite ${inviteId}:`, {
        ...failure,
        timestamp: failure.timestamp.toISOString(),
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('[INVITE-MONITOR] Error logging invite acceptance failure:', error);
    }
  }

  /**
   * Get comprehensive invite metrics
   */
  public async getInviteMetrics(
    ctx: ServiceContext,
    gymId?: string,
    timeRange?: { start: Date; end: Date }
  ): Promise<InviteMetrics> {
    return withServiceErrorHandling(
      async () => {
        const now = new Date();
        const defaultStart = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000)); // Last 30 days
        const start = timeRange?.start || defaultStart;
        const end = timeRange?.end || now;

        const whereClause = {
          ...(gymId && { gymId }),
          createdAt: {
            gte: start,
            lte: end,
          },
        };

        // Get basic invite counts
        const [totalInvites, acceptedInvites, expiredInvites, pendingInvites] = await Promise.all([
          ctx.prisma.memberInvite.count({ where: whereClause }),
          ctx.prisma.memberInvite.count({ where: { ...whereClause, inviteStatus: InviteStatus.ACCEPTED } }),
          ctx.prisma.memberInvite.count({ where: { ...whereClause, inviteStatus: InviteStatus.EXPIRED } }),
          ctx.prisma.memberInvite.count({ where: { ...whereClause, inviteStatus: InviteStatus.PENDING } }),
        ]);

        // Calculate rates
        const acceptanceRate = totalInvites > 0 ? (acceptedInvites / totalInvites) * 100 : 0;
        const expirationRate = totalInvites > 0 ? (expiredInvites / totalInvites) * 100 : 0;

        // Calculate average acceptance time
        const acceptedInvitesWithTiming = await ctx.prisma.memberInvite.findMany({
          where: {
            ...whereClause,
            inviteStatus: InviteStatus.ACCEPTED,
          },
          select: {
            createdAt: true,
            updatedAt: true,
          },
        });

        const averageAcceptanceTime = acceptedInvitesWithTiming.length > 0
          ? acceptedInvitesWithTiming.reduce((sum, invite) => {
              return sum + (invite.updatedAt.getTime() - invite.createdAt.getTime());
            }, 0) / acceptedInvitesWithTiming.length / (1000 * 60 * 60) // Convert to hours
          : 0;

        // Calculate pre-population success/failure rates
        const prePopulatedInvites = await ctx.prisma.memberInvite.count({
          where: {
            ...whereClause,
            createdUserId: { not: null },
          },
        });

        const successfulPrePopulations = await ctx.prisma.memberInvite.count({
          where: {
            ...whereClause,
            createdUserId: { not: null },
            createdMemberProfileId: { not: null },
            createdSubscriptionId: { not: null },
            createdPaymentId: { not: null },
          },
        });

        const prePopulationSuccessRate = prePopulatedInvites > 0 
          ? (successfulPrePopulations / prePopulatedInvites) * 100 
          : 100;
        const prePopulationFailureRate = 100 - prePopulationSuccessRate;

        // Get recent failures (placeholder - would need to implement failure logging in DB)
        const recentFailures: InviteFailure[] = [];

        return {
          totalInvitesSent: totalInvites,
          totalInvitesAccepted: acceptedInvites,
          totalInvitesExpired: expiredInvites,
          totalInvitesPending: pendingInvites,
          acceptanceRate,
          expirationRate,
          averageAcceptanceTime,
          prePopulationSuccessRate,
          prePopulationFailureRate,
          recentFailures,
        };
      },
      {
        operationName: "getInviteMetrics",
        userId: ctx.user?.id || "system",
        requestId: ctx.requestId || "metrics-request",
      }
    );
  }

  /**
   * Check for alerts based on current metrics
   */
  public async checkAlerts(
    ctx: ServiceContext,
    gymId?: string
  ): Promise<MonitoringAlert[]> {
    try {
      const metrics = await this.getInviteMetrics(ctx, gymId);
      const newAlerts: MonitoringAlert[] = [];

      // Check acceptance rate
      if (metrics.acceptanceRate < this.alertThresholds.lowAcceptanceRate) {
        newAlerts.push({
          id: `low-acceptance-${gymId || 'global'}-${Date.now()}`,
          type: 'LOW_ACCEPTANCE_RATE',
          severity: metrics.acceptanceRate < 40 ? 'CRITICAL' : 'HIGH',
          message: `Low invite acceptance rate: ${metrics.acceptanceRate.toFixed(1)}%`,
          details: {
            acceptanceRate: metrics.acceptanceRate,
            threshold: this.alertThresholds.lowAcceptanceRate,
            totalInvites: metrics.totalInvitesSent,
            acceptedInvites: metrics.totalInvitesAccepted,
          },
          timestamp: new Date(),
          gymId,
          resolved: false,
        });
      }

      // Check expiration rate
      if (metrics.expirationRate > this.alertThresholds.highExpirationRate) {
        newAlerts.push({
          id: `high-expiration-${gymId || 'global'}-${Date.now()}`,
          type: 'HIGH_EXPIRATION_RATE',
          severity: metrics.expirationRate > 40 ? 'CRITICAL' : 'HIGH',
          message: `High invite expiration rate: ${metrics.expirationRate.toFixed(1)}%`,
          details: {
            expirationRate: metrics.expirationRate,
            threshold: this.alertThresholds.highExpirationRate,
            totalInvites: metrics.totalInvitesSent,
            expiredInvites: metrics.totalInvitesExpired,
          },
          timestamp: new Date(),
          gymId,
          resolved: false,
        });
      }

      // Check pending invites
      if (metrics.totalInvitesPending > this.alertThresholds.maxPendingInvites) {
        newAlerts.push({
          id: `too-many-pending-${gymId || 'global'}-${Date.now()}`,
          type: 'TOO_MANY_PENDING',
          severity: metrics.totalInvitesPending > 200 ? 'CRITICAL' : 'MEDIUM',
          message: `Too many pending invites: ${metrics.totalInvitesPending}`,
          details: {
            pendingInvites: metrics.totalInvitesPending,
            threshold: this.alertThresholds.maxPendingInvites,
          },
          timestamp: new Date(),
          gymId,
          resolved: false,
        });
      }

      // Check acceptance time
      if (metrics.averageAcceptanceTime > this.alertThresholds.slowAcceptanceTime) {
        newAlerts.push({
          id: `slow-acceptance-${gymId || 'global'}-${Date.now()}`,
          type: 'SLOW_ACCEPTANCE',
          severity: 'MEDIUM',
          message: `Slow invite acceptance: ${metrics.averageAcceptanceTime.toFixed(1)} hours average`,
          details: {
            averageAcceptanceTime: metrics.averageAcceptanceTime,
            threshold: this.alertThresholds.slowAcceptanceTime,
          },
          timestamp: new Date(),
          gymId,
          resolved: false,
        });
      }

      // Add new alerts to the list
      this.alerts.push(...newAlerts);

      // Log alerts
      for (const alert of newAlerts) {
        console.log(`[INVITE-MONITOR] New alert: ${alert.type}`, {
          id: alert.id,
          severity: alert.severity,
          message: alert.message,
          gymId: alert.gymId,
          timestamp: alert.timestamp.toISOString(),
        });
      }

      return newAlerts;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('[INVITE-MONITOR] Error checking alerts:', error);
      return [];
    }
  }

  /**
   * Check for failure rate alerts
   */
  private async checkFailureRateAlert(ctx: ServiceContext, gymId: string): Promise<void> {
    try {
      const oneHourAgo = new Date(Date.now() - (60 * 60 * 1000));
      
      // This would need to be implemented with proper failure logging in the database
      // For now, we'll just log that we should check failure rates
      console.log('[INVITE-MONITOR] Checking failure rate for gym:', {
        gymId,
        oneHourAgo: oneHourAgo.toISOString(),
        threshold: this.alertThresholds.maxFailuresPerHour,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('[INVITE-MONITOR] Error checking failure rate alert:', error);
    }
  }

  /**
   * Get current alerts
   */
  public getActiveAlerts(gymId?: string): MonitoringAlert[] {
    return this.alerts.filter(alert => 
      !alert.resolved && 
      (!gymId || alert.gymId === gymId)
    );
  }

  /**
   * Resolve an alert
   */
  public resolveAlert(alertId: string): boolean {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.resolved = true;
      return true;
    }
    return false;
  }

  /**
   * Update alert thresholds
   */
  public updateAlertThresholds(newThresholds: Partial<AlertThresholds>): void {
    this.alertThresholds = { ...this.alertThresholds, ...newThresholds };
  }

  /**
   * Get current alert thresholds
   */
  public getAlertThresholds(): AlertThresholds {
    return { ...this.alertThresholds };
  }
}

// Export singleton instance
export const inviteMonitoringService = InviteMonitoringService.getInstance();
