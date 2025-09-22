/**
 * Duplicate Payment Detection Service Tests
 * 
 * Tests for duplicate payment detection and prevention mechanisms
 */

import { PaymentStatus, PrismaClient } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DuplicatePaymentDetectionService, PaymentAttemptContext } from "../duplicatePaymentDetectionService";

// Mock Prisma Client
const mockPrisma = {
    payment: {
        findFirst: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        upsert: vi.fn(),
        delete: vi.fn(),
        deleteMany: vi.fn(),
        count: vi.fn()
    }
} as unknown as PrismaClient;

describe('DuplicatePaymentDetectionService', () => {
    let service: DuplicatePaymentDetectionService;

    const mockContext: PaymentAttemptContext = {
        userId: 'user_123',
        amount: 1000,
        currency: 'INR',
        subscriptionId: 'sub_123',
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_123',
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
        sessionId: 'session_123'
    };

    beforeEach(() => {
        service = new DuplicatePaymentDetectionService(mockPrisma);
        vi.clearAllMocks();
    });

    describe('detectDuplicatePayment', () => {
        it('should detect exact duplicate payments', async () => {
            const existingPayment = {
                id: 'payment_existing',
                userId: 'user_123',
                amount: 1000,
                currency: 'INR',
                platformSubscriptionId: 'sub_123',
                status: PaymentStatus.CAPTURED,
                createdAt: new Date()
            };

            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(existingPayment);
            mockPrisma.payment.findMany = vi.fn().mockResolvedValue([]); // Mock empty arrays for other checks

            const result = await service.detectDuplicatePayment(mockContext);

            expect(result.isDuplicate).toBe(true);
            expect(result.confidence).toBe('HIGH');
            expect(result.duplicatePaymentId).toBe('payment_existing');
            expect(result.reason).toContain('Exact duplicate payment found');
        });

        it('should detect similar payments with medium confidence', async () => {
            const similarPayment = {
                id: 'payment_similar',
                userId: 'user_123',
                amount: 1020, // Similar amount (within 5% tolerance)
                currency: 'INR',
                status: PaymentStatus.CAPTURED,
                createdAt: new Date()
            };

            mockPrisma.payment.findFirst = vi.fn()
                .mockResolvedValueOnce(null) // No exact duplicate
                .mockResolvedValueOnce(null) // No Razorpay duplicate
                .mockResolvedValueOnce(null); // No session duplicate

            mockPrisma.payment.findMany = vi.fn()
                .mockResolvedValueOnce([similarPayment]) // Similar payments
                .mockResolvedValueOnce([]); // No session payments

            const result = await service.detectDuplicatePayment(mockContext);

            expect(result.isDuplicate).toBe(true);
            expect(result.confidence).toBe('MEDIUM');
            expect(result.duplicatePaymentId).toBe('payment_similar');
            expect(result.reason).toContain('Similar payment found');
        });

        it('should detect Razorpay order ID duplicates', async () => {
            const razorpayDuplicate = {
                id: 'payment_razorpay',
                providerOrderId: 'order_123',
                status: PaymentStatus.CAPTURED
            };

            mockPrisma.payment.findFirst = vi.fn()
                .mockResolvedValueOnce(null) // No exact duplicate
                .mockResolvedValueOnce(razorpayDuplicate); // Razorpay duplicate

            mockPrisma.payment.findMany = vi.fn()
                .mockResolvedValue([]); // No similar payments

            const result = await service.detectDuplicatePayment(mockContext);

            expect(result.isDuplicate).toBe(true);
            expect(result.confidence).toBe('HIGH');
            expect(result.duplicatePaymentId).toBe('payment_razorpay');
            expect(result.reason).toContain('Razorpay order/payment ID already exists');
        });

        it('should not detect duplicates when none exist', async () => {
            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(null);
            mockPrisma.payment.findMany = vi.fn().mockResolvedValue([]);

            const result = await service.detectDuplicatePayment(mockContext);

            expect(result.isDuplicate).toBe(false);
            expect(result.confidence).toBe('LOW');
        });
    });

    describe('generateIdempotencyKey', () => {
        it('should generate consistent idempotency keys for same context', () => {
            const key1 = service.generateIdempotencyKey(mockContext);
            const key2 = service.generateIdempotencyKey(mockContext);

            expect(key1).toBe(key2);
            expect(key1).toMatch(/^payment_/);
        });

        it('should generate different keys for different contexts', () => {
            const context2 = { ...mockContext, amount: 2000 };

            const key1 = service.generateIdempotencyKey(mockContext);
            const key2 = service.generateIdempotencyKey(context2);

            expect(key1).not.toBe(key2);
        });
    });

    describe('storeIdempotencyKey', () => {
        it('should store idempotency key with context', async () => {
            const key = 'test_key';
            mockPrisma.payment.upsert = vi.fn().mockResolvedValue({
                id: 'payment_idempotency',
                providerOrderId: `idempotency_${key}`
            });

            await service.storeIdempotencyKey(key, mockContext);

            expect(mockPrisma.payment.upsert).toHaveBeenCalledWith({
                where: { providerOrderId: `idempotency_${key}` },
                update: expect.objectContaining({
                    metadata: expect.objectContaining({
                        idempotencyKey: key,
                        context: mockContext
                    })
                }),
                create: expect.objectContaining({
                    providerOrderId: `idempotency_${key}`,
                    amount: mockContext.amount,
                    currency: mockContext.currency,
                    userId: mockContext.userId
                })
            });
        });
    });

    describe('checkIdempotencyKey', () => {
        it('should return existing key data if not expired', async () => {
            const key = 'test_key';
            const futureDate = new Date();
            futureDate.setHours(futureDate.getHours() + 1);

            const existingPayment = {
                id: 'payment_existing',
                metadata: {
                    idempotencyKey: key,
                    status: 'PENDING',
                    expiresAt: futureDate.toISOString(),
                    context: mockContext
                }
            };

            mockPrisma.payment.findUnique = vi.fn().mockResolvedValue(existingPayment);

            const result = await service.checkIdempotencyKey(key);

            expect(result).toEqual({
                key,
                paymentId: 'payment_existing',
                status: 'PENDING',
                expiresAt: futureDate,
                metadata: mockContext
            });
        });

        it('should return null for expired keys and clean them up', async () => {
            const key = 'test_key';
            const pastDate = new Date();
            pastDate.setHours(pastDate.getHours() - 1);

            const expiredPayment = {
                id: 'payment_expired',
                metadata: {
                    idempotencyKey: key,
                    status: 'PENDING',
                    expiresAt: pastDate.toISOString()
                }
            };

            mockPrisma.payment.findUnique = vi.fn().mockResolvedValue(expiredPayment);
            mockPrisma.payment.deleteMany = vi.fn().mockResolvedValue({ count: 1 });

            const result = await service.checkIdempotencyKey(key);

            expect(result).toBeNull();
            expect(mockPrisma.payment.deleteMany).toHaveBeenCalledWith({
                where: { providerOrderId: `idempotency_${key}` }
            });
        });

        it('should return null for non-existent keys', async () => {
            const key = 'non_existent_key';
            mockPrisma.payment.findUnique = vi.fn().mockResolvedValue(null);

            const result = await service.checkIdempotencyKey(key);

            expect(result).toBeNull();
        });
    });

    describe('checkPaymentAttemptRateLimit', () => {
        it('should allow payments within rate limit', async () => {
            const userId = 'user_123';
            mockPrisma.payment.count = vi.fn().mockResolvedValue(5); // 5 attempts in last hour

            const result = await service.checkPaymentAttemptRateLimit(userId);

            expect(result.allowed).toBe(true);
            expect(result.attemptsRemaining).toBe(5); // 10 max - 5 used = 5 remaining
            expect(result.resetTime).toBeInstanceOf(Date);
        });

        it('should block payments when rate limit exceeded', async () => {
            const userId = 'user_123';
            mockPrisma.payment.count = vi.fn().mockResolvedValue(15); // 15 attempts in last hour (over limit)

            const result = await service.checkPaymentAttemptRateLimit(userId);

            expect(result.allowed).toBe(false);
            expect(result.attemptsRemaining).toBe(0);
        });
    });

    describe('logPaymentAttempt', () => {
        it('should log successful payment attempt', async () => {
            mockPrisma.payment.create = vi.fn().mockResolvedValue({
                id: 'audit_log_123'
            });

            await service.logPaymentAttempt(mockContext, 'SUCCESS');

            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    amount: mockContext.amount,
                    currency: mockContext.currency,
                    status: PaymentStatus.CAPTURED,
                    userId: mockContext.userId,
                    metadata: expect.objectContaining({
                        auditLog: true,
                        attemptResult: 'SUCCESS',
                        context: mockContext
                    })
                })
            });
        });

        it('should log duplicate payment attempt', async () => {
            mockPrisma.payment.create = vi.fn().mockResolvedValue({
                id: 'audit_log_duplicate'
            });

            await service.logPaymentAttempt(mockContext, 'DUPLICATE', 'Exact duplicate found');

            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    status: PaymentStatus.FAILED,
                    metadata: expect.objectContaining({
                        auditLog: true,
                        attemptResult: 'DUPLICATE',
                        reason: 'Exact duplicate found'
                    })
                })
            });
        });
    });

    describe('cleanupExpiredIdempotencyKeys', () => {
        it('should clean up expired idempotency keys', async () => {
            mockPrisma.payment.deleteMany = vi.fn().mockResolvedValue({ count: 5 });

            const result = await service.cleanupExpiredIdempotencyKeys();

            expect(result).toBe(5);
            expect(mockPrisma.payment.deleteMany).toHaveBeenCalledWith({
                where: {
                    providerOrderId: { startsWith: 'idempotency_' },
                    metadata: {
                        path: ['expiresAt'],
                        lt: expect.any(String)
                    }
                }
            });
        });
    });

    describe('updateIdempotencyKeyStatus', () => {
        it('should update idempotency key status', async () => {
            const key = 'test_key';
            const existingPayment = {
                id: 'payment_123',
                metadata: {
                    idempotencyKey: key,
                    status: 'PENDING'
                }
            };

            mockPrisma.payment.findUnique = vi.fn().mockResolvedValue(existingPayment);
            mockPrisma.payment.update = vi.fn().mockResolvedValue({
                ...existingPayment,
                metadata: {
                    ...existingPayment.metadata,
                    status: 'COMPLETED',
                    actualPaymentId: 'pay_123'
                }
            });

            await service.updateIdempotencyKeyStatus(key, 'COMPLETED', 'pay_123');

            expect(mockPrisma.payment.update).toHaveBeenCalledWith({
                where: { id: 'payment_123' },
                data: {
                    metadata: expect.objectContaining({
                        status: 'COMPLETED',
                        actualPaymentId: 'pay_123'
                    })
                }
            });
        });
    });
});