/**
 * Payment Audit Service Tests
 * 
 * Tests for comprehensive payment audit logging functionality
 */

import { PaymentStatus, PrismaClient } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PaymentAuditAction, PaymentAuditEvent, PaymentAuditService } from "../paymentAuditService";

// Mock Prisma Client
const mockPrisma = {
    payment: {
        create: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        deleteMany: vi.fn()
    },
    securityAuditLog: {
        create: vi.fn()
    }
} as unknown as PrismaClient;

describe('PaymentAuditService', () => {
    let service: PaymentAuditService;

    const mockEvent: PaymentAuditEvent = {
        paymentId: 'pay_123',
        userId: 'user_123',
        subscriptionId: 'sub_123',
        action: PaymentAuditAction.PAYMENT_CAPTURED,
        result: 'SUCCESS',
        amount: 1000,
        currency: 'INR',
        paymentMethod: 'card',
        providerTransactionId: 'txn_123',
        reason: 'Payment processed successfully',
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
        sessionId: 'session_123',
        metadata: { test: 'data' }
    };

    beforeEach(() => {
        service = new PaymentAuditService(mockPrisma);
        vi.clearAllMocks();
    });

    describe('logPaymentEvent', () => {
        it('should log a payment event successfully', async () => {
            const mockAuditLog = {
                id: 'audit_123',
                providerOrderId: 'audit_123456789_abc123',
                amount: 1000,
                currency: 'INR',
                status: PaymentStatus.CAPTURED
            };

            mockPrisma.payment.create = vi.fn().mockResolvedValue(mockAuditLog);

            const auditLogId = await service.logPaymentEvent(mockEvent);

            expect(auditLogId).toBe('audit_123');
            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    amount: 1000,
                    currency: 'INR',
                    status: PaymentStatus.CAPTURED,
                    planScope: 'PLATFORM',
                    userId: 'user_123',
                    platformSubscriptionId: 'sub_123',
                    providerPaymentId: 'txn_123',
                    metadata: expect.objectContaining({
                        auditEvent: true,
                        action: PaymentAuditAction.PAYMENT_CAPTURED,
                        result: 'SUCCESS',
                        reason: 'Payment processed successfully',
                        paymentId: 'pay_123',
                        paymentMethod: 'card',
                        ipAddress: '192.168.1.1',
                        userAgent: 'Mozilla/5.0',
                        sessionId: 'session_123',
                        test: 'data'
                    })
                })
            });
        });

        it('should create security audit log for high-priority events', async () => {
            const highPriorityEvent: PaymentAuditEvent = {
                ...mockEvent,
                action: PaymentAuditAction.DUPLICATE_DETECTED,
                result: 'FAILURE'
            };

            const mockAuditLog = { id: 'audit_123' };
            mockPrisma.payment.create = vi.fn().mockResolvedValue(mockAuditLog);
            mockPrisma.securityAuditLog.create = vi.fn().mockResolvedValue({ id: 'security_audit_123' });

            await service.logPaymentEvent(highPriorityEvent);

            expect(mockPrisma.securityAuditLog.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    userId: 'user_123',
                    action: PaymentAuditAction.DUPLICATE_DETECTED,
                    resource: 'PAYMENT',
                    resourceId: 'pay_123',
                    ipAddress: '192.168.1.1',
                    userAgent: 'Mozilla/5.0',
                    result: 'FAILURE',
                    reason: 'Payment processed successfully',
                    metadata: expect.objectContaining({
                        paymentAuditLogId: 'audit_123',
                        subscriptionId: 'sub_123',
                        amount: 1000,
                        currency: 'INR'
                    })
                })
            });
        });

        it('should handle logging errors gracefully', async () => {
            mockPrisma.payment.create = vi.fn().mockRejectedValue(new Error('Database error'));
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            const auditLogId = await service.logPaymentEvent(mockEvent);

            expect(auditLogId).toBe('');
            expect(consoleSpy).toHaveBeenCalledWith('Failed to log payment audit event:', expect.any(Error));

            consoleSpy.mockRestore();
        });
    });

    describe('logPaymentEventsBatch', () => {
        it('should log multiple events in batch', async () => {
            const events = [
                { ...mockEvent, paymentId: 'pay_1' },
                { ...mockEvent, paymentId: 'pay_2' },
                { ...mockEvent, paymentId: 'pay_3' }
            ];

            mockPrisma.payment.create = vi.fn()
                .mockResolvedValueOnce({ id: 'audit_1' })
                .mockResolvedValueOnce({ id: 'audit_2' })
                .mockResolvedValueOnce({ id: 'audit_3' });

            const auditLogIds = await service.logPaymentEventsBatch(events);

            expect(auditLogIds).toEqual(['audit_1', 'audit_2', 'audit_3']);
            expect(mockPrisma.payment.create).toHaveBeenCalledTimes(3);
        });
    });

    describe('queryPaymentAuditLogs', () => {
        it('should query audit logs with filters', async () => {
            const mockLogs = [
                {
                    id: 'audit_1',
                    userId: 'user_123',
                    amount: 1000,
                    currency: 'INR',
                    status: PaymentStatus.CAPTURED,
                    platformSubscriptionId: 'sub_123',
                    providerPaymentId: 'txn_123',
                    metadata: { auditEvent: true, action: PaymentAuditAction.PAYMENT_CAPTURED },
                    createdAt: new Date()
                }
            ];

            mockPrisma.payment.findMany = vi.fn().mockResolvedValue(mockLogs);
            mockPrisma.payment.count = vi.fn().mockResolvedValue(1);

            const result = await service.queryPaymentAuditLogs({
                userId: 'user_123',
                actions: [PaymentAuditAction.PAYMENT_CAPTURED],
                limit: 10,
                offset: 0
            });

            expect(result.logs).toHaveLength(1);
            expect(result.total).toBe(1);
            expect(result.pagination.hasMore).toBe(false);
            expect(mockPrisma.payment.findMany).toHaveBeenCalledWith({
                where: expect.objectContaining({
                    AND: expect.arrayContaining([
                        expect.objectContaining({
                            metadata: expect.objectContaining({
                                path: ['auditEvent'],
                                equals: true
                            })
                        }),
                        expect.objectContaining({
                            metadata: expect.objectContaining({
                                path: ['action'],
                                in: [PaymentAuditAction.PAYMENT_CAPTURED]
                            })
                        })
                    ]),
                    userId: 'user_123'
                }),
                orderBy: { createdAt: 'desc' },
                take: 10,
                skip: 0,
                select: expect.any(Object)
            });
        });

        it('should handle date range filters', async () => {
            const dateFrom = new Date('2024-01-01');
            const dateTo = new Date('2024-01-31');

            mockPrisma.payment.findMany = vi.fn().mockResolvedValue([]);
            mockPrisma.payment.count = vi.fn().mockResolvedValue(0);

            await service.queryPaymentAuditLogs({
                dateFrom,
                dateTo,
                limit: 10
            });

            expect(mockPrisma.payment.findMany).toHaveBeenCalledWith({
                where: expect.objectContaining({
                    createdAt: {
                        gte: dateFrom,
                        lte: dateTo
                    }
                }),
                orderBy: { createdAt: 'desc' },
                take: 10,
                skip: 0,
                select: expect.any(Object)
            });
        });
    });

    describe('generatePaymentAuditSummary', () => {
        it('should generate comprehensive audit summary', async () => {
            const date1 = new Date('2024-01-01T10:00:00Z');
            const date2 = new Date('2024-01-01T14:00:00Z');
            const date3 = new Date('2024-01-01T16:00:00Z');

            const mockLogs = [
                {
                    amount: 1000,
                    metadata: {
                        action: PaymentAuditAction.PAYMENT_CAPTURED,
                        result: 'SUCCESS',
                        paymentMethod: 'card'
                    },
                    createdAt: date1
                },
                {
                    amount: 500,
                    metadata: {
                        action: PaymentAuditAction.PAYMENT_FAILED,
                        result: 'FAILURE',
                        reason: 'Insufficient funds',
                        paymentMethod: 'upi'
                    },
                    createdAt: date2
                },
                {
                    amount: 0,
                    metadata: {
                        action: PaymentAuditAction.DUPLICATE_DETECTED,
                        result: 'FAILURE'
                    },
                    createdAt: date3
                }
            ];

            mockPrisma.payment.findMany = vi.fn().mockResolvedValue(mockLogs);

            const summary = await service.generatePaymentAuditSummary();

            expect(summary.totalEvents).toBe(3);
            expect(summary.successfulPayments).toBe(1);
            expect(summary.failedPayments).toBe(2);
            expect(summary.duplicatesDetected).toBe(1);
            expect(summary.averagePaymentAmount).toBe(750); // (1000 + 500) / 2
            expect(summary.topFailureReasons).toEqual([
                { reason: 'Insufficient funds', count: 1 }
            ]);
            expect(summary.paymentMethodDistribution).toEqual([
                { method: 'card', count: 1 },
                { method: 'upi', count: 1 }
            ]);
            expect(summary.hourlyDistribution[date1.getHours()]!.count).toBe(1);
            expect(summary.hourlyDistribution[date2.getHours()]!.count).toBe(1);
            expect(summary.hourlyDistribution[date3.getHours()]!.count).toBe(1);
        });
    });

    describe('getPaymentAuditTrail', () => {
        it('should get audit trail for a specific payment', async () => {
            const paymentId = 'pay_123';
            const mockTrail = [
                {
                    id: 'audit_1',
                    userId: 'user_123',
                    amount: 1000,
                    currency: 'INR',
                    status: PaymentStatus.PENDING,
                    metadata: {
                        action: PaymentAuditAction.PAYMENT_INITIATED,
                        result: 'SUCCESS'
                    },
                    createdAt: new Date('2024-01-01T10:00:00Z')
                },
                {
                    id: 'audit_2',
                    userId: 'user_123',
                    amount: 1000,
                    currency: 'INR',
                    status: PaymentStatus.CAPTURED,
                    metadata: {
                        action: PaymentAuditAction.PAYMENT_CAPTURED,
                        result: 'SUCCESS'
                    },
                    createdAt: new Date('2024-01-01T10:01:00Z')
                }
            ];

            mockPrisma.payment.findMany = vi.fn().mockResolvedValue(mockTrail);

            const trail = await service.getPaymentAuditTrail(paymentId);

            expect(trail).toHaveLength(2);
            expect(trail[0]).toEqual(expect.objectContaining({
                id: 'audit_1',
                userId: 'user_123',
                amount: 1000,
                action: PaymentAuditAction.PAYMENT_INITIATED,
                result: 'SUCCESS'
            }));
            expect(mockPrisma.payment.findMany).toHaveBeenCalledWith({
                where: {
                    metadata: {
                        path: ['auditEvent'],
                        equals: true
                    },
                    OR: [
                        { id: paymentId },
                        {
                            metadata: {
                                path: ['paymentId'],
                                equals: paymentId
                            }
                        }
                    ]
                },
                orderBy: { createdAt: 'asc' },
                select: expect.any(Object)
            });
        });
    });

    describe('cleanupOldAuditLogs', () => {
        it('should clean up old audit logs', async () => {
            const olderThanDays = 90;
            mockPrisma.payment.deleteMany = vi.fn().mockResolvedValue({ count: 150 });

            const deletedCount = await service.cleanupOldAuditLogs(olderThanDays);

            expect(deletedCount).toBe(150);
            expect(mockPrisma.payment.deleteMany).toHaveBeenCalledWith({
                where: {
                    metadata: {
                        path: ['auditEvent'],
                        equals: true
                    },
                    createdAt: {
                        lt: expect.any(Date)
                    }
                }
            });
        });
    });

    describe('High-priority event detection', () => {
        it('should identify high-priority events correctly', async () => {
            const highPriorityEvents = [
                PaymentAuditAction.DUPLICATE_DETECTED,
                PaymentAuditAction.RATE_LIMIT_EXCEEDED,
                PaymentAuditAction.FRAUD_DETECTED,
                PaymentAuditAction.SECURITY_VIOLATION,
                PaymentAuditAction.WEBHOOK_FAILED
            ];

            for (const action of highPriorityEvents) {
                const event: PaymentAuditEvent = {
                    ...mockEvent,
                    action,
                    result: 'FAILURE'
                };

                mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'audit_123' });
                mockPrisma.securityAuditLog.create = vi.fn().mockResolvedValue({ id: 'security_123' });

                await service.logPaymentEvent(event);

                expect(mockPrisma.securityAuditLog.create).toHaveBeenCalled();
                vi.clearAllMocks();
            }
        });

        it('should not create security audit log for normal events', async () => {
            const normalEvent: PaymentAuditEvent = {
                ...mockEvent,
                action: PaymentAuditAction.PAYMENT_CAPTURED,
                result: 'SUCCESS'
            };

            mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'audit_123' });
            mockPrisma.securityAuditLog.create = vi.fn();

            await service.logPaymentEvent(normalEvent);

            expect(mockPrisma.securityAuditLog.create).not.toHaveBeenCalled();
        });
    });
});