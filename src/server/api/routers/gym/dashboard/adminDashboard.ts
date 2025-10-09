import { featureGuards, gymProcedure, router } from "@/server/api/trpc";
import { z } from "zod";
import { getActivityFeed, getAdminKPIs, getChartData } from "../../../../services/gym/dashboard";
import { getEnhancedKPIs } from "../../../../services/gym/dashboard/enhancedKPIs";

/**
 * Input validation schemas
 */
const getKPIsSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
});

const getChartDataSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    chartType: z.enum(['revenue', 'members', 'attendance'], {
        errorMap: () => ({ message: "Chart type must be one of: revenue, members, attendance" })
    }),
    timeRange: z.enum(['7d', '30d', '90d', '1y'], {
        errorMap: () => ({ message: "Time range must be one of: 7d, 30d, 90d, 1y" })
    }).default('30d'),
});

const getActivityFeedSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    limit: z.number()
        .min(1, "Limit must be at least 1")
        .max(50, "Limit cannot exceed 50")
        .default(20),
});

const getEnhancedKPIsSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
});

/**
 * Admin Dashboard tRPC Router
 * 
 * Provides endpoints for gym administrators to access dashboard data including:
 * - KPIs (Key Performance Indicators)
 * - Chart data for various metrics
 * - Activity feed for recent gym activities
 */
export const adminDashboardRouter = router({
    /**
     * Get KPIs endpoint
     * Returns key performance indicators for the specified gym
     */
    getKPIs: gymProcedure
        .use(featureGuards.basicAnalytics())
        .input(getKPIsSchema)
        .query(async ({ ctx, input }) => {
            // Map tRPC context to ServiceContext
            const serviceCtx = {
                prisma: ctx.prisma,
                user: {
                    id: ctx.user!.id,
                    clerkId: ctx.user!.clerkId,
                },
                requestId: ctx.requestId,
            };
            return await getAdminKPIs(serviceCtx, input.gymId);
        }),

    /**
     * Get Chart Data endpoint
     * Returns chart data for the specified gym, chart type, and time range
     */
    getChartData: gymProcedure
        .use(featureGuards.advancedAnalytics())
        .input(getChartDataSchema)
        .query(async ({ ctx, input }) => {
            // Map tRPC context to ServiceContext
            const serviceCtx = {
                prisma: ctx.prisma,
                user: {
                    id: ctx.user!.id,
                    clerkId: ctx.user!.clerkId,
                },
                requestId: ctx.requestId,
            };
            return await getChartData(serviceCtx, {
                gymId: input.gymId,
                chartType: input.chartType,
                timeRange: input.timeRange,
            });
        }),

    /**
     * Get Activity Feed endpoint
     * Returns recent activities for the specified gym with pagination support
     */
    getActivityFeed: gymProcedure
        .input(getActivityFeedSchema)
        .query(async ({ ctx, input }) => {
            // Map tRPC context to ServiceContext
            const serviceCtx = {
                prisma: ctx.prisma,
                user: {
                    id: ctx.user!.id,
                    clerkId: ctx.user!.clerkId,
                },
                requestId: ctx.requestId,
            };
            return await getActivityFeed(serviceCtx, {
                gymId: input.gymId,
                limit: input.limit,
            });
        }),

    /**
     * Get Enhanced KPIs endpoint
     * Returns enhanced KPIs with revenue comparison and discount analytics
     */
    getEnhancedKPIs: gymProcedure
        .use(featureGuards.advancedAnalytics())
        .input(getEnhancedKPIsSchema)
        .query(async ({ ctx, input }) => {
            // Map tRPC context to ServiceContext
            const serviceCtx = {
                prisma: ctx.prisma,
                user: {
                    id: ctx.user!.id,
                    clerkId: ctx.user!.clerkId,
                },
                requestId: ctx.requestId,
            };
            return await getEnhancedKPIs(serviceCtx, input.gymId);
        }),
});