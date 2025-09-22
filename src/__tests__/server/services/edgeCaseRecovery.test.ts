/**
 * Edge Case Recovery Service Tests
 * Tests for edge case handling and recovery functionality
 * Requirements: 10.1, 10.2, 10.3, 10.4
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserClosureDetection } from '../../../lib/utils/browserClosureDetection';
import { DataConsistencyService } from '../../../server/services/platform/dataConsistencyService';
import { EdgeCaseRecoveryService } from '../../../server/services/platform/edgeCaseRecoveryService';

// Mock dependencies
vi.mock('../../../db', () => ({
    prisma: {
        payment: {
            findFirst: vi.fn(),
            findMany: vi.fn(),
            update: vi.fn(),
            updateMany: vi.fn(),
        },
        platformSubscription: {
            findFirst: vi.fn(),
            findUnique: vi.fn(),
            update: vi.fn(),
            updateMany: vi.fn(),
        },
        $queryRaw: vi.fn(),
    },
}));

vi.mock('../../../lib/services/razorpay', () => ({
    razorpayService: {
        getPayment: vi.fn(),
        getOrder: vi.fn(),
        getOrderPayments: vi.fn(),
    },
}));

vi.mock('../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
    },
}));

describe('EdgeCaseRecoveryService', () => {
    let edgeCaseRecoveryService: EdgeCaseRecoveryService;
    let mockPrisma: any;
    let mockRazorpayService: any;

    beforeEach(() => {
        edgeCaseRecoveryService = new EdgeCaseRecoveryService();
        mockPrisma = vi.mocked(require('../../../db').prisma);
        mockRazorpayService = vi.mocked(require('../../../lib/services/razorpay').razorpayService);
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    describe('Browser Closure Handling', () => {
        it('should handle browser closure during payment processing', async () => {
            const context = {
                userId: 'user123',
                sessionId: 'session123',
                paymentId: 'pay_123',
                orderId: 'order_123',
                subscriptionId: 'sub_123',
                timestamp: new Date(),
            };

            // Mock payment completion check
            mockRazorpayService.getPayment.mockResolvedValue({
                success: true,
                payment: {
                    id: 'pay_123',
                    status: 'captured',
                    amount: 100000, // 1000 rupees in paise
                },
            });

            mockPrisma.payment.findFirst.mockResolvedValue({
                id: 'payment123',
                status: 'CAPTURED',
                providerPaymentId: 'pay_123',
            });

            await edgeCaseRecoveryService.handleBrowserClosure(context);

            expect(mockRazorpayService.getPayment).toHaveBeenCalledWith('pay_123');
        });

        it('should handle pending orders after browser closure', async () => {
            const context = {
                userId: 'user123',
                sessionId: 'session123',
                orderId: 'order_123',
                timestamp: new Date(),
            };

            mockRazorpayService.getOrder.mockResolvedValue({
                id: 'order_123',
                status: 'created',
            });

            await edgeCaseRecoveryService.handleBrowserClosure(context);

            expect(mockRazorpayService.getOrder).toHaveBeenCalledWith('order_123');
        });
    });

    describe('Subscription Activation Retry', () => {
        it('should retry subscription activation successfully', async () => {
            const context = {
                platformSubscriptionId: 'sub_123',
                attemptCount: 0,
                maxAttempts: 3,
            };

            mockPrisma.platformSubscription.findUnique.mockResolvedValue({
                id: 'sub_123',
                status: 'PENDING',
                adminProfile: {
                    id: 'admin123',
                    user: { id: 'user123' },
                },
            });

            mockPrisma.platformSubscription.update.mockResolvedValue({
                id: 'sub_123',
                status: 'ACTIVE',
            });

            const result = await edgeCaseRecoveryService.retrySubscriptionActivation(context);

            expect(result).toBe(true);
            expect(mockPrisma.platformSubscription.update).toHaveBeenCalledWith({
                where: { id: 'sub_123' },
                data: {
                    status: 'ACTIVE',
                    activatedAt: expect.any(Date),
                },
            });
        });

        it('should handle exhausted retry attempts', async () => {
            const context = {
                platformSubscriptionId: 'sub_123',
                attemptCount: 5,
                maxAttempts: 3,
            };

            const result = await edgeCaseRecoveryService.retrySubscriptionActivation(context);

            expect(result).toBe(false);
            expect(mockPrisma.platformSubscription.update).toHaveBeenCalledWith({
                where: { id: 'sub_123' },
                data: {
                    status: 'CANCELLED'
                },
            });
        });
    });

    describe('Payment Reconciliation', () => {
        it('should perform payment reconciliation successfully', async () => {
            // Mock suspicious payments
            mockPrisma.payment.findMany.mockResolvedValue([
                {
                    id: 'payment123',
                    providerPaymentId: 'pay_123',
                    status: 'PENDING',
                    platformSubscriptionId: 'sub_123',
                },
            ]);

            // Mock subscriptions needing activation
            mockPrisma.platformSubscription.findMany.mockResolvedValue([
                {
                    id: 'sub_456',
                    status: 'PENDING',
                },
            ]);

            // Mock Razorpay payment status
            mockRazorpayService.getPayment.mockResolvedValue({
                success: true,
                payment: {
                    id: 'pay_123',
                    status: 'captured',
                },
            });

            mockPrisma.payment.update.mockResolvedValue({});

            const result = await edgeCaseRecoveryService.performPaymentReconciliation();

            expect(result.success).toBe(true);
            expect(result.issuesFound).toBeGreaterThan(0);
        });

        it('should handle reconciliation failures gracefully', async () => {
            mockPrisma.payment.findMany.mockRejectedValue(new Error('Database error'));

            const result = await edgeCaseRecoveryService.performPaymentReconciliation();

            expect(result.success).toBe(false);
            expect(result.summary).toContain('failed due to system error');
        });
    });
});

describe('DataConsistencyService', () => {
    let dataConsistencyService: DataConsistencyService;
    let mockPrisma: any;

    beforeEach(() => {
        dataConsistencyService = new DataConsistencyService();
        mockPrisma = vi.mocked(require('../../../db').prisma);
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    describe('Consistency Checks', () => {
        it('should perform comprehensive consistency check', async () => {
            // Mock orphaned payments
            mockPrisma.payment.findMany.mockResolvedValueOnce([
                {
                    id: 'payment123',
                    platformSubscriptionId: 'sub_123',
                },
            ]);

            // Mock active subscriptions without payments
            mockPrisma.platformSubscription.findMany.mockResolvedValueOnce([
                {
                    id: 'sub_456',
                    status: 'ACTIVE',
                },
            ]);

            // Mock duplicate payments query
            mockPrisma.$queryRaw.mockResolvedValue([]);

            const result = await dataConsistencyService.performConsistencyCheck();

            expect(result.checkType).toBe('comprehensive');
            expect(result.issuesFound).toBeGreaterThanOrEqual(0);
            expect(result.executionTime).toBeGreaterThan(0);
        });

        it('should identify payment consistency issues', async () => {
            mockPrisma.payment.findMany
                .mockResolvedValueOnce([
                    { id: 'payment123', platformSubscriptionId: 'sub_123' },
                ])
                .mockResolvedValueOnce([
                    { id: 'payment456', amount: 1000, finalAmount: 900 },
                ]);

            const result = await dataConsistencyService.performConsistencyCheck();

            expect(result.issuesFound).toBeGreaterThan(0);
            const orphanIssue = result.criticalIssues.find(i => i.type === 'payment_orphan');
            expect(orphanIssue).toBeDefined();
        });

        it('should auto-fix fixable issues', async () => {
            const config = { autoFixEnabled: true };
            const service = new DataConsistencyService(config);

            // Mock expired subscriptions
            mockPrisma.platformSubscription.findMany.mockResolvedValue([
                {
                    id: 'sub_123',
                    status: 'ACTIVE',
                    currentPeriodEnd: new Date(Date.now() - 86400000), // Yesterday
                },
            ]);

            mockPrisma.platformSubscription.updateMany.mockResolvedValue({ count: 1 });
            mockPrisma.payment.findMany.mockResolvedValue([]);
            mockPrisma.$queryRaw.mockResolvedValue([]);

            const result = await service.performConsistencyCheck();

            expect(result.issuesFixed).toBeGreaterThan(0);
            expect(mockPrisma.platformSubscription.updateMany).toHaveBeenCalledWith({
                where: { id: { in: ['sub_123'] } },
                data: {
                    status: 'EXPIRED',
                    updatedAt: expect.any(Date),
                },
            });
        });
    });
});

describe('BrowserClosureDetection', () => {
    let browserClosureDetection: BrowserClosureDetection;

    beforeEach(() => {
        browserClosureDetection = new BrowserClosureDetection();
        vi.useFakeTimers();
    });

    afterEach(() => {
        browserClosureDetection.cleanup();
        vi.useRealTimers();
    });

    describe('Session Management', () => {
        it('should start and track payment session', () => {
            const sessionId = browserClosureDetection.startSession({
                sessionId: 'session123',
                userId: 'user123',
                paymentId: 'pay_123',
            });

            expect(sessionId).toBe('session123');

            const session = browserClosureDetection.getSession(sessionId);
            expect(session).toBeDefined();
            expect(session?.status).toBe('active');
        });

        it('should update session activity', () => {
            const sessionId = browserClosureDetection.startSession({
                sessionId: 'session123',
                userId: 'user123',
            });

            const updated = browserClosureDetection.updateActivity(sessionId, {
                paymentId: 'pay_123',
            });

            expect(updated).toBe(true);

            const session = browserClosureDetection.getSession(sessionId);
            expect(session?.paymentId).toBe('pay_123');
        });

        it('should complete session successfully', () => {
            const sessionId = browserClosureDetection.startSession({
                sessionId: 'session123',
                userId: 'user123',
            });

            const completed = browserClosureDetection.completeSession(sessionId);
            expect(completed).toBe(true);

            const session = browserClosureDetection.getSession(sessionId);
            expect(session?.status).toBe('completed');
        });

        it('should detect abandoned sessions', async () => {
            const mockCallback = vi.fn();
            browserClosureDetection.onBrowserClosure(mockCallback);

            const sessionId = browserClosureDetection.startSession({
                sessionId: 'session123',
                userId: 'user123',
            });

            // Simulate session abandonment
            await browserClosureDetection.abandonSession(sessionId);

            const session = browserClosureDetection.getSession(sessionId);
            expect(session?.status).toBe('abandoned');
            expect(mockCallback).toHaveBeenCalledWith(session);
        });
    });

    describe('Statistics', () => {
        it('should provide session statistics', () => {
            browserClosureDetection.startSession({
                sessionId: 'session1',
                userId: 'user1',
            });

            browserClosureDetection.startSession({
                sessionId: 'session2',
                userId: 'user2',
            });

            browserClosureDetection.completeSession('session1');

            const stats = browserClosureDetection.getStatistics();

            expect(stats.totalSessions).toBe(2);
            expect(stats.activeSessions).toBe(1);
            expect(stats.completedSessions).toBe(1);
        });

        it('should get active and abandoned sessions', async () => {
            const sessionId1 = browserClosureDetection.startSession({
                sessionId: 'session1',
                userId: 'user1',
            });

            const sessionId2 = browserClosureDetection.startSession({
                sessionId: 'session2',
                userId: 'user2',
            });

            await browserClosureDetection.abandonSession(sessionId2);

            const activeSessions = browserClosureDetection.getActiveSessions();
            const abandonedSessions = browserClosureDetection.getAbandonedSessions();

            expect(activeSessions).toHaveLength(1);
            expect(activeSessions[0].sessionId).toBe(sessionId1);

            expect(abandonedSessions).toHaveLength(1);
            expect(abandonedSessions[0].sessionId).toBe(sessionId2);
        });
    });
});