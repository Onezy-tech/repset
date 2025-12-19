import { adminProcedure, gymProcedure, router } from "@/server/api/trpc";
import { createSubscriptionManagementService } from "@/server/services/gym/subscription/subscriptionManagementService";
import {  SubscriptionStatus  } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";



/**
 * Input validation schemas for subscription management
 */
const createSubscriptionSchema = z.object({
  gymId: z.string().min(1, "Gym ID is required"),
  memberProfileId: z.string().min(1, "Member profile ID is required"),
  planId: z.string().min(1, "Plan ID is required"),
  startDate: z.date().optional(),
  autoRenewal: z.boolean().default(false),
  gracePeriodDays: z.number().min(0).max(30).default(0),
});

const updateSubscriptionStatusSchema = z.object({
  gymId: z.string().min(1, "Gym ID is required"),
  subscriptionId: z.string().min(1, "Subscription ID is required"),
  status: z.nativeEnum(SubscriptionStatus),
  reason: z.string().optional(),
  suspensionReason: z.string().optional(),
  cancellationReason: z.string().optional(),
});

const extendSubscriptionSchema = z.object({
  gymId: z.string().min(1, "Gym ID is required"),
  subscriptionId: z.string().min(1, "Subscription ID is required"),
  extensionDays: z.number().min(1, "Extension days must be positive"),
  reason: z.string().optional(),
});

const getGymSubscriptionsSchema = z.object({
  gymId: z.string().min(1, "Gym ID is required"),
  filters: z.object({
    status: z.array(z.nativeEnum(SubscriptionStatus)).optional(),
    planId: z.string().optional(),
    memberProfileId: z.string().optional(),
    dateRange: z.object({
      start: z.date(),
      end: z.date(),
    }).optional(),
    search: z.string().optional(),
  }).optional(),
  pagination: z.object({
    page: z.number().min(1).default(1),
    limit: z.number().min(1).max(100).default(20),
  }).optional(),
});

const getSubscriptionHistorySchema = z.object({
  gymId: z.string().min(1, "Gym ID is required"),
  subscriptionId: z.string().min(1, "Subscription ID is required"),
});

const getMemberSubscriptionSchema = z.object({
  gymId: z.string().min(1, "Gym ID is required"),
  memberProfileId: z.string().optional(), // Optional - if not provided, uses current user's member profile
});

const validateSubscriptionSchema = z.object({
  gymId: z.string().min(1, "Gym ID is required"),
  subscriptionId: z.string().min(1, "Subscription ID is required"),
});

const processExpiredSubscriptionsSchema = z.object({
  gymId: z.string().min(1, "Gym ID is required"),
});

/**
 * Helper function to transform tRPC context to ServiceContext
 */
function createServiceContext(ctx: any) {
  if (!ctx.user?.id) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "User authentication required"
    });
  }

  return {
    prisma: ctx.prisma,
    user: {
      id: ctx.user.id,
      clerkId: ctx.user.clerkId,
    },
    requestId: ctx.requestId,
  };
}

/**
 * Helper function to verify admin access to gym
 */
async function verifyAdminGymAccess(ctx: any, gymId: string) {
  if (!ctx.adminProfile?.id) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Admin profile required"
    });
  }

  const gym = await ctx.prisma.gym.findFirst({
    where: {
      id: gymId,
      OR: [
        { creatorId: ctx.adminProfile.id },
        { admins: { some: { id: ctx.adminProfile.id } } }
      ]
    }
  });

  if (!gym) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You don't have permission to access this gym"
    });
  }

  return gym;
}

/**
 * Helper function to verify admin access to subscription
 */
async function verifyAdminSubscriptionAccess(ctx: any, subscriptionId: string) {
  if (!ctx.adminProfile?.id) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Admin profile required"
    });
  }

  const subscription = await ctx.prisma.gymSubscription.findFirst({
    where: {
      id: subscriptionId,
      plan: {
        gym: {
          OR: [
            { creatorId: ctx.adminProfile.id },
            { admins: { some: { id: ctx.adminProfile.id } } }
          ]
        }
      }
    },
    include: { plan: { include: { gym: true } } }
  });

  if (!subscription) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You don't have permission to access this subscription"
    });
  }

  return subscription;
}

/**
 * Subscription Management Router
 * 
 * Provides comprehensive subscription management functionality for gym admins:
 * - Create and manage member subscriptions
 * - Update subscription status with audit logging
 * - Extend subscription periods
 * - View subscription history and analytics
 * - Handle subscription lifecycle automation
 * 
 * Requirements covered: 1.1, 1.2, 1.3, 1.4, 1.5
 */
export const subscriptionManagementRouter = router({
  /**
   * Create a new subscription for a member
   * Admin only - creates subscription with proper validation and audit logging
   */
  createSubscription: adminProcedure
    .input(createSubscriptionSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createSubscriptionManagementService(createServiceContext(ctx));

        // Verify admin has access to this gym
        await verifyAdminGymAccess(ctx, input.gymId);

        const subscription = await service.createSubscription({
          memberProfileId: input.memberProfileId,
          planId: input.planId,
          startDate: input.startDate,
          autoRenewal: input.autoRenewal,
          gracePeriodDays: input.gracePeriodDays,
        });

        return {
          success: true,
          data: subscription,
          message: "Subscription created successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create subscription",
          cause: error
        });
      }
    }),

  /**
   * Update subscription status with proper validation and audit logging
   * Admin only - handles status transitions with business rule validation
   */
  updateSubscriptionStatus: adminProcedure
    .input(updateSubscriptionStatusSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createSubscriptionManagementService(createServiceContext(ctx));

        // Verify admin has access to this subscription
        const subscription = await verifyAdminSubscriptionAccess(ctx, input.subscriptionId);

        const updatedSubscription = await service.updateSubscriptionStatus({
          subscriptionId: input.subscriptionId,
          status: input.status,
          reason: input.reason,
          suspensionReason: input.suspensionReason,
          cancellationReason: input.cancellationReason,
        });

        return {
          success: true,
          data: updatedSubscription,
          message: `Subscription status updated to ${input.status}`
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update subscription status",
          cause: error
        });
      }
    }),

  /**
   * Extend subscription period by adding days
   * Admin only - extends subscription with audit logging
   */
  extendSubscription: adminProcedure
    .input(extendSubscriptionSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createSubscriptionManagementService(createServiceContext(ctx));

        // Verify admin has access to this subscription
        await verifyAdminSubscriptionAccess(ctx, input.subscriptionId);

        const extendedSubscription = await service.extendSubscription({
          subscriptionId: input.subscriptionId,
          extensionDays: input.extensionDays,
          reason: input.reason,
        });

        return {
          success: true,
          data: extendedSubscription,
          message: `Subscription extended by ${input.extensionDays} days`
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to extend subscription",
          cause: error
        });
      }
    }),

  /**
   * Cancel subscription with reason tracking
   * Admin only - cancels subscription with proper audit logging
   */
  cancelSubscription: adminProcedure
    .input(z.object({
      gymId: z.string().min(1, "Gym ID is required"),
      subscriptionId: z.string().min(1, "Subscription ID is required"),
      reason: z.string().min(1, "Cancellation reason is required"),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createSubscriptionManagementService(createServiceContext(ctx));

        // Verify admin has access to this subscription
        await verifyAdminSubscriptionAccess(ctx, input.subscriptionId);

        const cancelledSubscription = await service.cancelSubscription(
          input.subscriptionId,
          input.reason
        );

        return {
          success: true,
          data: cancelledSubscription,
          message: "Subscription cancelled successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to cancel subscription",
          cause: error
        });
      }
    }),

  /**
   * Suspend subscription with reason tracking
   * Admin only - suspends subscription with proper audit logging
   */
  suspendSubscription: adminProcedure
    .input(z.object({
      gymId: z.string().min(1, "Gym ID is required"),
      subscriptionId: z.string().min(1, "Subscription ID is required"),
      reason: z.string().min(1, "Suspension reason is required"),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createSubscriptionManagementService(createServiceContext(ctx));

        // Verify admin has access to this subscription
        await verifyAdminSubscriptionAccess(ctx, input.subscriptionId);

        const suspendedSubscription = await service.suspendSubscription(
          input.subscriptionId,
          input.reason
        );

        return {
          success: true,
          data: suspendedSubscription,
          message: "Subscription suspended successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to suspend subscription",
          cause: error
        });
      }
    }),

  /**
   * Get all subscriptions for a gym with filtering and pagination
   * Admin only - returns comprehensive subscription data with member info
   */
  getGymSubscriptions: adminProcedure
    .input(getGymSubscriptionsSchema)
    .query(async ({ ctx, input }) => {
      try {
        const service = createSubscriptionManagementService(createServiceContext(ctx));

        // Verify admin has access to this gym
        await verifyAdminGymAccess(ctx, input.gymId);

        const result = await service.getSubscriptionsByGym(
          input.gymId,
          input.filters,
          input.pagination
        );

        return {
          success: true,
          data: result,
          message: "Subscriptions retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve subscriptions",
          cause: error
        });
      }
    }),

  /**
   * Get subscription history and audit logs
   * Admin only - returns detailed audit trail for a subscription
   */
  getSubscriptionHistory: adminProcedure
    .input(getSubscriptionHistorySchema)
    .query(async ({ ctx, input }) => {
      try {
        // Verify admin has access to this subscription
        if (!ctx.adminProfile?.id) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Admin profile required"
          });
        }

        const subscription = await ctx.prisma.gymSubscription.findFirst({
          where: {
            id: input.subscriptionId,
            plan: {
              gym: {
                OR: [
                  { creatorId: ctx.adminProfile.id },
                  { admins: { some: { id: ctx.adminProfile.id } } }
                ]
              }
            }
          },
          include: {
            plan: {
              include: { gym: true }
            },
            memberProfile: {
              include: { user: true }
            },
            payments: {
              where: { status: 'CAPTURED' },
              orderBy: { createdAt: 'desc' }
            }
          }
        });

        if (!subscription) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "You don't have permission to view this subscription history"
          });
        }

        return {
          success: true,
          data: subscription,
          message: "Subscription history retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve subscription history",
          cause: error
        });
      }
    }),

  /**
   * Validate subscription business rules
   * Admin only - checks subscription for consistency and business rule violations
   */
  validateSubscription: adminProcedure
    .input(validateSubscriptionSchema)
    .query(async ({ ctx, input }) => {
      try {
        const service = createSubscriptionManagementService(createServiceContext(ctx));

        // Verify admin authentication
        if (!ctx.adminProfile?.id) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Admin profile required"
          });
        }

        // Get subscription with full details
        const subscription = await ctx.prisma.gymSubscription.findFirst({
          where: {
            id: input.subscriptionId,
            plan: {
              gym: {
                OR: [
                  { creatorId: ctx.adminProfile.id },
                  { admins: { some: { id: ctx.adminProfile.id } } }
                ]
              }
            }
          },
          include: {
            plan: true,
            payments: { where: { status: 'CAPTURED' } }
          }
        });

        if (!subscription) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "You don't have permission to validate this subscription"
          });
        }

        const validationResult = service.validateSubscription(subscription);

        return {
          success: true,
          data: validationResult,
          message: validationResult.isValid
            ? "Subscription is valid"
            : "Subscription has validation errors"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to validate subscription",
          cause: error
        });
      }
    }),

  /**
   * Process expired subscriptions for a gym
   * Admin only - automatically updates expired subscriptions
   */
  processExpiredSubscriptions: adminProcedure
    .input(processExpiredSubscriptionsSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createSubscriptionManagementService(createServiceContext(ctx));

        // Verify admin has access to this gym
        await verifyAdminGymAccess(ctx, input.gymId);

        const result = await service.processExpiredSubscriptions(input.gymId);

        return {
          success: true,
          data: result,
          message: `Processed ${result.processed} expired subscriptions`
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to process expired subscriptions",
          cause: error
        });
      }
    }),

  /**
   * Manually update outstanding amount for a subscription
   * Admin only - allows manual override of outstanding amount with audit logging
   */
  updateOutstandingAmount: adminProcedure
    .input(z.object({
      gymId: z.string().min(1, "Gym ID is required"),
      subscriptionId: z.string().min(1, "Subscription ID is required"),
      outstandingAmount: z.number().min(0, "Outstanding amount cannot be negative"),
      reason: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createSubscriptionManagementService(createServiceContext(ctx));

        // Verify admin has access to this subscription
        await verifyAdminSubscriptionAccess(ctx, input.subscriptionId);

        const updatedSubscription = await service.updateOutstandingAmount(
          input.subscriptionId,
          input.outstandingAmount,
          input.reason
        );

        return {
          success: true,
          data: updatedSubscription,
          message: "Outstanding amount updated successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update outstanding amount",
          cause: error
        });
      }
    }),

  /**
   * Recalculate subscription totals based on actual payments
   * Admin only - fixes inconsistencies between payments and subscription totals
   */
  recalculateSubscriptionTotals: adminProcedure
    .input(z.object({
      gymId: z.string().min(1, "Gym ID is required"),
      subscriptionId: z.string().min(1, "Subscription ID is required"),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createSubscriptionManagementService(createServiceContext(ctx));

        // Verify admin has access to this subscription
        await verifyAdminSubscriptionAccess(ctx, input.subscriptionId);

        const updatedSubscription = await service.recalculateSubscriptionTotals(input.subscriptionId);

        return {
          success: true,
          data: updatedSubscription,
          message: "Subscription totals recalculated successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to recalculate subscription totals",
          cause: error
        });
      }
    }),

  /**
   * Upgrade/downgrade subscription to a different plan
   * Admin only - automatically calculates price differences and adjusts amounts
   */
  upgradeSubscription: adminProcedure
    .input(z.object({
      gymId: z.string().min(1, "Gym ID is required"),
      subscriptionId: z.string().min(1, "Subscription ID is required"),
      newPlanId: z.string().min(1, "New plan ID is required"),
      reason: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const service = createSubscriptionManagementService(createServiceContext(ctx));

        // Verify admin has access to this subscription
        await verifyAdminSubscriptionAccess(ctx, input.subscriptionId);

        const upgradedSubscription = await service.upgradeSubscription(
          input.subscriptionId,
          input.newPlanId,
          input.reason
        );

        return {
          success: true,
          data: upgradedSubscription,
          message: "Subscription plan updated successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to upgrade subscription",
          cause: error
        });
      }
    }),

  /**
   * Get member's subscription for a specific gym
   * Gym member access - allows members to view their own subscription
   */
  getMemberSubscription: gymProcedure
    .input(getMemberSubscriptionSchema)
    .query(async ({ ctx, input }) => {
      try {
        // Determine which member profile to use
        let memberProfileId = input.memberProfileId;

        if (!memberProfileId) {
          // Use current user's member profile - get it from the database
          if (!ctx.user?.id) {
            throw new TRPCError({
              code: "UNAUTHORIZED",
              message: "User authentication required"
            });
          }

          const user = await ctx.prisma.user.findUnique({
            where: { id: ctx.user.id },
            include: { memberProfile: true }
          });

          if (!user?.memberProfile?.id) {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "No member profile found for current user"
            });
          }
          memberProfileId = user.memberProfile.id;
        }

        // Get the subscription
        const subscription = await ctx.prisma.gymSubscription.findFirst({
          where: {
            memberProfileId,
            plan: { gymId: input.gymId },
            status: { in: ['ACTIVE', 'INACTIVE', 'EXPIRED'] } // Exclude cancelled
          },
          include: {
            plan: {
              include: { gym: true }
            },
            payments: {
              where: { status: 'CAPTURED' },
              orderBy: { createdAt: 'desc' },
              take: 10 // Last 10 payments
            }
          },
          orderBy: { createdAt: 'desc' }
        });

        if (!subscription) {
          return {
            success: true,
            data: null,
            message: "No subscription found for this gym"
          };
        }

        return {
          success: true,
          data: subscription,
          message: "Subscription retrieved successfully"
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve member subscription",
          cause: error
        });
      }
    }),
});