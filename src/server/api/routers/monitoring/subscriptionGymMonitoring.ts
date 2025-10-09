/**
 * Subscription-Gym Monitoring tRPC Router
 * 
 * Provides API endpoints for subscription-gym audit logging and monitoring.
 * Includes dashboard metrics, audit logs, and alert management.
 */

import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getSubscriptionGymAuditLogger } from "../../../services/monitoring/subscriptionGymAuditLogger";
import { router, superAdminProcedure } from "../../trpc";

/**
 * Input schema for audit log filtering
 */
const auditLogFiltersSchema = z.object({
    userId: z.string().optional(),
    adminProfileId: z.string().optional(),
    gymId: z.string().optional(),
    subscriptionId: z.string().optional(),
    operation: z.enum([
        'GYM_CREATION_ATTEMPT',
        'GYM_CREATION_SUCCESS',
        'GYM_CREATION_FAILED',
        'PLAN_LIMIT_CHECK',
        'PLAN_LIMIT_EXCEEDED',
        'TRIAL_ACTIVATION',
        'TRIAL_CONVERSION',
        'TRIAL_EXPIRATION',
        'PAYMENT_PROCESSING',
        'PAYMENT_SUCCESS',
        'PAYMENT_FAILED',
        'SUBSCRIPTION_SYNC',
        'GYM_STATUS_UPDATE'
    ]).optional(),
    result: z.enum(['SUCCESS', 'FAILURE', 'PENDING']).optional(),
    startDate: z.date().optional(),
    endDate: z.date().optional(),
    limit: z.number().min(1).max(1000).default(100),
    offset: z.number().min(0).default(0)
});

/**
 * Input schema for metrics time range
 */
const metricsTimeRangeSchema = z.object({
    startDate: z.date().optional(),
    endDate: z.date().optional(),
    granularity: z.enum(['hour', 'day', 'week', 'month']).default('day')
});

export const subscriptionGymMonitoringRouter = router({
    /**
     * Get dashboard metrics for subscription-gym operations
     */
    getDashboardMetrics: superAdminProcedure.query(async ({ ctx }: { ctx: any }) => {
        try {
            const auditLogger = getSubscriptionGymAuditLogger(ctx.prisma);
            const dashboardMetrics = await auditLogger.getDashboardMetrics();

            return {
                success: true,
                data: dashboardMetrics
            };
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get dashboard metrics:', error);
            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to retrieve dashboard metrics'
            });
        }
    }),

    /**
     * Get current audit metrics
     */
    getMetrics: superAdminProcedure.query(async ({ ctx }: { ctx: any }) => {
        try {
            const auditLogger = getSubscriptionGymAuditLogger(ctx.prisma);
            const metrics = auditLogger.getMetrics();

            return {
                success: true,
                data: metrics
            };
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get audit metrics:', error);
            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to retrieve audit metrics'
            });
        }
    }),

    /**
     * Get audit logs with filtering options
     */
    getAuditLogs: superAdminProcedure
        .input(auditLogFiltersSchema)
        .query(async ({ ctx, input }: { ctx: any; input: any }) => {
            try {
                const auditLogger = getSubscriptionGymAuditLogger(ctx.prisma);
                const auditLogs = await auditLogger.getAuditLogs(input);

                return {
                    success: true,
                    data: auditLogs,
                    pagination: {
                        limit: input.limit,
                        offset: input.offset,
                        total: auditLogs.length
                    }
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get audit logs:', error);
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to retrieve audit logs'
                });
            }
        }),

    /**
     * Get active alerts for subscription-gym operations
     */
    getActiveAlerts: superAdminProcedure.query(async ({ ctx }: { ctx: any }) => {
        try {
            const auditLogger = getSubscriptionGymAuditLogger(ctx.prisma);
            const activeAlerts = auditLogger.getActiveAlerts();

            return {
                success: true,
                data: activeAlerts
            };
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get active alerts:', error);
            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to retrieve active alerts'
            });
        }
    }),

    /**
     * Get gym registration success rates by plan type
     */
    getSuccessRatesByPlan: superAdminProcedure
        .input(metricsTimeRangeSchema)
        .query(async ({ ctx, input }: { ctx: any; input: any }) => {
            try {
                const { startDate, endDate } = input;

                // Get gym creation attempts and successes grouped by plan
                const gymCreationStats = await ctx.prisma.securityAuditLog.groupBy({
                    by: ['metadata'],
                    where: {
                        action: {
                            in: ['GYM_CREATION_ATTEMPT', 'GYM_CREATION_SUCCESS']
                        },
                        timestamp: {
                            ...(startDate && { gte: startDate }),
                            ...(endDate && { lte: endDate })
                        }
                    },
                    _count: {
                        id: true
                    }
                });

                // Process the results to calculate success rates by plan
                const planStats = new Map<string, { attempts: number; successes: number }>();

                for (const stat of gymCreationStats) {
                    const metadata = stat.metadata as any;
                    const planName = metadata?.planName || 'Unknown';

                    if (!planStats.has(planName)) {
                        planStats.set(planName, { attempts: 0, successes: 0 });
                    }

                    const planStat = planStats.get(planName)!;

                    // Count attempts and successes based on action
                    const action = metadata?.action;
                    if (action === 'GYM_CREATION_ATTEMPT') {
                        planStat.attempts += stat._count.id;
                    } else if (action === 'GYM_CREATION_SUCCESS') {
                        planStat.successes += stat._count.id;
                    }
                }

                // Calculate success rates
                const successRates = Array.from(planStats.entries()).map(([planName, stats]) => ({
                    planName,
                    attempts: stats.attempts,
                    successes: stats.successes,
                    successRate: stats.attempts > 0 ? (stats.successes / stats.attempts) * 100 : 0
                }));

                return {
                    success: true,
                    data: successRates
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get success rates by plan:', error);
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to retrieve success rates by plan'
                });
            }
        }),

    /**
     * Get trial conversion metrics
     */
    getTrialConversionMetrics: superAdminProcedure
        .input(metricsTimeRangeSchema)
        .query(async ({ ctx, input }: { ctx: any; input: any }) => {
            try {
                const { startDate, endDate } = input;

                // Get trial activations and conversions
                const trialStats = await ctx.prisma.securityAuditLog.findMany({
                    where: {
                        action: {
                            in: ['TRIAL_ACTIVATION', 'TRIAL_CONVERSION', 'TRIAL_EXPIRATION']
                        },
                        timestamp: {
                            ...(startDate && { gte: startDate }),
                            ...(endDate && { lte: endDate })
                        }
                    },
                    select: {
                        action: true,
                        timestamp: true,
                        metadata: true
                    },
                    orderBy: {
                        timestamp: 'asc'
                    }
                });

                // Process trial metrics
                let trialActivations = 0;
                let trialConversions = 0;
                let trialExpirations = 0;
                const conversionsByPlan = new Map<string, { activations: number; conversions: number }>();

                for (const stat of trialStats) {
                    const metadata = stat.metadata as any;
                    const planName = metadata?.planName || 'Unknown';

                    switch (stat.action) {
                        case 'TRIAL_ACTIVATION':
                            trialActivations++;
                            if (!conversionsByPlan.has(planName)) {
                                conversionsByPlan.set(planName, { activations: 0, conversions: 0 });
                            }
                            conversionsByPlan.get(planName)!.activations++;
                            break;

                        case 'TRIAL_CONVERSION':
                            trialConversions++;
                            if (!conversionsByPlan.has(planName)) {
                                conversionsByPlan.set(planName, { activations: 0, conversions: 0 });
                            }
                            conversionsByPlan.get(planName)!.conversions++;
                            break;

                        case 'TRIAL_EXPIRATION':
                            trialExpirations++;
                            break;
                    }
                }

                const overallConversionRate = trialActivations > 0 ? (trialConversions / trialActivations) * 100 : 0;

                const conversionRatesByPlan = Array.from(conversionsByPlan.entries()).map(([planName, stats]) => ({
                    planName,
                    activations: stats.activations,
                    conversions: stats.conversions,
                    conversionRate: stats.activations > 0 ? (stats.conversions / stats.activations) * 100 : 0
                }));

                return {
                    success: true,
                    data: {
                        overall: {
                            trialActivations,
                            trialConversions,
                            trialExpirations,
                            conversionRate: overallConversionRate
                        },
                        byPlan: conversionRatesByPlan
                    }
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get trial conversion metrics:', error);
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to retrieve trial conversion metrics'
                });
            }
        }),

    /**
     * Get payment processing metrics
     */
    getPaymentMetrics: superAdminProcedure
        .input(metricsTimeRangeSchema)
        .query(async ({ ctx, input }: { ctx: any; input: any }) => {
            try {
                const { startDate, endDate } = input;

                // Get payment processing events
                const paymentStats = await ctx.prisma.securityAuditLog.findMany({
                    where: {
                        action: {
                            in: ['PAYMENT_SUCCESS', 'PAYMENT_FAILED']
                        },
                        timestamp: {
                            ...(startDate && { gte: startDate }),
                            ...(endDate && { lte: endDate })
                        }
                    },
                    select: {
                        action: true,
                        timestamp: true,
                        metadata: true,
                        reason: true
                    },
                    orderBy: {
                        timestamp: 'asc'
                    }
                });

                let successfulPayments = 0;
                let failedPayments = 0;
                let totalPaymentAmount = 0;
                const failureReasons = new Map<string, number>();
                const paymentsByMethod = new Map<string, { successes: number; failures: number }>();

                for (const stat of paymentStats) {
                    const metadata = stat.metadata as any;
                    const paymentAmount = metadata?.paymentAmount || 0;
                    const paymentMethod = metadata?.paymentMethod || 'Unknown';

                    if (!paymentsByMethod.has(paymentMethod)) {
                        paymentsByMethod.set(paymentMethod, { successes: 0, failures: 0 });
                    }

                    if (stat.action === 'PAYMENT_SUCCESS') {
                        successfulPayments++;
                        totalPaymentAmount += paymentAmount;
                        paymentsByMethod.get(paymentMethod)!.successes++;
                    } else if (stat.action === 'PAYMENT_FAILED') {
                        failedPayments++;
                        paymentsByMethod.get(paymentMethod)!.failures++;

                        // Track failure reasons
                        const reason = stat.reason || 'Unknown error';
                        failureReasons.set(reason, (failureReasons.get(reason) || 0) + 1);
                    }
                }

                const totalPayments = successfulPayments + failedPayments;
                const successRate = totalPayments > 0 ? (successfulPayments / totalPayments) * 100 : 0;

                const paymentMethodStats = Array.from(paymentsByMethod.entries()).map(([method, stats]) => ({
                    method,
                    successes: stats.successes,
                    failures: stats.failures,
                    total: stats.successes + stats.failures,
                    successRate: (stats.successes + stats.failures) > 0 ?
                        (stats.successes / (stats.successes + stats.failures)) * 100 : 0
                }));

                const topFailureReasons = Array.from(failureReasons.entries())
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 10)
                    .map(([reason, count]) => ({ reason, count }));

                return {
                    success: true,
                    data: {
                        overall: {
                            successfulPayments,
                            failedPayments,
                            totalPayments,
                            successRate,
                            totalPaymentAmount
                        },
                        byMethod: paymentMethodStats,
                        failureReasons: topFailureReasons
                    }
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get payment metrics:', error);
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to retrieve payment metrics'
                });
            }
        }),

    /**
     * Reset audit metrics (for testing/maintenance)
     */
    resetMetrics: superAdminProcedure.mutation(async ({ ctx }: { ctx: any }) => {
        try {
            const auditLogger = getSubscriptionGymAuditLogger(ctx.prisma);
            auditLogger.resetMetrics();

            return {
                success: true,
                message: 'Audit metrics reset successfully'
            };
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to reset metrics:', error);
            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to reset audit metrics'
            });
        }
    }),

    /**
     * Get system health status related to subscription-gym operations
     */
    getSystemHealth: superAdminProcedure.query(async ({ ctx }: { ctx: any }) => {
        try {
            const auditLogger = getSubscriptionGymAuditLogger(ctx.prisma);
            const metrics = auditLogger.getMetrics();
            const activeAlerts = auditLogger.getActiveAlerts();

            // Calculate health score based on success rates and active alerts
            let healthScore = 100;

            // Deduct points for low success rates
            if (metrics.gymCreationSuccessRate < 0.9) {
                healthScore -= (0.9 - metrics.gymCreationSuccessRate) * 50;
            }

            if (metrics.paymentSuccessRate < 0.95) {
                healthScore -= (0.95 - metrics.paymentSuccessRate) * 30;
            }

            // Deduct points for active alerts
            const criticalAlerts = activeAlerts.filter(alert => alert.severity === 'critical');
            const highAlerts = activeAlerts.filter(alert => alert.severity === 'high');

            healthScore -= criticalAlerts.length * 20;
            healthScore -= highAlerts.length * 10;
            healthScore -= activeAlerts.length * 2;

            healthScore = Math.max(0, Math.min(100, healthScore));

            let status: 'healthy' | 'degraded' | 'unhealthy';
            if (healthScore >= 90) {
                status = 'healthy';
            } else if (healthScore >= 70) {
                status = 'degraded';
            } else {
                status = 'unhealthy';
            }

            return {
                success: true,
                data: {
                    status,
                    healthScore,
                    metrics: {
                        gymCreationSuccessRate: metrics.gymCreationSuccessRate,
                        paymentSuccessRate: metrics.paymentSuccessRate,
                        trialConversionRate: metrics.trialConversionRate
                    },
                    alerts: {
                        total: activeAlerts.length,
                        critical: criticalAlerts.length,
                        high: highAlerts.length,
                        medium: activeAlerts.filter(alert => alert.severity === 'medium').length,
                        low: activeAlerts.filter(alert => alert.severity === 'low').length
                    },
                    lastUpdated: new Date()
                }
            };
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get system health:', error);
            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to retrieve system health status'
            });
        }
    })
});