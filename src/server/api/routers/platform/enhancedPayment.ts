/**
 * Enhanced Payment tRPC Router
 * 
 * Provides payment processing with duplicate detection, rate limiting, and audit logging
 * Requirements: 3.1, 3.2, 3.3, 7.1, 7.2, 10.2, 10.3
 * 
 * Note: IP address and user agent tracking are currently limited due to tRPC context constraints.
 * To enable full IP-based rate limiting and audit logging, the tRPC context would need to be
 * enhanced to include request information (headers, IP address, etc.).
 */

import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createEnhancedPaymentProcessingService } from "../../../services/platform/enhancedPaymentProcessingService";
import { createPaymentAuditService, PaymentAuditAction } from "../../../services/platform/paymentAuditService";
import { createPaymentRateLimitService } from "../../../services/platform/paymentRateLimitService";
import { protectedProcedure, router } from "../../trpc";

// Input validation schemas
const createPaymentOrderSchema = z.object({
    subscriptionId: z.string().cuid(),
    amount: z.number().positive(),
    currency: z.string().default('INR'),
    paymentMethod: z.string().optional(),
    clientIpAddress: z.string().optional(), // Optional client-provided IP for audit logging
    clientUserAgent: z.string().optional(), // Optional client-provided user agent
    metadata: z.record(z.any()).optional()
});

const processPaymentSchema = z.object({
    subscriptionId: z.string().cuid(),
    amount: z.number().positive(),
    currency: z.string().default('INR'),
    razorpayOrderId: z.string(),
    razorpayPaymentId: z.string(),
    razorpaySignature: z.string(),
    paymentMethod: z.string().optional(),
    clientIpAddress: z.string().optional(), // Optional client-provided IP for audit logging
    clientUserAgent: z.string().optional(), // Optional client-provided user agent
    metadata: z.record(z.any()).optional()
});

const validateSignatureSchema = z.object({
    orderId: z.string(),
    paymentId: z.string(),
    signature: z.string(),
    subscriptionId: z.string().cuid(),
    amount: z.number().positive(),
    currency: z.string().default('INR')
});

const auditQuerySchema = z.object({
    paymentId: z.string().optional(),
    subscriptionId: z.string().optional(),
    actions: z.array(z.nativeEnum(PaymentAuditAction)).optional(),
    results: z.array(z.enum(['SUCCESS', 'FAILURE', 'PENDING'])).optional(),
    dateFrom: z.string().datetime().optional(),
    dateTo: z.string().datetime().optional(),
    ipAddress: z.string().optional(),
    limit: z.number().min(1).max(100).default(50),
    offset: z.number().min(0).default(0)
});

const statsQuerySchema = z.object({
    hours: z.number().min(1).max(168).default(24) // Max 1 week
});

export const enhancedPaymentRouter = router({
    /**
     * Create a payment order with duplicate detection and rate limiting
     */
    createOrder: protectedProcedure
        .input(createPaymentOrderSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const enhancedPaymentService = createEnhancedPaymentProcessingService(ctx.prisma);

                const paymentContext = {
                    userId: ctx.user.id,
                    subscriptionId: input.subscriptionId,
                    amount: input.amount,
                    currency: input.currency,
                    paymentMethod: input.paymentMethod,
                    ipAddress: input.clientIpAddress,
                    userAgent: input.clientUserAgent,
                    sessionId: ctx.auth.sessionId || undefined,
                    metadata: input.metadata
                };

                const result = await enhancedPaymentService.createPaymentOrder(paymentContext);

                return {
                    success: result.success,
                    data: {
                        orderId: result.orderId,
                        amount: result.amount,
                        currency: result.currency,
                        idempotencyKey: result.idempotencyKey
                    },
                    message: result.message,
                    auditLogId: result.auditLogId
                };

            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to create payment order',
                    cause: error
                });
            }
        }),

    /**
     * Process a payment with comprehensive validation and duplicate detection
     */
    processPayment: protectedProcedure
        .input(processPaymentSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const enhancedPaymentService = createEnhancedPaymentProcessingService(ctx.prisma);

                const paymentContext = {
                    userId: ctx.user.id,
                    subscriptionId: input.subscriptionId,
                    amount: input.amount,
                    currency: input.currency,
                    razorpayOrderId: input.razorpayOrderId,
                    razorpayPaymentId: input.razorpayPaymentId,
                    razorpaySignature: input.razorpaySignature,
                    paymentMethod: input.paymentMethod,
                    ipAddress: input.clientIpAddress,
                    userAgent: input.clientUserAgent,
                    sessionId: ctx.auth.sessionId || undefined,
                    metadata: input.metadata
                };

                const result = await enhancedPaymentService.processPayment(paymentContext);

                if (!result.success) {
                    if (result.isDuplicate) {
                        throw new TRPCError({
                            code: 'CONFLICT',
                            message: result.message,
                            cause: {
                                type: 'DUPLICATE_PAYMENT',
                                duplicatePaymentId: result.metadata?.duplicatePaymentId,
                                confidence: result.metadata?.confidence
                            }
                        });
                    }

                    if (result.rateLimited) {
                        throw new TRPCError({
                            code: 'TOO_MANY_REQUESTS',
                            message: result.message,
                            cause: {
                                type: 'RATE_LIMITED',
                                rateLimitInfo: result.metadata
                            }
                        });
                    }

                    throw new TRPCError({
                        code: 'BAD_REQUEST',
                        message: result.message,
                        cause: result.metadata
                    });
                }

                return {
                    success: true,
                    data: {
                        paymentId: result.paymentId,
                        orderId: result.orderId
                    },
                    message: result.message,
                    auditLogId: result.auditLogId
                };

            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to process payment',
                    cause: error
                });
            }
        }),

    /**
     * Validate payment signature with audit logging
     */
    validateSignature: protectedProcedure
        .input(validateSignatureSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const enhancedPaymentService = createEnhancedPaymentProcessingService(ctx.prisma);

                const paymentContext = {
                    userId: ctx.user.id,
                    subscriptionId: input.subscriptionId,
                    amount: input.amount,
                    currency: input.currency,
                    ipAddress: undefined,
                    userAgent: undefined,
                    sessionId: ctx.auth.sessionId || undefined
                };

                const result = await enhancedPaymentService.validatePaymentSignature(
                    input.orderId,
                    input.paymentId,
                    input.signature,
                    paymentContext
                );

                return {
                    success: result.valid,
                    data: {
                        valid: result.valid,
                        orderId: input.orderId,
                        paymentId: input.paymentId
                    },
                    message: result.valid ? 'Signature validated successfully' : 'Invalid signature',
                    auditLogId: result.auditLogId
                };

            } catch (error) {
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to validate payment signature',
                    cause: error
                });
            }
        }),

    /**
     * Get payment processing statistics
     */
    getStats: protectedProcedure
        .input(statsQuerySchema)
        .query(async ({ ctx, input }) => {
            try {
                const enhancedPaymentService = createEnhancedPaymentProcessingService(ctx.prisma);

                const stats = await enhancedPaymentService.getPaymentStats(ctx.user.id, input.hours);

                return {
                    success: true,
                    data: stats,
                    message: 'Payment statistics retrieved successfully'
                };

            } catch (error) {
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to retrieve payment statistics',
                    cause: error
                });
            }
        }),

    /**
     * Query payment audit logs
     */
    getAuditLogs: protectedProcedure
        .input(auditQuerySchema)
        .query(async ({ ctx, input }) => {
            try {
                const auditService = createPaymentAuditService(ctx.prisma);

                const result = await auditService.queryPaymentAuditLogs({
                    userId: ctx.user.id, // Only allow users to see their own audit logs
                    ...input,
                    dateFrom: input.dateFrom ? new Date(input.dateFrom) : undefined,
                    dateTo: input.dateTo ? new Date(input.dateTo) : undefined
                });

                return {
                    success: true,
                    data: result,
                    message: 'Audit logs retrieved successfully'
                };

            } catch (error) {
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to retrieve audit logs',
                    cause: error
                });
            }
        }),

    /**
     * Get audit trail for a specific payment
     */
    getPaymentAuditTrail: protectedProcedure
        .input(z.object({ paymentId: z.string() }))
        .query(async ({ ctx, input }) => {
            try {
                const auditService = createPaymentAuditService(ctx.prisma);

                // First verify the payment belongs to the user
                const payment = await ctx.prisma.payment.findFirst({
                    where: {
                        id: input.paymentId,
                        userId: ctx.user.id
                    }
                });

                if (!payment) {
                    throw new TRPCError({
                        code: 'NOT_FOUND',
                        message: 'Payment not found or access denied'
                    });
                }

                const auditTrail = await auditService.getPaymentAuditTrail(input.paymentId);

                return {
                    success: true,
                    data: auditTrail,
                    message: 'Payment audit trail retrieved successfully'
                };

            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to retrieve payment audit trail',
                    cause: error
                });
            }
        }),

    /**
     * Check current rate limit status for user
     */
    getRateLimitStatus: protectedProcedure
        .input(z.object({
            clientIpAddress: z.string().optional(),
            clientUserAgent: z.string().optional()
        }).optional().default({}))
        .query(async ({ ctx, input }) => {
            try {
                const rateLimitService = createPaymentRateLimitService(ctx.prisma);

                const rateLimitContext = {
                    userId: ctx.user.id,
                    ipAddress: input.clientIpAddress,
                    sessionId: ctx.auth.sessionId || undefined,
                    userAgent: input.clientUserAgent
                };

                const [userRateLimit, ipRateLimit, userBlocked, ipBlocked] = await Promise.all([
                    rateLimitService.checkUserPaymentRateLimit(rateLimitContext),
                    input.clientIpAddress ? rateLimitService.checkIpPaymentRateLimit(input.clientIpAddress, rateLimitContext) : Promise.resolve(null),
                    rateLimitService.isUserBlocked(ctx.user.id),
                    input.clientIpAddress ? rateLimitService.isIpBlocked(input.clientIpAddress) : Promise.resolve({ blocked: false, expiresAt: undefined, reason: undefined })
                ]);

                return {
                    success: true,
                    data: {
                        user: {
                            allowed: userRateLimit.allowed,
                            attemptsRemaining: userRateLimit.attemptsRemaining,
                            resetTime: userRateLimit.resetTime,
                            isBlocked: userBlocked.blocked,
                            blockExpiresAt: userBlocked.expiresAt,
                            blockReason: userBlocked.reason
                        },
                        ip: ipRateLimit ? {
                            allowed: ipRateLimit.allowed,
                            attemptsRemaining: ipRateLimit.attemptsRemaining,
                            resetTime: ipRateLimit.resetTime,
                            isBlocked: ipBlocked?.blocked || false,
                            blockExpiresAt: ipBlocked?.expiresAt,
                            blockReason: ipBlocked?.reason
                        } : null
                    },
                    message: 'Rate limit status retrieved successfully'
                };

            } catch (error) {
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to retrieve rate limit status',
                    cause: error
                });
            }
        }),

    /**
     * Perform maintenance cleanup (admin only)
     */
    performMaintenance: protectedProcedure
        .mutation(async ({ ctx }) => {
            // Check if user has admin privileges
            if (ctx.user.platformRoles !== 'ADMIN' && ctx.user.platformRoles !== 'SUPERADMIN') {
                throw new TRPCError({
                    code: 'FORBIDDEN',
                    message: 'Admin privileges required'
                });
            }

            try {
                const enhancedPaymentService = createEnhancedPaymentProcessingService(ctx.prisma);

                const result = await enhancedPaymentService.performMaintenance();

                return {
                    success: true,
                    data: result,
                    message: 'Maintenance completed successfully'
                };

            } catch (error) {
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to perform maintenance',
                    cause: error
                });
            }
        })
});