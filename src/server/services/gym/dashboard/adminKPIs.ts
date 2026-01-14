import { AdminKPIs, DashboardServiceContext } from "@/server/types/dashboard";
import { ServiceContext } from "@/server/types/serviceContext";
import {
    calculatePercentageChange,
    createDashboardServiceContext,
    getCurrentDayRange,
    getCurrentMonthRange,
    getPreviousDayRange,
    getPreviousMonthRange,
    withDashboardErrorHandling
} from "@/server/utils/dashboard";

/**
 * Calculates total members for a gym (active subscriptions)
 */
async function calculateTotalMembers(
    ctx: DashboardServiceContext
): Promise<{ value: number; change: number; changeType: 'positive' | 'negative' }> {
    // Current active members
    const currentMembers = await ctx.prisma.gymSubscription.count({
        where: {
            plan: {
                gymId: ctx.gymId,
            },
            status: 'ACTIVE',
        },
    });

    // Previous month active members (for comparison)
    const { startDate: prevMonthStart, endDate: prevMonthEnd } = getPreviousMonthRange();

    const previousMembers = await ctx.prisma.gymSubscription.count({
        where: {
            plan: {
                gymId: ctx.gymId,
            },
            status: 'ACTIVE',
            startDate: {
                lte: prevMonthEnd,
            },
            OR: [
                { currentPeriodEnd: null },
                { currentPeriodEnd: { gte: prevMonthStart } },
            ],
        },
    });

    const { change, changeType } = calculatePercentageChange(currentMembers, previousMembers);

    return {
        value: currentMembers,
        change,
        changeType,
    };
}

/**
 * Calculates monthly revenue for a gym using actual payment amounts (including discounts)
 */
async function calculateMonthlyRevenue(
    ctx: DashboardServiceContext
): Promise<{ value: number; change: number; changeType: 'positive' | 'negative' }> {
    const { startDate: currentMonthStart, endDate: currentMonthEnd } = getCurrentMonthRange();
    const { startDate: prevMonthStart, endDate: prevMonthEnd } = getPreviousMonthRange();

    // Current month revenue from gym subscriptions - use finalAmount for actual revenue after discounts
    // Only count payments with valid gym subscriptions (excludes orphaned/test payments)
    const currentRevenue = await ctx.prisma.payment.aggregate({
        where: {
            gymId: ctx.gymId,
            status: 'CAPTURED',
            planScope: 'GYM',
            gymSubscriptionId: { not: null }, // Only payments with valid subscription
            createdAt: {
                gte: currentMonthStart,
                lte: currentMonthEnd,
            },
        },
        _sum: {
            finalAmount: true,
            amount: true, // Fallback for payments without finalAmount
        },
    });

    // Previous month revenue
    const previousRevenue = await ctx.prisma.payment.aggregate({
        where: {
            gymId: ctx.gymId,
            status: 'CAPTURED',
            planScope: 'GYM',
            gymSubscriptionId: { not: null }, // Only payments with valid subscription
            createdAt: {
                gte: prevMonthStart,
                lte: prevMonthEnd,
            },
        },
        _sum: {
            finalAmount: true,
            amount: true, // Fallback for payments without finalAmount
        },
    });

    // Use finalAmount if available (includes discounts), otherwise fallback to amount
    const currentValue = currentRevenue._sum.finalAmount || currentRevenue._sum.amount || 0;
    const previousValue = previousRevenue._sum.finalAmount || previousRevenue._sum.amount || 0;

    const { change, changeType } = calculatePercentageChange(currentValue, previousValue);

    return {
        value: currentValue,
        change,
        changeType,
    };
}

/**
 * Calculates active subscriptions for a gym
 */
async function calculateActiveSubscriptions(
    ctx: DashboardServiceContext
): Promise<{ value: number; change: number; changeType: 'positive' | 'negative' }> {
    // Current active subscriptions
    const currentSubscriptions = await ctx.prisma.gymSubscription.count({
        where: {
            plan: {
                gymId: ctx.gymId,
            },
            status: 'ACTIVE',
        },
    });

    // Previous month active subscriptions
    const { startDate: prevMonthStart, endDate: prevMonthEnd } = getPreviousMonthRange();

    const previousSubscriptions = await ctx.prisma.gymSubscription.count({
        where: {
            plan: {
                gymId: ctx.gymId,
            },
            status: 'ACTIVE',
            startDate: {
                lte: prevMonthEnd,
            },
            OR: [
                { currentPeriodEnd: null },
                { currentPeriodEnd: { gte: prevMonthStart } },
            ],
        },
    });

    const { change, changeType } = calculatePercentageChange(currentSubscriptions, previousSubscriptions);

    return {
        value: currentSubscriptions,
        change,
        changeType,
    };
}

/**
 * Calculates today's attendance for a gym
 */
async function calculateTodayAttendance(
    ctx: DashboardServiceContext
): Promise<{ value: number; change: number; changeType: 'positive' | 'negative' }> {
    const { startDate: todayStart, endDate: todayEnd } = getCurrentDayRange();
    const { startDate: yesterdayStart, endDate: yesterdayEnd } = getPreviousDayRange();

    // Today's unique attendance count
    const todayAttendance = await ctx.prisma.attendance.groupBy({
        by: ['userId'],
        where: {
            gymId: ctx.gymId,
            checkInAt: {
                gte: todayStart,
                lte: todayEnd,
            },
        },
    });

    // Yesterday's unique attendance count
    const yesterdayAttendance = await ctx.prisma.attendance.groupBy({
        by: ['userId'],
        where: {
            gymId: ctx.gymId,
            checkInAt: {
                gte: yesterdayStart,
                lte: yesterdayEnd,
            },
        },
    });

    const todayCount = todayAttendance.length;
    const yesterdayCount = yesterdayAttendance.length;

    const { change, changeType } = calculatePercentageChange(todayCount, yesterdayCount);

    return {
        value: todayCount,
        change,
        changeType,
    };
}

/**
 * Main function to get all admin KPIs for a gym
 */
export async function getAdminKPIs(
    ctx: ServiceContext,
    gymId: string
): Promise<AdminKPIs> {
    return await withDashboardErrorHandling(
        async () => {
            // Create dashboard service context with gym validation
            const dashboardCtx = await createDashboardServiceContext(ctx, gymId);

            // Calculate all KPIs in parallel for better performance
            const [totalMembers, monthlyRevenue, activeSubscriptions, todayAttendance] = await Promise.all([
                calculateTotalMembers(dashboardCtx),
                calculateMonthlyRevenue(dashboardCtx),
                calculateActiveSubscriptions(dashboardCtx),
                calculateTodayAttendance(dashboardCtx),
            ]);

            return {
                totalMembers,
                monthlyRevenue,
                activeSubscriptions,
                todayAttendance,
            };
        },
        {
            operationName: 'getAdminKPIs',
            gymId,
            userId: ctx.user.id,
            requestId: ctx.requestId,
        }
    );
}
