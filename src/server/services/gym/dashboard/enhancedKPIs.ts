import { ServiceContext } from "../../../types/serviceContext";
import {
    createDashboardServiceContext,
    getCurrentMonthRange,
    getPreviousMonthRange,
    withDashboardErrorHandling
} from "../../../utils/dashboard";
import { FinancialReportingService } from "../subscription/financialReportingService";

export interface EnhancedKPIs {
    totalMembers: { value: number; change: number; changeType: 'positive' | 'negative' };
    monthlyRevenue: {
        value: number;
        change: number;
        changeType: 'positive' | 'negative';
        actualRevenue: number;
        plannedRevenue: number;
        discountImpact: number;
        discountPercentage: number;
    };
    activeSubscriptions: { value: number; change: number; changeType: 'positive' | 'negative' };
    todayAttendance: { value: number; change: number; changeType: 'positive' | 'negative' };
    revenueComparison: {
        actual: number;
        planned: number;
        discountImpact: number;
        discountPercentage: number;
    };
    paymentBreakdown: {
        totalPayments: number;
        averagePayment: number;
        discountedPayments: number;
        discountedPaymentsPercentage: number;
    };
}

/**
 * Gets enhanced KPIs with revenue comparison and discount analytics
 */
export async function getEnhancedKPIs(
    ctx: ServiceContext,
    gymId: string
): Promise<EnhancedKPIs> {
    return await withDashboardErrorHandling(
        async () => {
            // Create dashboard service context with gym validation
            const dashboardCtx = await createDashboardServiceContext(ctx, gymId);

            // Create financial reporting service for accurate calculations
            const financialService = new FinancialReportingService(
                ctx.prisma,
                ctx.user.id
            );

            const { startDate: currentMonthStart, endDate: currentMonthEnd } = getCurrentMonthRange();
            const { startDate: prevMonthStart, endDate: prevMonthEnd } = getPreviousMonthRange();

            // Get current month revenue analytics
            const currentMonthAnalytics = await financialService.getActualRevenueAnalytics(gymId, {
                start: currentMonthStart,
                end: currentMonthEnd
            });

            // Get previous month revenue analytics
            const previousMonthAnalytics = await financialService.getActualRevenueAnalytics(gymId, {
                start: prevMonthStart,
                end: prevMonthEnd
            });

            // Get overall revenue comparison
            const revenueComparison = await financialService.getRevenueComparison(gymId);

            // Calculate basic KPIs
            const [totalMembers, activeSubscriptions, todayAttendance] = await Promise.all([
                calculateTotalMembers(dashboardCtx),
                calculateActiveSubscriptions(dashboardCtx),
                calculateTodayAttendance(dashboardCtx),
            ]);

            // Calculate revenue change
            const revenueChange = previousMonthAnalytics.actualRevenue > 0
                ? ((currentMonthAnalytics.actualRevenue - previousMonthAnalytics.actualRevenue) / previousMonthAnalytics.actualRevenue) * 100
                : 0;

            // Calculate discount percentage for current month
            const discountPercentage = currentMonthAnalytics.plannedRevenue > 0
                ? (currentMonthAnalytics.discountImpact / currentMonthAnalytics.plannedRevenue) * 100
                : 0;

            // Calculate overall discount percentage
            const overallDiscountPercentage = revenueComparison.planned > 0
                ? (revenueComparison.discountImpact / revenueComparison.planned) * 100
                : 0;

            // Get payment breakdown for current month
            const paymentStats = await ctx.prisma.payment.aggregate({
                where: {
                    gymId,
                    status: 'CAPTURED',
                    planScope: 'GYM',
                    createdAt: {
                        gte: currentMonthStart,
                        lte: currentMonthEnd,
                    },
                },
                _count: true,
                _avg: {
                    finalAmount: true,
                    amount: true,
                },
            });

            const discountedPaymentsCount = await ctx.prisma.payment.count({
                where: {
                    gymId,
                    status: 'CAPTURED',
                    planScope: 'GYM',
                    discountAmount: { gt: 0 },
                    createdAt: {
                        gte: currentMonthStart,
                        lte: currentMonthEnd,
                    },
                },
            });

            const discountedPaymentsPercentage = paymentStats._count > 0
                ? (discountedPaymentsCount / paymentStats._count) * 100
                : 0;

            return {
                totalMembers,
                monthlyRevenue: {
                    value: currentMonthAnalytics.actualRevenue,
                    change: Math.abs(revenueChange),
                    changeType: revenueChange >= 0 ? 'positive' : 'negative',
                    actualRevenue: currentMonthAnalytics.actualRevenue,
                    plannedRevenue: currentMonthAnalytics.plannedRevenue,
                    discountImpact: currentMonthAnalytics.discountImpact,
                    discountPercentage,
                },
                activeSubscriptions,
                todayAttendance,
                revenueComparison: {
                    actual: revenueComparison.actual,
                    planned: revenueComparison.planned,
                    discountImpact: revenueComparison.discountImpact,
                    discountPercentage: overallDiscountPercentage,
                },
                paymentBreakdown: {
                    totalPayments: paymentStats._count,
                    averagePayment: paymentStats._avg.finalAmount || paymentStats._avg.amount || 0,
                    discountedPayments: discountedPaymentsCount,
                    discountedPaymentsPercentage,
                },
            };
        },
        {
            operationName: 'getEnhancedKPIs',
            gymId,
            userId: ctx.user.id,
            requestId: ctx.requestId,
        }
    );
}

// Helper functions (imported from existing adminKPIs.ts)
async function calculateTotalMembers(ctx: any) {
    const currentMembers = await ctx.prisma.gymSubscription.count({
        where: {
            plan: { gymId: ctx.gymId },
            status: 'ACTIVE',
        },
    });

    const { startDate: prevMonthStart, endDate: prevMonthEnd } = getPreviousMonthRange();
    const previousMembers = await ctx.prisma.gymSubscription.count({
        where: {
            plan: { gymId: ctx.gymId },
            status: 'ACTIVE',
            startDate: { lte: prevMonthEnd },
            OR: [
                { currentPeriodEnd: null },
                { currentPeriodEnd: { gte: prevMonthStart } },
            ],
        },
    });

    const change = previousMembers > 0
        ? ((currentMembers - previousMembers) / previousMembers) * 100
        : 0;

    return {
        value: currentMembers,
        change: Math.abs(change),
        changeType: change >= 0 ? 'positive' as const : 'negative' as const,
    };
}

async function calculateActiveSubscriptions(ctx: any) {
    const currentSubscriptions = await ctx.prisma.gymSubscription.count({
        where: {
            plan: { gymId: ctx.gymId },
            status: 'ACTIVE',
        },
    });

    const { startDate: prevMonthStart, endDate: prevMonthEnd } = getPreviousMonthRange();
    const previousSubscriptions = await ctx.prisma.gymSubscription.count({
        where: {
            plan: { gymId: ctx.gymId },
            status: 'ACTIVE',
            startDate: { lte: prevMonthEnd },
            OR: [
                { currentPeriodEnd: null },
                { currentPeriodEnd: { gte: prevMonthStart } },
            ],
        },
    });

    const change = previousSubscriptions > 0
        ? ((currentSubscriptions - previousSubscriptions) / previousSubscriptions) * 100
        : 0;

    return {
        value: currentSubscriptions,
        change: Math.abs(change),
        changeType: change >= 0 ? 'positive' as const : 'negative' as const,
    };
}

async function calculateTodayAttendance(ctx: any) {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStart = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());
    const yesterdayEnd = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 23, 59, 59, 999);

    const todayAttendance = await ctx.prisma.attendance.groupBy({
        by: ['userId'],
        where: {
            gymId: ctx.gymId,
            checkInAt: { gte: todayStart, lte: todayEnd },
        },
    });

    const yesterdayAttendance = await ctx.prisma.attendance.groupBy({
        by: ['userId'],
        where: {
            gymId: ctx.gymId,
            checkInAt: { gte: yesterdayStart, lte: yesterdayEnd },
        },
    });

    const todayCount = todayAttendance.length;
    const yesterdayCount = yesterdayAttendance.length;
    const change = yesterdayCount > 0 ? ((todayCount - yesterdayCount) / yesterdayCount) * 100 : 0;

    return {
        value: todayCount,
        change: Math.abs(change),
        changeType: change >= 0 ? 'positive' as const : 'negative' as const,
    };
}