/**
 * Payment Method tRPC Router
 * Handles payment method management operations
 */

import {  PaymentMethodType  } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { logger } from "../../../../lib/logger";
import { razorpayService } from "../../../../lib/services/razorpay";
import { CustomerErrorType } from "../../../../lib/utils/customer-error-handling";
import { PaymentMethodService } from "../../../services/platform/paymentMethodService";
import { protectedProcedure, router } from "../../trpc";

// Input validation schemas
const createPaymentMethodSchema = z.object({
    methodType: z.nativeEnum(PaymentMethodType),
    razorpayTokenId: z.string().optional(),
    lastFourDigits: z.string().min(4).max(4).optional(),
    cardNetwork: z.string().optional(),
    bankName: z.string().optional(),
    upiId: z.string().email().optional(),
    nickname: z.string().min(1).max(50).optional(),
    expiryMonth: z.number().min(1).max(12).optional(),
    expiryYear: z.number().min(new Date().getFullYear()).optional(),
    isDefault: z.boolean().optional().default(false)
});

const updatePaymentMethodSchema = z.object({
    id: z.string().cuid(),
    nickname: z.string().min(1).max(50).optional(),
    isDefault: z.boolean().optional(),
    isActive: z.boolean().optional()
});

const paymentMethodIdSchema = z.object({
    id: z.string().cuid()
});

/**
 * Handle customer creation errors with user-friendly messages and actionable guidance
 */
async function handleCustomerCreationError(error: any, user: { id: string; email: string }): Promise<TRPCError> {
    const errorMessage = error.message || 'Unknown error occurred';
    const errorType = error.errorType;

    // Customer already exists but couldn't be found
    if (errorType === CustomerErrorType.CUSTOMER_SEARCH_LIMIT_EXCEEDED ||
        (errorMessage.includes('already exists') && errorMessage.includes('couldn\'t locate'))) {
        return new TRPCError({
            code: 'CONFLICT',
            message: 'Your payment account exists but couldn\'t be automatically linked. This can happen if you have many payment methods. Please contact support for assistance, or try again in a few minutes.',
            cause: {
                errorType: 'CUSTOMER_SEARCH_LIMIT_EXCEEDED',
                guidance: [
                    'Wait a few minutes and try again',
                    'Contact support with your email address',
                    'Check if you have multiple accounts with the same email'
                ],
                supportInfo: {
                    includeEmail: true,
                    includeUserId: false,
                    priority: 'medium'
                }
            }
        });
    }

    // API parameter validation errors (should be rare with enhanced validation)
    if (errorType === CustomerErrorType.CUSTOMER_API_PARAMETER_INVALID) {
        logger.error('API parameter validation error in customer creation', {
            userId: user.id,
            error: error
        });

        return new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'There was a technical issue setting up your payment account. Our team has been notified and will fix this shortly. Please try again in a few minutes.',
            cause: {
                errorType: 'TECHNICAL_ISSUE',
                guidance: [
                    'Try again in 5-10 minutes',
                    'Contact support if the issue persists'
                ],
                supportInfo: {
                    includeEmail: true,
                    includeUserId: true,
                    priority: 'high'
                }
            }
        });
    }

    // Circuit breaker open
    if (errorType === CustomerErrorType.CUSTOMER_CIRCUIT_BREAKER_OPEN) {
        return new TRPCError({
            code: 'TOO_MANY_REQUESTS',
            message: 'Payment services are temporarily unavailable due to high demand. Please try again in a few minutes.',
            cause: {
                errorType: 'SERVICE_TEMPORARILY_UNAVAILABLE',
                guidance: [
                    'Wait 2-3 minutes and try again',
                    'Check our status page for updates',
                    'Contact support if the issue persists for more than 10 minutes'
                ],
                estimatedRecoveryTime: 180000, // 3 minutes
                supportInfo: {
                    includeEmail: false,
                    includeUserId: false,
                    priority: 'low'
                }
            }
        });
    }

    // Customer data validation errors
    if (errorType === CustomerErrorType.CUSTOMER_DATA_VALIDATION_FAILED) {
        return new TRPCError({
            code: 'BAD_REQUEST',
            message: 'There\'s an issue with your account information. Please ensure your profile has a valid name and email address.',
            cause: {
                errorType: 'PROFILE_VALIDATION_REQUIRED',
                guidance: [
                    'Check that your profile has a complete name',
                    'Verify your email address is valid',
                    'Update your profile information and try again'
                ],
                supportInfo: {
                    includeEmail: true,
                    includeUserId: false,
                    priority: 'low'
                }
            }
        });
    }

    // Generic customer creation failures
    if (errorType === CustomerErrorType.CUSTOMER_CREATION_FAILED) {
        return new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'We couldn\'t set up your payment account right now. This is usually temporary. Please try again in a few minutes.',
            cause: {
                errorType: 'CUSTOMER_SETUP_FAILED',
                guidance: [
                    'Wait 2-3 minutes and try again',
                    'Check your internet connection',
                    'Contact support if the issue persists'
                ],
                supportInfo: {
                    includeEmail: true,
                    includeUserId: false,
                    priority: 'medium'
                }
            }
        });
    }

    // Default fallback for unknown errors
    logger.error('Unknown error in customer creation', {
        userId: user.id,
        errorType: errorType,
        errorMessage: errorMessage,
        error: error
    });

    return new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Something went wrong while setting up your payment account. Please try again or contact support if the issue persists.',
        cause: {
            errorType: 'UNKNOWN_ERROR',
            guidance: [
                'Try again in a few minutes',
                'Contact support with the time this error occurred',
                'Include your email address when contacting support'
            ],
            supportInfo: {
                includeEmail: true,
                includeUserId: true,
                priority: 'high'
            }
        }
    });
}

/**
 * Reconcile customer state between Razorpay and local database
 */
async function reconcileCustomerState(
    ctx: any,
    user: { id: string; email: string },
    customerResult: { customerId: string; isNew: boolean; source: string; metadata?: any }
): Promise<void> {
    try {
        // If customer was found in Razorpay but not locally, create local association
        if (!customerResult.isNew && customerResult.source === 'razorpay') {
            logger.info('Reconciling customer state - creating local association', {
                customerId: customerResult.customerId,
                userId: user.id,
                source: customerResult.source
            });

            // Check if we need to create a placeholder payment method for the customer association
            const existingAssociation = await ctx.prisma.paymentMethod.findFirst({
                where: {
                    userId: user.id,
                    razorpayCustomerId: customerResult.customerId
                }
            });

            if (!existingAssociation) {
                // Create a placeholder payment method to maintain the customer association
                // This will be updated when the user actually adds a payment method
                await ctx.prisma.paymentMethod.create({
                    data: {
                        userId: user.id,
                        razorpayCustomerId: customerResult.customerId,
                        methodType: PaymentMethodType.CARD, // Placeholder type
                        isActive: false, // Inactive until real payment method is added
                        nickname: 'Razorpay Customer Link',
                        lastFourDigits: '0000', // Placeholder
                        cardNetwork: 'UNKNOWN', // Placeholder
                        createdAt: new Date(),
                        updatedAt: new Date()
                    }
                });

                logger.info('Created local customer association', {
                    customerId: customerResult.customerId,
                    userId: user.id
                });
            }
        }

        // Log successful reconciliation
        logger.info('Customer state reconciliation completed', {
            customerId: customerResult.customerId,
            userId: user.id,
            isNew: customerResult.isNew,
            source: customerResult.source,
            reconciled: customerResult.metadata?.reconciled || false
        });
    } catch (reconciliationError: any) {
        // Log reconciliation errors but don't fail the main operation
        logger.error('Customer state reconciliation failed', {
            customerId: customerResult.customerId,
            userId: user.id,
            error: reconciliationError,
            originalResult: customerResult
        });

        // The customer creation/finding was successful, so we don't throw here
        // The reconciliation failure will be handled in background processes
    }
}

export const paymentMethodRouter = router({
    /**
     * Create a new payment method
     */
    create: protectedProcedure
        .input(createPaymentMethodSchema)
        .mutation(async ({ ctx, input }) => {
            const paymentMethodService = new PaymentMethodService(
                ctx.prisma,
                razorpayService
            );

            // Validate input based on payment method type
            if (input.methodType === PaymentMethodType.CARD) {
                if (!input.lastFourDigits || !input.cardNetwork) {
                    throw new TRPCError({
                        code: 'BAD_REQUEST',
                        message: 'Card payments require lastFourDigits and cardNetwork'
                    });
                }
            }

            if (input.methodType === PaymentMethodType.UPI && !input.upiId) {
                throw new TRPCError({
                    code: 'BAD_REQUEST',
                    message: 'UPI payments require upiId'
                });
            }

            if (input.methodType === PaymentMethodType.NETBANKING && !input.bankName) {
                throw new TRPCError({
                    code: 'BAD_REQUEST',
                    message: 'Net banking payments require bankName'
                });
            }

            return paymentMethodService.createPaymentMethod({
                userId: ctx.user!.id,
                ...input
            });
        }),

    /**
     * Get all payment methods for the current user
     */
    getAll: protectedProcedure
        .query(async ({ ctx }) => {
            const paymentMethodService = new PaymentMethodService(
                ctx.prisma,
                razorpayService
            );

            return paymentMethodService.getPaymentMethods(ctx.user!.id);
        }),

    /**
     * Get a specific payment method by ID
     */
    getById: protectedProcedure
        .input(paymentMethodIdSchema)
        .query(async ({ ctx, input }) => {
            const paymentMethodService = new PaymentMethodService(
                ctx.prisma,
                razorpayService
            );

            const paymentMethod = await paymentMethodService.getPaymentMethod(
                input.id,
                ctx.user!.id
            );

            if (!paymentMethod) {
                throw new TRPCError({
                    code: 'NOT_FOUND',
                    message: 'Payment method not found'
                });
            }

            return paymentMethod;
        }),

    /**
     * Update a payment method
     */
    update: protectedProcedure
        .input(updatePaymentMethodSchema)
        .mutation(async ({ ctx, input }) => {
            const paymentMethodService = new PaymentMethodService(
                ctx.prisma,
                razorpayService
            );

            const { id, ...updates } = input;

            return paymentMethodService.updatePaymentMethod(
                id,
                ctx.user!.id,
                updates
            );
        }),

    /**
     * Delete a payment method
     */
    delete: protectedProcedure
        .input(paymentMethodIdSchema)
        .mutation(async ({ ctx, input }) => {
            const paymentMethodService = new PaymentMethodService(
                ctx.prisma,
                razorpayService
            );

            await paymentMethodService.deletePaymentMethod(
                input.id,
                ctx.user!.id
            );

            return { success: true };
        }),

    /**
     * Set a payment method as default
     */
    setDefault: protectedProcedure
        .input(paymentMethodIdSchema)
        .mutation(async ({ ctx, input }) => {
            const paymentMethodService = new PaymentMethodService(
                ctx.prisma,
                razorpayService
            );

            return paymentMethodService.setDefaultPaymentMethod(
                input.id,
                ctx.user!.id
            );
        }),

    /**
     * Get the default payment method for the current user
     */
    getDefault: protectedProcedure
        .query(async ({ ctx }) => {
            const paymentMethodService = new PaymentMethodService(
                ctx.prisma,
                razorpayService
            );

            return paymentMethodService.getDefaultPaymentMethod(ctx.user!.id);
        }),

    /**
     * Create a Razorpay customer for the current user
     */
    createRazorpayCustomer: protectedProcedure
        .mutation(async ({ ctx }) => {
            // Get user details
            const user = await ctx.prisma.user.findUnique({
                where: { id: ctx.user!.id },
                select: { id: true, name: true, email: true, phone: true }
            });

            if (!user) {
                throw new TRPCError({
                    code: 'NOT_FOUND',
                    message: 'User not found'
                });
            }

            // Check if user already has a Razorpay customer locally
            const existingPaymentMethod = await ctx.prisma.paymentMethod.findFirst({
                where: {
                    userId: ctx.user!.id,
                    razorpayCustomerId: { not: null }
                },
                select: { razorpayCustomerId: true }
            });

            if (existingPaymentMethod?.razorpayCustomerId) {
                logger.info('User already has Razorpay customer locally', {
                    customerId: existingPaymentMethod.razorpayCustomerId,
                    userId: user.id
                });

                return {
                    customerId: existingPaymentMethod.razorpayCustomerId,
                    isNew: false,
                    source: 'local'
                };
            }

            // Create or find Razorpay customer using the enhanced method
            try {
                const customerResult = await razorpayService.createOrFindCustomer({
                    name: user.name || user.email,
                    email: user.email,
                    contact: user.phone || undefined,
                    notes: {
                        user_id: user.id,
                        created_via: 'payment_method_router',
                        platform: 'web'
                    },
                    localUserId: user.id
                });

                logger.info('Successfully created or found Razorpay customer', {
                    customerId: customerResult.customerId,
                    isNew: customerResult.isNew,
                    source: customerResult.source,
                    userId: user.id,
                    metadata: customerResult.metadata
                });

                // Perform customer state reconciliation
                await reconcileCustomerState(ctx, user, customerResult);

                return {
                    customerId: customerResult.customerId,
                    isNew: customerResult.isNew,
                    source: customerResult.source,
                    metadata: customerResult.metadata
                };
            } catch (error: any) {
                logger.error('Failed to create or find Razorpay customer', {
                    error: {
                        message: error.message,
                        type: error.constructor?.name,
                        errorType: error.errorType,
                        category: error.category,
                        severity: error.severity
                    },
                    userId: user.id,
                    context: error.context
                });

                // Enhanced error handling with user-friendly messages and actionable guidance
                throw await handleCustomerCreationError(error, user);
            }
        }),

    /**
     * Validate payment method ownership
     */
    validateOwnership: protectedProcedure
        .input(paymentMethodIdSchema)
        .query(async ({ ctx, input }) => {
            const paymentMethodService = new PaymentMethodService(
                ctx.prisma,
                razorpayService
            );

            const isOwner = await paymentMethodService.validateOwnership(
                input.id,
                ctx.user!.id
            );

            return { isOwner };
        }),

    /**
     * Get payment method statistics for the current user
     */
    getStats: protectedProcedure
        .query(async ({ ctx }) => {
            const paymentMethods = await ctx.prisma.paymentMethod.findMany({
                where: {
                    userId: ctx.user!.id,
                    isActive: true
                },
                select: {
                    methodType: true,
                    isDefault: true,
                    lastUsedAt: true,
                    createdAt: true
                }
            });

            const stats = {
                total: paymentMethods.length,
                byType: {
                    CARD: paymentMethods.filter(pm => pm.methodType === PaymentMethodType.CARD).length,
                    UPI: paymentMethods.filter(pm => pm.methodType === PaymentMethodType.UPI).length,
                    NETBANKING: paymentMethods.filter(pm => pm.methodType === PaymentMethodType.NETBANKING).length,
                    WALLET: paymentMethods.filter(pm => pm.methodType === PaymentMethodType.WALLET).length,
                },
                hasDefault: paymentMethods.some(pm => pm.isDefault),
                recentlyUsed: paymentMethods.filter(pm =>
                    pm.lastUsedAt &&
                    pm.lastUsedAt > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
                ).length
            };

            return stats;
        })
});