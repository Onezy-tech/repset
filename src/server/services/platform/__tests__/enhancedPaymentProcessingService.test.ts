/**
 * Enhanced Payment Processing Service Tests
 * 
 * Tests for the integrated payment processing service with duplicate detection,
 * rate limiting, and comprehensive audit logging
 */

import { PaymentStatus, PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EnhancedPaymentContext, EnhancedPaymentProcessingService } from "../enhancedPaymentProcessingService";

// Mock the service dependencies
vi.mock('../duplicatePaymentDetectionService', () => ({
    createDuplicatePaymentDetectionService: vi.fn(() => ({
        detectDuplicatePayment: vi.fn(),
        generateIdempotencyKey: vi.fn(),
        storeIdempotencyKey: vi.fn(),
        checkIdempotencyKey: vi.fn(),
        cleanupExpiredIdempotencyKeys: vi.fn()
    }))
}));

vi.mock('../paymentAuditService', async (importOriginal) => {
    const actual = await importOriginal();
    return {
        ...actual,
        createPaymentAuditService: vi.fn(() => ({
            logPaymentEvent: vi.fn(),
            generatePaymentAuditSummary: vi.fn(),
            cleanupOldAuditLogs: vi.fn()
        }))
    };
});

vi.mock('../paymentRateLimitService', () => ({
    createPaymentRateLimitService: vi.fn(() => ({
        checkUserPaymentRateLimit: vi.fn(),
        checkIpPaymentRateLimit: vi.fn(),
        recordPaymentAttempt: vi.fn(),
        getRateLimitStats: vi.fn(),
        cleanupExpiredRecords: vi.fn()
    }))
}));

// Mock Prisma Client
const mockPrisma = {
    payment: {
        create: vi.fn()
    }
} as unknown as PrismaClient;

describe('EnhancedPaymentProcessingService', () => {
    let service: EnhancedPaymentProcessingService;
    let mockDuplicateService: any;
    let mockAuditService: any;
    let mockRateLimitService: any;

    const mockContext: EnhancedPaymentContext = {
        userId: 'user_123',
        subscriptionId: 'sub_123',
        amount: 1000,
        currency: 'INR',
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_123',
        razorpaySignature: 'signature_123',
        paymentMethod: 'card',
        ipAddress: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
        sessionId: 'session_123',
        metadata: { test: 'data' }
    };

    beforeEach(() => {
        service = new EnhancedPaymentProcessingService(mockPrisma);

        // Get the mocked services
        mockDuplicateService = (service as any).duplicateDetectionService;
        mockAuditService = (service as any).auditService;
        mockRateLimitService = (service as any).rateLimitService;

        vi.clearAllMocks();
    });

    describe('createPaymentOrder', () => {
        it('should create payment order successfully when all checks pass', async () => {
            // Mock rate limit checks - allow
            mockRateLimitService.checkUserPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 5,
                resetTime: new Date(),
                isBlocked: false
            });
            mockRateLimitService.checkIpPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 25,
                resetTime: new Date(),
                isBlocked: false
            });

            // Mock idempotency key generation and storage
            mockDuplicateService.generateIdempotencyKey.mockReturnValue('idempotency_key_123');
            mockDuplicateService.checkIdempotencyKey.mockResolvedValue(null); // No existing key
            mockDuplicateService.storeIdempotencyKey.mockResolvedValue(undefined);

            // Mock rate limit recording
            mockRateLimitService.recordPaymentAttempt.mockResolvedValue(undefined);

            // Mock audit logging
            mockAuditService.logPaymentEvent.mockResolvedValue('audit_123');

            const result = await service.createPaymentOrder(mockContext);

            expect(result.success).toBe(true);
            expect(result.orderId).toMatch(/^order_/);
            expect(result.amount).toBe(1000);
            expect(result.currency).toBe('INR');
            expect(result.idempotencyKey).toBe('idempotency_key_123');
            expect(result.auditLogId).toBe('audit_123');
            expect(result.message).toBe('Payment order created successfully');

            // Verify all services were called correctly
            expect(mockRateLimitService.checkUserPaymentRateLimit).toHaveBeenCalledWith({
                userId: 'user_123',
                ipAddress: '192.168.1.1',
                sessionId: 'session_123',
                userAgent: 'Mozilla/5.0'
            });
            expect(mockDuplicateService.storeIdempotencyKey).toHaveBeenCalledWith(
                'idempotency_key_123',
                expect.objectContaining({
                    userId: 'user_123',
                    amount: 1000,
                    currency: 'INR'
                })
            );
            expect(mockRateLimitService.recordPaymentAttempt).toHaveBeenCalledWith(
                expect.any(Object),
                true
            );
        });

        it('should return existing order when idempotency key exists', async () => {
            // Mock rate limit checks - allow
            mockRateLimitService.checkUserPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 5,
                resetTime: new Date(),
                isBlocked: false
            });
            mockRateLimitService.checkIpPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 25,
                resetTime: new Date(),
                isBlocked: false
            });

            // Mock existing idempotency key
            mockDuplicateService.generateIdempotencyKey.mockReturnValue('existing_key');
            mockDuplicateService.checkIdempotencyKey.mockResolvedValue({
                key: 'existing_key',
                paymentId: 'existing_payment_123',
                status: 'PENDING',
                expiresAt: new Date(),
                metadata: mockContext
            });

            // Mock audit logging
            mockAuditService.logPaymentEvent.mockResolvedValue('audit_idempotent');

            const result = await service.createPaymentOrder(mockContext);

            expect(result.success).toBe(true);
            expect(result.orderId).toBe('existing_payment_123');
            expect(result.idempotencyKey).toBe('existing_key');
            expect(result.message).toBe('Payment order already exists (idempotent)');

            // Should not store new key or record attempt
            expect(mockDuplicateService.storeIdempotencyKey).not.toHaveBeenCalled();
            expect(mockRateLimitService.recordPaymentAttempt).not.toHaveBeenCalled();
        });

        it('should throw error when user rate limit exceeded', async () => {
            // Mock rate limit checks - user blocked
            mockRateLimitService.checkUserPaymentRateLimit.mockResolvedValue({
                allowed: false,
                attemptsRemaining: 0,
                resetTime: new Date(),
                isBlocked: false
            });
            mockRateLimitService.checkIpPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 25,
                resetTime: new Date(),
                isBlocked: false
            });

            // Mock audit logging
            mockAuditService.logPaymentEvent.mockResolvedValue('audit_rate_limit');

            await expect(service.createPaymentOrder(mockContext)).rejects.toThrow(TRPCError);
            await expect(service.createPaymentOrder(mockContext)).rejects.toThrow('User rate limit exceeded');

            expect(mockAuditService.logPaymentEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'RATE_LIMIT_EXCEEDED',
                    result: 'FAILURE',
                    reason: 'User rate limit exceeded'
                })
            );
        });

        it('should throw error when IP rate limit exceeded', async () => {
            // Mock rate limit checks - IP blocked
            mockRateLimitService.checkUserPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 5,
                resetTime: new Date(),
                isBlocked: false
            });
            mockRateLimitService.checkIpPaymentRateLimit.mockResolvedValue({
                allowed: false,
                attemptsRemaining: 0,
                resetTime: new Date(),
                isBlocked: false
            });

            // Mock audit logging
            mockAuditService.logPaymentEvent.mockResolvedValue('audit_ip_limit');

            await expect(service.createPaymentOrder(mockContext)).rejects.toThrow(TRPCError);
            await expect(service.createPaymentOrder(mockContext)).rejects.toThrow('IP rate limit exceeded');
        });
    });

    describe('processPayment', () => {
        it('should process payment successfully when all checks pass', async () => {
            // Mock rate limit checks - allow
            mockRateLimitService.checkUserPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 5,
                resetTime: new Date(),
                isBlocked: false
            });
            mockRateLimitService.checkIpPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 25,
                resetTime: new Date(),
                isBlocked: false
            });

            // Mock duplicate detection - no duplicate
            mockDuplicateService.detectDuplicatePayment.mockResolvedValue({
                isDuplicate: false,
                confidence: 'LOW'
            });

            // Mock payment creation
            mockPrisma.payment.create = vi.fn().mockResolvedValue({
                id: 'payment_123'
            });

            // Mock rate limit recording
            mockRateLimitService.recordPaymentAttempt.mockResolvedValue(undefined);

            // Mock audit logging
            mockAuditService.logPaymentEvent.mockResolvedValue('audit_success');

            const result = await service.processPayment(mockContext);

            expect(result.success).toBe(true);
            expect(result.paymentId).toBe('payment_123');
            expect(result.orderId).toBe('order_123');
            expect(result.isDuplicate).toBe(false);
            expect(result.rateLimited).toBe(false);
            expect(result.auditLogId).toBe('audit_success');
            expect(result.message).toBe('Payment processed successfully');

            // Verify payment was created
            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    userId: 'user_123',
                    platformSubscriptionId: 'sub_123',
                    amount: 1000,
                    currency: 'INR',
                    status: PaymentStatus.CAPTURED,
                    providerOrderId: 'order_123',
                    providerPaymentId: 'pay_123',
                    providerSignature: 'signature_123'
                })
            });

            // Verify successful attempt was recorded
            expect(mockRateLimitService.recordPaymentAttempt).toHaveBeenCalledWith(
                expect.any(Object),
                true
            );
        });

        it('should reject payment when duplicate detected', async () => {
            // Mock rate limit checks - allow
            mockRateLimitService.checkUserPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 5,
                resetTime: new Date(),
                isBlocked: false
            });
            mockRateLimitService.checkIpPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 25,
                resetTime: new Date(),
                isBlocked: false
            });

            // Mock duplicate detection - duplicate found
            mockDuplicateService.detectDuplicatePayment.mockResolvedValue({
                isDuplicate: true,
                duplicatePaymentId: 'existing_payment_123',
                reason: 'Exact duplicate payment found',
                confidence: 'HIGH',
                metadata: { timeDifferenceMinutes: 2 }
            });

            // Mock audit logging
            mockAuditService.logPaymentEvent.mockResolvedValue('audit_duplicate');

            const result = await service.processPayment(mockContext);

            expect(result.success).toBe(false);
            expect(result.isDuplicate).toBe(true);
            expect(result.rateLimited).toBe(false);
            expect(result.auditLogId).toBe('audit_duplicate');
            expect(result.message).toContain('Duplicate payment detected');
            expect(result.metadata?.duplicatePaymentId).toBe('existing_payment_123');
            expect(result.metadata?.confidence).toBe('HIGH');

            // Should not create payment
            expect(mockPrisma.payment.create).not.toHaveBeenCalled();

            // Verify duplicate was logged
            expect(mockAuditService.logPaymentEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'DUPLICATE_DETECTED',
                    result: 'FAILURE',
                    reason: 'Exact duplicate payment found'
                })
            );
        });

        it('should reject payment when rate limited', async () => {
            // Mock rate limit checks - user blocked
            mockRateLimitService.checkUserPaymentRateLimit.mockResolvedValue({
                allowed: false,
                attemptsRemaining: 0,
                resetTime: new Date(),
                isBlocked: false
            });
            mockRateLimitService.checkIpPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 25,
                resetTime: new Date(),
                isBlocked: false
            });

            // Mock audit logging
            mockAuditService.logPaymentEvent.mockResolvedValue('audit_rate_limited');

            const result = await service.processPayment(mockContext);

            expect(result.success).toBe(false);
            expect(result.isDuplicate).toBe(false);
            expect(result.rateLimited).toBe(true);
            expect(result.auditLogId).toBe('audit_rate_limited');
            expect(result.message).toContain('User rate limit exceeded');

            // Should not check for duplicates or create payment
            expect(mockDuplicateService.detectDuplicatePayment).not.toHaveBeenCalled();
            expect(mockPrisma.payment.create).not.toHaveBeenCalled();
        });

        it('should handle payment processing errors gracefully', async () => {
            // Mock rate limit checks - allow
            mockRateLimitService.checkUserPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 5,
                resetTime: new Date(),
                isBlocked: false
            });
            mockRateLimitService.checkIpPaymentRateLimit.mockResolvedValue({
                allowed: true,
                attemptsRemaining: 25,
                resetTime: new Date(),
                isBlocked: false
            });

            // Mock duplicate detection - no duplicate
            mockDuplicateService.detectDuplicatePayment.mockResolvedValue({
                isDuplicate: false,
                confidence: 'LOW'
            });

            // Mock payment creation failure
            mockPrisma.payment.create = vi.fn().mockRejectedValue(new Error('Database error'));

            // Mock rate limit recording
            mockRateLimitService.recordPaymentAttempt.mockResolvedValue(undefined);

            // Mock audit logging
            mockAuditService.logPaymentEvent.mockResolvedValue('audit_error');

            const result = await service.processPayment(mockContext);

            expect(result.success).toBe(false);
            expect(result.isDuplicate).toBe(false);
            expect(result.rateLimited).toBe(false);
            expect(result.auditLogId).toBe('audit_error');
            expect(result.message).toBe('Database error');

            // Verify failed attempt was recorded
            expect(mockRateLimitService.recordPaymentAttempt).toHaveBeenCalledWith(
                expect.any(Object),
                false
            );

            // Verify error was logged
            expect(mockAuditService.logPaymentEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'PAYMENT_FAILED',
                    result: 'FAILURE',
                    reason: 'Database error'
                })
            );
        });
    });

    describe('validatePaymentSignature', () => {
        it('should validate payment signature successfully', async () => {
            // Mock audit logging
            mockAuditService.logPaymentEvent.mockResolvedValue('audit_signature_valid');

            const result = await service.validatePaymentSignature(
                'order_123',
                'pay_123',
                'valid_signature_123',
                mockContext
            );

            expect(result.valid).toBe(true);
            expect(result.auditLogId).toBe('audit_signature_valid');

            expect(mockAuditService.logPaymentEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'PAYMENT_AUTHORIZED',
                    result: 'SUCCESS',
                    reason: 'Payment signature validated'
                })
            );
        });

        it('should reject invalid payment signature', async () => {
            // Mock audit logging
            mockAuditService.logPaymentEvent.mockResolvedValue('audit_signature_invalid');

            const result = await service.validatePaymentSignature(
                'order_123',
                'pay_123',
                'invalid', // Too short signature
                mockContext
            );

            expect(result.valid).toBe(false);
            expect(result.auditLogId).toBe('audit_signature_invalid');

            expect(mockAuditService.logPaymentEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'SECURITY_VIOLATION',
                    result: 'FAILURE',
                    reason: 'Invalid payment signature'
                })
            );
        });
    });

    describe('getPaymentStats', () => {
        it('should return comprehensive payment statistics', async () => {
            const mockAuditSummary = {
                totalEvents: 100,
                successfulPayments: 80,
                failedPayments: 15,
                duplicatesDetected: 3,
                rateLimitViolations: 2,
                securityViolations: 0,
                averagePaymentAmount: 1500,
                topFailureReasons: [
                    { reason: 'Insufficient funds', count: 10 },
                    { reason: 'Invalid card', count: 5 }
                ],
                paymentMethodDistribution: [
                    { method: 'card', count: 60 },
                    { method: 'upi', count: 40 }
                ],
                hourlyDistribution: []
            };

            const mockRateLimitStats = {
                userAttempts: 150,
                ipAttempts: 200,
                blockedUsers: 5,
                blockedIps: 2,
                topBlockedUsers: [],
                topBlockedIps: []
            };

            mockAuditService.generatePaymentAuditSummary.mockResolvedValue(mockAuditSummary);
            mockRateLimitService.getRateLimitStats.mockResolvedValue(mockRateLimitStats);

            const stats = await service.getPaymentStats('user_123', 24);

            expect(stats.totalPayments).toBe(100);
            expect(stats.successfulPayments).toBe(80);
            expect(stats.failedPayments).toBe(15);
            expect(stats.duplicatesDetected).toBe(3);
            expect(stats.rateLimitViolations).toBe(2);
            expect(stats.rateLimitStats).toEqual(mockRateLimitStats);

            expect(mockAuditService.generatePaymentAuditSummary).toHaveBeenCalledWith(
                'user_123',
                expect.any(Date)
            );
            expect(mockRateLimitService.getRateLimitStats).toHaveBeenCalledWith(24);
        });
    });

    describe('performMaintenance', () => {
        it('should perform comprehensive maintenance cleanup', async () => {
            mockDuplicateService.cleanupExpiredIdempotencyKeys.mockResolvedValue(25);
            mockAuditService.cleanupOldAuditLogs.mockResolvedValue(150);
            mockRateLimitService.cleanupExpiredRecords.mockResolvedValue({
                attemptsDeleted: 75,
                blocksDeleted: 10
            });

            const result = await service.performMaintenance();

            expect(result.expiredKeysDeleted).toBe(25);
            expect(result.oldAuditLogsDeleted).toBe(150);
            expect(result.rateLimitRecordsDeleted).toBe(85); // 75 + 10

            expect(mockDuplicateService.cleanupExpiredIdempotencyKeys).toHaveBeenCalled();
            expect(mockAuditService.cleanupOldAuditLogs).toHaveBeenCalledWith(90);
            expect(mockRateLimitService.cleanupExpiredRecords).toHaveBeenCalled();
        });
    });
});