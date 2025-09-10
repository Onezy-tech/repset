import { ChartDataInput, ChartDataResponse, DashboardServiceContext } from "../../../types/dashboard";
import { ServiceContext } from "../../../types/serviceContext";
import { createDashboardServiceContext, getDateRange, withDashboardErrorHandling } from "../../../utils/dashboard";

/**
 * Aggregates and returns chart data for the dashboard
 */
export async function getChartData(
    ctx: ServiceContext,
    input: ChartDataInput
): Promise<ChartDataResponse> {
    return await withDashboardErrorHandling(
        async () => {
            // Create dashboard service context with gym validation
            const dashboardCtx = await createDashboardServiceContext(ctx, input.gymId);

            const { chartType, timeRange } = input;
            const { startDate, endDate } = getDateRange(timeRange);

            let data: Array<{ period: string;[key: string]: string | number }> = [];
            let totalPeriods = 0;
            let dataAvailable = false;

            switch (chartType) {
                case 'revenue':
                    ({ data, totalPeriods, dataAvailable } = await getRevenueChartData(dashboardCtx, startDate, endDate, timeRange));
                    break;
                case 'members':
                    ({ data, totalPeriods, dataAvailable } = await getMemberGrowthChartData(dashboardCtx, startDate, endDate, timeRange));
                    break;
                case 'attendance':
                    ({ data, totalPeriods, dataAvailable } = await getAttendanceChartData(dashboardCtx, startDate, endDate, timeRange));
                    break;
                default:
                    throw new Error(`Unsupported chart type: ${chartType}`);
            }

            return {
                chartType,
                data,
                metadata: {
                    totalPeriods,
                    dataAvailable,
                    lastUpdated: new Date(),
                },
            };
        },
        {
            operationName: "getChartData",
            gymId: input.gymId,
            userId: ctx.user.id!,
            requestId: ctx.requestId,
        }
    );
}

/**
 * Aggregates revenue data by time periods - simplified using Prisma
 */
async function getRevenueChartData(
    ctx: DashboardServiceContext,
    startDate: Date,
    endDate: Date,
    timeRange: '7d' | '30d' | '90d' | '1y'
): Promise<{ data: Array<{ period: string; revenue: number }>; totalPeriods: number; dataAvailable: boolean }> {
    // Get all payments for the gym in the date range
    const payments = await ctx.prisma.payment.findMany({
        where: {
            gymId: ctx.gymId,
            status: 'CAPTURED',
            planScope: 'GYM',
            createdAt: {
                gte: startDate,
                lte: endDate,
            },
        },
        select: {
            amount: true,
            createdAt: true,
        },
        orderBy: {
            createdAt: 'asc',
        },
    });

    // Group payments by day and sum revenue
    const revenueByDay = new Map<string, number>();

    payments.forEach(payment => {
        const dayKey = payment.createdAt.toISOString().split('T')[0]!; // YYYY-MM-DD
        const currentRevenue = revenueByDay.get(dayKey) || 0;
        revenueByDay.set(dayKey, currentRevenue + payment.amount);
    });

    // Generate all days in the range and fill with data
    const data: Array<{ period: string; revenue: number }> = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
        const dayKey = currentDate.toISOString().split('T')[0]!;
        const revenue = revenueByDay.get(dayKey) || 0;

        data.push({
            period: dayKey,
            revenue: revenue,
        });

        currentDate.setDate(currentDate.getDate() + 1);
    }

    return {
        data,
        totalPeriods: data.length,
        dataAvailable: payments.length > 0,
    };
}

/**
 * Aggregates member growth data by time periods - simplified using Prisma
 */
async function getMemberGrowthChartData(
    ctx: DashboardServiceContext,
    startDate: Date,
    endDate: Date,
    timeRange: '7d' | '30d' | '90d' | '1y'
): Promise<{ data: Array<{ period: string; newMembers: number; churnedMembers: number }>; totalPeriods: number; dataAvailable: boolean }> {
    // Get new subscriptions in the date range
    const newSubscriptions = await ctx.prisma.gymSubscription.findMany({
        where: {
            plan: {
                gymId: ctx.gymId,
            },
            startDate: {
                gte: startDate,
                lte: endDate,
            },
        },
        select: {
            startDate: true,
        },
    });

    // Get churned subscriptions in the date range
    const churnedSubscriptions = await ctx.prisma.gymSubscription.findMany({
        where: {
            plan: {
                gymId: ctx.gymId,
            },
            currentPeriodEnd: {
                gte: startDate,
                lte: endDate,
            },
            status: {
                in: ['CANCELLED', 'EXPIRED'],
            },
        },
        select: {
            currentPeriodEnd: true,
        },
    });

    // Group by day
    const newMembersByDay = new Map<string, number>();
    const churnedMembersByDay = new Map<string, number>();

    newSubscriptions.forEach(sub => {
        const dayKey = sub.startDate.toISOString().split('T')[0]!;
        const current = newMembersByDay.get(dayKey) || 0;
        newMembersByDay.set(dayKey, current + 1);
    });

    churnedSubscriptions.forEach(sub => {
        if (sub.currentPeriodEnd) {
            const dayKey = sub.currentPeriodEnd.toISOString().split('T')[0]!;
            const current = churnedMembersByDay.get(dayKey) || 0;
            churnedMembersByDay.set(dayKey, current + 1);
        }
    });

    // Generate all days in the range and fill with data
    const data: Array<{ period: string; newMembers: number; churnedMembers: number }> = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
        const dayKey = currentDate.toISOString().split('T')[0]!;

        data.push({
            period: dayKey,
            newMembers: newMembersByDay.get(dayKey) || 0,
            churnedMembers: churnedMembersByDay.get(dayKey) || 0,
        });

        currentDate.setDate(currentDate.getDate() + 1);
    }

    return {
        data,
        totalPeriods: data.length,
        dataAvailable: newSubscriptions.length > 0 || churnedSubscriptions.length > 0,
    };
}

/**
 * Aggregates attendance pattern data by time periods - simplified using Prisma
 */
async function getAttendanceChartData(
    ctx: DashboardServiceContext,
    startDate: Date,
    endDate: Date,
    timeRange: '7d' | '30d' | '90d' | '1y'
): Promise<{ data: Array<{ period: string; attendance: number }>; totalPeriods: number; dataAvailable: boolean }> {
    // Get all attendance records in the date range
    const attendanceRecords = await ctx.prisma.attendance.findMany({
        where: {
            gymId: ctx.gymId,
            checkInAt: {
                gte: startDate,
                lte: endDate,
            },
        },
        select: {
            userId: true,
            checkInAt: true,
        },
    });

    // Group by day and count unique users
    const attendanceByDay = new Map<string, Set<string>>();

    attendanceRecords.forEach(record => {
        const dayKey = record.checkInAt.toISOString().split('T')[0]!;
        if (!attendanceByDay.has(dayKey)) {
            attendanceByDay.set(dayKey, new Set());
        }
        attendanceByDay.get(dayKey)!.add(record.userId);
    });

    // Generate all days in the range and fill with data
    const data: Array<{ period: string; attendance: number }> = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
        const dayKey = currentDate.toISOString().split('T')[0]!;
        const uniqueUsers = attendanceByDay.get(dayKey);

        data.push({
            period: dayKey,
            attendance: uniqueUsers ? uniqueUsers.size : 0,
        });

        currentDate.setDate(currentDate.getDate() + 1);
    }

    return {
        data,
        totalPeriods: data.length,
        dataAvailable: attendanceRecords.length > 0,
    };
}

