/**
 * Enhanced Payment Processing Service
 * 
 * Integrates duplicate detection, rate limiting, and comprehensive audit logging
 * Requirements: 3.1, 3.2, 3.3, 7.1, 7.2, 10.2, 10.3
 */

import {  PaymentStatus, PrismaClient  } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { PaymentAttemptContext, createDuplicatePaymentDetectionService } from "./duplicatePaymentDetectionService";
import { PaymentAuditAction, createPaymentAuditService } from "./paymentAuditService";
import { RateLimitContext, createPaymentRateLimitService } from "./paymentRateLimitService";

export interface EnhancedPaymentContext {
    userId: string;
    subscriptionId?: string;
    amount: number;
    currency: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    paymentMethod?: string;
    ipAddress?: string;
    userAgent?: string;
    sessionId?: string;
    metadata?: Record<string, any>;
}

export interface PaymentProcessingResult {
    success: boolean;
    paymentId?: string;
    orderId?: string;
    isDuplicate: boolean;
    rateLimited: boolean;
    auditLogId: string;
    message: string;
    metadata?: Record<string, any>;
}

export interface PaymentOrderCreationResult {
    success: boolean;
    orderId: string;
    amount: number;
    currency: string;
    idempotencyKey: string;
    auditLogId: string;
    message: string;
}

export class EnhancedPaymentProcessingService {
    private duplicateDetectionService;
    private auditService;
    private rateLimitService;

    constructor(private prisma: PrismaClient) {
        this.duplicateDetectionService = createDuplicatePaymentDetectionService(prisma);
        this.auditService = createPaymentAuditService(prisma);
        this.rateLimitService = createPaymentRateLimitService(prisma);
    }

    /**
     * Create a payment order with duplicate detection and rate limiting
     */
    async createPaymentOrder(context: EnhancedPaymentContext): Promise<PaymentOrderCreationResult> {
        const startTime = Date.now();
        let auditLogId = '';

        try {
            // 1. Rate limiting check
            const rateLimitContext: RateLimitContext = {
                userId: context.userId,
                ipAddress: context.ipAddress,
                sessionId: context.sessionId,
                userAgent: context.userAgent
            };

            const [userRateLimit, ipRateLimit] = await Promise.all([
                this.rateLimitService.checkUserPaymentRateLimit(rateLimitContext),
                context.ipAddress ? this.rateLimitService.checkIpPaymentRateLimit(context.ipAddress, rateLimitContext) : Promise.resolve({ allowed: true, attemptsRemaining: 999, resetTime: new Date(), isBlocked: false })
            ]);

            if (!userRateLimit.allowed || !ipRateLimit.allowed) {
                const rateLimitReason = !userRateLimit.allowed ? 'User rate limit exceeded' : 'IP rate limit exceeded';

                auditLogId = await this.auditService.logPaymentEvent({
                    userId: context.userId,
                    subscriptionId: context.subscriptionId,
                    action: PaymentAuditAction.RATE_LIMIT_EXCEEDED,
                    result: 'FAILURE',
                    amount: context.amount,
                    currency: context.currency,
                    reason: rateLimitReason,
                    ipAddress: context.ipAddress,
                    userAgent: context.userAgent,
                    sessionId: context.sessionId,
                    metadata: {
                        userRateLimit,
                        ipRateLimit,
                        processingTimeMs: Date.now() - startTime
                    }
                });

                throw new TRPCError({
                    code: 'TOO_MANY_REQUESTS',
                    message: `${rateLimitReason}. Please try again later.`,
                    cause: { userRateLimit, ipRateLimit }
                });
            }

            // 2. Generate idempotency key
            const paymentAttemptContext: PaymentAttemptContext = {
                userId: context.userId,
                amount: context.amount,
                currency: context.currency,
                subscriptionId: context.subscriptionId,
                razorpayOrderId: context.razorpayOrderId,
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
                sessionId: context.sessionId
            };

            const idempotencyKey = this.duplicateDetectionService.generateIdempotencyKey(paymentAttemptContext);

            // 3. Check if idempotency key already exists
            const existingKey = await this.duplicateDetectionService.checkIdempotencyKey(idempotencyKey);
            if (existingKey) {
                auditLogId = await this.auditService.logPaymentEvent({
                    userId: context.userId,
                    subscriptionId: context.subscriptionId,
                    action: PaymentAuditAction.IDEMPOTENCY_KEY_USED,
                    result: 'SUCCESS',
                    amount: context.amount,
                    currency: context.currency,
                    reason: 'Idempotency key reused',
                    ipAddress: context.ipAddress,
                    userAgent: context.userAgent,
                    sessionId: context.sessionId,
                    metadata: {
                        idempotencyKey,
                        existingPaymentId: existingKey.paymentId,
                        existingStatus: existingKey.status,
                        processingTimeMs: Date.now() - startTime
                    }
                });

                return {
                    success: true,
                    orderId: existingKey.paymentId || idempotencyKey,
                    amount: context.amount,
                    currency: context.currency,
                    idempotencyKey,
                    auditLogId,
                    message: 'Payment order already exists (idempotent)'
                };
            }

            // 4. Store idempotency key
            await this.duplicateDetectionService.storeIdempotencyKey(idempotencyKey, paymentAttemptContext);

            // 5. Create actual payment order (this would integrate with Razorpay)
            const orderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

            // 6. Record rate limit attempt
            await this.rateLimitService.recordPaymentAttempt(rateLimitContext, true);

            // 7. Log successful order creation
            auditLogId = await this.auditService.logPaymentEvent({
                userId: context.userId,
                subscriptionId: context.subscriptionId,
                action: PaymentAuditAction.PAYMENT_INITIATED,
                result: 'SUCCESS',
                amount: context.amount,
                currency: context.currency,
                providerTransactionId: orderId,
                paymentMethod: context.paymentMethod,
                reason: 'Payment order created successfully',
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
                sessionId: context.sessionId,
                metadata: {
                    idempotencyKey,
                    processingTimeMs: Date.now() - startTime,
                    ...context.metadata
                }
            });

            return {
                success: true,
                orderId,
                amount: context.amount,
                currency: context.currency,
                idempotencyKey,
                auditLogId,
                message: 'Payment order created successfully'
            };

        } catch (error) {
            // Log error if not already logged
            if (!auditLogId) {
                auditLogId = await this.auditService.logPaymentEvent({
                    userId: context.userId,
                    subscriptionId: context.subscriptionId,
                    action: PaymentAuditAction.PAYMENT_INITIATED,
                    result: 'FAILURE',
                    amount: context.amount,
                    currency: context.currency,
                    reason: error instanceof Error ? error.message : 'Unknown error',
                    ipAddress: context.ipAddress,
                    userAgent: context.userAgent,
                    sessionId: context.sessionId,
                    metadata: {
                        processingTimeMs: Date.now() - startTime,
                        error: error instanceof Error ? error.message : 'Unknown error'
                    }
                });
            }

            throw error;
        }
    }

    /**
     * Process a payment with comprehensive duplicate detection and validation
     */
    async processPayment(context: EnhancedPaymentContext): Promise<PaymentProcessingResult> {
        const startTime = Date.now();
        let auditLogId = '';

        try {
            // 1. Rate limiting check
            const rateLimitContext: RateLimitContext = {
                userId: context.userId,
                ipAddress: context.ipAddress,
                sessionId: context.sessionId,
                userAgent: context.userAgent
            };

            const [userRateLimit, ipRateLimit] = await Promise.all([
                this.rateLimitService.checkUserPaymentRateLimit(rateLimitContext),
                context.ipAddress ? this.rateLimitService.checkIpPaymentRateLimit(context.ipAddress, rateLimitContext) : Promise.resolve({ allowed: true, attemptsRemaining: 999, resetTime: new Date(), isBlocked: false })
            ]);

            if (!userRateLimit.allowed || !ipRateLimit.allowed) {
                const rateLimitReason = !userRateLimit.allowed ? 'User rate limit exceeded' : 'IP rate limit exceeded';

                auditLogId = await this.auditService.logPaymentEvent({
                    userId: context.userId,
                    subscriptionId: context.subscriptionId,
                    action: PaymentAuditAction.RATE_LIMIT_EXCEEDED,
                    result: 'FAILURE',
                    amount: context.amount,
                    currency: context.currency,
                    providerTransactionId: context.razorpayPaymentId,
                    reason: rateLimitReason,
                    ipAddress: context.ipAddress,
                    userAgent: context.userAgent,
                    sessionId: context.sessionId,
                    metadata: {
                        userRateLimit,
                        ipRateLimit,
                        processingTimeMs: Date.now() - startTime
                    }
                });

                return {
                    success: false,
                    isDuplicate: false,
                    rateLimited: true,
                    auditLogId,
                    message: `${rateLimitReason}. Please try again later.`,
                    metadata: { userRateLimit, ipRateLimit }
                };
            }

            // 2. Duplicate detection
            const paymentAttemptContext: PaymentAttemptContext = {
                userId: context.userId,
                amount: context.amount,
                currency: context.currency,
                subscriptionId: context.subscriptionId,
                razorpayOrderId: context.razorpayOrderId,
                razorpayPaymentId: context.razorpayPaymentId,
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
                sessionId: context.sessionId
            };

            const duplicateResult = await this.duplicateDetectionService.detectDuplicatePayment(paymentAttemptContext);

            if (duplicateResult.isDuplicate) {
                auditLogId = await this.auditService.logPaymentEvent({
                    userId: context.userId,
                    subscriptionId: context.subscriptionId,
                    action: PaymentAuditAction.DUPLICATE_DETECTED,
                    result: 'FAILURE',
                    amount: context.amount,
                    currency: context.currency,
                    providerTransactionId: context.razorpayPaymentId,
                    paymentMethod: context.paymentMethod,
                    reason: duplicateResult.reason,
                    ipAddress: context.ipAddress,
                    userAgent: context.userAgent,
                    sessionId: context.sessionId,
                    metadata: {
                        duplicatePaymentId: duplicateResult.duplicatePaymentId,
                        confidence: duplicateResult.confidence,
                        duplicateMetadata: duplicateResult.metadata,
                        processingTimeMs: Date.now() - startTime
                    }
                });

                return {
                    success: false,
                    isDuplicate: true,
                    rateLimited: false,
                    auditLogId,
                    message: `Duplicate payment detected: ${duplicateResult.reason}`,
                    metadata: {
                        duplicatePaymentId: duplicateResult.duplicatePaymentId,
                        confidence: duplicateResult.confidence
                    }
                };
            }

            // 3. Process the actual payment
            const paymentId = await this.createPaymentRecord(context);

            // 4. Record successful attempt
            await this.rateLimitService.recordPaymentAttempt(rateLimitContext, true);

            // 5. Log successful payment processing
            auditLogId = await this.auditService.logPaymentEvent({
                paymentId,
                userId: context.userId,
                subscriptionId: context.subscriptionId,
                action: PaymentAuditAction.PAYMENT_CAPTURED,
                result: 'SUCCESS',
                amount: context.amount,
                currency: context.currency,
                providerTransactionId: context.razorpayPaymentId,
                paymentMethod: context.paymentMethod,
                reason: 'Payment processed successfully',
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
                sessionId: context.sessionId,
                metadata: {
                    razorpayOrderId: context.razorpayOrderId,
                    razorpaySignature: context.razorpaySignature ? '[MASKED]' : undefined,
                    processingTimeMs: Date.now() - startTime,
                    ...context.metadata
                }
            });

            return {
                success: true,
                paymentId,
                orderId: context.razorpayOrderId,
                isDuplicate: false,
                rateLimited: false,
                auditLogId,
                message: 'Payment processed successfully'
            };

        } catch (error) {
            // Record failed attempt
            const rateLimitContext: RateLimitContext = {
                userId: context.userId,
                ipAddress: context.ipAddress,
                sessionId: context.sessionId,
                userAgent: context.userAgent
            };
            await this.rateLimitService.recordPaymentAttempt(rateLimitContext, false);

            // Log error if not already logged
            if (!auditLogId) {
                auditLogId = await this.auditService.logPaymentEvent({
                    userId: context.userId,
                    subscriptionId: context.subscriptionId,
                    action: PaymentAuditAction.PAYMENT_FAILED,
                    result: 'FAILURE',
                    amount: context.amount,
                    currency: context.currency,
                    providerTransactionId: context.razorpayPaymentId,
                    paymentMethod: context.paymentMethod,
                    reason: error instanceof Error ? error.message : 'Unknown error',
                    ipAddress: context.ipAddress,
                    userAgent: context.userAgent,
                    sessionId: context.sessionId,
                    metadata: {
                        processingTimeMs: Date.now() - startTime,
                        error: error instanceof Error ? error.message : 'Unknown error'
                    }
                });
            }

            return {
                success: false,
                isDuplicate: false,
                rateLimited: false,
                auditLogId,
                message: error instanceof Error ? error.message : 'Payment processing failed',
                metadata: { error: error instanceof Error ? error.message : 'Unknown error' }
            };
        }
    }

    /**
     * Validate payment signature with audit logging
     */
    async validatePaymentSignature(
        orderId: string,
        paymentId: string,
        signature: string,
        context: EnhancedPaymentContext
    ): Promise<{ valid: boolean; auditLogId: string }> {
        const startTime = Date.now();

        try {
            // This would integrate with Razorpay signature validation
            // For now, we'll simulate the validation
            const isValid = this.simulateSignatureValidation(orderId, paymentId, signature);

            const auditLogId = await this.auditService.logPaymentEvent({
                userId: context.userId,
                subscriptionId: context.subscriptionId,
                action: isValid ? PaymentAuditAction.PAYMENT_AUTHORIZED : PaymentAuditAction.SECURITY_VIOLATION,
                result: isValid ? 'SUCCESS' : 'FAILURE',
                amount: context.amount,
                currency: context.currency,
                providerTransactionId: paymentId,
                reason: isValid ? 'Payment signature validated' : 'Invalid payment signature',
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
                sessionId: context.sessionId,
                metadata: {
                    orderId,
                    signatureProvided: !!signature,
                    validationTimeMs: Date.now() - startTime
                }
            });

            return { valid: isValid, auditLogId };

        } catch (error) {
            const auditLogId = await this.auditService.logPaymentEvent({
                userId: context.userId,
                subscriptionId: context.subscriptionId,
                action: PaymentAuditAction.SECURITY_VIOLATION,
                result: 'FAILURE',
                amount: context.amount,
                currency: context.currency,
                providerTransactionId: paymentId,
                reason: `Signature validation error: ${error instanceof Error ? error.message : 'Unknown error'}`,
                ipAddress: context.ipAddress,
                userAgent: context.userAgent,
                sessionId: context.sessionId,
                metadata: {
                    orderId,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    validationTimeMs: Date.now() - startTime
                }
            });

            return { valid: false, auditLogId };
        }
    }

    /**
     * Get payment processing statistics
     */
    async getPaymentStats(userId?: string, hours: number = 24): Promise<{
        totalPayments: number;
        successfulPayments: number;
        failedPayments: number;
        duplicatesDetected: number;
        rateLimitViolations: number;
        averageProcessingTime: number;
        rateLimitStats: any;
    }> {
        const since = new Date();
        since.setHours(since.getHours() - hours);

        const [auditSummary, rateLimitStats] = await Promise.all([
            this.auditService.generatePaymentAuditSummary(userId, since),
            this.rateLimitService.getRateLimitStats(hours)
        ]);

        return {
            totalPayments: auditSummary.totalEvents,
            successfulPayments: auditSummary.successfulPayments,
            failedPayments: auditSummary.failedPayments,
            duplicatesDetected: auditSummary.duplicatesDetected,
            rateLimitViolations: auditSummary.rateLimitViolations,
            averageProcessingTime: 0, // Would be calculated from processing time metadata
            rateLimitStats
        };
    }

    /**
     * Clean up old records and expired keys
     */
    async performMaintenance(): Promise<{
        expiredKeysDeleted: number;
        oldAuditLogsDeleted: number;
        rateLimitRecordsDeleted: number;
    }> {
        const [expiredKeysDeleted, oldAuditLogsDeleted, rateLimitCleanup] = await Promise.all([
            this.duplicateDetectionService.cleanupExpiredIdempotencyKeys(),
            this.auditService.cleanupOldAuditLogs(90), // Keep 90 days of audit logs
            this.rateLimitService.cleanupExpiredRecords()
        ]);

        return {
            expiredKeysDeleted,
            oldAuditLogsDeleted,
            rateLimitRecordsDeleted: rateLimitCleanup.attemptsDeleted + rateLimitCleanup.blocksDeleted
        };
    }

    /**
     * Create a payment record in the database
     */
    private async createPaymentRecord(context: EnhancedPaymentContext): Promise<string> {
        const payment = await this.prisma.payment.create({
            data: {
                userId: context.userId,
                platformSubscriptionId: context.subscriptionId,
                amount: context.amount,
                currency: context.currency,
                status: PaymentStatus.CAPTURED,
                planScope: 'PLATFORM',
                providerOrderId: context.razorpayOrderId || `order_${Date.now()}`,
                providerPaymentId: context.razorpayPaymentId,
                providerSignature: context.razorpaySignature,
                metadata: {
                    paymentMethod: context.paymentMethod,
                    ipAddress: context.ipAddress,
                    userAgent: context.userAgent,
                    sessionId: context.sessionId,
                    processedAt: new Date().toISOString(),
                    ...context.metadata
                }
            }
        });

        return payment.id;
    }

    /**
     * Simulate Razorpay signature validation (replace with actual implementation)
     */
    private simulateSignatureValidation(orderId: string, paymentId: string, signature: string): boolean {
        // This is a placeholder - in real implementation, you would use Razorpay's signature validation
        return !!(orderId && paymentId && signature && signature.length > 10);
    }
}

/**
 * Singleton instance for the enhanced payment processing service
 */
let enhancedPaymentProcessingServiceInstance: EnhancedPaymentProcessingService | null = null;

export const createEnhancedPaymentProcessingService = (prisma: PrismaClient): EnhancedPaymentProcessingService => {
    if (!enhancedPaymentProcessingServiceInstance) {
        enhancedPaymentProcessingServiceInstance = new EnhancedPaymentProcessingService(prisma);
    }
    return enhancedPaymentProcessingServiceInstance;
};
