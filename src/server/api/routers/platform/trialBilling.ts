/**
 * Trial Billing tRPC Router
 * 
 * Provides endpoints for immediate trial billing visibility,
 * solving the admin UX issue where early payments don't show
 * billing information until trial ends.
 */

import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createTrialBillingVisibilityService } from "../../../services/platform/trialBillingVisibilityService";
import { protectedProcedure, router } from "../../trpc";
import { ApiResponse, PlatformRole } from "@/types/types";
import { getCachedPermissionService } from "../../../services/permission/cachedPermissionService";

// Helper function to validate platform admin role
const validatePlatformAdmin = async (userId: string) => {
  const permissionService = getCachedPermissionService();
  try {
    return await permissionService.validatePlatformRole(userId, PlatformRole.ADMIN);
  } catch (error) {
    return false;
  }
};

// Helper function to create platform admin secured procedures
const createPlatformAdminProcedure = () => {
  return protectedProcedure.use(async (opts) => {
    // Validate platform admin role
    if (!opts.ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User not authenticated",
      });
    }

    const isAdmin = await validatePlatformAdmin(opts.ctx.user.id);
    if (!isAdmin) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Platform admin role required for trial billing access",
      });
    }

    return opts.next();
  });
};

export const trialBillingRouter = router({
  /**
   * Get comprehensive trial billing information
   * Shows billing info immediately after early payment, not just after trial ends
   */
  getTrialBillingInfo: createPlatformAdminProcedure()
    .input(z.object({ subscriptionId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const service = createTrialBillingVisibilityService(ctx.prisma);
        const billingInfo = await service.getTrialBillingInfo(input.subscriptionId);

        if (!billingInfo) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Subscription not found or no billing information available",
          });
        }

        return {
          success: true,
          data: billingInfo,
          message: "Trial billing information retrieved successfully",
        } as ApiResponse<typeof billingInfo>;

      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch trial billing information",
        });
      }
    }),

  /**
   * Process early payment confirmation
   * Immediately sets up billing visibility and generates invoices
   */
  processEarlyPaymentConfirmation: createPlatformAdminProcedure()
    .input(z.object({ 
      subscriptionId: z.string(),
      paymentId: z.string()
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createTrialBillingVisibilityService(ctx.prisma);
        const confirmation = await service.processEarlyPaymentConfirmation(
          input.subscriptionId,
          input.paymentId
        );

        return {
          success: true,
          data: confirmation,
          message: confirmation.adminMessage,
        } as ApiResponse<typeof confirmation>;

      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to process early payment confirmation",
        });
      }
    }),

  /**
   * Get admin billing dashboard with immediate trial visibility
   * Always shows billing information, even during trial periods
   */
  getAdminBillingDashboard: createPlatformAdminProcedure()
    .query(async ({ ctx }) => {
      try {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          });
        }

        // Get admin profile
        const adminProfile = await ctx.prisma.adminProfile.findUnique({
          where: { userId: ctx.user.id },
        });

        if (!adminProfile) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Admin profile not found",
          });
        }

        const service = createTrialBillingVisibilityService(ctx.prisma);
        const dashboard = await service.getAdminBillingDashboard(adminProfile.id);

        return {
          success: true,
          data: dashboard,
          message: "Admin billing dashboard retrieved successfully",
        } as ApiResponse<typeof dashboard>;

      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch admin billing dashboard",
        });
      }
    }),

  /**
   * Get current subscription with billing visibility
   * Alternative endpoint that focuses on current subscription billing status
   */
  getCurrentSubscriptionBilling: createPlatformAdminProcedure()
    .query(async ({ ctx }) => {
      try {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          });
        }

        // Get admin profile
        const adminProfile = await ctx.prisma.adminProfile.findUnique({
          where: { userId: ctx.user.id },
        });

        if (!adminProfile) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Admin profile not found",
          });
        }

        // Get current subscription
        const subscription = await ctx.prisma.platformSubscription.findFirst({
          where: { 
            adminProfileId: adminProfile.id,
            status: { not: 'CANCELLED' }
          },
          orderBy: { createdAt: 'desc' }
        });

        if (!subscription) {
          return {
            success: true,
            data: null,
            message: "No active subscription found",
          } as ApiResponse<null>;
        }

        const service = createTrialBillingVisibilityService(ctx.prisma);
        const billingInfo = await service.getTrialBillingInfo(subscription.id);

        return {
          success: true,
          data: billingInfo,
          message: "Current subscription billing information retrieved successfully",
        } as ApiResponse<typeof billingInfo>;

      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch current subscription billing",
        });
      }
    }),

  /**
   * Check if admin should see billing dashboard
   * Helps frontend decide whether to show billing sections
   */
  shouldShowBillingDashboard: createPlatformAdminProcedure()
    .query(async ({ ctx }) => {
      try {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          });
        }

        // Get admin profile
        const adminProfile = await ctx.prisma.adminProfile.findUnique({
          where: { userId: ctx.user.id },
        });

        if (!adminProfile) {
          return {
            success: true,
            data: {
              shouldShow: false,
              reason: "No admin profile found"
            },
          } as ApiResponse<{ shouldShow: boolean; reason: string }>;
        }

        // Check for any subscription
        const subscription = await ctx.prisma.platformSubscription.findFirst({
          where: { 
            adminProfileId: adminProfile.id,
            status: { not: 'CANCELLED' }
          }
        });

        const shouldShow = !!subscription;
        const reason = shouldShow 
          ? "Active subscription found - billing dashboard available"
          : "No active subscription - billing dashboard not needed";

        return {
          success: true,
          data: {
            shouldShow,
            reason,
            subscriptionId: subscription?.id
          },
          message: shouldShow ? "Billing dashboard should be shown" : "Billing dashboard not needed",
        } as ApiResponse<{ shouldShow: boolean; reason: string; subscriptionId?: string }>;

      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to check billing dashboard visibility",
        });
      }
    }),

  /**
   * Get billing summary for header/overview display
   * Lightweight endpoint for showing key billing status in UI headers
   */
  getBillingSummary: createPlatformAdminProcedure()
    .query(async ({ ctx }) => {
      try {
        if (!ctx.user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          });
        }

        // Get admin profile
        const adminProfile = await ctx.prisma.adminProfile.findUnique({
          where: { userId: ctx.user.id },
        });

        if (!adminProfile) {
          return {
            success: true,
            data: {
              hasSubscription: false,
              status: "No subscription",
              trialActive: false,
              billingActive: false,
              nextAction: "Create subscription"
            },
          };
        }

        // Get current subscription
        const subscription = await ctx.prisma.platformSubscription.findFirst({
          where: { 
            adminProfileId: adminProfile.id,
            status: { not: 'CANCELLED' }
          },
          include: { plan: true },
          orderBy: { createdAt: 'desc' }
        });

        if (!subscription) {
          return {
            success: true,
            data: {
              hasSubscription: false,
              status: "No subscription",
              trialActive: false,
              billingActive: false,
              nextAction: "Create subscription"
            },
          };
        }

        // Check trial and billing status
        const now = new Date();
        const isTrialActive = subscription.trialEndDate && now < subscription.trialEndDate;
        
        // Check for early payment
        const earlyPayment = await ctx.prisma.payment.findFirst({
          where: {
            platformSubscriptionId: subscription.id,
            status: 'CAPTURED',
            createdAt: subscription.trialEndDate ? {
              lte: subscription.trialEndDate
            } : undefined
          }
        });

        const hasEarlyPayment = !!earlyPayment;
        const billingActive = hasEarlyPayment || !isTrialActive;

        let nextAction = "View details";
        if (isTrialActive && !hasEarlyPayment) {
          nextAction = "Make payment";
        } else if (isTrialActive && hasEarlyPayment) {
          nextAction = "Trial converting soon";
        }

        const summary = {
          hasSubscription: true,
          subscriptionId: subscription.id,
          status: subscription.status,
          trialActive: isTrialActive,
          trialEndDate: subscription.trialEndDate,
          billingActive,
          hasEarlyPayment,
          planName: subscription.plan.name,
          nextAction,
          nextBillingAt: subscription.nextBillingAt
        };

        return {
          success: true,
          data: summary,
          message: "Billing summary retrieved successfully",
        } as ApiResponse<typeof summary>;

      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch billing summary",
        });
      }
    }),
});