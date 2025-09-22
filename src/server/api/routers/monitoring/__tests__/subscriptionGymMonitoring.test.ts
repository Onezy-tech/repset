/**
 * Subscription-Gym Monitoring Router Tests
 * 
 * Tests for the subscription-gym monitoring tRPC router endpoints,
 * including dashboard metrics, audit logs, and system health monitoring.
 */

import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SubscriptionGymDashboardMetrics, SubscriptionGymMetrics } from '../../../../services/monitoring/subscriptionGymAuditLogger';
import { subscriptionGymMonitoringRouter } from '../subscriptionGymMonitoring';

// Mock the audit logger
vi.mock('../../../../services/monitoring/subscriptionGymAuditLogger', () => ({
    getSubscriptionGymAuditLogger: vi.fn(() => mockAuditLogger)
}));

// Mock audit logger instance
const mockAuditLogger = {
    getDashboardMetrics: vi.fn(),
    getMetrics: vi.fn(),
    getAuditLogs: vi.fn(),
    getActiveAlerts: vi.fn(),
    resetMetrics: vi.fn()
};

// Mock Prisma client
const createMockPrisma = () => ({
    securityAuditLog: {
        groupBy: vi.fn(),
        findMany: vi.fn()
    }
});

// Mock context
const createMockContext = (isSuperAdmin = true) => ({
    prisma: createMockPrisma(),
    user: {
        id: 'user-123',
        platformRoles: isSuperAdmin ? 'SUPERADMIN' : 'ADMIN'
    },
    auth: {
        userId: 'clerk-123'
    }
});

describe('SubscriptionGymMonitoringRouter', () => {
    let mockPrisma: any;
    let mockContext: any;

    beforeEach(() => {
        mockPrisma = createMockPrisma();
        mockContext = createMockContext(true);
        vi.clearAllMocks();
    });

    describe('getDashboardMetrics', () => {
        it('should return dashboard metrics for super admin', async () => {
            const mockDashboardMetrics: SubscriptionGymDashboardMetrics = {
                activeGyms: 10,
                trialGyms: 5,
                pendingGyms: 3,
                suspendedGyms: 1,
                recentGymCreations: 2,
                recentTrialActivations: 1,
                recentPayments: 3,
                recentFailures: 0,
                gymRegistrationSuccessRate: 95.5,
                trialConversionRate: 80.0,
                paymentSuccessRate: 98.2,
                planDistribution: [
                    { planName: 'Basic Plan', gymCount: 8, percentage: 53.3 },
                    { planName: 'Pro Plan', gymCount: 7, percentage: 46.7 }
                ],
                activeAlerts: 1,
                criticalIssues: 0,
                averageRegistrationTime: 2500,
                systemHealthScore: 92,
                lastUpdated: new Date()
            };

            mockAuditLogger.getDashboardMetrics.mockResolvedValue(mockDashboardMetrics);

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);
            const result = await caller.getDashboardMetrics();

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockDashboardMetrics);
            expect(mockAuditLogger.getDashboardMetrics).toHaveBeenCalledTimes(1);
        });

        it('should throw error when audit logger fails', async () => {
            mockAuditLogger.getDashboardMetrics.mockRejectedValue(new Error('Database error'));

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);

            await expect(caller.getDashboardMetrics()).rejects.toThrow(TRPCError);
        });

        it('should require super admin role', async () => {
            const nonSuperAdminContext = createMockContext(false);
            const caller = subscriptionGymMonitoringRouter.createCaller(nonSuperAdminContext);

            await expect(caller.getDashboardMetrics()).rejects.toThrow(TRPCError);
        });
    });

    describe('getMetrics', () => {
        it('should return current audit metrics', async () => {
            const mockMetrics: SubscriptionGymMetrics = {
                totalGymCreationAttempts: 100,
                successfulGymCreations: 95,
                failedGymCreations: 5,
                gymCreationSuccessRate: 0.95,
                planLimitChecks: 80,
                planLimitExceeded: 5,
                planLimitExceededRate: 0.0625,
                trialActivations: 30,
                trialConversions: 24,
                trialExpirations: 6,
                trialConversionRate: 0.8,
                paymentAttempts: 50,
                successfulPayments: 49,
                failedPayments: 1,
                paymentSuccessRate: 0.98,
                totalPaymentAmount: 245000,
                averageGymCreationTime: 2200,
                averagePaymentProcessingTime: 3500,
                gymStatusDistribution: {
                    PENDING_APPROVAL: 3,
                    ON_TRIAL: 5,
                    ACTIVE: 10,
                    SUSPENDED: 1,
                    EXPIRED: 0,
                    CLOSED: 0
                },
                lastMetricsUpdate: new Date(),
                metricsResetDate: new Date()
            };

            mockAuditLogger.getMetrics.mockReturnValue(mockMetrics);

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);
            const result = await caller.getMetrics();

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockMetrics);
            expect(mockAuditLogger.getMetrics).toHaveBeenCalledTimes(1);
        });
    });

    describe('getAuditLogs', () => {
        it('should return filtered audit logs', async () => {
            const mockAuditLogs = [
                {
                    userId: 'user-123',
                    gymId: 'gym-123',
                    operation: 'GYM_CREATION_SUCCESS' as const,
                    result: 'SUCCESS' as const,
                    details: {
                        planName: 'Pro Plan',
                        gymStatus: 'ACTIVE'
                    },
                    timestamp: new Date()
                }
            ];

            mockAuditLogger.getAuditLogs.mockResolvedValue(mockAuditLogs);

            const input = {
                userId: 'user-123',
                operation: 'GYM_CREATION_SUCCESS' as const,
                result: 'SUCCESS' as const,
                limit: 50,
                offset: 0
            };

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);
            const result = await caller.getAuditLogs(input);

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockAuditLogs);
            expect(result.pagination).toEqual({
                limit: 50,
                offset: 0,
                total: 1
            });
            expect(mockAuditLogger.getAuditLogs).toHaveBeenCalledWith(input);
        });

        it('should handle date range filters', async () => {
            const startDate = new Date('2024-01-01');
            const endDate = new Date('2024-12-31');

            mockAuditLogger.getAuditLogs.mockResolvedValue([]);

            const input = {
                startDate,
                endDate,
                limit: 100,
                offset: 0
            };

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);
            await caller.getAuditLogs(input);

            expect(mockAuditLogger.getAuditLogs).toHaveBeenCalledWith(input);
        });
    });

    describe('getActiveAlerts', () => {
        it('should return active alerts', async () => {
            const mockAlerts = [
                {
                    id: 'alert-1',
                    type: 'gym_creation_failure' as const,
                    severity: 'medium' as const,
                    message: 'Gym creation failed: Database error',
                    timestamp: new Date(),
                    resolved: false,
                    metadata: {
                        userId: 'user-123',
                        errorMessage: 'Database error'
                    }
                }
            ];

            mockAuditLogger.getActiveAlerts.mockReturnValue(mockAlerts);

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);
            const result = await caller.getActiveAlerts();

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockAlerts);
            expect(mockAuditLogger.getActiveAlerts).toHaveBeenCalledTimes(1);
        });
    });

    describe('getSuccessRatesByPlan', () => {
        it('should return success rates grouped by plan', async () => {
            const mockGroupByResults = [
                {
                    metadata: { planName: 'Basic Plan', action: 'GYM_CREATION_ATTEMPT' },
                    _count: { id: 10 }
                },
                {
                    metadata: { planName: 'Basic Plan', action: 'GYM_CREATION_SUCCESS' },
                    _count: { id: 9 }
                },
                {
                    metadata: { planName: 'Pro Plan', action: 'GYM_CREATION_ATTEMPT' },
                    _count: { id: 5 }
                },
                {
                    metadata: { planName: 'Pro Plan', action: 'GYM_CREATION_SUCCESS' },
                    _count: { id: 5 }
                }
            ];

            mockPrisma.securityAuditLog.groupBy.mockResolvedValue(mockGroupByResults);

            const input = {
                startDate: new Date('2024-01-01'),
                endDate: new Date('2024-12-31'),
                granularity: 'day' as const
            };

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);
            const result = await caller.getSuccessRatesByPlan(input);

            expect(result.success).toBe(true);
            expect(result.data).toEqual([
                {
                    planName: 'Basic Plan',
                    attempts: 10,
                    successes: 9,
                    successRate: 90
                },
                {
                    planName: 'Pro Plan',
                    attempts: 5,
                    successes: 5,
                    successRate: 100
                }
            ]);
        });
    });

    describe('getTrialConversionMetrics', () => {
        it('should return trial conversion metrics', async () => {
            const mockTrialStats = [
                {
                    action: 'TRIAL_ACTIVATION',
                    timestamp: new Date(),
                    metadata: { planName: 'Pro Plan' }
                },
                {
                    action: 'TRIAL_ACTIVATION',
                    timestamp: new Date(),
                    metadata: { planName: 'Basic Plan' }
                },
                {
                    action: 'TRIAL_CONVERSION',
                    timestamp: new Date(),
                    metadata: { planName: 'Pro Plan' }
                },
                {
                    action: 'TRIAL_EXPIRATION',
                    timestamp: new Date(),
                    metadata: { planName: 'Basic Plan' }
                }
            ];

            mockPrisma.securityAuditLog.findMany.mockResolvedValue(mockTrialStats);

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);
            const result = await caller.getTrialConversionMetrics({});

            expect(result.success).toBe(true);
            expect(result.data.overall).toEqual({
                trialActivations: 2,
                trialConversions: 1,
                trialExpirations: 1,
                conversionRate: 50
            });
            expect(result.data.byPlan).toEqual([
                {
                    planName: 'Pro Plan',
                    activations: 1,
                    conversions: 1,
                    conversionRate: 100
                },
                {
                    planName: 'Basic Plan',
                    activations: 1,
                    conversions: 0,
                    conversionRate: 0
                }
            ]);
        });
    });

    describe('getPaymentMetrics', () => {
        it('should return payment processing metrics', async () => {
            const mockPaymentStats = [
                {
                    action: 'PAYMENT_SUCCESS',
                    timestamp: new Date(),
                    metadata: { paymentAmount: 2999, paymentMethod: 'razorpay' },
                    reason: null
                },
                {
                    action: 'PAYMENT_SUCCESS',
                    timestamp: new Date(),
                    metadata: { paymentAmount: 4999, paymentMethod: 'stripe' },
                    reason: null
                },
                {
                    action: 'PAYMENT_FAILED',
                    timestamp: new Date(),
                    metadata: { paymentAmount: 2999, paymentMethod: 'razorpay' },
                    reason: 'Payment gateway timeout'
                }
            ];

            mockPrisma.securityAuditLog.findMany.mockResolvedValue(mockPaymentStats);

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);
            const result = await caller.getPaymentMetrics({});

            expect(result.success).toBe(true);
            expect(result.data.overall).toEqual({
                successfulPayments: 2,
                failedPayments: 1,
                totalPayments: 3,
                successRate: expect.closeTo(66.67, 1),
                totalPaymentAmount: 7998
            });
            expect(result.data.byMethod).toEqual([
                {
                    method: 'razorpay',
                    successes: 1,
                    failures: 1,
                    total: 2,
                    successRate: 50
                },
                {
                    method: 'stripe',
                    successes: 1,
                    failures: 0,
                    total: 1,
                    successRate: 100
                }
            ]);
            expect(result.data.failureReasons).toEqual([
                { reason: 'Payment gateway timeout', count: 1 }
            ]);
        });
    });

    describe('resetMetrics', () => {
        it('should reset audit metrics', async () => {
            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);
            const result = await caller.resetMetrics();

            expect(result.success).toBe(true);
            expect(result.message).toBe('Audit metrics reset successfully');
            expect(mockAuditLogger.resetMetrics).toHaveBeenCalledTimes(1);
        });

        it('should handle reset errors', async () => {
            mockAuditLogger.resetMetrics.mockImplementation(() => {
                throw new Error('Reset failed');
            });

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);

            await expect(caller.resetMetrics()).rejects.toThrow(TRPCError);
        });
    });

    describe('getSystemHealth', () => {
        it('should return system health status', async () => {
            const mockMetrics: SubscriptionGymMetrics = {
                totalGymCreationAttempts: 100,
                successfulGymCreations: 95,
                failedGymCreations: 5,
                gymCreationSuccessRate: 0.95,
                planLimitChecks: 80,
                planLimitExceeded: 5,
                planLimitExceededRate: 0.0625,
                trialActivations: 30,
                trialConversions: 24,
                trialExpirations: 6,
                trialConversionRate: 0.8,
                paymentAttempts: 50,
                successfulPayments: 48,
                failedPayments: 2,
                paymentSuccessRate: 0.96,
                totalPaymentAmount: 245000,
                averageGymCreationTime: 2200,
                averagePaymentProcessingTime: 3500,
                gymStatusDistribution: {
                    PENDING_APPROVAL: 3,
                    ON_TRIAL: 5,
                    ACTIVE: 10,
                    SUSPENDED: 1,
                    EXPIRED: 0,
                    CLOSED: 0
                },
                lastMetricsUpdate: new Date(),
                metricsResetDate: new Date()
            };

            const mockAlerts = [
                {
                    id: 'alert-1',
                    type: 'payment_failure' as const,
                    severity: 'high' as const,
                    message: 'Payment failed',
                    timestamp: new Date(),
                    resolved: false
                }
            ];

            mockAuditLogger.getMetrics.mockReturnValue(mockMetrics);
            mockAuditLogger.getActiveAlerts.mockReturnValue(mockAlerts);

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);
            const result = await caller.getSystemHealth();

            expect(result.success).toBe(true);
            expect(result.data.status).toBe('healthy');
            expect(result.data.healthScore).toBeGreaterThan(0);
            expect(result.data.metrics).toEqual({
                gymCreationSuccessRate: 0.95,
                paymentSuccessRate: 0.96,
                trialConversionRate: 0.8
            });
            expect(result.data.alerts).toEqual({
                total: 1,
                critical: 0,
                high: 1,
                medium: 0,
                low: 0
            });
        });

        it('should calculate degraded health status', async () => {
            const mockMetrics: SubscriptionGymMetrics = {
                gymCreationSuccessRate: 0.85, // Below 0.9 threshold
                paymentSuccessRate: 0.92, // Below 0.95 threshold
                trialConversionRate: 0.6,
                // ... other properties
            } as SubscriptionGymMetrics;

            const mockAlerts = [
                {
                    id: 'alert-1',
                    type: 'gym_creation_failure' as const,
                    severity: 'critical' as const,
                    message: 'Critical failure',
                    timestamp: new Date(),
                    resolved: false
                }
            ];

            mockAuditLogger.getMetrics.mockReturnValue(mockMetrics);
            mockAuditLogger.getActiveAlerts.mockReturnValue(mockAlerts);

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);
            const result = await caller.getSystemHealth();

            expect(result.success).toBe(true);
            expect(result.data.status).toBe('degraded');
            expect(result.data.healthScore).toBeLessThan(90);
        });
    });

    describe('Input Validation', () => {
        it('should validate audit log filters', async () => {
            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);

            // Test invalid operation
            await expect(caller.getAuditLogs({
                operation: 'INVALID_OPERATION' as any
            })).rejects.toThrow();

            // Test invalid result
            await expect(caller.getAuditLogs({
                result: 'INVALID_RESULT' as any
            })).rejects.toThrow();

            // Test invalid limit
            await expect(caller.getAuditLogs({
                limit: 2000 // Exceeds max of 1000
            })).rejects.toThrow();
        });

        it('should validate metrics time range', async () => {
            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);

            // Test invalid granularity
            await expect(caller.getSuccessRatesByPlan({
                granularity: 'invalid' as any
            })).rejects.toThrow();
        });
    });

    describe('Error Handling', () => {
        it('should handle database errors gracefully', async () => {
            mockPrisma.securityAuditLog.findMany.mockRejectedValue(new Error('Database connection failed'));

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);

            await expect(caller.getTrialConversionMetrics({})).rejects.toThrow(TRPCError);
        });

        it('should handle audit logger errors', async () => {
            mockAuditLogger.getDashboardMetrics.mockRejectedValue(new Error('Audit logger error'));

            const caller = subscriptionGymMonitoringRouter.createCaller(mockContext);

            await expect(caller.getDashboardMetrics()).rejects.toThrow(TRPCError);
        });
    });
});