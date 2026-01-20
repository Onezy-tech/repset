import { DiscountType, InviteStatus, PaymentStatus, PaymentType } from "@/lib/prisma/generated/client";
import { adminProcedure, router } from "@/server/api/trpc";
import { createPaymentProcessingService } from "@/server/services/gym/subscription/paymentProcessingService";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

/**
 * Helper function to transform tRPC context to ServiceContext
 */
function createServiceContext(ctx: any) {
    if (!ctx.user?.id) {
        throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User authentication required"
        });
    }

    return {
        prisma: ctx.prisma,
        user: {
            id: ctx.user.id,
            clerkId: ctx.user.clerkId,
        },
        requestId: ctx.requestId,
    };
}

/**
 * Helper function to verify gym access for admin
 */
async function verifyGymAccess(ctx: any, gymId: string) {
    if (!ctx.adminProfile?.id) {
        throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Admin profile required for this operation"
        });
    }

    const gym = await ctx.prisma.gym.findFirst({
        where: {
            id: gymId,
            OR: [
                { creatorId: ctx.adminProfile.id },
                { admins: { some: { id: ctx.adminProfile.id } } }
            ]
        }
    });

    if (!gym) {
        throw new TRPCError({
            code: "FORBIDDEN",
            message: "You don't have permission to access this gym"
        });
    }

    return gym;
}

/**
 * Input validation schemas for payment management
 */
const recordPaymentSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    memberProfileId: z.string().min(1, "Member profile ID is required"),
    subscriptionId: z.string().optional(),
    amount: z.number().positive("Amount must be positive"),
    paymentType: z.nativeEnum(PaymentType),
    discount: z.object({
        type: z.nativeEnum(DiscountType),
        value: z.number().min(0, "Discount value must be non-negative"),
        reason: z.string().optional(),
    }).optional(),
    notes: z.string().optional(),
    receiptNumber: z.string().optional(),
});

const getPaymentHistorySchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    filters: z.object({
        memberProfileId: z.string().optional(),
        subscriptionId: z.string().optional(),
        paymentType: z.array(z.nativeEnum(PaymentType)).optional(),
        status: z.array(z.nativeEnum(PaymentStatus)).optional(),
        dateRange: z.object({
            start: z.date(),
            end: z.date(),
        }).optional(),
        amountRange: z.object({
            min: z.number().min(0),
            max: z.number().min(0),
        }).optional(),
        search: z.string().optional(),
    }).optional(),
    pagination: z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
    }).optional(),
});

const calculateDiscountSchema = z.object({
    amount: z.number().positive("Amount must be positive"),
    discount: z.object({
        type: z.nativeEnum(DiscountType),
        value: z.number().min(0, "Discount value must be non-negative"),
    }),
});

const generateReceiptSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    paymentId: z.string().min(1, "Payment ID is required"),
});

const linkPaymentToSubscriptionSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    paymentId: z.string().min(1, "Payment ID is required"),
    subscriptionId: z.string().min(1, "Subscription ID is required"),
});

const getPaymentDetailsSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    paymentId: z.string().min(1, "Payment ID is required"),
});

/**
 * Payment Management Router
 * 
 * Provides comprehensive payment management functionality for gym admins:
 * - Record manual payments with validation
 * - Apply discounts with percentage and fixed amount options
 * - Generate payment receipts
 * - Search and filter payment history
 * - Link payments to subscriptions
 * 
 * Requirements covered: 2.1, 2.2, 2.3, 2.4, 2.5
 */
export const paymentManagementRouter = router({
    /**
     * Record a manual payment with comprehensive details
     * Admin only - creates payment record with discount calculation and subscription linking
     */
    recordPayment: adminProcedure
        .input(recordPaymentSchema)
        .mutation(async ({ ctx, input }) => {


            try {
                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                const service = createPaymentProcessingService(createServiceContext(ctx), ctx.adminProfile?.id);

                // Verify member belongs to this gym (has subscription or invite)
                const memberProfile = await ctx.prisma.memberProfile.findFirst({
                    where: {
                        id: input.memberProfileId,
                        OR: [
                            {
                                gymSubscriptions: {
                                    some: {
                                        plan: { gymId: input.gymId }
                                    }
                                }
                            },
                            {
                                memberInvites: {
                                    some: {
                                        gymId: input.gymId,
                                        inviteStatus: InviteStatus.ACCEPTED
                                    }
                                }
                            }
                        ]
                    }
                });

                if (!memberProfile) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Member not found or not associated with this gym"
                    });
                }

                // If subscription ID provided, verify it belongs to this member and gym
                if (input.subscriptionId) {
                    const subscription = await ctx.prisma.gymSubscription.findFirst({
                        where: {
                            id: input.subscriptionId,
                            memberProfileId: input.memberProfileId,
                            plan: { gymId: input.gymId }
                        }
                    });

                    if (!subscription) {
                        throw new TRPCError({
                            code: "NOT_FOUND",
                            message: "Subscription not found or doesn't belong to this member"
                        });
                    }
                }

                const payment = await service.recordManualPayment({
                    gymId: input.gymId,
                    memberProfileId: input.memberProfileId,
                    gymSubscriptionId: input.subscriptionId,
                    amount: input.amount,
                    paymentType: input.paymentType,
                    discount: input.discount,
                    notes: input.notes,
                    receiptNumber: input.receiptNumber,
                });

                return {
                    success: true,
                    data: payment,
                    message: "Payment recorded successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to record payment",
                    cause: error
                });
            }
        }),

    /**
     * Get payment history with filtering and search
     * Admin only - returns comprehensive payment data with member and subscription info
     */
    getPaymentHistory: adminProcedure
        .input(getPaymentHistorySchema)
        .query(async ({ ctx, input }) => {
            try {
                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                const service = createPaymentProcessingService(createServiceContext(ctx), ctx.adminProfile?.id);

                const result = await service.getPaymentHistory(
                    input.gymId,
                    input.filters,
                    input.pagination
                );

                return {
                    success: true,
                    data: result,
                    message: "Payment history retrieved successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve payment history",
                    cause: error
                });
            }
        }),

    /**
     * Calculate discounted amount for preview
     * Admin only - calculates final amount after discount application
     */
    calculateDiscount: adminProcedure
        .input(calculateDiscountSchema)
        .query(async ({ ctx, input }) => {
            try {
                const service = createPaymentProcessingService(createServiceContext(ctx), ctx.adminProfile?.id);

                const discountedAmount = await service.calculateDiscountedAmount(
                    input.amount,
                    input.discount
                );

                const discountAmount = input.amount - discountedAmount;

                return {
                    success: true,
                    data: {
                        originalAmount: input.amount,
                        discountAmount,
                        finalAmount: discountedAmount,
                        discountPercentage: input.discount.type === 'PERCENTAGE'
                            ? input.discount.value
                            : (discountAmount / input.amount) * 100
                    },
                    message: "Discount calculated successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to calculate discount",
                    cause: error
                });
            }
        }),

    /**
     * Generate payment receipt
     * Admin only - generates downloadable receipt for a payment
     */
    generateReceipt: adminProcedure
        .input(generateReceiptSchema)
        .query(async ({ ctx, input }) => {
            try {
                const service = createPaymentProcessingService(createServiceContext(ctx), ctx.adminProfile?.id);

                // Verify admin has access to this payment
                const payment = await ctx.prisma.payment.findFirst({
                    where: {
                        id: input.paymentId,
                        gymId: input.gymId,
                    },
                    include: {
                        gym: true,
                        user: {
                            include: {
                                memberProfile: true
                            }
                        },
                        gymSubscription: {
                            include: {
                                plan: true
                            }
                        },
                        recordedByAdmin: {
                            include: {
                                user: {
                                    select: {
                                        id: true,
                                        name: true,
                                        email: true
                                    }
                                }
                            }
                        }
                    }
                });

                if (!payment) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Payment not found"
                    });
                }

                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                const receipt = await service.generatePaymentReceipt(input.paymentId);

                return {
                    success: true,
                    data: receipt,
                    message: "Receipt generated successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to generate receipt",
                    cause: error
                });
            }
        }),

    /**
     * Link payment to subscription
     * Admin only - associates a payment with a specific subscription
     */
    linkPaymentToSubscription: adminProcedure
        .input(linkPaymentToSubscriptionSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                const service = createPaymentProcessingService(createServiceContext(ctx), ctx.adminProfile?.id);

                // Verify payment exists and belongs to this gym
                const payment = await ctx.prisma.payment.findFirst({
                    where: {
                        id: input.paymentId,
                        gymId: input.gymId,
                    }
                });

                if (!payment) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Payment not found"
                    });
                }

                // Verify subscription exists and belongs to this gym
                const subscription = await ctx.prisma.gymSubscription.findFirst({
                    where: {
                        id: input.subscriptionId,
                        plan: { gymId: input.gymId }
                    }
                });

                if (!subscription) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Subscription not found"
                    });
                }

                await service.linkPaymentToSubscription(input.paymentId, input.subscriptionId);

                return {
                    success: true,
                    data: null,
                    message: "Payment linked to subscription successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to link payment to subscription",
                    cause: error
                });
            }
        }),

    /**
     * Get detailed payment information
     * Admin only - returns comprehensive payment details with related data
     */
    getPaymentDetails: adminProcedure
        .input(getPaymentDetailsSchema)
        .query(async ({ ctx, input }) => {
            try {
                // Verify admin has access to this gym and get payment details
                const payment = await ctx.prisma.payment.findFirst({
                    where: {
                        id: input.paymentId,
                        gymId: input.gymId,
                    },
                    include: {
                        gym: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                phone: true,
                                address: true
                            }
                        },
                        user: {
                            include: {
                                memberProfile: {
                                    select: {
                                        id: true,
                                        name: true,
                                        email: true,
                                        phone: true,
                                        emergencyContact: true,
                                        emergencyPhone: true
                                    }
                                }
                            }
                        },
                        gymSubscription: {
                            include: {
                                plan: {
                                    select: {
                                        id: true,
                                        name: true,
                                        description: true,
                                        price: true,
                                        durationDays: true
                                    }
                                }
                            }
                        },
                        recordedByAdmin: {
                            include: {
                                user: {
                                    select: {
                                        id: true,
                                        name: true,
                                        email: true
                                    }
                                }
                            }
                        }
                    }
                });

                if (!payment) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Payment not found"
                    });
                }

                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                return {
                    success: true,
                    data: payment,
                    message: "Payment details retrieved successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve payment details",
                    cause: error
                });
            }
        }),

    /**
     * Recalculate subscription status based on payments
     * Admin only - fixes subscriptions that may be out of sync
     */
    recalculateSubscriptionStatus: adminProcedure
        .input(z.object({
            gymId: z.string().min(1, "Gym ID is required"),
            subscriptionId: z.string().min(1, "Subscription ID is required"),
        }))
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                // Verify subscription belongs to this gym
                const subscription = await ctx.prisma.gymSubscription.findFirst({
                    where: {
                        id: input.subscriptionId,
                        plan: { gymId: input.gymId }
                    }
                });

                if (!subscription) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Subscription not found or doesn't belong to this gym"
                    });
                }

                const service = createPaymentProcessingService(createServiceContext(ctx), ctx.adminProfile?.id);
                const updatedSubscription = await service.recalculateSubscriptionStatus(input.subscriptionId);

                return {
                    success: true,
                    data: updatedSubscription,
                    message: "Subscription status recalculated successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to recalculate subscription status",
                    cause: error
                });
            }
        }),

    /**
     * Fix subscription inconsistencies for a specific subscription
     * Admin only - recalculates and fixes subscription totals and status
     */
    fixSubscription: adminProcedure
        .input(z.object({
            gymId: z.string().min(1, "Gym ID is required"),
            subscriptionId: z.string().min(1, "Subscription ID is required"),
        }))
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                // Verify subscription belongs to this gym
                const subscription = await ctx.prisma.gymSubscription.findFirst({
                    where: {
                        id: input.subscriptionId,
                        plan: { gymId: input.gymId }
                    }
                });

                if (!subscription) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Subscription not found or doesn't belong to this gym"
                    });
                }

                // Import the utility function
                const { fixSubscriptionInconsistencies } = await import("@/server/services/gym/subscription/paymentProcessingService");

                await fixSubscriptionInconsistencies(
                    ctx.prisma,
                    input.subscriptionId,
                    ctx.adminProfile?.id
                );

                // Get updated subscription to return
                const updatedSubscription = await ctx.prisma.gymSubscription.findUnique({
                    where: { id: input.subscriptionId },
                    include: {
                        plan: true,
                        memberProfile: { include: { user: true } },
                        payments: { where: { status: 'CAPTURED' } }
                    }
                });

                return {
                    success: true,
                    data: updatedSubscription,
                    message: "Subscription fixed successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to fix subscription",
                    cause: error
                });
            }
        }),

    /**
     * Fix all subscription inconsistencies for a gym
     * Admin only - bulk fix for all subscriptions in a gym
     */
    fixAllGymSubscriptions: adminProcedure
        .input(z.object({
            gymId: z.string().min(1, "Gym ID is required"),
        }))
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                // Import the utility function
                const { fixAllGymSubscriptions } = await import("@/server/services/gym/subscription/paymentProcessingService");

                const result = await fixAllGymSubscriptions(
                    ctx.prisma,
                    input.gymId,
                    ctx.adminProfile?.id
                );

                return {
                    success: true,
                    data: result,
                    message: `Fixed ${result.fixed} out of ${result.total} subscriptions`
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to fix gym subscriptions",
                    cause: error
                });
            }
        }),

    /**
     * Get payment summary statistics for a gym
     * Admin only - returns payment analytics and summary data
     */
    getPaymentSummary: adminProcedure
        .input(z.object({
            gymId: z.string().min(1, "Gym ID is required"),
            dateRange: z.object({
                start: z.date(),
                end: z.date(),
            }).optional(),
        }))
        .query(async ({ ctx, input }) => {
            try {
                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                // Build date filter
                const dateFilter = input.dateRange ? {
                    createdAt: {
                        gte: input.dateRange.start,
                        lte: input.dateRange.end,
                    }
                } : {};

                // Get payment statistics
                const [
                    totalPayments,
                    totalRevenue,
                    paymentsByType,
                    paymentsByStatus,
                    averagePayment,
                    discountStats
                ] = await Promise.all([
                    // Total payment count
                    ctx.prisma.payment.count({
                        where: {
                            gymId: input.gymId,
                            ...dateFilter
                        }
                    }),

                    // Total revenue (captured payments only)
                    ctx.prisma.payment.aggregate({
                        where: {
                            gymId: input.gymId,
                            status: 'CAPTURED',
                            ...dateFilter
                        },
                        _sum: {
                            finalAmount: true,
                            amount: true,
                            discountAmount: true
                        }
                    }),

                    // Payments by type
                    ctx.prisma.payment.groupBy({
                        by: ['paymentType'],
                        where: {
                            gymId: input.gymId,
                            status: 'CAPTURED',
                            ...dateFilter
                        },
                        _count: true,
                        _sum: {
                            finalAmount: true
                        }
                    }),

                    // Payments by status
                    ctx.prisma.payment.groupBy({
                        by: ['status'],
                        where: {
                            gymId: input.gymId,
                            ...dateFilter
                        },
                        _count: true,
                        _sum: {
                            amount: true
                        }
                    }),

                    // Average payment amount
                    ctx.prisma.payment.aggregate({
                        where: {
                            gymId: input.gymId,
                            status: 'CAPTURED',
                            ...dateFilter
                        },
                        _avg: {
                            finalAmount: true
                        }
                    }),

                    // Discount statistics
                    ctx.prisma.payment.aggregate({
                        where: {
                            gymId: input.gymId,
                            status: 'CAPTURED',
                            discountAmount: {
                                gt: 0
                            },
                            ...dateFilter
                        },
                        _count: true,
                        _sum: {
                            discountAmount: true
                        },
                        _avg: {
                            discountAmount: true
                        }
                    })
                ]);

                return {
                    success: true,
                    data: {
                        totalPayments,
                        totalRevenue: totalRevenue._sum.finalAmount || 0,
                        totalOriginalAmount: totalRevenue._sum.amount || 0,
                        totalDiscountAmount: totalRevenue._sum.discountAmount || 0,
                        averagePayment: averagePayment._avg.finalAmount || 0,
                        paymentsByType,
                        paymentsByStatus,
                        discountStats: {
                            totalDiscountedPayments: discountStats._count,
                            totalDiscountAmount: discountStats._sum.discountAmount || 0,
                            averageDiscountAmount: discountStats._avg.discountAmount || 0
                        }
                    },
                    message: "Payment summary retrieved successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve payment summary",
                    cause: error
                });
            }
        }),
});