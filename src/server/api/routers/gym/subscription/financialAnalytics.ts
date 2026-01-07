import { adminProcedure, router } from "@/server/api/trpc";
import { createFinancialReportingService } from "@/server/services/gym/subscription/financialReportingService";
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
 * Input validation schemas for financial analytics
 */
const getRevenueAnalyticsSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    dateRange: z.object({
        start: z.date(),
        end: z.date(),
    }),
});

const getRevenueComparisonSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
});

const getSubscriptionMetricsSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
});

const generateFinancialReportSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    reportType: z.enum(['MONTHLY', 'QUARTERLY', 'YEARLY', 'CUSTOM']),
    customDateRange: z.object({
        start: z.date(),
        end: z.date(),
    }).optional(),
});

const exportPaymentDataSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    format: z.enum(['JSON', 'CSV', 'PDF']),
    dateRange: z.object({
        start: z.date(),
        end: z.date(),
    }).optional(),
});

const getMemberRevenueSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    memberProfileId: z.string().min(1, "Member profile ID is required"),
});

const getMonthlyDiscountMetricsSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    startDate: z.date().optional(),
    endDate: z.date().optional(),
});

const getDashboardFinancialsSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
});

const getRevenueTrendSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    months: z.number().min(1).max(24).default(12),
});

const getPaymentSummarySchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    dateRange: z.object({
        start: z.date(),
        end: z.date(),
    }).optional(),
});

/**
 * Financial Analytics Router
 * 
 * Provides comprehensive financial reporting and analytics functionality:
 * - Revenue analytics with accurate calculations based on actual payments
 * - Subscription metrics and reporting
 * - Export functionality for financial data
 * - Member-specific revenue calculations
 * - Trend analysis and comparisons
 * 
 * Requirements covered: 4.1, 4.2, 4.3, 4.4, 4.5
 */
export const financialAnalyticsRouter = router({
    /**
     * Get comprehensive revenue analytics based on actual payments
     * Admin only - returns accurate revenue calculations with discount impact
     */
    getRevenueAnalytics: adminProcedure
        .input(getRevenueAnalyticsSchema)
        .query(async ({ ctx, input }) => {
            try {
                const service = createFinancialReportingService(createServiceContext(ctx));

                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                const analytics = await service.getActualRevenueAnalytics(input.gymId, input.dateRange);

                return {
                    success: true,
                    data: analytics,
                    message: "Revenue analytics retrieved successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve revenue analytics",
                    cause: error
                });
            }
        }),

    /**
     * Get revenue comparison between actual and planned amounts
     * Admin only - shows impact of discounts on total revenue
     */
    getRevenueComparison: adminProcedure
        .input(getRevenueComparisonSchema)
        .query(async ({ ctx, input }) => {
            try {
                const service = createFinancialReportingService(createServiceContext(ctx));

                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                const comparison = await service.getRevenueComparison(input.gymId);

                return {
                    success: true,
                    data: comparison,
                    message: "Revenue comparison retrieved successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve revenue comparison",
                    cause: error
                });
            }
        }),

    /**
     * Get comprehensive subscription metrics
     * Admin only - returns subscription analytics and performance data
     */
    getSubscriptionMetrics: adminProcedure
        .input(getSubscriptionMetricsSchema)
        .query(async ({ ctx, input }) => {
            try {
                const service = createFinancialReportingService(createServiceContext(ctx));

                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                const metrics = await service.getSubscriptionMetrics(input.gymId);

                return {
                    success: true,
                    data: metrics,
                    message: "Subscription metrics retrieved successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve subscription metrics",
                    cause: error
                });
            }
        }),

    /**
     * Generate comprehensive financial report
     * Admin only - creates detailed financial report with all analytics
     */
    generateFinancialReport: adminProcedure
        .input(generateFinancialReportSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const service = createFinancialReportingService(createServiceContext(ctx));

                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                const report = await service.generateFinancialReport(
                    input.gymId,
                    input.reportType,
                    input.customDateRange
                );

                return {
                    success: true,
                    data: report,
                    message: "Financial report generated successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to generate financial report",
                    cause: error
                });
            }
        }),

    /**
     * Export payment data in various formats
     * Admin only - exports financial data for accounting and analysis
     */
    exportPaymentData: adminProcedure
        .input(exportPaymentDataSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const service = createFinancialReportingService(createServiceContext(ctx));

                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                const exportData = await service.exportPaymentData(
                    input.gymId,
                    input.format,
                    input.dateRange
                );

                return {
                    success: true,
                    data: exportData,
                    message: `Payment data exported successfully as ${input.format}`
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to export payment data",
                    cause: error
                });
            }
        }),

    /**
     * Calculate actual revenue for a specific member
     * Admin only - returns member's total actual payments (fixes member page revenue calculation)
     */
    getMemberActualRevenue: adminProcedure
        .input(getMemberRevenueSchema)
        .query(async ({ ctx, input }) => {
            try {
                const service = createFinancialReportingService(createServiceContext(ctx));

                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                // Verify member belongs to this gym
                const memberProfile = await ctx.prisma.memberProfile.findFirst({
                    where: {
                        id: input.memberProfileId,
                        gymSubscriptions: {
                            some: {
                                plan: { gymId: input.gymId }
                            }
                        }
                    }
                });

                if (!memberProfile) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Member not found or not associated with this gym"
                    });
                }

                const actualRevenue = await service.calculateMemberActualRevenue(
                    input.memberProfileId,
                    input.gymId
                );

                return {
                    success: true,
                    data: { actualRevenue },
                    message: "Member actual revenue calculated successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to calculate member actual revenue",
                    cause: error
                });
            }
        }),

    /**
     * Get revenue trend over time
     * Admin only - returns monthly revenue trend for analytics
     */
    getRevenueTrend: adminProcedure
        .input(getRevenueTrendSchema)
        .query(async ({ ctx, input }) => {
            try {
                // Verify admin has access to this gym
                await verifyGymAccess(ctx, input.gymId);

                // Calculate date range for all months at once
                const now = new Date();
                const startDate = new Date(now.getFullYear(), now.getMonth() - (input.months - 1), 1);
                const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);

                // Fetch all payments in one query
                const allPayments = await ctx.prisma.payment.findMany({
                    where: {
                        gymId: input.gymId,
                        planScope: 'GYM',
                        status: 'CAPTURED',
                        createdAt: {
                            gte: startDate,
                            lte: endDate
                        }
                    },
                    select: {
                        createdAt: true,
                        finalAmount: true,
                        amount: true,
                        originalAmount: true,
                        discountAmount: true
                    }
                });

                // Fetch all subscriptions in one query
                const allSubscriptions = await ctx.prisma.gymSubscription.findMany({
                    where: {
                        plan: { gymId: input.gymId },
                        status: 'ACTIVE',
                        startDate: { lte: endDate }
                    },
                    select: {
                        startDate: true,
                        currentPeriodEnd: true
                    }
                });

                // Group data by month
                const trend = [];
                for (let i = input.months - 1; i >= 0; i--) {
                    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
                    const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
                    const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

                    // Filter payments for this month
                    const monthPayments = allPayments.filter(p =>
                        p.createdAt >= monthStart && p.createdAt <= monthEnd
                    );

                    // Calculate aggregates
                    const actualRevenue = monthPayments.reduce((sum, p) =>
                        sum + Number(p.finalAmount || p.amount || 0), 0
                    );
                    const plannedRevenue = monthPayments.reduce((sum, p) =>
                        sum + Number(p.originalAmount || p.amount || 0), 0
                    );
                    const discountAmount = monthPayments.reduce((sum, p) =>
                        sum + Number(p.discountAmount || 0), 0
                    );

                    // Count active subscriptions for this month
                    const activeSubscriptions = allSubscriptions.filter(s =>
                        s.startDate <= monthEnd &&
                        (!s.currentPeriodEnd || s.currentPeriodEnd >= monthStart)
                    ).length;

                    trend.push({
                        month: date.toLocaleDateString('en-US', { month: 'short' }),
                        year: date.getFullYear(),
                        actualRevenue,
                        plannedRevenue,
                        discountAmount,
                        transactionCount: monthPayments.length,
                        activeSubscriptions
                    });
                }

                return {
                    success: true,
                    data: trend,
                    message: "Revenue trend retrieved successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve revenue trend",
                    cause: error
                });
            }
        }),

    /**
     * Get payment summary statistics
     * Admin only - returns aggregated payment statistics for dashboard
     */
    getPaymentSummary: adminProcedure
        .input(getPaymentSummarySchema)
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

                // Get comprehensive payment statistics
                const [
                    totalStats,
                    paymentsByType,
                    paymentsByStatus,
                    discountStats,
                    recentPayments
                ] = await Promise.all([
                    // Total payment statistics
                    ctx.prisma.payment.aggregate({
                        where: {
                            gymId: input.gymId,
                            planScope: 'GYM',
                            ...dateFilter
                        },
                        _sum: {
                            finalAmount: true,
                            amount: true,
                            originalAmount: true,
                            discountAmount: true
                        },
                        _count: true,
                        _avg: {
                            finalAmount: true
                        }
                    }),

                    // Payments by type
                    ctx.prisma.payment.groupBy({
                        by: ['paymentType'],
                        where: {
                            gymId: input.gymId,
                            planScope: 'GYM',
                            status: 'CAPTURED',
                            ...dateFilter
                        },
                        _count: true,
                        _sum: {
                            finalAmount: true,
                            amount: true
                        }
                    }),

                    // Payments by status
                    ctx.prisma.payment.groupBy({
                        by: ['status'],
                        where: {
                            gymId: input.gymId,
                            planScope: 'GYM',
                            ...dateFilter
                        },
                        _count: true,
                        _sum: {
                            amount: true
                        }
                    }),

                    // Discount statistics
                    ctx.prisma.payment.aggregate({
                        where: {
                            gymId: input.gymId,
                            planScope: 'GYM',
                            status: 'CAPTURED',
                            discountAmount: { gt: 0 },
                            ...dateFilter
                        },
                        _count: true,
                        _sum: {
                            discountAmount: true
                        },
                        _avg: {
                            discountAmount: true
                        }
                    }),

                    // Recent payments for activity feed
                    ctx.prisma.payment.findMany({
                        where: {
                            gymId: input.gymId,
                            planScope: 'GYM',
                            status: 'CAPTURED',
                            ...dateFilter
                        },
                        include: {
                            gymSubscription: {
                                include: {
                                    memberProfile: {
                                        include: { user: true }
                                    },
                                    plan: true
                                }
                            }
                        },
                        orderBy: { createdAt: 'desc' },
                        take: 10
                    })
                ]);

                // Calculate totals
                const totalRevenue = totalStats._sum.finalAmount || totalStats._sum.amount || 0;
                const totalOriginalAmount = totalStats._sum.originalAmount || totalStats._sum.amount || 0;
                const totalDiscountAmount = totalStats._sum.discountAmount || 0;

                return {
                    success: true,
                    data: {
                        summary: {
                            totalPayments: totalStats._count,
                            totalRevenue,
                            totalOriginalAmount,
                            totalDiscountAmount,
                            averagePayment: totalStats._avg.finalAmount || 0,
                            discountImpact: totalOriginalAmount > 0 ? (totalDiscountAmount / totalOriginalAmount) * 100 : 0
                        },
                        breakdown: {
                            paymentsByType: paymentsByType.map(item => ({
                                paymentType: item.paymentType,
                                count: item._count,
                                amount: item._sum.finalAmount || item._sum.amount || 0,
                                percentage: totalRevenue > 0 ? ((item._sum.finalAmount || item._sum.amount || 0) / totalRevenue) * 100 : 0
                            })),
                            paymentsByStatus: paymentsByStatus.map(item => ({
                                status: item.status,
                                count: item._count,
                                amount: item._sum.amount || 0
                            }))
                        },
                        discountStats: {
                            totalDiscountedPayments: discountStats._count,
                            totalDiscountAmount: discountStats._sum.discountAmount || 0,
                            averageDiscountAmount: discountStats._avg.discountAmount || 0
                        },
                        recentPayments: recentPayments.map(payment => ({
                            id: payment.id,
                            amount: payment.finalAmount || payment.amount,
                            paymentType: payment.paymentType,
                            memberName: payment.gymSubscription?.memberProfile.user.name || 'Unknown',
                            planName: payment.gymSubscription?.plan.name || 'N/A',
                            createdAt: payment.createdAt,
                            receiptNumber: payment.receiptNumber
                        }))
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

    /**
     * Get monthly discount metrics for reporting
     * Requirement: 15.6 - Track total discounts per month for reporting
     */
    getMonthlyDiscountMetrics: adminProcedure
        .input(getMonthlyDiscountMetricsSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify gym access
                await verifyGymAccess(ctx, input.gymId);

                // Import DashboardAnalyticsService
                const { DashboardAnalyticsService } = await import('@/server/services/gym/analytics/DashboardAnalyticsService');

                // Create service instance
                const analyticsService = new DashboardAnalyticsService(ctx.prisma);

                // Get monthly discount metrics
                const metrics = await analyticsService.getMonthlyDiscountMetrics(
                    input.gymId,
                    input.startDate,
                    input.endDate
                );

                return {
                    success: true,
                    data: metrics,
                    message: "Monthly discount metrics retrieved successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve monthly discount metrics",
                    cause: error
                });
            }
        }),

    /**
     * Get comprehensive dashboard financials
     * Admin only - returns all financial metrics using FinancialCalculationService
     * Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.8, 16.9
     */
    getDashboardFinancials: adminProcedure
        .input(getDashboardFinancialsSchema)
        .query(async ({ ctx, input }) => {
            try {
                // Verify gym access
                await verifyGymAccess(ctx, input.gymId);

                // Import DashboardAnalyticsService
                const { DashboardAnalyticsService } = await import('@/server/services/gym/analytics/DashboardAnalyticsService');

                // Create service instance
                const analyticsService = new DashboardAnalyticsService(ctx.prisma);

                // Get dashboard financials using FinancialCalculationService
                const financials = await analyticsService.calculateDashboardFinancials(input.gymId);

                return {
                    success: true,
                    data: financials,
                    message: "Dashboard financials retrieved successfully"
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to retrieve dashboard financials",
                    cause: error
                });
            }
        }),
});