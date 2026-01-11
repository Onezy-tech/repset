import { createInvoiceNotificationService } from "@/server/services/platform/invoiceNotificationService";
import {
    activatePlatformSubscription,
    createManualPlatformPayment
} from "@/server/services/platform/subscriptionService";
import { ApiResponse, PlanScope } from "@/types/types";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, superAdminProcedure } from "../../trpc";

// Input schemas
const subscriptionFiltersSchema = z.object({
    status: z.enum(["ACTIVE", "INACTIVE", "EXPIRED", "CANCELLED"]).optional(),
    trialStatus: z.enum(["ACTIVE", "EXPIRING_SOON", "EXPIRED", "CONVERTED"]).optional(),
    planId: z.string().optional(),
    search: z.string().optional(),
    limit: z.number().min(1).max(100).default(20),
    offset: z.number().min(0).default(0),
});

const subscriptionUpdateSchema = z.object({
    subscriptionId: z.string(),
    status: z.enum(["ACTIVE", "INACTIVE", "EXPIRED", "CANCELLED"]).optional(),
    notes: z.string().optional(),
});

const recordManualPaymentSchema = z.object({
    subscriptionId: z.string().cuid("Invalid subscription ID"),
    amount: z.number().positive("Amount must be positive"),
    paymentType: z.enum(["CASH", "BANK_TRANSFER", "CHEQUE", "UPI", "OTHER"]).default("CASH"),
    notes: z.string().optional(),
    paymentDate: z.date().optional(),
    activateSubscription: z.boolean().default(true),
});

export const superAdminSubscriptionsRouter = router({
    // Get all platform subscriptions with filtering and pagination
    getAllSubscriptions: superAdminProcedure
        .input(subscriptionFiltersSchema)
        .query(async ({ ctx, input }) => {

            const { status, trialStatus, planId, search, limit, offset } = input;

            // Build where clause
            const where: any = {};

            if (status) {
                where.status = status;
            }

            if (trialStatus) {
                where.trialStatus = trialStatus;
            }

            if (planId) {
                where.planId = planId;
            }

            if (search) {
                where.OR = [
                    {
                        adminProfile: {
                            user: {
                                OR: [
                                    { name: { contains: search, mode: "insensitive" } },
                                    { email: { contains: search, mode: "insensitive" } },
                                ],
                            },
                        },
                    },
                    {
                        plan: {
                            name: { contains: search, mode: "insensitive" },
                        },
                    },
                    {
                        razorpaySubscriptionId: { contains: search, mode: "insensitive" },
                    },
                ];
            }

            try {
                const [subscriptions, totalCount] = await Promise.all([
                    ctx.prisma.platformSubscription.findMany({
                        where,
                        include: {
                            plan: {
                                select: {
                                    id: true,
                                    name: true,
                                    price: true,
                                    duration: true,
                                    trialDuration: true,
                                    gymLimit: true,
                                },
                            },
                            adminProfile: {
                                include: {
                                    user: {
                                        select: {
                                            id: true,
                                            name: true,
                                            email: true,
                                            createdAt: true,
                                        },
                                    },
                                    createdGyms: {
                                        select: {
                                            id: true,
                                            name: true,
                                            status: true,
                                        },
                                    },
                                    managedGyms: {
                                        select: {
                                            id: true,
                                            name: true,
                                            status: true,
                                        },
                                    },
                                },
                            },
                            payments: {
                                where: { status: "CAPTURED" },
                                select: {
                                    id: true,
                                    amount: true,
                                    finalAmount: true,
                                    createdAt: true,
                                    providerPaymentId: true,
                                },
                                orderBy: { createdAt: "desc" },
                                take: 3,
                            },
                        },
                        orderBy: { createdAt: "desc" },
                        take: limit,
                        skip: offset,
                    }),
                    ctx.prisma.platformSubscription.count({ where }),
                ]);

                const formattedSubscriptions = subscriptions.map((sub) => ({
                    id: sub.id,
                    status: sub.status,
                    trialStatus: sub.trialStatus,
                    startDate: sub.startDate,
                    trialEndDate: sub.trialEndDate,
                    currentPeriodEnd: sub.currentPeriodEnd,
                    nextBillingAt: sub.nextBillingAt,
                    razorpaySubscriptionId: sub.razorpaySubscriptionId,
                    createdAt: sub.createdAt,
                    updatedAt: sub.updatedAt,
                    plan: {
                        id: sub.plan.id,
                        name: sub.plan.name,
                        price: sub.plan.price.toNumber(),
                        duration: sub.plan.duration,
                        trialDuration: sub.plan.trialDuration,
                        gymLimit: sub.plan.gymLimit,
                    },
                    user: {
                        id: sub.adminProfile.user.id,
                        name: sub.adminProfile.user.name,
                        email: sub.adminProfile.user.email,
                        createdAt: sub.adminProfile.user.createdAt,
                    },
                    gyms: [
                        ...sub.adminProfile.createdGyms.map((gym) => ({
                            id: gym.id,
                            name: gym.name,
                            status: gym.status,
                            relationship: 'creator' as const,
                        })),
                        ...sub.adminProfile.managedGyms.map((gym) => ({
                            id: gym.id,
                            name: gym.name,
                            status: gym.status,
                            relationship: 'manager' as const,
                        })),
                    ],
                    recentPayments: sub.payments.map((payment) => ({
                        id: payment.id,
                        amount: payment.amount,
                        finalAmount: payment.finalAmount ?? payment.amount,
                        createdAt: payment.createdAt,
                        providerPaymentId: payment.providerPaymentId,
                    })),
                }));

                return {
                    success: true,
                    data: {
                        subscriptions: formattedSubscriptions,
                        totalCount,
                        hasMore: offset + limit < totalCount,
                    },
                } as ApiResponse<{
                    subscriptions: typeof formattedSubscriptions;
                    totalCount: number;
                    hasMore: boolean;
                }>;
            } catch (error) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to fetch subscriptions: ${error instanceof Error ? error.message : "Unknown error"}`,
                });
            }
        }),

    // Get subscription analytics
    getSubscriptionAnalytics: superAdminProcedure.query(async ({ ctx }) => {

        try {
            const [
                totalSubscriptions,
                activeSubscriptions,
                trialSubscriptions,
                expiredSubscriptions,
                cancelledSubscriptions,
                totalRevenue,
                monthlyRevenue,
                trialConversions,
                planDistribution,
            ] = await Promise.all([
                // Total subscriptions
                ctx.prisma.platformSubscription.count(),

                // Active subscriptions
                ctx.prisma.platformSubscription.count({
                    where: { status: "ACTIVE" },
                }),

                // Trial subscriptions (using trialStatus instead)
                ctx.prisma.platformSubscription.count({
                    where: { trialStatus: "ACTIVE" },
                }),

                // Expired subscriptions
                ctx.prisma.platformSubscription.count({
                    where: { status: "EXPIRED" },
                }),

                // Cancelled subscriptions
                ctx.prisma.platformSubscription.count({
                    where: { status: "CANCELLED" },
                }),

                // Total revenue from captured payments
                ctx.prisma.payment.aggregate({
                    where: {
                        status: "CAPTURED",
                        platformSubscriptionId: { not: null },
                    },
                    _sum: { finalAmount: true },
                }),

                // Monthly revenue (last 30 days)
                ctx.prisma.payment.aggregate({
                    where: {
                        status: "CAPTURED",
                        platformSubscriptionId: { not: null },
                        createdAt: {
                            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
                        },
                    },
                    _sum: { finalAmount: true },
                }),

                // Trial conversions
                ctx.prisma.platformSubscription.count({
                    where: { trialStatus: "CONVERTED" },
                }),

                // Plan distribution
                ctx.prisma.platformSubscription.groupBy({
                    by: ["planId"],
                    _count: { planId: true },
                    where: {
                        OR: [
                            { status: "ACTIVE" },
                            { trialStatus: "ACTIVE" }
                        ]
                    },
                }),
            ]);

            // Get plan names for distribution
            const planIds = planDistribution.map((p) => p.planId);
            const plans = await ctx.prisma.platformPlan.findMany({
                where: { id: { in: planIds } },
                select: { id: true, name: true },
            });

            const planDistributionWithNames = planDistribution.map((dist) => {
                const plan = plans.find((p) => p.id === dist.planId);
                return {
                    planId: dist.planId,
                    planName: plan?.name || "Unknown Plan",
                    count: dist._count.planId,
                };
            });

            const analytics = {
                totalSubscriptions,
                activeSubscriptions,
                trialSubscriptions,
                expiredSubscriptions,
                cancelledSubscriptions,
                totalRevenue: totalRevenue._sum.finalAmount || 0,
                monthlyRevenue: monthlyRevenue._sum.finalAmount || 0,
                trialConversions,
                conversionRate: trialSubscriptions > 0 ? (trialConversions / trialSubscriptions) * 100 : 0,
                planDistribution: planDistributionWithNames,
            };

            return {
                success: true,
                data: analytics,
            } as ApiResponse<typeof analytics>;
        } catch (error) {
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: `Failed to fetch analytics: ${error instanceof Error ? error.message : "Unknown error"}`,
            });
        }
    }),

    // Get subscription details by ID
    getSubscriptionById: superAdminProcedure
        .input(z.object({ subscriptionId: z.string() }))
        .query(async ({ ctx, input }) => {

            try {
                const subscription = await ctx.prisma.platformSubscription.findUnique({
                    where: { id: input.subscriptionId },
                    include: {
                        plan: true,
                        adminProfile: {
                            include: {
                                user: {
                                    select: {
                                        id: true,
                                        name: true,
                                        email: true,
                                        createdAt: true,
                                    },
                                },
                                createdGyms: {
                                    select: {
                                        id: true,
                                        name: true,
                                        status: true,
                                        createdAt: true,
                                    },
                                },
                                managedGyms: {
                                    select: {
                                        id: true,
                                        name: true,
                                        status: true,
                                        createdAt: true,
                                    },
                                },
                            },
                        },
                        payments: {
                            select: {
                                id: true,
                                amount: true,
                                finalAmount: true,
                                status: true,
                                paymentType: true,
                                providerPaymentId: true,
                                providerOrderId: true,
                                createdAt: true,
                            },
                            orderBy: { createdAt: "desc" },
                        },
                    },
                });

                if (!subscription) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Subscription not found",
                    });
                }

                const formattedSubscription = {
                    id: subscription.id,
                    status: subscription.status,
                    trialStatus: subscription.trialStatus,
                    startDate: subscription.startDate,
                    trialEndDate: subscription.trialEndDate,
                    currentPeriodEnd: subscription.currentPeriodEnd,
                    nextBillingAt: subscription.nextBillingAt,
                    razorpaySubscriptionId: subscription.razorpaySubscriptionId,
                    createdAt: subscription.createdAt,
                    updatedAt: subscription.updatedAt,
                    plan: {
                        id: subscription.plan.id,
                        name: subscription.plan.name,
                        description: subscription.plan.description,
                        price: subscription.plan.price.toNumber(),
                        duration: subscription.plan.duration,
                        trialDuration: subscription.plan.trialDuration,
                        gymLimit: subscription.plan.gymLimit,
                        // Deprecated: features field removed - use platformPlanFeatures through API
                        // features: subscription.plan.features,
                    },
                    user: {
                        id: subscription.adminProfile.user.id,
                        name: subscription.adminProfile.user.name,
                        email: subscription.adminProfile.user.email,
                        createdAt: subscription.adminProfile.user.createdAt,
                    },
                    gyms: [
                        ...subscription.adminProfile.createdGyms.map((gym) => ({
                            id: gym.id,
                            name: gym.name,
                            status: gym.status,
                            createdAt: gym.createdAt,
                            relationship: 'creator' as const,
                        })),
                        ...subscription.adminProfile.managedGyms.map((gym) => ({
                            id: gym.id,
                            name: gym.name,
                            status: gym.status,
                            createdAt: gym.createdAt,
                            relationship: 'manager' as const,
                        })),
                    ],
                    payments: subscription.payments.map((payment) => ({
                        id: payment.id,
                        amount: payment.amount,
                        finalAmount: payment.finalAmount ?? payment.amount,
                        status: payment.status,
                        paymentType: payment.paymentType,
                        providerPaymentId: payment.providerPaymentId,
                        providerOrderId: payment.providerOrderId,
                        createdAt: payment.createdAt,
                    })),
                };

                return {
                    success: true,
                    data: formattedSubscription,
                } as ApiResponse<typeof formattedSubscription>;
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to fetch subscription: ${error instanceof Error ? error.message : "Unknown error"}`,
                });
            }
        }),

    // Update subscription status (manual management)
    updateSubscription: superAdminProcedure
        .input(subscriptionUpdateSchema)
        .mutation(async ({ ctx, input }) => {

            try {
                const { subscriptionId, status, notes } = input;

                // Get current subscription
                const currentSubscription = await ctx.prisma.platformSubscription.findUnique({
                    where: { id: subscriptionId },
                    include: {
                        adminProfile: {
                            include: {
                                createdGyms: true,
                                managedGyms: true,
                            },
                        },
                    },
                });

                if (!currentSubscription) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Subscription not found",
                    });
                }

                // Update subscription
                const updateData: any = {};
                if (status) {
                    updateData.status = status;
                }

                const updatedSubscription = await ctx.prisma.platformSubscription.update({
                    where: { id: subscriptionId },
                    data: updateData,
                    include: {
                        plan: true,
                        adminProfile: {
                            include: {
                                user: {
                                    select: {
                                        id: true,
                                        name: true,
                                        email: true,
                                    },
                                },
                            },
                        },
                    },
                });

                // Update gym status if subscription status changed
                if (status && status !== currentSubscription.status) {
                    let gymStatus: string | null = null;

                    switch (status) {
                        case "ACTIVE":
                            gymStatus = "ACTIVE";
                            break;
                        case "INACTIVE":
                            gymStatus = "ON_TRIAL";
                            break;
                        case "EXPIRED":
                        case "CANCELLED":
                            gymStatus = "EXPIRED";
                            break;
                    }

                    if (gymStatus) {
                        // Update gyms where this admin is the creator
                        await ctx.prisma.gym.updateMany({
                            where: { creatorId: currentSubscription.adminProfileId },
                            data: { status: gymStatus as any },
                        });

                        // Also update gyms where this admin is in the admins relation
                        // Note: updateMany doesn't work with many-to-many relations, so we need to find and update individually
                        const managedGyms = await ctx.prisma.gym.findMany({
                            where: {
                                admins: {
                                    some: { id: currentSubscription.adminProfileId }
                                }
                            }
                        });

                        for (const gym of managedGyms) {
                            await ctx.prisma.gym.update({
                                where: { id: gym.id },
                                data: { status: gymStatus as any },
                            });
                        }
                    }
                }

                // Log the manual update (you might want to create an audit log table)
                // For now, we'll just return success

                return {
                    success: true,
                    data: {
                        id: updatedSubscription.id,
                        status: updatedSubscription.status,
                        trialStatus: updatedSubscription.trialStatus,
                        updatedAt: updatedSubscription.updatedAt,
                    },
                    message: "Subscription updated successfully",
                } as ApiResponse<{
                    id: string;
                    status: string;
                    trialStatus: string | null;
                    updatedAt: Date;
                }>;
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to update subscription: ${error instanceof Error ? error.message : "Unknown error"}`,
                });
            }
        }),

    // Record manual payment for platform subscription
    recordManualPayment: superAdminProcedure
        .input(recordManualPaymentSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const { subscriptionId, amount, paymentType, notes, paymentDate, activateSubscription } = input;

                // Get subscription details
                const subscription = await ctx.prisma.platformSubscription.findUnique({
                    where: { id: subscriptionId },
                    include: {
                        plan: true,
                        adminProfile: {
                            include: {
                                user: true,
                            },
                        },
                    },
                });

                if (!subscription) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Subscription not found",
                    });
                }

                // Create manual payment record
                const payment = await createManualPlatformPayment(ctx, {
                    userId: subscription.adminProfile.userId,
                    subscriptionId,
                    amount,
                    recordedByAdminId: ctx.user?.id || "",
                    paymentType,
                    notes,
                    paymentDate,
                });

                // Activate subscription if requested
                let activatedSubscription = null;
                if (activateSubscription && subscription.status !== "ACTIVE") {
                    activatedSubscription = await activatePlatformSubscription(
                        ctx,
                        subscriptionId,
                        undefined,
                        true // isManualActivation
                    );
                }

                // Generate invoice
                try {
                    const invoiceService = createInvoiceNotificationService(ctx.prisma);
                    const billingPeriodStart = new Date();
                    const billingPeriodEnd = new Date(billingPeriodStart);
                    billingPeriodEnd.setDate(billingPeriodEnd.getDate() + subscription.plan.duration);

                    await invoiceService.processSuccessfulPayment({
                        paymentId: payment.id,
                        userId: subscription.adminProfile.userId,
                        planScope: PlanScope.PLATFORM,
                        platformSubscriptionId: subscriptionId,
                        billingPeriodStart,
                        billingPeriodEnd,
                        isRenewal: subscription.status === "ACTIVE",
                        nextBillingDate: activatedSubscription?.nextBillingAt || undefined,
                    });
                } catch (invoiceError) {
                    // Log but don't fail the payment
                    console.error("Failed to generate invoice:", invoiceError);
                }

                return {
                    success: true,
                    data: {
                        payment: {
                            id: payment.id,
                            amount: payment.amount,
                            receiptNumber: payment.receiptNumber,
                            status: payment.status,
                            createdAt: payment.createdAt,
                        },
                        subscription: activatedSubscription ? {
                            id: activatedSubscription.id,
                            status: activatedSubscription.status,
                            currentPeriodEnd: activatedSubscription.currentPeriodEnd,
                        } : null,
                    },
                    message: activateSubscription
                        ? "Payment recorded and subscription activated successfully"
                        : "Payment recorded successfully",
                } as ApiResponse<{
                    payment: {
                        id: string;
                        amount: number;
                        receiptNumber: string | null;
                        status: string;
                        createdAt: Date;
                    };
                    subscription: {
                        id: string;
                        status: string;
                        currentPeriodEnd: Date | null;
                    } | null;
                }>;
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to record manual payment: ${error instanceof Error ? error.message : "Unknown error"}`,
                });
            }
        }),

    // Get subscription revenue analytics
    getRevenueAnalytics: superAdminProcedure
        .input(
            z.object({
                period: z.enum(["7d", "30d", "90d", "1y"]).default("30d"),
            })
        )
        .query(async ({ ctx, input }) => {

            try {
                const { period } = input;

                // Calculate date range
                const now = new Date();
                let startDate: Date;

                switch (period) {
                    case "7d":
                        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                        break;
                    case "30d":
                        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                        break;
                    case "90d":
                        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
                        break;
                    case "1y":
                        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
                        break;
                }

                // Get revenue data - we'll aggregate manually since groupBy with dates is complex
                const payments = await ctx.prisma.payment.findMany({
                    where: {
                        status: "CAPTURED",
                        platformSubscriptionId: { not: null },
                        createdAt: { gte: startDate },
                    },
                    select: {
                        createdAt: true,
                        finalAmount: true,
                    },
                    orderBy: { createdAt: "asc" },
                });

                // Group by date manually
                const dailyRevenueMap = new Map<string, number>();
                payments.forEach((payment) => {
                    const date = payment.createdAt.toISOString().split("T")[0]!;
                    const currentAmount = dailyRevenueMap.get(date) || 0;
                    const amount = payment.finalAmount ?? 0;
                    dailyRevenueMap.set(date, currentAmount + amount);
                });

                // Convert to array format
                const dailyRevenue = Array.from(dailyRevenueMap.entries()).map(([date, revenue]) => ({
                    date,
                    revenue,
                }));

                // Get total revenue for the period
                const totalRevenue = await ctx.prisma.payment.aggregate({
                    where: {
                        status: "CAPTURED",
                        platformSubscriptionId: { not: null },
                        createdAt: { gte: startDate },
                    },
                    _sum: { finalAmount: true },
                });

                // Get previous period for comparison
                const previousPeriodStart = new Date(startDate.getTime() - (now.getTime() - startDate.getTime()));
                const previousRevenue = await ctx.prisma.payment.aggregate({
                    where: {
                        status: "CAPTURED",
                        platformSubscriptionId: { not: null },
                        createdAt: { gte: previousPeriodStart, lt: startDate },
                    },
                    _sum: { finalAmount: true },
                });

                const currentTotal = totalRevenue._sum.finalAmount || 0;
                const previousTotal = previousRevenue._sum.finalAmount || 0;
                const growthRate = previousTotal > 0 ? ((currentTotal - previousTotal) / previousTotal) * 100 : 0;

                return {
                    success: true,
                    data: {
                        dailyRevenue,
                        totalRevenue: currentTotal,
                        previousRevenue: previousTotal,
                        growthRate,
                        period,
                    },
                } as ApiResponse<{
                    dailyRevenue: typeof dailyRevenue;
                    totalRevenue: number;
                    previousRevenue: number;
                    growthRate: number;
                    period: string;
                }>;
            } catch (error) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to fetch revenue analytics: ${error instanceof Error ? error.message : "Unknown error"}`,
                });
            }
        }),
});