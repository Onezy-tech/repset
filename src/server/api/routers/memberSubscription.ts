import { createSubscriptionService } from "@/server/services/subscriptionService";
import type { GymSubscriptionWithDetails } from "@/types/subscription";
import {
    cancelSubscriptionInputSchema,
    getCurrentSubscriptionInputSchema,
    getSubscriptionHistoryInputSchema
} from "@/types/subscription";
import { ApiResponse } from "@/types/types";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../trpc";

/**
 * Input validation schemas for member subscription endpoints
 */
const getCurrentSubscriptionInput = getCurrentSubscriptionInputSchema;
const getSubscriptionHistoryInput = getSubscriptionHistoryInputSchema;
const cancelSubscriptionInput = cancelSubscriptionInputSchema;

/**
 * Member subscription router
 * Handles subscription-related API endpoints with proper authentication and authorization
 * Requirements: 1.1, 1.4, 7.2
 */
export const memberSubscriptionRouter = router({
  /**
   * Get current subscription for a member in a specific gym
   * Requirements: 1.1 - Fetch and display actual subscription data from API
   * Requirements: 1.4 - Display error state with retry option when API call fails
   * Requirements: 7.2 - Complete API call within 3 seconds under normal conditions
   */
  getCurrentSubscription: protectedProcedure
    .input(getCurrentSubscriptionInput)
    .query(async ({ ctx, input }) => {
      // Authentication check - requirement 1.4
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Get member profile to ensure user has access
        const memberProfile = await ctx.prisma.memberProfile.findUnique({
          where: {
            userId: ctx.user.id,
          },
        });

        if (!memberProfile) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Member profile not found",
          });
        }

        // Authorization is handled by the subscription service itself
        // Members can only access subscription data for gyms where they have/had subscriptions

        // Create subscription service instance
        const subscriptionService = createSubscriptionService(ctx.prisma);

        // Fetch current subscription with proper error handling
        const subscription = await subscriptionService.getCurrentSubscription(
          memberProfile.id,
          input.gymId
        );

        return {
          success: true,
          data: subscription,
          message: subscription 
            ? "Current subscription fetched successfully" 
            : "No active subscription found",
        } as ApiResponse<GymSubscriptionWithDetails | null>;

      } catch (error) {
        console.error("Error in getCurrentSubscription:", error);
        
        // Re-throw TRPCError instances to preserve error codes
        if (error instanceof TRPCError) {
          throw error;
        }

        // Handle unexpected errors with proper error response
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch current subscription",
        });
      }
    }),

  /**
   * Get subscription history for a member in a specific gym
   * Provides historical subscription data for member reference
   */
  getSubscriptionHistory: protectedProcedure
    .input(getSubscriptionHistoryInput)
    .query(async ({ ctx, input }) => {
      // Authentication check
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Get member profile to ensure user has access
        const memberProfile = await ctx.prisma.memberProfile.findUnique({
          where: {
            userId: ctx.user.id,
          },
        });

        if (!memberProfile) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Member profile not found",
          });
        }

        // Create subscription service instance
        const subscriptionService = createSubscriptionService(ctx.prisma);

        // Fetch subscription history with proper error handling
        const subscriptions = await subscriptionService.getSubscriptionHistory(
          memberProfile.id,
          input.gymId,
          input.limit
        );

        return {
          success: true,
          data: subscriptions,
          message: `Found ${subscriptions.length} subscription records`,
        } as ApiResponse<GymSubscriptionWithDetails[]>;

      } catch (error) {
        
        
        // Re-throw TRPCError instances to preserve error codes
        if (error instanceof TRPCError) {
          throw error;
        }

        // Handle unexpected errors with proper error response
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch subscription history",
        });
      }
    }),

  /**
   * Cancel subscription for a member
   * Requirements: 5.5 - Initiate cancellation flow with appropriate confirmations
   */
  cancelSubscription: protectedProcedure
    .input(cancelSubscriptionInput)
    .mutation(async ({ ctx, input }) => {
      // Authentication check
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required",
        });
      }

      try {
        // Get member profile to ensure user has access
        const memberProfile = await ctx.prisma.memberProfile.findUnique({
          where: {
            userId: ctx.user.id,
          },
        });

        if (!memberProfile) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Member profile not found",
          });
        }

        // Create subscription service instance
        const subscriptionService = createSubscriptionService(ctx.prisma);

        // Cancel the subscription
        const result = await subscriptionService.cancelSubscription(
          memberProfile.id,
          input.gymId,
          input.reason,
          input.feedback
        );

        return {
          success: true,
          data: result,
          message: "Subscription cancelled successfully",
        } as ApiResponse<GymSubscriptionWithDetails>;

      } catch (error) {
        console.error("Error in cancelSubscription:", error);
        
        // Re-throw TRPCError instances to preserve error codes
        if (error instanceof TRPCError) {
          throw error;
        }

        // Handle unexpected errors with proper error response
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to cancel subscription",
        });
      }
    }),
});