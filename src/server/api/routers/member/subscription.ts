import { router, protectedProcedure } from "../../trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  getMemberSubscription,
  getAllMemberSubscriptions,
} from "@/server/services/member/subscriptionService";
import { ApiResponse } from "@/types/types";

/**
 * Input validation schemas
 */
const getMemberSubscriptionInput = z.object({
  gymId: z.string().min(1, "Gym ID is required"),
});

/**
 * Member subscription related API endpoints
 */
export const memberSubscriptionRouter = router({
  /**
   * Get member's subscription for a specific gym
   */
  getSubscription: protectedProcedure
    .input(getMemberSubscriptionInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        const subscription = await getMemberSubscription(
          {
            prisma: ctx.prisma,
            user: ctx.user,
          },
          input
        );

        return {
          success: true,
          data: subscription,
          message: subscription 
            ? "Subscription fetched successfully" 
            : "No active subscription found",
        } as ApiResponse<typeof subscription>;
      } catch (error) {
        console.error("Error in getSubscription:", error);
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch subscription",
        });
      }
    }),

  /**
   * Get all member subscriptions across all gyms
   */
  getAllSubscriptions: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    try {
      const subscriptions = await getAllMemberSubscriptions({
        prisma: ctx.prisma,
        user: ctx.user,
      });

      return {
        success: true,
        data: subscriptions,
        message: "Subscriptions fetched successfully",
      } as ApiResponse<typeof subscriptions>;
    } catch (error) {
      console.error("Error in getAllSubscriptions:", error);
      if (error instanceof TRPCError) throw error;

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to fetch subscriptions",
      });
    }
  }),
});