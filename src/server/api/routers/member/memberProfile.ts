import { router, protectedProcedure } from "../../trpc";
import { TRPCError } from "@trpc/server";
import { updateMemberProfileInput } from "./memberProfileSchema";
import {
  getMemberProfile,
  updateMemberProfile,
  getMemberProfileWithStats,
} from "@/server/services/member/memberProfileService";
import { checkProfileCompletion } from "@/server/services/member/profileCompletionService";
import { memberSubscriptionRouter } from "./subscription";
import { memberDashboardRouter } from "./dashboard";
import { memberMeasurementsRouter } from "./measurements";
import { ApiResponse } from "@/types/types";

/**
 * Member profile related API endpoints
 */
export const memberProfileRouter = router({
  // Subscription endpoints
  subscription: memberSubscriptionRouter,
  // Dashboard endpoints
  dashboard: memberDashboardRouter,
  // Measurements endpoints
  measurements: memberMeasurementsRouter,
  /**
   * Get current member profile
   */
  getProfile: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    try {
      const profile = await getMemberProfile({
        prisma: ctx.prisma,
        user: ctx.user,
      });

      return {
        success: true,
        data: profile,
        message: "Member profile fetched successfully",
      } as ApiResponse<typeof profile>;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getProfile:", error);
      if (error instanceof TRPCError) throw error;

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to fetch member profile",
      });
    }
  }),

  /**
   * Get member profile with activity stats
   */
  getProfileWithStats: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    try {
      const profileData = await getMemberProfileWithStats({
        prisma: ctx.prisma,
        user: ctx.user,
      });

      return {
        success: true,
        data: profileData,
        message: "Member profile with stats fetched successfully",
      } as ApiResponse<typeof profileData>;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getProfileWithStats:", error);
      if (error instanceof TRPCError) throw error;

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to fetch member profile with stats",
      });
    }
  }),

  /**
   * Update member profile
   */
  updateProfile: protectedProcedure
    .input(updateMemberProfileInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        const updatedProfile = await updateMemberProfile(
          {
            prisma: ctx.prisma,
            user: ctx.user,
          },
          input
        );

        return {
          success: true,
          data: updatedProfile,
          message: "Member profile updated successfully",
        } as ApiResponse<typeof updatedProfile>;
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in updateProfile:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update member profile",
        });
      }
    }),

  /**
   * Check if member profile is complete
   */
  checkProfileCompletion: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    try {
      const result = await checkProfileCompletion({
        prisma: ctx.prisma,
        user: ctx.user,
      });

      return {
        success: true,
        data: result,
        message: "Profile completion status checked successfully",
      } as ApiResponse<typeof result>;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in checkProfileCompletion:", error);
      if (error instanceof TRPCError) throw error;

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to check profile completion",
      });
    }
  }),
});
