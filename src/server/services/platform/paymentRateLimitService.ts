/**
 * Payment Rate Limiting Service
 * 
 * Implements rate limiting for payment operations to prevent abuse
 * Requirements: 3.1, 3.2, 3.3, 10.2, 10.3
 */

import {  PrismaClient  } from "@/lib/prisma/generated/client";

export interface RateLimitConfig {
    maxAttempts: number;
    windowMinutes: number;
    blockDurationMinutes?: number;
}

export interface RateLimitResult {
    allowed: boolean;
    attemptsRemaining: number;
    resetTime: Date;
    isBlocked: boolean;
    blockExpiresAt?: Date;
}

export interface RateLimitContext {
    userId: string;
    ipAddress?: string;
    sessionId?: string;
    userAgent?: string;
}

export class PaymentRateLimitService {
    private readonly configs: Record<string, RateLimitConfig> = {
        // Payment attempts per user
        userPaymentAttempts: {
            maxAttempts: 10,
            windowMinutes: 60,
            blockDurationMinutes: 30
        },
        // Payment attempts per IP address
        ipPaymentAttempts: {
            maxAttempts: 50,
            windowMinutes: 60,
            blockDurationMinutes: 60
        },
        // Payment method creation per user
        userPaymentMethodCreation: {
            maxAttempts: 5,
            windowMinutes: 60,
            blockDurationMinutes: 15
        },
        // Failed payment attempts (more restrictive)
        userFailedPayments: {
            maxAttempts: 5,
            windowMinutes: 30,
            blockDurationMinutes: 60
        },
        // Webhook processing per endpoint
        webhookProcessing: {
            maxAttempts: 1000,
            windowMinutes: 60
        }
    };

    constructor(private prisma: PrismaClient) { }

    /**
     * Check if a payment attempt is allowed for a user
     */
    async checkUserPaymentRateLimit(context: RateLimitContext): Promise<RateLimitResult> {
        return this.checkRateLimit('userPaymentAttempts', context.userId, context);
    }

    /**
     * Check if a payment attempt is allowed for an IP address
     */
    async checkIpPaymentRateLimit(ipAddress: string, context: RateLimitContext): Promise<RateLimitResult> {
        if (!ipAddress) {
            return {
                allowed: true,
                attemptsRemaining: 999,
                resetTime: new Date(Date.now() + 60 * 60 * 1000),
                isBlocked: false
            };
        }

        return this.checkRateLimit('ipPaymentAttempts', ipAddress, context);
    }

    /**
     * Check if payment method creation is allowed for a user
     */
    async checkPaymentMethodCreationRateLimit(context: RateLimitContext): Promise<RateLimitResult> {
        return this.checkRateLimit('userPaymentMethodCreation', context.userId, context);
    }

    /**
     * Check if failed payment attempts exceed limit
     */
    async checkFailedPaymentRateLimit(context: RateLimitContext): Promise<RateLimitResult> {
        return this.checkRateLimit('userFailedPayments', context.userId, context);
    }

    /**
     * Check webhook processing rate limit
     */
    async checkWebhookRateLimit(webhookEndpoint: string): Promise<RateLimitResult> {
        return this.checkRateLimit('webhookProcessing', webhookEndpoint, {
            userId: 'system',
            userAgent: 'webhook-processor'
        });
    }

    /**
     * Record a payment attempt for rate limiting
     */
    async recordPaymentAttempt(context: RateLimitContext, success: boolean): Promise<void> {
        const attempts = [
            this.recordAttempt('userPaymentAttempts', context.userId, context),
            context.ipAddress ? this.recordAttempt('ipPaymentAttempts', context.ipAddress, context) : Promise.resolve()
        ];

        // If payment failed, also record in failed payments bucket
        if (!success) {
            attempts.push(this.recordAttempt('userFailedPayments', context.userId, context));
        }

        await Promise.all(attempts);
    }

    /**
     * Record a payment method creation attempt
     */
    async recordPaymentMethodCreationAttempt(context: RateLimitContext): Promise<void> {
        await this.recordAttempt('userPaymentMethodCreation', context.userId, context);
    }

    /**
     * Record a webhook processing attempt
     */
    async recordWebhookAttempt(webhookEndpoint: string): Promise<void> {
        await this.recordAttempt('webhookProcessing', webhookEndpoint, {
            userId: 'system',
            userAgent: 'webhook-processor'
        });
    }

    /**
     * Block a user temporarily due to suspicious activity
     */
    async blockUser(userId: string, durationMinutes: number, reason: string): Promise<void> {
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + durationMinutes);

        await this.prisma.payment.create({
            data: {
                providerOrderId: `block_${userId}_${Date.now()}`,
                amount: 0,
                currency: 'INR',
                status: 'FAILED',
                planScope: 'PLATFORM',
                userId,
                metadata: {
                    rateLimitBlock: true,
                    blockType: 'USER_BLOCK',
                    reason,
                    expiresAt: expiresAt.toISOString(),
                    createdAt: new Date().toISOString()
                }
            }
        });
    }

    /**
     * Block an IP address temporarily
     */
    async blockIpAddress(ipAddress: string, durationMinutes: number, reason: string): Promise<void> {
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + durationMinutes);

        await this.prisma.payment.create({
            data: {
                providerOrderId: `block_ip_${ipAddress.replace(/\./g, '_')}_${Date.now()}`,
                amount: 0,
                currency: 'INR',
                status: 'FAILED',
                planScope: 'PLATFORM',
                metadata: {
                    rateLimitBlock: true,
                    blockType: 'IP_BLOCK',
                    ipAddress,
                    reason,
                    expiresAt: expiresAt.toISOString(),
                    createdAt: new Date().toISOString()
                }
            }
        });
    }

    /**
     * Check if a user is currently blocked
     */
    async isUserBlocked(userId: string): Promise<{ blocked: boolean; expiresAt?: Date; reason?: string }> {
        const block = await this.prisma.payment.findFirst({
            where: {
                userId,
                metadata: {
                    path: ['rateLimitBlock'],
                    equals: true
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        if (!block || !block.metadata) {
            return { blocked: false };
        }

        const metadata = block.metadata as any;
        const expiresAt = new Date(metadata.expiresAt);

        if (expiresAt < new Date()) {
            // Block has expired, clean it up
            await this.cleanupExpiredBlock(block.id);
            return { blocked: false };
        }

        return {
            blocked: true,
            expiresAt,
            reason: metadata.reason
        };
    }

    /**
     * Check if an IP address is currently blocked
     */
    async isIpBlocked(ipAddress: string): Promise<{ blocked: boolean; expiresAt?: Date; reason?: string }> {
        const block = await this.prisma.payment.findFirst({
            where: {
                AND: [
                    {
                        metadata: {
                            path: ['rateLimitBlock'],
                            equals: true
                        }
                    },
                    {
                        metadata: {
                            path: ['ipAddress'],
                            equals: ipAddress
                        }
                    }
                ]
            },
            orderBy: { createdAt: 'desc' }
        });

        if (!block || !block.metadata) {
            return { blocked: false };
        }

        const metadata = block.metadata as any;
        const expiresAt = new Date(metadata.expiresAt);

        if (expiresAt < new Date()) {
            // Block has expired, clean it up
            await this.cleanupExpiredBlock(block.id);
            return { blocked: false };
        }

        return {
            blocked: true,
            expiresAt,
            reason: metadata.reason
        };
    }

    /**
     * Get rate limit statistics for monitoring
     */
    async getRateLimitStats(hours: number = 24): Promise<{
        userAttempts: number;
        ipAttempts: number;
        blockedUsers: number;
        blockedIps: number;
        topBlockedUsers: Array<{ userId: string; attempts: number }>;
        topBlockedIps: Array<{ ipAddress: string; attempts: number }>;
    }> {
        const since = new Date();
        since.setHours(since.getHours() - hours);

        const [userAttempts, ipAttempts, blocks] = await Promise.all([
            this.prisma.payment.count({
                where: {
                    metadata: {
                        path: ['rateLimitAttempt'],
                        equals: true
                    },
                    createdAt: { gte: since }
                }
            }),
            this.prisma.payment.count({
                where: {
                    metadata: {
                        path: ['rateLimitAttempt'],
                        equals: true
                    },
                    createdAt: { gte: since }
                }
            }),
            this.prisma.payment.findMany({
                where: {
                    metadata: {
                        path: ['rateLimitBlock'],
                        equals: true
                    },
                    createdAt: { gte: since }
                },
                select: {
                    userId: true,
                    metadata: true
                }
            })
        ]);

        const userBlocks = blocks.filter(b => b.userId);
        const ipBlocks = blocks.filter(b => {
            const metadata = b.metadata as any;
            return metadata?.blockType === 'IP_BLOCK';
        });

        // Count attempts by user and IP
        const userAttemptCounts: Record<string, number> = {};
        const ipAttemptCounts: Record<string, number> = {};

        const attempts = await this.prisma.payment.findMany({
            where: {
                metadata: {
                    path: ['rateLimitAttempt'],
                    equals: true
                },
                createdAt: { gte: since }
            },
            select: {
                userId: true,
                metadata: true
            }
        });

        for (const attempt of attempts) {
            if (attempt.userId) {
                userAttemptCounts[attempt.userId] = (userAttemptCounts[attempt.userId] || 0) + 1;
            }
            const metadata = attempt.metadata as any;
            if (metadata?.ipAddress) {
                ipAttemptCounts[metadata.ipAddress] = (ipAttemptCounts[metadata.ipAddress] || 0) + 1;
            }
        }

        return {
            userAttempts,
            ipAttempts,
            blockedUsers: userBlocks.length,
            blockedIps: ipBlocks.length,
            topBlockedUsers: Object.entries(userAttemptCounts)
                .map(([userId, attempts]) => ({ userId, attempts }))
                .sort((a, b) => b.attempts - a.attempts)
                .slice(0, 10),
            topBlockedIps: Object.entries(ipAttemptCounts)
                .map(([ipAddress, attempts]) => ({ ipAddress, attempts }))
                .sort((a, b) => b.attempts - a.attempts)
                .slice(0, 10)
        };
    }

    /**
     * Clean up expired rate limit records
     */
    async cleanupExpiredRecords(): Promise<{ attemptsDeleted: number; blocksDeleted: number }> {
        const oneDayAgo = new Date();
        oneDayAgo.setDate(oneDayAgo.getDate() - 1);

        const [attemptsResult, blocksResult] = await Promise.all([
            // Clean up old rate limit attempts
            this.prisma.payment.deleteMany({
                where: {
                    metadata: {
                        path: ['rateLimitAttempt'],
                        equals: true
                    },
                    createdAt: { lt: oneDayAgo }
                }
            }),
            // Clean up expired blocks
            this.prisma.payment.deleteMany({
                where: {
                    AND: [
                        {
                            metadata: {
                                path: ['rateLimitBlock'],
                                equals: true
                            }
                        },
                        {
                            metadata: {
                                path: ['expiresAt'],
                                lt: new Date().toISOString()
                            }
                        }
                    ]
                }
            })
        ]);

        return {
            attemptsDeleted: attemptsResult.count,
            blocksDeleted: blocksResult.count
        };
    }

    /**
     * Generic rate limit checker
     */
    private async checkRateLimit(configKey: string, identifier: string, context: RateLimitContext): Promise<RateLimitResult> {
        const config = this.configs[configKey];
        if (!config) {
            throw new Error(`Rate limit config not found: ${configKey}`);
        }

        // Check if blocked first
        const blockCheck = configKey.includes('user')
            ? await this.isUserBlocked(context.userId)
            : configKey.includes('ip') && context.ipAddress
                ? await this.isIpBlocked(context.ipAddress)
                : { blocked: false };

        if (blockCheck.blocked) {
            return {
                allowed: false,
                attemptsRemaining: 0,
                resetTime: blockCheck.expiresAt || new Date(),
                isBlocked: true,
                blockExpiresAt: blockCheck.expiresAt
            };
        }

        // Check rate limit window
        const windowStart = new Date();
        windowStart.setMinutes(windowStart.getMinutes() - config.windowMinutes);

        const attempts = await this.prisma.payment.count({
            where: {
                metadata: {
                    path: ['rateLimitAttempt'],
                    equals: true
                },
                AND: [
                    {
                        metadata: {
                            path: ['configKey'],
                            equals: configKey
                        }
                    },
                    {
                        metadata: {
                            path: ['identifier'],
                            equals: identifier
                        }
                    }
                ],
                createdAt: { gte: windowStart }
            }
        });

        const attemptsRemaining = Math.max(0, config.maxAttempts - attempts);
        const resetTime = new Date();
        resetTime.setMinutes(resetTime.getMinutes() + config.windowMinutes);

        const allowed = attempts < config.maxAttempts;

        // If limit exceeded and block duration is configured, create a block
        if (!allowed && config.blockDurationMinutes) {
            if (configKey.includes('user')) {
                await this.blockUser(context.userId, config.blockDurationMinutes, `Rate limit exceeded: ${configKey}`);
            } else if (configKey.includes('ip') && context.ipAddress) {
                await this.blockIpAddress(context.ipAddress, config.blockDurationMinutes, `Rate limit exceeded: ${configKey}`);
            }
        }

        return {
            allowed,
            attemptsRemaining,
            resetTime,
            isBlocked: false
        };
    }

    /**
     * Record a rate limit attempt
     */
    private async recordAttempt(configKey: string, identifier: string, context: RateLimitContext): Promise<void> {
        await this.prisma.payment.create({
            data: {
                providerOrderId: `ratelimit_${configKey}_${identifier}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
                amount: 0,
                currency: 'INR',
                status: 'PENDING',
                planScope: 'PLATFORM',
                userId: context.userId,
                metadata: {
                    rateLimitAttempt: true,
                    configKey,
                    identifier,
                    ipAddress: context.ipAddress,
                    sessionId: context.sessionId,
                    userAgent: context.userAgent,
                    timestamp: new Date().toISOString()
                }
            }
        });
    }

    /**
     * Clean up an expired block
     */
    private async cleanupExpiredBlock(blockId: string): Promise<void> {
        await this.prisma.payment.delete({
            where: { id: blockId }
        });
    }
}

/**
 * Singleton instance for the payment rate limit service
 */
let paymentRateLimitServiceInstance: PaymentRateLimitService | null = null;

export const createPaymentRateLimitService = (prisma: PrismaClient): PaymentRateLimitService => {
    if (!paymentRateLimitServiceInstance) {
        paymentRateLimitServiceInstance = new PaymentRateLimitService(prisma);
    }
    return paymentRateLimitServiceInstance;
};
