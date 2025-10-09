// src/server/api/routers/superAdmin/analytics.ts

import {
  getPlatformStats,
  getRecentActivities,
  getRevenueAnalytics,
  getUserGrowthAnalytics,
} from "@/server/services/superAdmin/analytics/platformAnalytics";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, superAdminProcedure } from "../../trpc";

// Input schemas
const getRevenueAnalyticsSchema = z.object({
  days: z.number().min(1).max(365).default(30),
});

const getUserGrowthAnalyticsSchema = z.object({
  days: z.number().min(1).max(365).default(30),
});

const getRecentActivitiesSchema = z.object({
  limit: z.number().min(1).max(100).default(20),
});

export const superAdminAnalyticsRouter = router({
  // Get platform statistics
  getPlatformStats: superAdminProcedure
    .query(async () => {
      try {
        const stats = await getPlatformStats();

        return {
          success: true,
          data: stats,
          message: "Platform statistics fetched successfully",
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getPlatformStats:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch platform statistics",
        });
      }
    }),

  // Get revenue analytics
  getRevenueAnalytics: superAdminProcedure
    .input(getRevenueAnalyticsSchema)
    .query(async ({ input }) => {
      try {
        const analytics = await getRevenueAnalytics(input.days);

        return {
          success: true,
          data: analytics,
          message: "Revenue analytics fetched successfully",
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getRevenueAnalytics:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch revenue analytics",
        });
      }
    }),

  // Get user growth analytics
  getUserGrowthAnalytics: superAdminProcedure
    .input(getUserGrowthAnalyticsSchema)
    .query(async ({ input }) => {
      try {
        const analytics = await getUserGrowthAnalytics(input.days);

        return {
          success: true,
          data: analytics,
          message: "User growth analytics fetched successfully",
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getUserGrowthAnalytics:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch user growth analytics",
        });
      }
    }),

  // Get recent activities
  getRecentActivities: superAdminProcedure
    .input(getRecentActivitiesSchema)
    .query(async ({ input }) => {
      try {
        const activities = await getRecentActivities(input.limit);

        return {
          success: true,
          data: activities,
          message: "Recent activities fetched successfully",
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getRecentActivities:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch recent activities",
        });
      }
    }),
});
