import {
  getAllMemberSubscriptions,
  getMemberSubscription,
} from "@/server/services/member/subscriptionService";
import { ApiResponse } from "@/types/types";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../../trpc";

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
   * Get member's current subscription for a specific gym
   */
  getCurrentSubscription: protectedProcedure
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
        // Log error for debugging
        if (process.env.NODE_ENV === 'development') {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getCurrentSubscription:", error);
        }
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch subscription",
        });
      }
    }),

  /**
   * Get subscription history for a member
   */
  getSubscriptionHistory: protectedProcedure
    .input(z.object({
      gymId: z.string().min(1, "Gym ID is required"),
      limit: z.number().min(1).max(50).default(10),
    }))
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Mock data for now - replace with actual database queries
        // TODO: Use input.gymId and input.limit when implementing real queries
        const subscriptionHistory = [
          {
            id: "sub_1",
            planName: "Premium Plus",
            status: "COMPLETED",
            startDate: new Date("2023-01-01"),
            endDate: new Date("2023-12-31"),
            amount: 599.88,
            duration: "12 months"
          },
          {
            id: "sub_2", 
            planName: "Basic",
            status: "COMPLETED",
            startDate: new Date("2022-06-01"),
            endDate: new Date("2022-12-31"),
            amount: 179.94,
            duration: "6 months"
          }
        ];

        return {
          success: true,
          data: subscriptionHistory,
          message: "Subscription history fetched successfully",
        } as ApiResponse<typeof subscriptionHistory>;
      } catch (error) {
        // Log error for debugging
        if (process.env.NODE_ENV === 'development') {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getSubscriptionHistory:", error);
        }
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch subscription history",
        });
      }
    }),

  /**
   * Get available plans for a gym
   */
  getAvailablePlans: protectedProcedure
    .input(getMemberSubscriptionInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Mock data for now - replace with actual database queries
        // TODO: Use input.gymId when implementing real queries
        const availablePlans = [
          {
            id: "plan_basic",
            name: "Basic",
            monthlyPrice: 29.99,
            yearlyPrice: 299.99,
            durationDays: 30,
            isPopular: false,
            benefits: [
              "Gym Access (6am-10pm)",
              "Basic Equipment Access", 
              "Locker Room Access",
              "Mobile App",
              "Progress Tracking"
            ]
          },
          {
            id: "plan_premium",
            name: "Premium Plus",
            monthlyPrice: 49.99,
            yearlyPrice: 499.99,
            durationDays: 30,
            isPopular: true,
            benefits: [
              "Unlimited Gym Access (24/7)",
              "All Equipment Access",
              "Personal Training (4/month)",
              "Unlimited Group Classes",
              "Nutrition Consulting",
              "Progress Tracking & Analytics",
              "Guest Passes (2/month)",
              "Premium Mobile Features",
              "Towel Service"
            ]
          },
          {
            id: "plan_elite",
            name: "Elite",
            monthlyPrice: 79.99,
            yearlyPrice: 799.99,
            durationDays: 30,
            isPopular: false,
            benefits: [
              "Everything in Premium Plus",
              "Personal Training (8/month)",
              "Massage Therapy (2/month)",
              "Nutrition Meal Plans",
              "Priority Class Booking",
              "Guest Passes (5/month)",
              "Exclusive Elite Areas",
              "Supplement Discounts",
              "Recovery Suite Access"
            ]
          }
        ];

        return {
          success: true,
          data: availablePlans,
          message: "Available plans fetched successfully",
        } as ApiResponse<typeof availablePlans>;
      } catch (error) {
        // Log error for debugging
        if (process.env.NODE_ENV === 'development') {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getAvailablePlans:", error);
        }
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch available plans",
        });
      }
    }),

  /**
   * Cancel subscription
   */
  cancelSubscription: protectedProcedure
    .input(z.object({
      gymId: z.string().min(1, "Gym ID is required"),
      reason: z.string().min(1, "Cancellation reason is required"),
      feedback: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Mock cancellation logic - replace with actual implementation
        const cancellationResult = {
          id: "cancel_123",
          subscriptionId: "sub_current",
          cancelledAt: new Date(),
          effectiveDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          reason: input.reason,
          feedback: input.feedback,
          refundAmount: 0, // No refund for end-of-period cancellation
        };

        return {
          success: true,
          data: cancellationResult,
          message: "Subscription cancelled successfully",
        } as ApiResponse<typeof cancellationResult>;
      } catch (error) {
        // Log error for debugging
        if (process.env.NODE_ENV === 'development') {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in cancelSubscription:", error);
        }
        if (error instanceof TRPCError) throw error;

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to cancel subscription",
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
      // Log error for debugging
      if (process.env.NODE_ENV === 'development') {
        
      }
      if (error instanceof TRPCError) throw error;

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to fetch subscriptions",
      });
    }
  }),
});