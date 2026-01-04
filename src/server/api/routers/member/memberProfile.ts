import {
  getMemberProfile,
  getMemberProfileWithStats,
  updateMemberProfile,
} from "@/server/services/member/memberProfileService";
import { checkProfileCompletion } from "@/server/services/member/profileCompletionService";
import { ApiResponse } from "@/types/types";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../../trpc";
import { memberDashboardRouter } from "./dashboard";
import { memberMeasurementsRouter } from "./measurements";
import { updateMemberProfileInput } from "./memberProfileSchema";
import { memberSubscriptionRouter } from "./subscription";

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

  /**
   * Get member profile by biometric ID
   */
  getByBiometricId: protectedProcedure
    .input(z.object({ biometricId: z.string() }))
    .query(async ({ ctx, input }) => {
      // Find the member profile with this biometric ID
      const memberProfile = await ctx.prisma.memberProfile.findUnique({
        where: { biometricId: input.biometricId },
        select: {
          id: true,
          biometricId: true,
          userId: true,
          gymSubscriptions: {
            where: {
              status: {
                in: ['ACTIVE', 'EXPIRED']
              }
            },
            orderBy: {
              currentPeriodEnd: 'desc'
            },
            take: 1,
            select: {
              id: true,
              status: true,
              startDate: true,
              currentPeriodEnd: true,
              plan: {
                select: {
                  name: true,
                  durationDays: true,
                  gym: {
                    select: {
                      id: true,
                      name: true,
                    }
                  }
                }
              }
            }
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              platformRoles: true,
              createdAt: true,
              adminProfile: {
                select: {
                  id: true,
                },
              },
              staffProfile: {
                select: {
                  id: true,
                },
              },
            }
          }
        },
      });

      if (!memberProfile) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Member profile not found with this biometric ID",
        });
      }

      // Restructure to match expected format
      return {
        id: memberProfile.user.id,
        name: memberProfile.user.name,
        email: memberProfile.user.email,
        platformRoles: memberProfile.user.platformRoles,
        createdAt: memberProfile.user.createdAt,
        adminProfile: memberProfile.user.adminProfile,
        memberProfile: {
          id: memberProfile.id,
          biometricId: memberProfile.biometricId,
          gymSubscriptions: memberProfile.gymSubscriptions,
        },
        staffProfile: memberProfile.user.staffProfile,
      };
    }),
});
