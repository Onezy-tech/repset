import { DashboardServiceContext } from "@/server/types/dashboard";
import { ServiceContext } from "@/server/types/serviceContext";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { TRPCError } from "@trpc/server";

/**
 * Validates gym access for dashboard operations
 */
export async function validateGymAccess(
    ctx: ServiceContext,
    gymId: string
): Promise<void> {
    // Check if user has access to this gym
    const userRole = await ctx.prisma.userRole.findFirst({
        where: {
            userId: ctx.user.id,
            gymId: gymId,
        },
    });

    if (!userRole) {
        throw new TRPCError({
            code: "FORBIDDEN",
            message: "You don't have access to this gym",
        });
    }

    // Check if gym exists and is active or on trial
    const gym = await ctx.prisma.gym.findFirst({
        where: {
            id: gymId,
            status: {
                in: ["ACTIVE", "ON_TRIAL"]
            },
            deletedAt: null,
        },
    });

    if (!gym) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Gym not found or inactive",
        });
    }
}

/**
 * Creates a dashboard service context with gym validation
 */
export async function createDashboardServiceContext(
    ctx: ServiceContext,
    gymId: string
): Promise<DashboardServiceContext> {
    await validateGymAccess(ctx, gymId);

    return {
        ...ctx,
        gymId,
    };
}

/**
 * Dashboard-specific error handling wrapper
 */
export async function withDashboardErrorHandling<T>(
    operation: () => Promise<T>,
    context: {
        operationName: string;
        gymId: string;
        userId: string;
        requestId?: string;
    }
): Promise<T> {
    return await withServiceErrorHandling(
        operation,
        {
            operationName: `dashboard.${context.operationName}`,
            userId: context.userId,
            requestId: context.requestId,
        }
    );
}

/**
 * Calculates percentage change between current and previous values
 */
export function calculatePercentageChange(
    current: number,
    previous: number
): { change: number; changeType: 'positive' | 'negative' } {
    if (previous === 0) {
        return {
            change: current > 0 ? 100 : 0,
            changeType: current >= 0 ? 'positive' : 'negative',
        };
    }

    const change = ((current - previous) / previous) * 100;

    return {
        change: Math.abs(change),
        changeType: change >= 0 ? 'positive' : 'negative',
    };
}

/**
 * Gets date range for time period calculations
 */
export function getDateRange(timeRange: '7d' | '30d' | '90d' | '1y'): {
    startDate: Date;
    endDate: Date;
    previousStartDate: Date;
    previousEndDate: Date;
} {
    const now = new Date();
    const endDate = new Date(now);

    let days: number;
    switch (timeRange) {
        case '7d':
            days = 7;
            break;
        case '30d':
            days = 30;
            break;
        case '90d':
            days = 90;
            break;
        case '1y':
            days = 365;
            break;
        default:
            days = 30;
    }

    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - days);

    const previousEndDate = new Date(startDate);
    const previousStartDate = new Date(startDate);
    previousStartDate.setDate(previousStartDate.getDate() - days);

    return {
        startDate,
        endDate,
        previousStartDate,
        previousEndDate,
    };
}

/**
 * Gets start and end of current month
 */
export function getCurrentMonthRange(): { startDate: Date; endDate: Date } {
    // Get current date in IST
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    return { startDate, endDate };
}

/**
 * Gets start and end of previous month
 */
export function getPreviousMonthRange(): { startDate: Date; endDate: Date } {
    // Get current date in IST
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    return { startDate, endDate };
}

/**
 * Gets start and end of current day
 */
export function getCurrentDayRange(): { startDate: Date; endDate: Date } {
    // Get current date in IST
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    return { startDate, endDate };
}

/**
 * Gets start and end of previous day
 */
export function getPreviousDayRange(): { startDate: Date; endDate: Date } {
    // Get current date in IST
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);

    const startDate = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());
    const endDate = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 23, 59, 59, 999);

    return { startDate, endDate };
}
