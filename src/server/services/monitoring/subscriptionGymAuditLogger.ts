/**
 * Subscription-Gym Operations Audit Logger
 * 
 * Comprehensive audit logging and monitoring service for subscription-gym operations.
 * Tracks gym creation with subscription context, plan limit checks, trial conversions,
 * payment processing, and provides metrics for dashboard monitoring.
 */

import {  GymStatus, PrismaClient, SubscriptionStatus, TrialStatus  } from "@/lib/prisma/generated/client";
import { logger } from "../../../lib/logger";
import { SecurityAuditor } from "../security/securityAuditor";
import { InfrastructureAlert, getInfrastructureMonitor } from "./infrastructureMonitor";

/**
 * Subscription-gym operation types for audit logging
 */
export type SubscriptionGymOperation =
    | 'GYM_CREATION_ATTEMPT'
    | 'GYM_CREATION_SUCCESS'
    | 'GYM_CREATION_FAILED'
    | 'PLAN_LIMIT_CHECK'
    | 'PLAN_LIMIT_EXCEEDED'
    | 'TRIAL_ACTIVATION'
    | 'TRIAL_CONVERSION'
    | 'TRIAL_EXPIRATION'
    | 'PAYMENT_PROCESSING'
    | 'PAYMENT_SUCCESS'
    | 'PAYMENT_FAILED'
    | 'SUBSCRIPTION_SYNC'
    | 'GYM_STATUS_UPDATE';

/**
 * Audit event context for subscription-gym operations
 */
export interface SubscriptionGymAuditContext {
    userId: string;
    adminProfileId?: string;
    gymId?: string;
    subscriptionId?: string;
    planId?: string;
    operation: SubscriptionGymOperation;
    result: 'SUCCESS' | 'FAILURE' | 'PENDING';
    details: {
        planName?: string;
        planType?: 'trial' | 'active';
        currentGymCount?: number;
        gymLimit?: number;
        gymStatus?: GymStatus;
        subscriptionStatus?: SubscriptionStatus;
        trialStatus?: TrialStatus;
        paymentAmount?: number;
        paymentMethod?: string;
        errorMessage?: string;
        duration?: number;
        metadata?: Record<string, any>;
    };
    ipAddress?: string;
    userAgent?: string;
    requestId?: string;
    timestamp: Date;
}

/**
 * Subscription-gym metrics for monitoring
 */
export interface SubscriptionGymMetrics {
    // Gym creation metrics
    totalGymCreationAttempts: number;
    successfulGymCreations: number;
    failedGymCreations: number;
    gymCreationSuccessRate: number;

    // Plan limit metrics
    planLimitChecks: number;
    planLimitExceeded: number;
    planLimitExceededRate: number;

    // Trial metrics
    trialActivations: number;
    trialConversions: number;
    trialExpirations: number;
    trialConversionRate: number;

    // Payment metrics
    paymentAttempts: number;
    successfulPayments: number;
    failedPayments: number;
    paymentSuccessRate: number;
    totalPaymentAmount: number;

    // Performance metrics
    averageGymCreationTime: number;
    averagePaymentProcessingTime: number;

    // Status distribution
    gymStatusDistribution: Record<GymStatus, number>;

    // Time-based metrics
    lastMetricsUpdate: Date;
    metricsResetDate: Date;
}

/**
 * Dashboard metrics for subscription-gym operations
 */
export interface SubscriptionGymDashboardMetrics {
    // Current status
    activeGyms: number;
    trialGyms: number;
    pendingGyms: number;
    suspendedGyms: number;

    // Recent activity (last 24 hours)
    recentGymCreations: number;
    recentTrialActivations: number;
    recentPayments: number;
    recentFailures: number;

    // Success rates
    gymRegistrationSuccessRate: number;
    trialConversionRate: number;
    paymentSuccessRate: number;

    // Plan distribution
    planDistribution: Array<{
        planName: string;
        gymCount: number;
        percentage: number;
    }>;

    // Alerts and issues
    activeAlerts: number;
    criticalIssues: number;

    // Performance indicators
    averageRegistrationTime: number;
    systemHealthScore: number;

    lastUpdated: Date;
}

/**
 * Subscription-Gym Audit Logger Service
 */
export class SubscriptionGymAuditLogger {
    private prisma: PrismaClient;
    private securityAuditor: SecurityAuditor;
    private infrastructureMonitor = getInfrastructureMonitor();
    private metrics: SubscriptionGymMetrics;
    private alerts: InfrastructureAlert[] = [];

    constructor(prisma: PrismaClient, securityAuditor?: SecurityAuditor) {
        this.prisma = prisma;
        this.securityAuditor = securityAuditor || new SecurityAuditor(prisma);
        this.metrics = this.initializeMetrics();
    }

    /**
     * Log gym creation attempt with subscription context
     */
    async logGymCreationAttempt(context: Omit<SubscriptionGymAuditContext, 'operation' | 'timestamp'>): Promise<void> {
        const auditContext: SubscriptionGymAuditContext = {
            ...context,
            operation: 'GYM_CREATION_ATTEMPT',
            timestamp: new Date()
        };

        await this.logAuditEvent(auditContext);
        this.updateMetrics('gymCreationAttempt', auditContext);

        logger.info('Gym creation attempt logged', {
            userId: context.userId,
            adminProfileId: context.adminProfileId,
            planName: context.details.planName,
            currentGymCount: context.details.currentGymCount,
            gymLimit: context.details.gymLimit
        });
    }

    /**
     * Log successful gym creation
     */
    async logGymCreationSuccess(context: Omit<SubscriptionGymAuditContext, 'operation' | 'timestamp'>): Promise<void> {
        const auditContext: SubscriptionGymAuditContext = {
            ...context,
            operation: 'GYM_CREATION_SUCCESS',
            result: 'SUCCESS',
            timestamp: new Date()
        };

        await this.logAuditEvent(auditContext);
        this.updateMetrics('gymCreationSuccess', auditContext);

        logger.info('Gym creation successful', {
            userId: context.userId,
            gymId: context.gymId,
            gymStatus: context.details.gymStatus,
            planType: context.details.planType,
            duration: context.details.duration
        });
    }

    /**
     * Log failed gym creation
     */
    async logGymCreationFailure(context: Omit<SubscriptionGymAuditContext, 'operation' | 'timestamp'>): Promise<void> {
        const auditContext: SubscriptionGymAuditContext = {
            ...context,
            operation: 'GYM_CREATION_FAILED',
            result: 'FAILURE',
            timestamp: new Date()
        };

        await this.logAuditEvent(auditContext);
        this.updateMetrics('gymCreationFailure', auditContext);

        // Create alert for gym creation failures
        this.createAlert({
            type: 'configuration_error',
            severity: 'medium',
            message: `Gym creation failed: ${context.details.errorMessage || 'Unknown error'}`,
            metadata: {
                alertCategory: 'gym_creation_failure',
                userId: context.userId,
                adminProfileId: context.adminProfileId,
                planName: context.details.planName,
                errorMessage: context.details.errorMessage
            }
        });

        logger.error('Gym creation failed', {
            userId: context.userId,
            adminProfileId: context.adminProfileId,
            errorMessage: context.details.errorMessage,
            planName: context.details.planName
        });
    }

    /**
     * Log plan limit check and enforcement
     */
    async logPlanLimitCheck(context: Omit<SubscriptionGymAuditContext, 'operation' | 'timestamp'>): Promise<void> {
        const operation = context.result === 'FAILURE' ? 'PLAN_LIMIT_EXCEEDED' : 'PLAN_LIMIT_CHECK';
        const auditContext: SubscriptionGymAuditContext = {
            ...context,
            operation,
            timestamp: new Date()
        };

        await this.logAuditEvent(auditContext);
        this.updateMetrics('planLimitCheck', auditContext);

        if (context.result === 'FAILURE') {
            // Create alert for plan limit exceeded
            this.createAlert({
                type: 'configuration_error',
                severity: 'low',
                message: `Plan limit exceeded for user ${context.userId}`,
                metadata: {
                    alertCategory: 'plan_limit_exceeded',
                    userId: context.userId,
                    currentGymCount: context.details.currentGymCount,
                    gymLimit: context.details.gymLimit,
                    planName: context.details.planName
                }
            });

            logger.warn('Plan limit exceeded', {
                userId: context.userId,
                currentGymCount: context.details.currentGymCount,
                gymLimit: context.details.gymLimit,
                planName: context.details.planName
            });
        } else {
            logger.info('Plan limit check passed', {
                userId: context.userId,
                currentGymCount: context.details.currentGymCount,
                gymLimit: context.details.gymLimit,
                planName: context.details.planName
            });
        }
    }

    /**
     * Log trial activation
     */
    async logTrialActivation(context: Omit<SubscriptionGymAuditContext, 'operation' | 'timestamp'>): Promise<void> {
        const auditContext: SubscriptionGymAuditContext = {
            ...context,
            operation: 'TRIAL_ACTIVATION',
            timestamp: new Date()
        };

        await this.logAuditEvent(auditContext);
        this.updateMetrics('trialActivation', auditContext);

        logger.info('Trial activated', {
            userId: context.userId,
            subscriptionId: context.subscriptionId,
            gymId: context.gymId,
            planName: context.details.planName
        });
    }

    /**
     * Log trial conversion to paid subscription
     */
    async logTrialConversion(context: Omit<SubscriptionGymAuditContext, 'operation' | 'timestamp'>): Promise<void> {
        const auditContext: SubscriptionGymAuditContext = {
            ...context,
            operation: 'TRIAL_CONVERSION',
            timestamp: new Date()
        };

        await this.logAuditEvent(auditContext);
        this.updateMetrics('trialConversion', auditContext);

        logger.info('Trial converted to paid subscription', {
            userId: context.userId,
            subscriptionId: context.subscriptionId,
            paymentAmount: context.details.paymentAmount,
            planName: context.details.planName
        });
    }

    /**
     * Log trial expiration
     */
    async logTrialExpiration(context: Omit<SubscriptionGymAuditContext, 'operation' | 'timestamp'>): Promise<void> {
        const auditContext: SubscriptionGymAuditContext = {
            ...context,
            operation: 'TRIAL_EXPIRATION',
            timestamp: new Date()
        };

        await this.logAuditEvent(auditContext);
        this.updateMetrics('trialExpiration', auditContext);

        // Create alert for trial expiration
        this.createAlert({
            type: 'configuration_error',
            severity: 'low',
            message: `Trial expired for user ${context.userId}`,
            metadata: {
                alertCategory: 'trial_expiration',
                userId: context.userId,
                subscriptionId: context.subscriptionId,
                planName: context.details.planName
            }
        });

        logger.info('Trial expired', {
            userId: context.userId,
            subscriptionId: context.subscriptionId,
            planName: context.details.planName
        });
    }

    /**
     * Log payment processing
     */
    async logPaymentProcessing(context: Omit<SubscriptionGymAuditContext, 'operation' | 'timestamp'>): Promise<void> {
        const operation = context.result === 'SUCCESS' ? 'PAYMENT_SUCCESS' : 'PAYMENT_FAILED';
        const auditContext: SubscriptionGymAuditContext = {
            ...context,
            operation,
            timestamp: new Date()
        };

        await this.logAuditEvent(auditContext);
        this.updateMetrics('paymentProcessing', auditContext);

        if (context.result === 'FAILURE') {
            // Create alert for payment failures
            this.createAlert({
                type: 'configuration_error',
                severity: 'high',
                message: `Payment processing failed: ${context.details.errorMessage || 'Unknown error'}`,
                metadata: {
                    alertCategory: 'payment_failure',
                    userId: context.userId,
                    subscriptionId: context.subscriptionId,
                    paymentAmount: context.details.paymentAmount,
                    paymentMethod: context.details.paymentMethod,
                    errorMessage: context.details.errorMessage
                }
            });

            logger.error('Payment processing failed', {
                userId: context.userId,
                subscriptionId: context.subscriptionId,
                paymentAmount: context.details.paymentAmount,
                errorMessage: context.details.errorMessage
            });
        } else {
            logger.info('Payment processed successfully', {
                userId: context.userId,
                subscriptionId: context.subscriptionId,
                paymentAmount: context.details.paymentAmount,
                paymentMethod: context.details.paymentMethod,
                duration: context.details.duration
            });
        }
    }

    /**
     * Log subscription synchronization
     */
    async logSubscriptionSync(context: Omit<SubscriptionGymAuditContext, 'operation' | 'timestamp'>): Promise<void> {
        const auditContext: SubscriptionGymAuditContext = {
            ...context,
            operation: 'SUBSCRIPTION_SYNC',
            timestamp: new Date()
        };

        await this.logAuditEvent(auditContext);

        logger.info('Subscription synchronized', {
            userId: context.userId,
            subscriptionId: context.subscriptionId,
            subscriptionStatus: context.details.subscriptionStatus,
            affectedGyms: context.details.metadata?.affectedGyms
        });
    }

    /**
     * Log gym status update
     */
    async logGymStatusUpdate(context: Omit<SubscriptionGymAuditContext, 'operation' | 'timestamp'>): Promise<void> {
        const auditContext: SubscriptionGymAuditContext = {
            ...context,
            operation: 'GYM_STATUS_UPDATE',
            timestamp: new Date()
        };

        await this.logAuditEvent(auditContext);

        logger.info('Gym status updated', {
            userId: context.userId,
            gymId: context.gymId,
            newStatus: context.details.gymStatus,
            previousStatus: context.details.metadata?.previousStatus,
            reason: context.details.metadata?.reason
        });
    }

    /**
     * Get current metrics
     */
    getMetrics(): SubscriptionGymMetrics {
        return { ...this.metrics };
    }

    /**
     * Get dashboard metrics
     */
    async getDashboardMetrics(): Promise<SubscriptionGymDashboardMetrics> {
        const now = new Date();
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        // Get current gym status counts
        const gymStatusCounts = await this.prisma.gym.groupBy({
            by: ['status'],
            _count: {
                status: true
            }
        });

        const statusDistribution = gymStatusCounts.reduce((acc, item) => {
            acc[item.status] = item._count.status;
            return acc;
        }, {} as Record<GymStatus, number>);

        // Get recent activity from audit logs
        const recentAuditLogs = await this.prisma.securityAuditLog.findMany({
            where: {
                timestamp: {
                    gte: yesterday
                },
                action: {
                    in: [
                        'GYM_CREATION_SUCCESS',
                        'TRIAL_ACTIVATION',
                        'PAYMENT_SUCCESS',
                        'GYM_CREATION_FAILED',
                        'PAYMENT_FAILED'
                    ]
                }
            }
        });

        const recentGymCreations = recentAuditLogs.filter(log => log.action === 'GYM_CREATION_SUCCESS').length;
        const recentTrialActivations = recentAuditLogs.filter(log => log.action === 'TRIAL_ACTIVATION').length;
        const recentPayments = recentAuditLogs.filter(log => log.action === 'PAYMENT_SUCCESS').length;
        const recentFailures = recentAuditLogs.filter(log =>
            log.action === 'GYM_CREATION_FAILED' || log.action === 'PAYMENT_FAILED'
        ).length;

        // Get plan distribution
        const planDistribution = await this.getPlanDistribution();

        // Calculate success rates
        const gymRegistrationSuccessRate = this.metrics.totalGymCreationAttempts > 0
            ? this.metrics.gymCreationSuccessRate
            : 0;

        const trialConversionRate = this.metrics.trialActivations > 0
            ? this.metrics.trialConversionRate
            : 0;

        const paymentSuccessRate = this.metrics.paymentAttempts > 0
            ? this.metrics.paymentSuccessRate
            : 0;

        // Get infrastructure health score
        const healthMetrics = this.infrastructureMonitor.getHealthMetrics();

        return {
            activeGyms: statusDistribution[GymStatus.ACTIVE] || 0,
            trialGyms: statusDistribution[GymStatus.ON_TRIAL] || 0,
            pendingGyms: statusDistribution[GymStatus.PENDING] || 0,
            suspendedGyms: statusDistribution[GymStatus.SUSPENDED] || 0,

            recentGymCreations,
            recentTrialActivations,
            recentPayments,
            recentFailures,

            gymRegistrationSuccessRate,
            trialConversionRate,
            paymentSuccessRate,

            planDistribution,

            activeAlerts: this.getActiveAlerts().length,
            criticalIssues: this.getActiveAlerts().filter(alert => alert.severity === 'critical').length,

            averageRegistrationTime: this.metrics.averageGymCreationTime,
            systemHealthScore: healthMetrics.healthScore,

            lastUpdated: now
        };
    }

    /**
     * Get audit logs with filtering
     */
    async getAuditLogs(filters: {
        userId?: string;
        adminProfileId?: string;
        gymId?: string;
        subscriptionId?: string;
        operation?: SubscriptionGymOperation;
        result?: 'SUCCESS' | 'FAILURE' | 'PENDING';
        startDate?: Date;
        endDate?: Date;
        limit?: number;
        offset?: number;
    }): Promise<SubscriptionGymAuditContext[]> {
        const whereClause: any = {};

        if (filters.userId) whereClause.userId = filters.userId;
        if (filters.gymId) whereClause.gymId = filters.gymId;
        if (filters.operation) whereClause.action = filters.operation;
        if (filters.result) whereClause.result = filters.result;

        if (filters.startDate || filters.endDate) {
            whereClause.timestamp = {};
            if (filters.startDate) whereClause.timestamp.gte = filters.startDate;
            if (filters.endDate) whereClause.timestamp.lte = filters.endDate;
        }

        const auditLogs = await this.prisma.securityAuditLog.findMany({
            where: whereClause,
            orderBy: { timestamp: 'desc' },
            take: filters.limit || 100,
            skip: filters.offset || 0
        });

        return auditLogs.map(log => this.mapAuditLogToContext(log));
    }

    /**
     * Reset metrics (useful for testing or periodic resets)
     */
    resetMetrics(): void {
        this.metrics = this.initializeMetrics();
        logger.info('Subscription-gym audit metrics reset');
    }

    /**
     * Get active alerts
     */
    getActiveAlerts(): InfrastructureAlert[] {
        return this.alerts.filter(alert => !alert.resolved);
    }

    /**
     * Private method to log audit event to security auditor
     */
    private async logAuditEvent(context: SubscriptionGymAuditContext): Promise<void> {
        try {
            // Map subscription gym result to security audit result
            const mapResultToSecurityResult = (result: 'SUCCESS' | 'FAILURE' | 'PENDING'): 'ALLOWED' | 'DENIED' => {
                switch (result) {
                    case 'SUCCESS':
                        return 'ALLOWED';
                    case 'FAILURE':
                    case 'PENDING':
                        return 'DENIED';
                    default:
                        return 'DENIED';
                }
            };

            const securityEvent = {
                id: `sub_gym_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
                userId: context.userId,
                action: context.operation,
                resource: 'subscription_gym_operation',
                resourceId: context.gymId || context.subscriptionId || 'unknown',
                gymId: context.gymId,
                result: mapResultToSecurityResult(context.result),
                reason: this.createAuditReason(context),
                ipAddress: context.ipAddress || 'unknown',
                userAgent: context.userAgent || 'unknown',
                requestId: context.requestId,
                timestamp: context.timestamp,
                severity: this.determineSeverity(context),
                metadata: {
                    originalResult: context.result, // Preserve original result for reference
                    operation: context.operation,
                    planName: context.details.planName,
                    planType: context.details.planType
                }
            };

            if (context.result === 'SUCCESS') {
                await this.securityAuditor.logAccess(securityEvent);
            } else {
                await this.securityAuditor.logSecurityViolation(securityEvent);
            }
        } catch (error) {
            logger.error('Failed to log audit event', {
                error: error instanceof Error ? error.message : 'Unknown error',
                context: {
                    operation: context.operation,
                    userId: context.userId,
                    result: context.result
                }
            });
        }
    }

    /**
     * Update internal metrics based on audit context
     */
    private updateMetrics(metricType: string, context: SubscriptionGymAuditContext): void {
        this.metrics.lastMetricsUpdate = new Date();

        switch (metricType) {
            case 'gymCreationAttempt':
                this.metrics.totalGymCreationAttempts++;
                break;

            case 'gymCreationSuccess':
                this.metrics.successfulGymCreations++;
                if (context.details.duration) {
                    this.updateAverageTime('gymCreation', context.details.duration);
                }
                if (context.details.gymStatus) {
                    this.metrics.gymStatusDistribution[context.details.gymStatus] =
                        (this.metrics.gymStatusDistribution[context.details.gymStatus] || 0) + 1;
                }
                break;

            case 'gymCreationFailure':
                this.metrics.failedGymCreations++;
                break;

            case 'planLimitCheck':
                this.metrics.planLimitChecks++;
                if (context.result === 'FAILURE') {
                    this.metrics.planLimitExceeded++;
                }
                break;

            case 'trialActivation':
                this.metrics.trialActivations++;
                break;

            case 'trialConversion':
                this.metrics.trialConversions++;
                break;

            case 'trialExpiration':
                this.metrics.trialExpirations++;
                break;

            case 'paymentProcessing':
                this.metrics.paymentAttempts++;
                if (context.result === 'SUCCESS') {
                    this.metrics.successfulPayments++;
                    if (context.details.paymentAmount) {
                        this.metrics.totalPaymentAmount += context.details.paymentAmount;
                    }
                    if (context.details.duration) {
                        this.updateAverageTime('payment', context.details.duration);
                    }
                } else {
                    this.metrics.failedPayments++;
                }
                break;
        }

        // Recalculate success rates
        this.recalculateSuccessRates();
    }

    /**
     * Recalculate success rates
     */
    private recalculateSuccessRates(): void {
        this.metrics.gymCreationSuccessRate = this.metrics.totalGymCreationAttempts > 0
            ? this.metrics.successfulGymCreations / this.metrics.totalGymCreationAttempts
            : 0;

        this.metrics.planLimitExceededRate = this.metrics.planLimitChecks > 0
            ? this.metrics.planLimitExceeded / this.metrics.planLimitChecks
            : 0;

        this.metrics.trialConversionRate = this.metrics.trialActivations > 0
            ? this.metrics.trialConversions / this.metrics.trialActivations
            : 0;

        this.metrics.paymentSuccessRate = this.metrics.paymentAttempts > 0
            ? this.metrics.successfulPayments / this.metrics.paymentAttempts
            : 0;
    }

    /**
     * Update average time metrics
     */
    private updateAverageTime(type: 'gymCreation' | 'payment', duration: number): void {
        if (type === 'gymCreation') {
            const currentAvg = this.metrics.averageGymCreationTime;
            const count = this.metrics.successfulGymCreations;
            this.metrics.averageGymCreationTime = ((currentAvg * (count - 1)) + duration) / count;
        } else if (type === 'payment') {
            const currentAvg = this.metrics.averagePaymentProcessingTime;
            const count = this.metrics.successfulPayments;
            this.metrics.averagePaymentProcessingTime = ((currentAvg * (count - 1)) + duration) / count;
        }
    }

    /**
     * Create audit reason string
     */
    private createAuditReason(context: SubscriptionGymAuditContext): string {
        const parts = [`${context.operation} for user ${context.userId}`];

        if (context.details.planName) {
            parts.push(`(plan: ${context.details.planName})`);
        }

        if (context.details.errorMessage && context.result === 'FAILURE') {
            parts.push(`- Error: ${context.details.errorMessage}`);
        }

        if (context.details.currentGymCount !== undefined && context.details.gymLimit !== undefined) {
            parts.push(`- Gyms: ${context.details.currentGymCount}/${context.details.gymLimit}`);
        }

        return parts.join(' ');
    }

    /**
     * Determine severity level for audit event
     */
    private determineSeverity(context: SubscriptionGymAuditContext): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
        if (context.result === 'FAILURE') {
            switch (context.operation) {
                case 'PAYMENT_FAILED':
                    return 'HIGH';
                case 'GYM_CREATION_FAILED':
                    return 'MEDIUM';
                case 'PLAN_LIMIT_EXCEEDED':
                    return 'LOW';
                default:
                    return 'MEDIUM';
            }
        }

        switch (context.operation) {
            case 'PAYMENT_SUCCESS':
            case 'TRIAL_CONVERSION':
                return 'LOW';
            default:
                return 'LOW';
        }
    }

    /**
     * Initialize metrics structure
     */
    private initializeMetrics(): SubscriptionGymMetrics {
        return {
            totalGymCreationAttempts: 0,
            successfulGymCreations: 0,
            failedGymCreations: 0,
            gymCreationSuccessRate: 0,

            planLimitChecks: 0,
            planLimitExceeded: 0,
            planLimitExceededRate: 0,

            trialActivations: 0,
            trialConversions: 0,
            trialExpirations: 0,
            trialConversionRate: 0,

            paymentAttempts: 0,
            successfulPayments: 0,
            failedPayments: 0,
            paymentSuccessRate: 0,
            totalPaymentAmount: 0,

            averageGymCreationTime: 0,
            averagePaymentProcessingTime: 0,

            gymStatusDistribution: {
                [GymStatus.PENDING]: 0,
                [GymStatus.ON_TRIAL]: 0,
                [GymStatus.ACTIVE]: 0,
                [GymStatus.SUSPENDED]: 0,
                [GymStatus.EXPIRED]: 0,
                [GymStatus.CLOSED]: 0
            },

            lastMetricsUpdate: new Date(),
            metricsResetDate: new Date()
        };
    }

    /**
     * Get plan distribution for dashboard
     */
    private async getPlanDistribution(): Promise<Array<{
        planName: string;
        gymCount: number;
        percentage: number;
    }>> {
        const planCounts = await this.prisma.gym.groupBy({
            by: ['creatorId'],
            _count: {
                id: true
            },
            where: {
                status: {
                    in: [GymStatus.ACTIVE, GymStatus.ON_TRIAL]
                }
            }
        });

        // Get subscription details for each admin profile
        const adminProfiles = await this.prisma.adminProfile.findMany({
            where: {
                id: {
                    in: planCounts.map(pc => pc.creatorId)
                }
            },
            include: {
                platformSubscription: {
                    include: {
                        plan: true
                    }
                }
            }
        });

        const planDistribution = new Map<string, number>();
        let totalGyms = 0;

        for (const profile of adminProfiles) {
            const gymCount = planCounts.find(pc => pc.creatorId === profile.id)?._count.id || 0;
            const planName = profile.platformSubscription?.plan?.name || 'No Plan';

            planDistribution.set(planName, (planDistribution.get(planName) || 0) + gymCount);
            totalGyms += gymCount;
        }

        return Array.from(planDistribution.entries()).map(([planName, gymCount]) => ({
            planName,
            gymCount,
            percentage: totalGyms > 0 ? (gymCount / totalGyms) * 100 : 0
        }));
    }

    /**
     * Create infrastructure alert
     */
    private createAlert(alertData: Omit<InfrastructureAlert, 'id' | 'timestamp' | 'resolved'>): void {
        const alert: InfrastructureAlert = {
            id: `sub_gym_alert_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
            timestamp: new Date(),
            resolved: false,
            ...alertData
        };

        this.alerts.push(alert);

        // Keep only last 50 alerts to prevent memory issues
        if (this.alerts.length > 50) {
            this.alerts = this.alerts.slice(-50);
        }
    }

    /**
     * Map database audit log to context
     */
    private mapAuditLogToContext(log: any): SubscriptionGymAuditContext {
        return {
            userId: log.userId,
            gymId: log.gymId,
            operation: log.action as SubscriptionGymOperation,
            result: log.result,
            details: {
                errorMessage: log.reason?.includes('Error:') ?
                    log.reason.split('Error:')[1]?.trim() : undefined,
                metadata: log.metadata
            },
            ipAddress: log.ipAddress,
            userAgent: log.userAgent,
            requestId: log.requestId,
            timestamp: log.timestamp
        };
    }
}

/**
 * Factory function to create subscription-gym audit logger
 */
export function createSubscriptionGymAuditLogger(
    prisma: PrismaClient,
    securityAuditor?: SecurityAuditor
): SubscriptionGymAuditLogger {
    return new SubscriptionGymAuditLogger(prisma, securityAuditor);
}

// Singleton instance
let subscriptionGymAuditLoggerInstance: SubscriptionGymAuditLogger | null = null;

/**
 * Get singleton instance of subscription-gym audit logger
 */
export function getSubscriptionGymAuditLogger(
    prisma?: PrismaClient,
    securityAuditor?: SecurityAuditor
): SubscriptionGymAuditLogger {
    if (!subscriptionGymAuditLoggerInstance && prisma) {
        subscriptionGymAuditLoggerInstance = new SubscriptionGymAuditLogger(prisma, securityAuditor);
    }

    if (!subscriptionGymAuditLoggerInstance) {
        throw new Error('SubscriptionGymAuditLogger not initialized. Call with prisma parameter first.');
    }

    return subscriptionGymAuditLoggerInstance;
}

/**
 * Create a new instance of subscription-gym audit logger (non-singleton)
 * Use this when you need to use a specific Prisma client (e.g., transaction client)
 */
export function createTransactionAuditLogger(
    prisma: PrismaClient,
    securityAuditor?: SecurityAuditor
): SubscriptionGymAuditLogger {
    return new SubscriptionGymAuditLogger(prisma, securityAuditor);
}
