/**
 * Duplicate Payment Detection Service
 * 
 * Implements comprehensive duplicate payment detection and prevention mechanisms
 * Requirements: 3.1, 3.2, 3.3, 7.1, 7.2, 10.2, 10.3
 */

import {  PaymentStatus, PrismaClient  } from "@/lib/prisma/generated/client";

export interface DuplicateDetectionResult {
    isDuplicate: boolean;
    duplicatePaymentId?: string;
    reason?: string;
    confidence: 'HIGH' | 'MEDIUM' | 'LOW';
    metadata?: Record<string, any>;
}

export interface PaymentAttemptContext {
    userId: string;
    amount: number;
    currency: string;
    subscriptionId?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    userAgent?: string;
    ipAddress?: string;
    sessionId?: string;
    [key: string]: any; // Make it JSON-serializable for Prisma
}

export interface IdempotencyKeyData {
    key: string;
    paymentId?: string;
    status: 'PENDING' | 'COMPLETED' | 'FAILED';
    expiresAt: Date;
    metadata?: Record<string, any>;
}

export class DuplicatePaymentDetectionService {
    private readonly DUPLICATE_DETECTION_WINDOW_MINUTES = 30;
    private readonly IDEMPOTENCY_KEY_EXPIRY_HOURS = 24;
    private readonly MAX_PAYMENT_ATTEMPTS_PER_HOUR = 10;

    constructor(private prisma: PrismaClient) { }

    /**
     * Check if a payment attempt is a duplicate
     */
    async detectDuplicatePayment(context: PaymentAttemptContext): Promise<DuplicateDetectionResult> {
        const checks = await Promise.all([
            this.checkExactDuplicate(context),
            this.checkSimilarPayments(context),
            this.checkRazorpayDuplicates(context),
            this.checkSessionDuplicates(context)
        ]);

        // Find the highest confidence duplicate
        const duplicates = checks.filter(check => check.isDuplicate);
        if (duplicates.length === 0) {
            return {
                isDuplicate: false,
                confidence: 'LOW'
            };
        }

        // Return the highest confidence duplicate
        const highestConfidence = duplicates.reduce((prev, current) => {
            const confidenceOrder = { 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
            return confidenceOrder[current.confidence] > confidenceOrder[prev.confidence] ? current : prev;
        });

        return highestConfidence;
    }

    /**
     * Generate an idempotency key for payment operations
     */
    generateIdempotencyKey(context: PaymentAttemptContext): string {
        const keyComponents = [
            context.userId,
            context.amount.toString(),
            context.currency,
            context.subscriptionId || '',
            context.razorpayOrderId || '',
            Date.now().toString().slice(0, -3) // Remove last 3 digits for minute-level grouping
        ];

        return `payment_${Buffer.from(keyComponents.join('|')).toString('base64')}`;
    }

    /**
     * Store idempotency key with payment context
     */
    async storeIdempotencyKey(key: string, context: PaymentAttemptContext): Promise<void> {
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + this.IDEMPOTENCY_KEY_EXPIRY_HOURS);

        // Store in a simple JSON field in the database
        // In a production system, you might want to use Redis for better performance
        await this.prisma.payment.upsert({
            where: { providerOrderId: `idempotency_${key}` },
            update: {
                metadata: {
                    idempotencyKey: key,
                    context,
                    expiresAt: expiresAt.toISOString(),
                    status: 'PENDING'
                }
            },
            create: {
                providerOrderId: `idempotency_${key}`,
                amount: context.amount,
                currency: context.currency,
                status: PaymentStatus.PENDING,
                planScope: 'PLATFORM',
                userId: context.userId,
                platformSubscriptionId: context.subscriptionId,
                metadata: {
                    idempotencyKey: key,
                    context,
                    expiresAt: expiresAt.toISOString(),
                    status: 'PENDING'
                }
            }
        });
    }

    /**
     * Check if idempotency key exists and return associated payment
     */
    async checkIdempotencyKey(key: string): Promise<IdempotencyKeyData | null> {
        const payment = await this.prisma.payment.findUnique({
            where: { providerOrderId: `idempotency_${key}` }
        });

        if (!payment || !payment.metadata) {
            return null;
        }

        const metadata = payment.metadata as any;
        const expiresAt = new Date(metadata.expiresAt);

        if (expiresAt < new Date()) {
            // Key has expired, clean it up
            await this.cleanupExpiredIdempotencyKey(key);
            return null;
        }

        return {
            key,
            paymentId: payment.id,
            status: metadata.status || 'PENDING',
            expiresAt,
            metadata: metadata.context
        };
    }

    /**
     * Update idempotency key status
     */
    async updateIdempotencyKeyStatus(key: string, status: 'COMPLETED' | 'FAILED', paymentId?: string): Promise<void> {
        const payment = await this.prisma.payment.findUnique({
            where: { providerOrderId: `idempotency_${key}` }
        });

        if (payment && payment.metadata) {
            const metadata = payment.metadata as any;
            metadata.status = status;
            if (paymentId) {
                metadata.actualPaymentId = paymentId;
            }

            await this.prisma.payment.update({
                where: { id: payment.id },
                data: { metadata }
            });
        }
    }

    /**
     * Check payment attempt rate limiting for a user
     */
    async checkPaymentAttemptRateLimit(userId: string): Promise<{ allowed: boolean; attemptsRemaining: number; resetTime: Date }> {
        const oneHourAgo = new Date();
        oneHourAgo.setHours(oneHourAgo.getHours() - 1);

        const recentAttempts = await this.prisma.payment.count({
            where: {
                userId,
                createdAt: {
                    gte: oneHourAgo
                },
                OR: [
                    { status: PaymentStatus.PENDING },
                    { status: PaymentStatus.FAILED },
                    { status: PaymentStatus.CAPTURED }
                ]
            }
        });

        const attemptsRemaining = Math.max(0, this.MAX_PAYMENT_ATTEMPTS_PER_HOUR - recentAttempts);
        const resetTime = new Date();
        resetTime.setHours(resetTime.getHours() + 1);

        return {
            allowed: recentAttempts < this.MAX_PAYMENT_ATTEMPTS_PER_HOUR,
            attemptsRemaining,
            resetTime
        };
    }

    /**
     * Log payment attempt for audit purposes
     */
    async logPaymentAttempt(context: PaymentAttemptContext, result: 'SUCCESS' | 'FAILURE' | 'DUPLICATE', reason?: string): Promise<void> {
        // Create a comprehensive audit log entry
        await this.prisma.payment.create({
            data: {
                providerOrderId: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                amount: context.amount,
                currency: context.currency,
                status: result === 'SUCCESS' ? PaymentStatus.CAPTURED : PaymentStatus.FAILED,
                planScope: 'PLATFORM',
                userId: context.userId,
                platformSubscriptionId: context.subscriptionId,
                metadata: {
                    auditLog: true,
                    attemptResult: result,
                    reason,
                    context,
                    timestamp: new Date().toISOString(),
                    userAgent: context.userAgent,
                    ipAddress: context.ipAddress,
                    sessionId: context.sessionId
                }
            }
        });
    }

    /**
     * Clean up expired idempotency keys
     */
    async cleanupExpiredIdempotencyKeys(): Promise<number> {
        const result = await this.prisma.payment.deleteMany({
            where: {
                providerOrderId: {
                    startsWith: 'idempotency_'
                },
                metadata: {
                    path: ['expiresAt'],
                    lt: new Date().toISOString()
                }
            }
        });

        return result.count;
    }

    /**
     * Check for exact duplicate payments (same user, amount, subscription within time window)
     */
    private async checkExactDuplicate(context: PaymentAttemptContext): Promise<DuplicateDetectionResult> {
        const timeWindow = new Date();
        timeWindow.setMinutes(timeWindow.getMinutes() - this.DUPLICATE_DETECTION_WINDOW_MINUTES);

        const existingPayment = await this.prisma.payment.findFirst({
            where: {
                userId: context.userId,
                amount: context.amount,
                currency: context.currency,
                platformSubscriptionId: context.subscriptionId,
                createdAt: {
                    gte: timeWindow
                },
                status: {
                    in: [PaymentStatus.PENDING, PaymentStatus.CAPTURED]
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        if (existingPayment) {
            return {
                isDuplicate: true,
                duplicatePaymentId: existingPayment.id,
                reason: 'Exact duplicate payment found within time window',
                confidence: 'HIGH',
                metadata: {
                    originalPaymentTime: existingPayment.createdAt,
                    timeDifferenceMinutes: Math.round((Date.now() - existingPayment.createdAt.getTime()) / (1000 * 60))
                }
            };
        }

        return { isDuplicate: false, confidence: 'LOW' };
    }

    /**
     * Check for similar payments (same user, similar amount, within time window)
     */
    private async checkSimilarPayments(context: PaymentAttemptContext): Promise<DuplicateDetectionResult> {
        const timeWindow = new Date();
        timeWindow.setMinutes(timeWindow.getMinutes() - this.DUPLICATE_DETECTION_WINDOW_MINUTES);

        // Check for payments within 5% of the amount
        const amountTolerance = context.amount * 0.05;
        const minAmount = context.amount - amountTolerance;
        const maxAmount = context.amount + amountTolerance;

        const similarPayments = await this.prisma.payment.findMany({
            where: {
                userId: context.userId,
                amount: {
                    gte: minAmount,
                    lte: maxAmount
                },
                currency: context.currency,
                createdAt: {
                    gte: timeWindow
                },
                status: {
                    in: [PaymentStatus.PENDING, PaymentStatus.CAPTURED]
                }
            },
            orderBy: { createdAt: 'desc' },
            take: 5
        });

        if (similarPayments.length > 0) {
            const mostRecent = similarPayments[0];
            const timeDifference = Math.round((Date.now() - mostRecent!.createdAt.getTime()) / (1000 * 60));

            // Higher confidence if very recent and very similar amount
            const confidence = timeDifference < 5 && Math.abs(mostRecent!.amount - context.amount) < 1 ? 'HIGH' : 'MEDIUM';

            return {
                isDuplicate: true,
                duplicatePaymentId: mostRecent!.id,
                reason: 'Similar payment found within time window',
                confidence,
                metadata: {
                    originalAmount: mostRecent!.amount,
                    amountDifference: Math.abs(mostRecent!.amount - context.amount),
                    timeDifferenceMinutes: timeDifference,
                    similarPaymentsCount: similarPayments.length
                }
            };
        }

        return { isDuplicate: false, confidence: 'LOW' };
    }

    /**
     * Check for Razorpay-specific duplicates
     */
    private async checkRazorpayDuplicates(context: PaymentAttemptContext): Promise<DuplicateDetectionResult> {
        if (!context.razorpayOrderId && !context.razorpayPaymentId) {
            return { isDuplicate: false, confidence: 'LOW' };
        }

        const whereConditions: any[] = [];

        if (context.razorpayOrderId) {
            whereConditions.push({ providerOrderId: context.razorpayOrderId });
        }

        if (context.razorpayPaymentId) {
            whereConditions.push({ providerPaymentId: context.razorpayPaymentId });
        }

        const existingPayment = await this.prisma.payment.findFirst({
            where: {
                OR: whereConditions,
                status: {
                    in: [PaymentStatus.PENDING, PaymentStatus.CAPTURED]
                }
            }
        });

        if (existingPayment) {
            return {
                isDuplicate: true,
                duplicatePaymentId: existingPayment.id,
                reason: 'Razorpay order/payment ID already exists',
                confidence: 'HIGH',
                metadata: {
                    matchedOrderId: context.razorpayOrderId === existingPayment.providerOrderId,
                    matchedPaymentId: context.razorpayPaymentId === existingPayment.providerPaymentId
                }
            };
        }

        return { isDuplicate: false, confidence: 'LOW' };
    }

    /**
     * Check for session-based duplicates
     */
    private async checkSessionDuplicates(context: PaymentAttemptContext): Promise<DuplicateDetectionResult> {
        if (!context.sessionId) {
            return { isDuplicate: false, confidence: 'LOW' };
        }

        const timeWindow = new Date();
        timeWindow.setMinutes(timeWindow.getMinutes() - 10); // Shorter window for session duplicates

        const sessionPayments = await this.prisma.payment.findMany({
            where: {
                metadata: {
                    path: ['sessionId'],
                    equals: context.sessionId
                },
                createdAt: {
                    gte: timeWindow
                },
                status: {
                    in: [PaymentStatus.PENDING, PaymentStatus.CAPTURED]
                }
            },
            orderBy: { createdAt: 'desc' },
            take: 3
        });

        if (sessionPayments.length > 0) {
            const mostRecent = sessionPayments[0];
            return {
                isDuplicate: true,
                duplicatePaymentId: mostRecent!.id,
                reason: 'Multiple payments from same session within short time window',
                confidence: 'MEDIUM',
                metadata: {
                    sessionPaymentsCount: sessionPayments.length,
                    timeDifferenceMinutes: Math.round((Date.now() - mostRecent!.createdAt.getTime()) / (1000 * 60))
                }
            };
        }

        return { isDuplicate: false, confidence: 'LOW' };
    }

    /**
     * Clean up a specific expired idempotency key
     */
    private async cleanupExpiredIdempotencyKey(key: string): Promise<void> {
        await this.prisma.payment.deleteMany({
            where: {
                providerOrderId: `idempotency_${key}`
            }
        });
    }
}

/**
 * Singleton instance for the duplicate payment detection service
 */
let duplicatePaymentDetectionServiceInstance: DuplicatePaymentDetectionService | null = null;

export const createDuplicatePaymentDetectionService = (prisma: PrismaClient): DuplicatePaymentDetectionService => {
    if (!duplicatePaymentDetectionServiceInstance) {
        duplicatePaymentDetectionServiceInstance = new DuplicatePaymentDetectionService(prisma);
    }
    return duplicatePaymentDetectionServiceInstance;
};
