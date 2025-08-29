// src/server/api/routers/superAdmin/analytics.ts

import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { verifySuperAdminAccess } from "@/lib/superAdminAuth";
import {
  getPlatformStats,
  getRevenueAnalytics,
  getUserGrowthAnalytics,
  getRecentActivities,
} from "@/server/services/superAdmin/analytics/platformAnalytics";
import { protectedProcedure, createTRPCRouter } from "../../trpc";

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

export const superAdminAnalyticsRouter = createTRPCRouter({
  // Get platform statistics
  getPlatformStats: protectedProcedure.query(async ({ ctx }) => {
    // Verify SuperAdmin access
    const { isAuthorized, user } = await verifySuperAdminAccess();
    if (!isAuthorized) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "SuperAdmin access required",
      });
    }

    try {
      const stats = await getPlatformStats();

      return {
        success: true,
        data: stats,
        message: "Platform statistics fetched successfully",
      };
    } catch (error) {
      console.error("Error in getPlatformStats:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to fetch platform statistics",
      });
    }
  }),

  // Get revenue analytics
  getRevenueAnalytics: protectedProcedure
    .input(getRevenueAnalyticsSchema)
    .query(async ({ ctx, input }) => {
      // Verify SuperAdmin access
      const { isAuthorized, user } = await verifySuperAdminAccess();
      if (!isAuthorized) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "SuperAdmin access required",
        });
      }

      try {
        const analytics = await getRevenueAnalytics(input.days);

        return {
          success: true,
          data: analytics,
          message: "Revenue analytics fetched successfully",
        };
      } catch (error) {
        console.error("Error in getRevenueAnalytics:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch revenue analytics",
        });
      }
    }),

  // Get user growth analytics
  getUserGrowthAnalytics: protectedProcedure
    .input(getUserGrowthAnalyticsSchema)
    .query(async ({ ctx, input }) => {
      // Verify SuperAdmin access
      const { isAuthorized, user } = await verifySuperAdminAccess();
      if (!isAuthorized) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "SuperAdmin access required",
        });
      }

      try {
        const analytics = await getUserGrowthAnalytics(input.days);

        return {
          success: true,
          data: analytics,
          message: "User growth analytics fetched successfully",
        };
      } catch (error) {
        console.error("Error in getUserGrowthAnalytics:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch user growth analytics",
        });
      }
    }),

  // Get recent activities
  getRecentActivities: protectedProcedure
    .input(getRecentActivitiesSchema)
    .query(async ({ ctx, input }) => {
      // Verify SuperAdmin access
      const { isAuthorized, user } = await verifySuperAdminAccess();
      if (!isAuthorized) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "SuperAdmin access required",
        });
      }

      try {
        const activities = await getRecentActivities(input.limit);

        return {
          success: true,
          data: activities,
          message: "Recent activities fetched successfully",
        };
      } catch (error) {
        console.error("Error in getRecentActivities:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch recent activities",
        });
      }
    }),
});
