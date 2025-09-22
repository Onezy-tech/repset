/**
 * Payment Rate Limiting Service Tests
 * 
 * Tests for payment rate limiting and blocking functionality
 */

import { PrismaClient } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PaymentRateLimitService, RateLimitContext } from "../paymentRateLimitService";

// Mock Prisma Client
const mockPrisma = {
    payment: {
        count: vi.fn(),
        create: vi.fn(),
        findFirst: vi.fn(),
        findMany: vi.fn(),
        delete: vi.fn(),
        deleteMany: vi.fn()
    }
} as unknown as PrismaClient;

describe('PaymentRateLimitService', () => {
    let service: PaymentRateLimitService;

    const mockContext: RateLimitContext = {
        userId: 'user_123',
        ipAddress: '192.168.1.1',
        sessionId: 'session_123',
        userAgent: 'Mozilla/5.0'
    };

    beforeEach(() => {
        service = new PaymentRateLimitService(mockPrisma);
        vi.clearAllMocks();
    });

    describe('checkUserPaymentRateLimit', () => {
        it('should allow payments within rate limit', async () => {
            // Mock no existing blocks
            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(null);
            // Mock 5 attempts in the last hour (under limit of 10)
            mockPrisma.payment.count = vi.fn().mockResolvedValue(5);

            const result = await service.checkUserPaymentRateLimit(mockContext);

            expect(result.allowed).toBe(true);
            expect(result.attemptsRemaining).toBe(5); // 10 - 5 = 5
            expect(result.isBlocked).toBe(false);
            expect(result.resetTime).toBeInstanceOf(Date);
        });

        it('should block payments when rate limit exceeded', async () => {
            // Mock no existing blocks
            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(null);
            // Mock 15 attempts in the last hour (over limit of 10)
            mockPrisma.payment.count = vi.fn().mockResolvedValue(15);
            // Mock block creation
            mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'block_123' });

            const result = await service.checkUserPaymentRateLimit(mockContext);

            expect(result.allowed).toBe(false);
            expect(result.attemptsRemaining).toBe(0);
            expect(result.isBlocked).toBe(false); // Block is created after this check
            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    userId: mockContext.userId,
                    metadata: expect.objectContaining({
                        rateLimitBlock: true,
                        blockType: 'USER_BLOCK',
                        reason: 'Rate limit exceeded: userPaymentAttempts'
                    })
                })
            });
        });

        it('should return blocked status for already blocked users', async () => {
            const futureDate = new Date();
            futureDate.setMinutes(futureDate.getMinutes() + 30);

            const mockBlock = {
                id: 'block_123',
                metadata: {
                    rateLimitBlock: true,
                    blockType: 'USER_BLOCK',
                    reason: 'Rate limit exceeded',
                    expiresAt: futureDate.toISOString()
                }
            };

            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(mockBlock);

            const result = await service.checkUserPaymentRateLimit(mockContext);

            expect(result.allowed).toBe(false);
            expect(result.isBlocked).toBe(true);
            expect(result.blockExpiresAt).toEqual(futureDate);
        });
    });

    describe('checkIpPaymentRateLimit', () => {
        it('should allow payments from IP within rate limit', async () => {
            const ipAddress = '192.168.1.1';

            // Mock no existing blocks
            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(null);
            // Mock 25 attempts from IP (under limit of 50)
            mockPrisma.payment.count = vi.fn().mockResolvedValue(25);

            const result = await service.checkIpPaymentRateLimit(ipAddress, mockContext);

            expect(result.allowed).toBe(true);
            expect(result.attemptsRemaining).toBe(25); // 50 - 25 = 25
            expect(result.isBlocked).toBe(false);
        });

        it('should handle missing IP address gracefully', async () => {
            const result = await service.checkIpPaymentRateLimit('', mockContext);

            expect(result.allowed).toBe(true);
            expect(result.attemptsRemaining).toBe(999);
            expect(result.isBlocked).toBe(false);
        });

        it('should block IP when rate limit exceeded', async () => {
            const ipAddress = '192.168.1.1';

            // Mock no existing blocks
            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(null);
            // Mock 60 attempts from IP (over limit of 50)
            mockPrisma.payment.count = vi.fn().mockResolvedValue(60);
            // Mock block creation
            mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'ip_block_123' });

            const result = await service.checkIpPaymentRateLimit(ipAddress, mockContext);

            expect(result.allowed).toBe(false);
            expect(result.attemptsRemaining).toBe(0);
            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    metadata: expect.objectContaining({
                        rateLimitBlock: true,
                        blockType: 'IP_BLOCK',
                        ipAddress,
                        reason: 'Rate limit exceeded: ipPaymentAttempts'
                    })
                })
            });
        });
    });

    describe('checkPaymentMethodCreationRateLimit', () => {
        it('should allow payment method creation within rate limit', async () => {
            // Mock no existing blocks
            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(null);
            // Mock 3 payment method creations (under limit of 5)
            mockPrisma.payment.count = vi.fn().mockResolvedValue(3);

            const result = await service.checkPaymentMethodCreationRateLimit(mockContext);

            expect(result.allowed).toBe(true);
            expect(result.attemptsRemaining).toBe(2); // 5 - 3 = 2
            expect(result.isBlocked).toBe(false);
        });

        it('should block payment method creation when rate limit exceeded', async () => {
            // Mock no existing blocks
            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(null);
            // Mock 6 payment method creations (over limit of 5)
            mockPrisma.payment.count = vi.fn().mockResolvedValue(6);
            // Mock block creation
            mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'pm_block_123' });

            const result = await service.checkPaymentMethodCreationRateLimit(mockContext);

            expect(result.allowed).toBe(false);
            expect(result.attemptsRemaining).toBe(0);
        });
    });

    describe('checkFailedPaymentRateLimit', () => {
        it('should allow failed payments within rate limit', async () => {
            // Mock no existing blocks
            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(null);
            // Mock 3 failed payments (under limit of 5)
            mockPrisma.payment.count = vi.fn().mockResolvedValue(3);

            const result = await service.checkFailedPaymentRateLimit(mockContext);

            expect(result.allowed).toBe(true);
            expect(result.attemptsRemaining).toBe(2); // 5 - 3 = 2
            expect(result.isBlocked).toBe(false);
        });

        it('should block when too many failed payments', async () => {
            // Mock no existing blocks
            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(null);
            // Mock 6 failed payments (over limit of 5)
            mockPrisma.payment.count = vi.fn().mockResolvedValue(6);
            // Mock block creation
            mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'failed_block_123' });

            const result = await service.checkFailedPaymentRateLimit(mockContext);

            expect(result.allowed).toBe(false);
            expect(result.attemptsRemaining).toBe(0);
        });
    });

    describe('recordPaymentAttempt', () => {
        it('should record successful payment attempt', async () => {
            mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'attempt_123' });

            await service.recordPaymentAttempt(mockContext, true);

            expect(mockPrisma.payment.create).toHaveBeenCalledTimes(2); // User and IP attempts
            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    userId: mockContext.userId,
                    metadata: expect.objectContaining({
                        rateLimitAttempt: true,
                        configKey: 'userPaymentAttempts',
                        identifier: mockContext.userId,
                        ipAddress: mockContext.ipAddress,
                        sessionId: mockContext.sessionId,
                        userAgent: mockContext.userAgent
                    })
                })
            });
        });

        it('should record failed payment attempt with additional failed bucket', async () => {
            mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'attempt_123' });

            await service.recordPaymentAttempt(mockContext, false);

            expect(mockPrisma.payment.create).toHaveBeenCalledTimes(3); // User, IP, and failed attempts
            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    metadata: expect.objectContaining({
                        configKey: 'userFailedPayments'
                    })
                })
            });
        });

        it('should handle missing IP address gracefully', async () => {
            const contextWithoutIp = { ...mockContext, ipAddress: undefined };
            mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'attempt_123' });

            await service.recordPaymentAttempt(contextWithoutIp, true);

            expect(mockPrisma.payment.create).toHaveBeenCalledTimes(1); // Only user attempt
        });
    });

    describe('blockUser', () => {
        it('should create a user block record', async () => {
            const userId = 'user_123';
            const durationMinutes = 30;
            const reason = 'Suspicious activity';

            mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'block_123' });

            await service.blockUser(userId, durationMinutes, reason);

            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    userId,
                    metadata: expect.objectContaining({
                        rateLimitBlock: true,
                        blockType: 'USER_BLOCK',
                        reason,
                        expiresAt: expect.any(String)
                    })
                })
            });
        });
    });

    describe('blockIpAddress', () => {
        it('should create an IP block record', async () => {
            const ipAddress = '192.168.1.1';
            const durationMinutes = 60;
            const reason = 'Too many requests';

            mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'ip_block_123' });

            await service.blockIpAddress(ipAddress, durationMinutes, reason);

            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    metadata: expect.objectContaining({
                        rateLimitBlock: true,
                        blockType: 'IP_BLOCK',
                        ipAddress,
                        reason,
                        expiresAt: expect.any(String)
                    })
                })
            });
        });
    });

    describe('isUserBlocked', () => {
        it('should return false for non-blocked user', async () => {
            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(null);

            const result = await service.isUserBlocked('user_123');

            expect(result.blocked).toBe(false);
        });

        it('should return true for blocked user with valid block', async () => {
            const futureDate = new Date();
            futureDate.setMinutes(futureDate.getMinutes() + 30);

            const mockBlock = {
                id: 'block_123',
                metadata: {
                    rateLimitBlock: true,
                    reason: 'Rate limit exceeded',
                    expiresAt: futureDate.toISOString()
                }
            };

            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(mockBlock);

            const result = await service.isUserBlocked('user_123');

            expect(result.blocked).toBe(true);
            expect(result.expiresAt).toEqual(futureDate);
            expect(result.reason).toBe('Rate limit exceeded');
        });

        it('should clean up expired blocks and return false', async () => {
            const pastDate = new Date();
            pastDate.setMinutes(pastDate.getMinutes() - 30);

            const expiredBlock = {
                id: 'expired_block_123',
                metadata: {
                    rateLimitBlock: true,
                    reason: 'Rate limit exceeded',
                    expiresAt: pastDate.toISOString()
                }
            };

            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(expiredBlock);
            mockPrisma.payment.delete = vi.fn().mockResolvedValue(expiredBlock);

            const result = await service.isUserBlocked('user_123');

            expect(result.blocked).toBe(false);
            expect(mockPrisma.payment.delete).toHaveBeenCalledWith({
                where: { id: 'expired_block_123' }
            });
        });
    });

    describe('isIpBlocked', () => {
        it('should return false for non-blocked IP', async () => {
            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(null);

            const result = await service.isIpBlocked('192.168.1.1');

            expect(result.blocked).toBe(false);
        });

        it('should return true for blocked IP with valid block', async () => {
            const futureDate = new Date();
            futureDate.setMinutes(futureDate.getMinutes() + 60);

            const mockBlock = {
                id: 'ip_block_123',
                metadata: {
                    rateLimitBlock: true,
                    blockType: 'IP_BLOCK',
                    ipAddress: '192.168.1.1',
                    reason: 'Too many requests',
                    expiresAt: futureDate.toISOString()
                }
            };

            mockPrisma.payment.findFirst = vi.fn().mockResolvedValue(mockBlock);

            const result = await service.isIpBlocked('192.168.1.1');

            expect(result.blocked).toBe(true);
            expect(result.expiresAt).toEqual(futureDate);
            expect(result.reason).toBe('Too many requests');
        });
    });

    describe('getRateLimitStats', () => {
        it('should return comprehensive rate limit statistics', async () => {
            const mockAttempts = [
                { userId: 'user_1', metadata: { ipAddress: '192.168.1.1' } },
                { userId: 'user_1', metadata: { ipAddress: '192.168.1.1' } },
                { userId: 'user_2', metadata: { ipAddress: '192.168.1.2' } }
            ];

            const mockBlocks = [
                { userId: 'user_1', metadata: { blockType: 'USER_BLOCK' } },
                { userId: null, metadata: { blockType: 'IP_BLOCK' } }
            ];

            mockPrisma.payment.count = vi.fn()
                .mockResolvedValueOnce(100) // userAttempts
                .mockResolvedValueOnce(50); // ipAttempts

            mockPrisma.payment.findMany = vi.fn()
                .mockResolvedValueOnce(mockBlocks) // blocks
                .mockResolvedValueOnce(mockAttempts); // attempts

            const stats = await service.getRateLimitStats(24);

            expect(stats.userAttempts).toBe(100);
            expect(stats.ipAttempts).toBe(50);
            expect(stats.blockedUsers).toBe(1);
            expect(stats.blockedIps).toBe(1);
            expect(stats.topBlockedUsers).toEqual([
                { userId: 'user_1', attempts: 2 },
                { userId: 'user_2', attempts: 1 }
            ]);
            expect(stats.topBlockedIps).toEqual([
                { ipAddress: '192.168.1.1', attempts: 2 },
                { ipAddress: '192.168.1.2', attempts: 1 }
            ]);
        });
    });

    describe('cleanupExpiredRecords', () => {
        it('should clean up expired attempts and blocks', async () => {
            mockPrisma.payment.deleteMany = vi.fn()
                .mockResolvedValueOnce({ count: 50 }) // expired attempts
                .mockResolvedValueOnce({ count: 10 }); // expired blocks

            const result = await service.cleanupExpiredRecords();

            expect(result.attemptsDeleted).toBe(50);
            expect(result.blocksDeleted).toBe(10);
            expect(mockPrisma.payment.deleteMany).toHaveBeenCalledTimes(2);
        });
    });

    describe('recordPaymentMethodCreationAttempt', () => {
        it('should record payment method creation attempt', async () => {
            mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'pm_attempt_123' });

            await service.recordPaymentMethodCreationAttempt(mockContext);

            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    userId: mockContext.userId,
                    metadata: expect.objectContaining({
                        rateLimitAttempt: true,
                        configKey: 'userPaymentMethodCreation',
                        identifier: mockContext.userId
                    })
                })
            });
        });
    });

    describe('checkWebhookRateLimit', () => {
        it('should check webhook processing rate limit', async () => {
            const webhookEndpoint = '/api/webhooks/razorpay';

            // Mock no existing blocks (webhooks don't have blocks)
            mockPrisma.payment.count = vi.fn().mockResolvedValue(500); // Under limit of 1000

            const result = await service.checkWebhookRateLimit(webhookEndpoint);

            expect(result.allowed).toBe(true);
            expect(result.attemptsRemaining).toBe(500); // 1000 - 500 = 500
            expect(result.isBlocked).toBe(false);
        });
    });

    describe('recordWebhookAttempt', () => {
        it('should record webhook processing attempt', async () => {
            const webhookEndpoint = '/api/webhooks/razorpay';
            mockPrisma.payment.create = vi.fn().mockResolvedValue({ id: 'webhook_attempt_123' });

            await service.recordWebhookAttempt(webhookEndpoint);

            expect(mockPrisma.payment.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    userId: 'system',
                    metadata: expect.objectContaining({
                        rateLimitAttempt: true,
                        configKey: 'webhookProcessing',
                        identifier: webhookEndpoint,
                        userAgent: 'webhook-processor'
                    })
                })
            });
        });
    });
});