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
 * Aggregates revenue data by time periods
 */
async function getRevenueChartData(
    ctx: DashboardServiceContext,
    startDate: Date,
    endDate: Date,
    timeRange: '7d' | '30d' | '90d' | '1y'
): Promise<{ data: Array<{ period: string; revenue: number }>; totalPeriods: number; dataAvailable: boolean }> {
    const { groupByClause } = getTimeGroupingConfig(timeRange, 'p."createdAt"');

    // Query revenue data grouped by time periods
    const revenueData = await ctx.prisma.$queryRawUnsafe<Array<{ period: string; revenue: number }>>(
        `SELECT 
            ${groupByClause} as period,
            COALESCE(SUM(p.amount), 0)::float as revenue
        FROM "Payment" p
        JOIN "GymSubscription" gs ON p."gymSubscriptionId" = gs.id
        JOIN "GymPlan" gp ON gs."planId" = gp.id
        WHERE gp."gymId" = $1
            AND p.status = 'CAPTURED'
            AND p."createdAt" >= $2
            AND p."createdAt" <= $3
        GROUP BY ${groupByClause}
        ORDER BY ${groupByClause}`,
        ctx.gymId,
        startDate,
        endDate
    );

    // Fill in missing periods with zero values
    const filledData = fillMissingPeriodsRevenue(revenueData, startDate, endDate, timeRange);

    return {
        data: filledData,
        totalPeriods: filledData.length,
        dataAvailable: revenueData.length > 0,
    };
}

/**
 * Aggregates member growth data by time periods
 */
async function getMemberGrowthChartData(
    ctx: DashboardServiceContext,
    startDate: Date,
    endDate: Date,
    timeRange: '7d' | '30d' | '90d' | '1y'
): Promise<{ data: Array<{ period: string; newMembers: number; churnedMembers: number }>; totalPeriods: number; dataAvailable: boolean }> {
    const { groupByClause } = getTimeGroupingConfig(timeRange, 'gs."startDate"');

    // Query new member registrations
    const newMembersData = await ctx.prisma.$queryRawUnsafe<Array<{ period: string; newMembers: number }>>(
        `SELECT 
            ${groupByClause} as period,
            COUNT(*)::int as "newMembers"
        FROM "GymSubscription" gs
        JOIN "GymPlan" gp ON gs."planId" = gp.id
        WHERE gp."gymId" = $1
            AND gs."startDate" >= $2
            AND gs."startDate" <= $3
        GROUP BY ${groupByClause}
        ORDER BY ${groupByClause}`,
        ctx.gymId,
        startDate,
        endDate
    );

    // Query churned members (subscriptions that ended in the period)
    const { groupByClause: churnGroupByClause } = getTimeGroupingConfig(timeRange, 'gs."currentPeriodEnd"');
    const churnedMembersData = await ctx.prisma.$queryRawUnsafe<Array<{ period: string; churnedMembers: number }>>(
        `SELECT 
            ${churnGroupByClause} as period,
            COUNT(*)::int as "churnedMembers"
        FROM "GymSubscription" gs
        JOIN "GymPlan" gp ON gs."planId" = gp.id
        WHERE gp."gymId" = $1
            AND gs."currentPeriodEnd" >= $2
            AND gs."currentPeriodEnd" <= $3
            AND gs.status IN ('CANCELLED', 'EXPIRED')
        GROUP BY ${churnGroupByClause}
        ORDER BY ${churnGroupByClause}`,
        ctx.gymId,
        startDate,
        endDate
    );

    // Merge new members and churned members data
    const mergedData = mergeGrowthData(newMembersData, churnedMembersData);

    // Fill in missing periods with zero values
    const filledData = fillMissingPeriodsForGrowth(mergedData, startDate, endDate, timeRange);

    return {
        data: filledData,
        totalPeriods: filledData.length,
        dataAvailable: newMembersData.length > 0 || churnedMembersData.length > 0,
    };
}

/**
 * Aggregates attendance pattern data by time periods
 */
async function getAttendanceChartData(
    ctx: DashboardServiceContext,
    startDate: Date,
    endDate: Date,
    timeRange: '7d' | '30d' | '90d' | '1y'
): Promise<{ data: Array<{ period: string; attendance: number }>; totalPeriods: number; dataAvailable: boolean }> {
    const { groupByClause } = getTimeGroupingConfig(timeRange, '"checkInAt"');

    // Query attendance data grouped by time periods
    const attendanceData = await ctx.prisma.$queryRawUnsafe<Array<{ period: string; attendance: number }>>(
        `SELECT 
            ${groupByClause} as period,
            COUNT(DISTINCT "userId")::int as attendance
        FROM "Attendance"
        WHERE "gymId" = $1
            AND "checkInAt" >= $2
            AND "checkInAt" <= $3
        GROUP BY ${groupByClause}
        ORDER BY ${groupByClause}`,
        ctx.gymId,
        startDate,
        endDate
    );

    // Fill in missing periods with zero values
    const filledData = fillMissingPeriodsAttendance(attendanceData, startDate, endDate, timeRange);

    return {
        data: filledData,
        totalPeriods: filledData.length,
        dataAvailable: attendanceData.length > 0,
    };
}

/**
 * Gets the appropriate SQL grouping clause and date format for the time range
 */
function getTimeGroupingConfig(timeRange: '7d' | '30d' | '90d' | '1y', dateColumn: string = '"createdAt"'): {
    groupByClause: string;
    dateFormat: string;
} {
    switch (timeRange) {
        case '7d':
            return {
                groupByClause: `DATE(${dateColumn})`,
                dateFormat: 'YYYY-MM-DD',
            };
        case '30d':
            return {
                groupByClause: `DATE(${dateColumn})`,
                dateFormat: 'YYYY-MM-DD',
            };
        case '90d':
            return {
                groupByClause: `DATE_TRUNC('week', ${dateColumn})`,
                dateFormat: 'YYYY-[W]WW',
            };
        case '1y':
            return {
                groupByClause: `DATE_TRUNC('month', ${dateColumn})`,
                dateFormat: 'YYYY-MM',
            };
        default:
            return {
                groupByClause: `DATE(${dateColumn})`,
                dateFormat: 'YYYY-MM-DD',
            };
    }
}

/**
 * Fills in missing periods with zero values for revenue data
 */
function fillMissingPeriodsRevenue(
    data: Array<{ period: string; revenue: number }>,
    startDate: Date,
    endDate: Date,
    timeRange: '7d' | '30d' | '90d' | '1y'
): Array<{ period: string; revenue: number }> {
    const filledData: Array<{ period: string; revenue: number }> = [];
    const dataMap = new Map(data.map(item => [item.period, item]));

    const periods = generatePeriods(startDate, endDate, timeRange);

    for (const period of periods) {
        const existingData = dataMap.get(period);
        if (existingData) {
            filledData.push(existingData);
        } else {
            filledData.push({ period, revenue: 0 });
        }
    }

    return filledData;
}

/**
 * Fills in missing periods with zero values for attendance data
 */
function fillMissingPeriodsAttendance(
    data: Array<{ period: string; attendance: number }>,
    startDate: Date,
    endDate: Date,
    timeRange: '7d' | '30d' | '90d' | '1y'
): Array<{ period: string; attendance: number }> {
    const filledData: Array<{ period: string; attendance: number }> = [];
    const dataMap = new Map(data.map(item => [item.period, item]));

    const periods = generatePeriods(startDate, endDate, timeRange);

    for (const period of periods) {
        const existingData = dataMap.get(period);
        if (existingData) {
            filledData.push(existingData);
        } else {
            filledData.push({ period, attendance: 0 });
        }
    }

    return filledData;
}

/**
 * Fills in missing periods for member growth data (handles both new and churned members)
 */
function fillMissingPeriodsForGrowth(
    data: Array<{ period: string; newMembers: number; churnedMembers: number }>,
    startDate: Date,
    endDate: Date,
    timeRange: '7d' | '30d' | '90d' | '1y'
): Array<{ period: string; newMembers: number; churnedMembers: number }> {
    const filledData: Array<{ period: string; newMembers: number; churnedMembers: number }> = [];
    const dataMap = new Map(data.map(item => [item.period, item]));

    const periods = generatePeriods(startDate, endDate, timeRange);

    for (const period of periods) {
        const existingData = dataMap.get(period);
        if (existingData) {
            filledData.push(existingData);
        } else {
            filledData.push({ period, newMembers: 0, churnedMembers: 0 });
        }
    }

    return filledData;
}

/**
 * Merges new members and churned members data by period
 */
function mergeGrowthData(
    newMembersData: Array<{ period: string; newMembers: number }>,
    churnedMembersData: Array<{ period: string; churnedMembers: number }>
): Array<{ period: string; newMembers: number; churnedMembers: number }> {
    const newMembersMap = new Map(newMembersData.map(item => [item.period, item.newMembers]));
    const churnedMembersMap = new Map(churnedMembersData.map(item => [item.period, item.churnedMembers]));

    const allPeriods = new Set([
        ...newMembersData.map(item => item.period),
        ...churnedMembersData.map(item => item.period),
    ]);

    return Array.from(allPeriods).map(period => ({
        period,
        newMembers: newMembersMap.get(period) || 0,
        churnedMembers: churnedMembersMap.get(period) || 0,
    })).sort((a, b) => a.period.localeCompare(b.period));
}

/**
 * Generates all periods between start and end dates based on time range
 */
function generatePeriods(startDate: Date, endDate: Date, timeRange: '7d' | '30d' | '90d' | '1y'): string[] {
    const periods: string[] = [];
    const current = new Date(startDate);

    while (current <= endDate) {
        let periodString: string;

        switch (timeRange) {
            case '7d':
            case '30d':
                periodString = current.toISOString().split('T')[0]!; // YYYY-MM-DD
                current.setDate(current.getDate() + 1);
                break;
            case '90d':
                // Week format: get Monday of the week
                const monday = new Date(current);
                monday.setDate(current.getDate() - current.getDay() + 1);
                periodString = monday.toISOString().split('T')[0]!;
                current.setDate(current.getDate() + 7);
                break;
            case '1y':
                periodString = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-01`;
                current.setMonth(current.getMonth() + 1);
                break;
            default:
                periodString = current.toISOString().split('T')[0]!;
                current.setDate(current.getDate() + 1);
                break;
        }

        periods.push(periodString);
    }

    return periods;
}