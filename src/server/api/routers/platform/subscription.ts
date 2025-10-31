import {
  cancelPlatformSubscription,
  createPlatformPayment,
  createRazorpaySubscription,
  downgradePlatformSubscription,
  getPlatformSubscriptionByAdminId,
  upgradePlatformSubscription
} from "@/server/services/platform/subscriptionService";
import { ApiResponse, PlatformRole } from "@/types/types";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { logger } from "../../../../lib/logger";
import { getRateLimiterForProcedure } from "../../../../lib/middleware/tRPCRateLimiter";
import { createAuditLogger } from "../../../../lib/security/auditLogger";
import { razorpayService } from "../../../../lib/services/razorpay";
import { getEnhancedCacheService } from "../../../services/cache/enhancedCacheService";
import { getCachedPermissionService } from "../../../services/permission/cachedPermissionService";
import {
  MultiGymManagementService,
  createEnhancedTrialManagementService,
  createTrialManagementService
} from "../../../services/platform";
import { createSubscriptionSyncService } from "../../../services/platform/subscriptionSyncService";
import { protectedProcedure, router } from "../../trpc";

// Helper function to validate platform admin role
const validatePlatformAdmin = async (userId: string) => {
  const permissionService = getCachedPermissionService();
  try {
    return await permissionService.validatePlatformRole(userId, PlatformRole.ADMIN);
  } catch (error) {
    return false;
  }
};

// Helper function to create secured procedures with rate limiting and audit logging
const createSecuredProcedure = (procedureName: string) => {
  const rateLimiter = getRateLimiterForProcedure(procedureName);

  return protectedProcedure.use(async (opts) => {
    // Apply rate limiting
    const rateLimitMiddleware = rateLimiter(opts);
    await rateLimitMiddleware(() => Promise.resolve());

    // Create audit logger
    const auditLogger = createAuditLogger(opts.ctx.prisma);

    // Add audit logger to context
    return opts.next({
      ctx: {
        ...opts.ctx,
        auditLogger
      }
    });
  });
};

// Helper function to create platform admin secured procedures
const createPlatformAdminProcedure = (procedureName: string) => {
  const rateLimiter = getRateLimiterForProcedure(procedureName);

  return protectedProcedure.use(async (opts) => {
    // Apply rate limiting
    const rateLimitMiddleware = rateLimiter(opts);
    await rateLimitMiddleware(() => Promise.resolve());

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
        message: "Platform admin role required for subscription management",
      });
    }

    // Create audit logger
    const auditLogger = createAuditLogger(opts.ctx.prisma);

    // Add audit logger to context
    return opts.next({
      ctx: {
        ...opts.ctx,
        auditLogger
      }
    });
  });
};

export const subscriptionRouter = router({
  create: createPlatformAdminProcedure('create')
    .input(
      z.object({
        planId: z.string(),
        billingCycle: z.enum(["monthly", "yearly"]).optional().default("monthly"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      // Get or create admin profile
      let adminProfile = await ctx.prisma.adminProfile.findUnique({
        where: { userId: ctx.user.id },
      });

      if (!adminProfile) {
        adminProfile = await ctx.prisma.adminProfile.create({
          data: { userId: ctx.user.id },
        });
      }

      // Use enhanced trial management service for trial-first logic
      const enhancedTrialService = createEnhancedTrialManagementService(ctx.prisma);

      try {
        // Log subscription creation attempt
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: 'pending',
          action: 'CREATED',
          performedBy: ctx.user.id,
          reason: 'Platform subscription creation with trial-first logic',
          metadata: {
            procedure: 'create',
            planId: input.planId,
            adminProfileId: adminProfile.id,
            timestamp: new Date().toISOString()
          }
        });

        const subscription = await enhancedTrialService.createTrialSubscription({
          planId: input.planId,
          adminProfileId: adminProfile.id,
        });

        // Synchronize gym statuses after subscription creation
        const syncService = createSubscriptionSyncService(ctx.prisma);
        try {
          const syncResult = await syncService.syncGymStatuses(adminProfile.id);

          // Log gym status synchronization
          await ctx.auditLogger.logSubscriptionEvent({
            subscriptionId: subscription.id,
            action: 'GYM_STATUS_SYNC',
            performedBy: ctx.user.id,
            reason: 'Gym status synchronization after subscription creation',
            metadata: {
              procedure: 'create',
              gymsUpdated: syncResult.gymsUpdated,
              newGymStatus: syncResult.newStatus,
              syncReason: syncResult.reason,
              timestamp: new Date().toISOString()
            }
          });
        } catch (syncError) {
          // Log sync failure but don't fail the subscription creation
          await ctx.auditLogger.logSubscriptionEvent({
            subscriptionId: subscription.id,
            action: 'GYM_STATUS_SYNC',
            performedBy: ctx.user.id,
            reason: `Gym status sync failed: ${syncError instanceof Error ? syncError.message : 'Unknown error'}`,
            metadata: {
              procedure: 'create',
              error: syncError instanceof Error ? syncError.message : 'Unknown error',
              timestamp: new Date().toISOString()
            }
          });
        }

        // Log successful subscription creation
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: subscription.id,
          action: 'CREATED',
          performedBy: ctx.user.id,
          newValue: {
            status: subscription.status,
            trialStatus: subscription.trialStatus,
            trialEndDate: subscription.trialEndDate
          },
          metadata: {
            procedure: 'create',
            planId: input.planId,
            trialDuration: subscription.plan.trialDuration,
            timestamp: new Date().toISOString()
          }
        });

        return {
          success: true,
          data: subscription,
          message: "Platform subscription created successfully with trial period",
        } as ApiResponse<typeof subscription>;

      } catch (error) {
        // Log subscription creation failure
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: 'failed',
          action: 'CREATED',
          performedBy: ctx.user.id,
          reason: `Subscription creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          metadata: {
            procedure: 'create',
            planId: input.planId,
            adminProfileId: adminProfile.id,
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString()
          }
        });

        throw error;
      }
    }),

  getMy: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User not authenticated",
      });
    }

    const startTime = Date.now();
    try {
      const adminProfile = await ctx.prisma.adminProfile.findUnique({
        where: { userId: ctx.user.id },
      });

      console.log(`Admin profile lookup completed in ${Date.now() - startTime}ms`);

      if (!adminProfile) {
        return {
          success: true,
          data: null,
        } as ApiResponse<null>;
      }

      // Use enhanced cache service with fallback to database query
      const cacheService = getEnhancedCacheService();
      const cacheKey = `platform_subscription:${adminProfile.id}`;

      try {
        const result = await cacheService.get(
          cacheKey,
          async () => {
            // Fallback function - direct database query
            return await getPlatformSubscriptionByAdminId(ctx, adminProfile.id);
          },
          300 // 5 minutes TTL for subscription data
        );

        // Log cache performance for monitoring
        if (result.fromCache) {
          console.log(`Subscription data loaded from cache in ${Date.now() - startTime}ms`);
        } else if (result.fromFallback) {
          console.log(`Subscription data loaded from fallback in ${Date.now() - startTime}ms, redisAvailable: ${cacheService.isCacheAvailable()}`);
        }

        return {
          success: true,
          data: result.data,
        } as ApiResponse<typeof result.data>;

      } catch (error) {
        // Enhanced error handling for Redis failures
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Platform subscription query failed', {
          adminProfileId: adminProfile.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          totalElapsed: Date.now() - startTime,
          cacheAvailable: cacheService.isCacheAvailable()
        });

        // If cache service fails completely, fall back to direct database query
        try {
          const subscription = await getPlatformSubscriptionByAdminId(ctx, adminProfile.id);

          console.log(`Database fallback completed successfully in ${Date.now() - startTime}ms`);

          return {
            success: true,
            data: subscription,
          } as ApiResponse<typeof subscription>;
        } catch (dbError) {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Database fallback also failed for platform subscription', {
            adminProfileId: adminProfile.id,
            totalElapsed: Date.now() - startTime,
            dbError: dbError instanceof Error ? dbError.message : 'Unknown database error'
          });

          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to retrieve subscription data",
          });
        }
      }
    } catch (outerError) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Platform subscription endpoint error', {
        userId: ctx.user.id,
        error: outerError instanceof Error ? outerError.message : 'Unknown error',
        totalElapsed: Date.now() - startTime
      });

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to retrieve subscription data",
      });
    }
  }),

  // If you call this directly from FE, keep it strict (expects number)
  createPayment: protectedProcedure
    .input(
      z.object({
        subscriptionId: z.string(),
        amount: z.number().finite().positive(),
        providerOrderId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      const payment = await createPlatformPayment(ctx, {
        userId: ctx.user.id,
        subscriptionId: input.subscriptionId,
        amount: input.amount,
        providerOrderId: input.providerOrderId,
      });

      return {
        success: true,
        data: payment,
        message: "Payment record created successfully",
      } as ApiResponse<typeof payment>;
    }),

  // Create Razorpay payment order (trial-aware)
  createPaymentOrder: createPlatformAdminProcedure('createPaymentOrder')
    .input(
      z.object({
        subscriptionId: z.string().optional(),
        planId: z.string().optional(),
        billingCycle: z.enum(["monthly", "yearly"]).optional().default("monthly"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      try {
        // Log payment order creation attempt
        await ctx.auditLogger.logPaymentEvent({
          action: 'PAYMENT_INITIATED',
          subscriptionId: input.subscriptionId,
          userId: ctx.user.id,
          result: 'SUCCESS',
          metadata: {
            procedure: 'createPaymentOrder',
            timestamp: new Date().toISOString()
          }
        });

        // Use enhanced trial service for trial-aware payment order creation
        const enhancedTrialService = createEnhancedTrialManagementService(ctx.prisma);

        let order;
        if (input.subscriptionId) {
          // Existing flow: payment order for existing subscription
          order = await enhancedTrialService.createTrialPaymentOrder(input.subscriptionId, input.billingCycle);
        } else if (input.planId) {
          // New flow: payment order for plan without creating subscription yet
          order = await enhancedTrialService.createPaymentOrderForPlan(input.planId, input.billingCycle, ctx.user.id);
        } else {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Either subscriptionId or planId is required",
          });
        }

        // Log successful payment order creation
        await ctx.auditLogger.logPaymentEvent({
          action: 'PAYMENT_INITIATED',
          subscriptionId: input.subscriptionId,
          userId: ctx.user.id,
          result: 'SUCCESS',
          providerTransactionId: order.orderId,
          amount: order.amount,
          currency: order.currency,
          metadata: {
            procedure: 'createPaymentOrder',
            orderId: order.orderId,
            billingCycle: input.billingCycle,
            trialAware: true,
            timestamp: new Date().toISOString()
          }
        });

        return {
          success: true,
          data: order,
          message: "Payment order created successfully for trial conversion",
        } as ApiResponse<typeof order>;

      } catch (error) {
        // Log failed payment order creation
        await ctx.auditLogger.logPaymentEvent({
          action: 'PAYMENT_INITIATED',
          subscriptionId: input.subscriptionId,
          userId: ctx.user.id,
          result: 'FAILURE',
          reason: error instanceof Error ? error.message : 'Unknown error',
          metadata: {
            procedure: 'createPaymentOrder',
            timestamp: new Date().toISOString()
          }
        });

        throw error;
      }
    }),

  // Verify Razorpay payment and activate subscription (trial-aware)
  verifyPayment: createPlatformAdminProcedure('verifyPayment')
    .input(
      z.object({
        subscriptionId: z.string().optional(),
        razorpay_order_id: z.string(),
        razorpay_payment_id: z.string(),
        razorpay_signature: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      // Use enhanced trial service for payment verification
      const enhancedTrialService = createEnhancedTrialManagementService(ctx.prisma);
      let result: { verified: boolean; subscription?: any; paymentId?: string };

      try {
        if (input.subscriptionId) {
          // Existing subscription - trial payment
          result = await enhancedTrialService.verifyTrialPayment({
            subscriptionId: input.subscriptionId,
            razorpay_order_id: input.razorpay_order_id,
            razorpay_payment_id: input.razorpay_payment_id,
            razorpay_signature: input.razorpay_signature,
          });
        } else {
          // Immediate payment - create subscription after payment
          // Get plan and billing cycle from payment order notes
          logger.info("Processing immediate payment verification", {
            paymentId: input.razorpay_payment_id,
            orderId: input.razorpay_order_id,
            userId: ctx.user.id
          });

          const paymentResult = await razorpayService.getPayment(input.razorpay_payment_id);

          logger.info("Retrieved payment details from Razorpay", {
            success: paymentResult.success,
            hasPayment: !!paymentResult.payment,
            notes: paymentResult.payment?.notes
          });

          if (!paymentResult.success || !paymentResult.payment) {
            logger.error("Failed to retrieve payment details from Razorpay", {
              paymentId: input.razorpay_payment_id,
              result: paymentResult
            });
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Failed to retrieve payment details from Razorpay",
            });
          }

          const planId = paymentResult.payment.notes?.plan_id;
          const billingCycle = paymentResult.payment.notes?.billing_cycle || "monthly";

          logger.info("Extracted payment details", {
            planId,
            billingCycle,
            allNotes: paymentResult.payment.notes
          });

          if (!planId) {
            logger.error("Plan ID not found in payment notes", {
              paymentId: input.razorpay_payment_id,
              notes: paymentResult.payment.notes
            });
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Plan ID not found in payment notes. This might be a trial payment.",
            });
          }

          try {
            result = await enhancedTrialService.verifyImmediatePayment({
              planId,
              billingCycle: billingCycle as "monthly" | "yearly",
              userId: ctx.user.id,
              razorpay_order_id: input.razorpay_order_id,
              razorpay_payment_id: input.razorpay_payment_id,
              razorpay_signature: input.razorpay_signature,
            });

            logger.info("Immediate payment verification completed", {
              success: result.verified,
              subscriptionId: result.subscription?.id
            });
          } catch (verifyError) {
            logger.error("Failed to verify immediate payment", {
              error: verifyError,
              planId,
              billingCycle,
              paymentId: input.razorpay_payment_id
            });

            // Ensure result is defined even in error case
            result = { verified: false };
            throw verifyError;
          }
        }

        if (!result.verified) {
          // Log failed verification
          await ctx.auditLogger.logPaymentEvent({
            action: 'PAYMENT_COMPLETED',
            subscriptionId: input.subscriptionId,
            userId: ctx.user.id,
            result: 'FAILURE',
            reason: 'Payment verification failed',
            providerTransactionId: input.razorpay_payment_id,
            metadata: {
              procedure: 'verifyPayment',
              orderId: input.razorpay_order_id,
              trialAware: true,
              timestamp: new Date().toISOString()
            }
          });

          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Payment verification failed",
          });
        }

        // Log successful payment verification
        await ctx.auditLogger.logPaymentEvent({
          action: 'PAYMENT_COMPLETED',
          subscriptionId: result.subscription?.id || input.subscriptionId || 'unknown',
          userId: ctx.user.id,
          result: 'SUCCESS',
          providerTransactionId: input.razorpay_payment_id,
          metadata: {
            procedure: 'verifyPayment',
            orderId: input.razorpay_order_id,
            signature: input.razorpay_signature ? '[MASKED]' : undefined,
            trialAware: true,
            timestamp: new Date().toISOString()
          }
        });

        // Get admin profile for gym status synchronization
        const adminProfile = await ctx.prisma.adminProfile.findUnique({
          where: { userId: ctx.user.id },
        });

        if (adminProfile) {
          // Synchronize gym statuses after trial conversion to active
          const syncService = createSubscriptionSyncService(ctx.prisma);
          try {
            const syncResult = await syncService.syncGymStatuses(adminProfile.id);

            // Log gym status synchronization after trial conversion
            await ctx.auditLogger.logSubscriptionEvent({
              subscriptionId: result.subscription?.id || input.subscriptionId || 'unknown',
              action: 'GYM_STATUS_SYNC',
              performedBy: ctx.user.id,
              reason: 'Gym status synchronization after trial conversion to active',
              metadata: {
                procedure: 'verifyPayment',
                gymsUpdated: syncResult.gymsUpdated,
                newGymStatus: syncResult.newStatus,
                syncReason: syncResult.reason,
                trialConverted: true,
                timestamp: new Date().toISOString()
              }
            });
          } catch (syncError) {
            // Log sync failure but don't fail the payment verification
            await ctx.auditLogger.logSubscriptionEvent({
              subscriptionId: result.subscription?.id || input.subscriptionId || 'unknown',
              action: 'GYM_STATUS_SYNC',
              performedBy: ctx.user.id,
              reason: `Gym status sync failed after trial conversion: ${syncError instanceof Error ? syncError.message : 'Unknown error'}`,
              metadata: {
                procedure: 'verifyPayment',
                error: syncError instanceof Error ? syncError.message : 'Unknown error',
                trialConverted: true,
                timestamp: new Date().toISOString()
              }
            });
          }
        }

        // Process early payment confirmation for immediate billing visibility
        let paymentConfirmation = null;
        try {
          const { createTrialBillingVisibilityService } = await import('../../../services/platform/trialBillingVisibilityService');
          const billingService = createTrialBillingVisibilityService(ctx.prisma);

          // Get the payment ID that was just verified
          const payment = await ctx.prisma.payment.findFirst({
            where: {
              platformSubscriptionId: input.subscriptionId,
              providerPaymentId: input.razorpay_payment_id,
              status: 'CAPTURED'
            }
          });

          if (payment) {
            paymentConfirmation = await billingService.processEarlyPaymentConfirmation(
              result.subscription?.id || input.subscriptionId || '',
              payment.id
            );
          }
        } catch (billingError) {
          // Log billing visibility error but don't fail the payment
          await ctx.auditLogger.logPaymentEvent({
            action: 'BILLING_VISIBILITY_SETUP',
            subscriptionId: result.subscription?.id || input.subscriptionId || 'unknown',
            userId: ctx.user.id,
            result: 'FAILURE',
            reason: `Billing visibility setup failed: ${billingError instanceof Error ? billingError.message : 'Unknown error'}`,
            providerTransactionId: input.razorpay_payment_id,
            metadata: {
              procedure: 'verifyPayment',
              orderId: input.razorpay_order_id,
              timestamp: new Date().toISOString()
            }
          });
        }

        // Log successful verification and subscription activation
        await ctx.auditLogger.logPaymentEvent({
          action: 'PAYMENT_COMPLETED',
          subscriptionId: result.subscription?.id || input.subscriptionId || 'unknown',
          userId: ctx.user.id,
          result: 'SUCCESS',
          providerTransactionId: input.razorpay_payment_id,
          metadata: {
            procedure: 'verifyPayment',
            orderId: input.razorpay_order_id,
            subscriptionActivated: true,
            trialConverted: true,
            billingVisibilitySetup: !!paymentConfirmation,
            timestamp: new Date().toISOString()
          }
        });

        return {
          success: true,
          data: {
            subscription: result.subscription,
            billingConfirmation: paymentConfirmation
          },
          message: paymentConfirmation
            ? paymentConfirmation.adminMessage
            : "Payment verified and trial converted to active subscription",
        } as ApiResponse<{ subscription: typeof result.subscription; billingConfirmation: typeof paymentConfirmation }>;

      } catch (error) {
        // Log verification error
        await ctx.auditLogger.logPaymentEvent({
          action: 'PAYMENT_COMPLETED',
          subscriptionId: input.subscriptionId || 'unknown',
          userId: ctx.user.id,
          result: 'FAILURE',
          reason: error instanceof Error ? error.message : 'Unknown error',
          providerTransactionId: input.razorpay_payment_id,
          metadata: {
            procedure: 'verifyPayment',
            orderId: input.razorpay_order_id,
            trialAware: true,
            timestamp: new Date().toISOString()
          }
        });

        throw error;
      }
    }),

  // Create Razorpay subscription
  createRazorpaySubscription: protectedProcedure
    .input(
      z.object({
        subscriptionId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      const result = await createRazorpaySubscription(ctx, input.subscriptionId);

      return {
        success: true,
        data: result,
        message: "Razorpay subscription created successfully",
      } as ApiResponse<typeof result>;
    }),

  // Cancel subscription
  cancelSubscription: createPlatformAdminProcedure('cancelSubscription')
    .input(
      z.object({
        subscriptionId: z.string(),
        cancelAtCycleEnd: z.boolean().default(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      try {
        // Log subscription cancellation attempt
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: input.subscriptionId,
          action: 'CANCELLED',
          performedBy: ctx.user.id,
          reason: input.cancelAtCycleEnd ? 'Cancel at cycle end' : 'Immediate cancellation',
          metadata: {
            procedure: 'cancelSubscription',
            cancelAtCycleEnd: input.cancelAtCycleEnd,
            timestamp: new Date().toISOString()
          }
        });

        const subscription = await cancelPlatformSubscription(
          ctx,
          input.subscriptionId,
          input.cancelAtCycleEnd
        );

        // Get admin profile for gym status synchronization
        const adminProfile = await ctx.prisma.adminProfile.findUnique({
          where: { userId: ctx.user.id },
        });

        if (adminProfile) {
          // Synchronize gym statuses after subscription cancellation
          const syncService = createSubscriptionSyncService(ctx.prisma);
          try {
            const syncResult = await syncService.syncGymStatuses(adminProfile.id);

            // Log gym status synchronization after cancellation
            await ctx.auditLogger.logSubscriptionEvent({
              subscriptionId: input.subscriptionId,
              action: 'GYM_STATUS_SYNC',
              performedBy: ctx.user.id,
              reason: 'Gym status synchronization after subscription cancellation',
              metadata: {
                procedure: 'cancelSubscription',
                gymsUpdated: syncResult.gymsUpdated,
                newGymStatus: syncResult.newStatus,
                syncReason: syncResult.reason,
                cancelAtCycleEnd: input.cancelAtCycleEnd,
                timestamp: new Date().toISOString()
              }
            });
          } catch (syncError) {
            // Log sync failure but don't fail the cancellation
            await ctx.auditLogger.logSubscriptionEvent({
              subscriptionId: input.subscriptionId,
              action: 'GYM_STATUS_SYNC',
              performedBy: ctx.user.id,
              reason: `Gym status sync failed after cancellation: ${syncError instanceof Error ? syncError.message : 'Unknown error'}`,
              metadata: {
                procedure: 'cancelSubscription',
                error: syncError instanceof Error ? syncError.message : 'Unknown error',
                cancelAtCycleEnd: input.cancelAtCycleEnd,
                timestamp: new Date().toISOString()
              }
            });
          }
        }

        // Log successful cancellation
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: input.subscriptionId,
          action: 'CANCELLED',
          performedBy: ctx.user.id,
          newValue: {
            status: subscription.status,
            cancelAtCycleEnd: input.cancelAtCycleEnd
          },
          metadata: {
            procedure: 'cancelSubscription',
            razorpaySubscriptionId: (subscription as any).razorpaySubscriptionId || 'N/A',
            timestamp: new Date().toISOString()
          }
        });

        return {
          success: true,
          data: subscription,
          message: "Subscription cancelled successfully",
        } as ApiResponse<typeof subscription>;

      } catch (error) {
        // Log cancellation failure
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: input.subscriptionId,
          action: 'CANCELLED',
          performedBy: ctx.user.id,
          reason: `Cancellation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          metadata: {
            procedure: 'cancelSubscription',
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString()
          }
        });

        throw error;
      }
    }),

  // Upgrade subscription
  upgradeSubscription: createPlatformAdminProcedure('upgradeSubscription')
    .input(
      z.object({
        subscriptionId: z.string(),
        newPlanId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      try {
        // Log upgrade attempt
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: input.subscriptionId,
          action: 'UPGRADED',
          performedBy: ctx.user.id,
          reason: 'Subscription upgrade initiated',
          metadata: {
            procedure: 'upgradeSubscription',
            newPlanId: input.newPlanId,
            timestamp: new Date().toISOString()
          }
        });

        const subscription = await upgradePlatformSubscription(
          ctx,
          input.subscriptionId,
          input.newPlanId
        );

        // Get admin profile for gym status synchronization
        const adminProfile = await ctx.prisma.adminProfile.findUnique({
          where: { userId: ctx.user.id },
        });

        if (adminProfile) {
          // Synchronize gym statuses after subscription upgrade
          const syncService = createSubscriptionSyncService(ctx.prisma);
          try {
            const syncResult = await syncService.syncGymStatuses(adminProfile.id);

            // Log gym status synchronization after upgrade
            await ctx.auditLogger.logSubscriptionEvent({
              subscriptionId: input.subscriptionId,
              action: 'GYM_STATUS_SYNC',
              performedBy: ctx.user.id,
              reason: 'Gym status synchronization after subscription upgrade',
              metadata: {
                procedure: 'upgradeSubscription',
                gymsUpdated: syncResult.gymsUpdated,
                newGymStatus: syncResult.newStatus,
                syncReason: syncResult.reason,
                newPlanId: input.newPlanId,
                timestamp: new Date().toISOString()
              }
            });
          } catch (syncError) {
            // Log sync failure but don't fail the upgrade
            await ctx.auditLogger.logSubscriptionEvent({
              subscriptionId: input.subscriptionId,
              action: 'GYM_STATUS_SYNC',
              performedBy: ctx.user.id,
              reason: `Gym status sync failed after upgrade: ${syncError instanceof Error ? syncError.message : 'Unknown error'}`,
              metadata: {
                procedure: 'upgradeSubscription',
                error: syncError instanceof Error ? syncError.message : 'Unknown error',
                newPlanId: input.newPlanId,
                timestamp: new Date().toISOString()
              }
            });
          }
        }

        // Log successful upgrade
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: input.subscriptionId,
          action: 'UPGRADED',
          performedBy: ctx.user.id,
          newValue: {
            status: subscription.status,
            planId: input.newPlanId
          },
          metadata: {
            procedure: 'upgradeSubscription',
            newPlanId: input.newPlanId,
            timestamp: new Date().toISOString()
          }
        });

        return {
          success: true,
          data: subscription,
          message: "Subscription upgraded successfully",
        } as ApiResponse<typeof subscription>;

      } catch (error) {
        // Log upgrade failure
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: input.subscriptionId,
          action: 'UPGRADED',
          performedBy: ctx.user.id,
          reason: `Upgrade failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          metadata: {
            procedure: 'upgradeSubscription',
            error: error instanceof Error ? error.message : 'Unknown error',
            newPlanId: input.newPlanId,
            timestamp: new Date().toISOString()
          }
        });

        throw error;
      }
    }),

  // Downgrade subscription
  downgradeSubscription: createPlatformAdminProcedure('downgradeSubscription')
    .input(
      z.object({
        subscriptionId: z.string(),
        newPlanId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      try {
        // Log downgrade attempt
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: input.subscriptionId,
          action: 'DOWNGRADED',
          performedBy: ctx.user.id,
          reason: 'Subscription downgrade initiated',
          metadata: {
            procedure: 'downgradeSubscription',
            newPlanId: input.newPlanId,
            timestamp: new Date().toISOString()
          }
        });

        const subscription = await downgradePlatformSubscription(
          ctx,
          input.subscriptionId,
          input.newPlanId
        );

        // Get admin profile for gym status synchronization
        const adminProfile = await ctx.prisma.adminProfile.findUnique({
          where: { userId: ctx.user.id },
        });

        if (adminProfile) {
          // Synchronize gym statuses after subscription downgrade
          const syncService = createSubscriptionSyncService(ctx.prisma);
          try {
            const syncResult = await syncService.syncGymStatuses(adminProfile.id);

            // Log gym status synchronization after downgrade
            await ctx.auditLogger.logSubscriptionEvent({
              subscriptionId: input.subscriptionId,
              action: 'GYM_STATUS_SYNC',
              performedBy: ctx.user.id,
              reason: 'Gym status synchronization after subscription downgrade',
              metadata: {
                procedure: 'downgradeSubscription',
                gymsUpdated: syncResult.gymsUpdated,
                newGymStatus: syncResult.newStatus,
                syncReason: syncResult.reason,
                newPlanId: input.newPlanId,
                timestamp: new Date().toISOString()
              }
            });
          } catch (syncError) {
            // Log sync failure but don't fail the downgrade
            await ctx.auditLogger.logSubscriptionEvent({
              subscriptionId: input.subscriptionId,
              action: 'GYM_STATUS_SYNC',
              performedBy: ctx.user.id,
              reason: `Gym status sync failed after downgrade: ${syncError instanceof Error ? syncError.message : 'Unknown error'}`,
              metadata: {
                procedure: 'downgradeSubscription',
                error: syncError instanceof Error ? syncError.message : 'Unknown error',
                newPlanId: input.newPlanId,
                timestamp: new Date().toISOString()
              }
            });
          }
        }

        // Log successful downgrade
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: input.subscriptionId,
          action: 'DOWNGRADED',
          performedBy: ctx.user.id,
          newValue: {
            status: subscription.status,
            planId: input.newPlanId
          },
          metadata: {
            procedure: 'downgradeSubscription',
            newPlanId: input.newPlanId,
            timestamp: new Date().toISOString()
          }
        });

        return {
          success: true,
          data: subscription,
          message: "Subscription downgrade scheduled successfully",
        } as ApiResponse<typeof subscription>;

      } catch (error) {
        // Log downgrade failure
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: input.subscriptionId,
          action: 'DOWNGRADED',
          performedBy: ctx.user.id,
          reason: `Downgrade failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          metadata: {
            procedure: 'downgradeSubscription',
            error: error instanceof Error ? error.message : 'Unknown error',
            newPlanId: input.newPlanId,
            timestamp: new Date().toISOString()
          }
        });

        throw error;
      }
    }),

  // Trial management endpoints
  startTrial: protectedProcedure
    .input(
      z.object({
        planId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      // Get or create admin profile
      let adminProfile = await ctx.prisma.adminProfile.findUnique({
        where: { userId: ctx.user.id },
      });

      if (!adminProfile) {
        adminProfile = await ctx.prisma.adminProfile.create({
          data: { userId: ctx.user.id },
        });
      }

      const trialService = createTrialManagementService(ctx.prisma);
      const trialSubscription = await trialService.createTrialSubscription({
        planId: input.planId,
        adminProfileId: adminProfile.id,
      });

      return {
        success: true,
        data: trialSubscription,
        message: "Trial subscription started successfully",
      } as ApiResponse<typeof trialSubscription>;
    }),

  getTrialStatus: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User not authenticated",
      });
    }

    const adminProfile = await ctx.prisma.adminProfile.findUnique({
      where: { userId: ctx.user.id },
    });

    if (!adminProfile) {
      return {
        success: true,
        data: { hasActiveTrial: false },
      } as ApiResponse<{ hasActiveTrial: false }>;
    }

    const trialService = createTrialManagementService(ctx.prisma);
    const trialStatus = await trialService.getTrialStatus(adminProfile.id);

    return {
      success: true,
      data: trialStatus,
    } as ApiResponse<typeof trialStatus>;
  }),

  activateTrialSubscription: protectedProcedure
    .input(
      z.object({
        subscriptionId: z.string(),
        razorpaySubscriptionId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      const trialService = createTrialManagementService(ctx.prisma);
      await trialService.activateTrialSubscription(
        input.subscriptionId,
        input.razorpaySubscriptionId
      );

      return {
        success: true,
        message: "Trial subscription activated successfully",
      } as ApiResponse<null>;
    }),

  // Get billing history for the current user's subscription
  getBillingHistory: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(10),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      const adminProfile = await ctx.prisma.adminProfile.findUnique({
        where: { userId: ctx.user.id },
      });

      if (!adminProfile) {
        return {
          success: true,
          data: [],
        } as ApiResponse<never[]>;
      }

      // Get payment history for the admin's subscription
      const payments = await ctx.prisma.payment.findMany({
        where: {
          userId: ctx.user.id,
          platformSubscriptionId: {
            not: null,
          },
          platformSubscription: {
            adminProfileId: adminProfile.id,
          },
          status: "CAPTURED", // Only show successful payments
        },
        include: {
          platformSubscription: {
            include: {
              plan: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: input.limit,
        skip: input.offset,
      });

      const formattedPayments = payments.map((payment) => ({
        id: payment.id,
        amount: payment.amount,
        finalAmount: payment.finalAmount,
        status: payment.status,
        paymentType: payment.paymentType,
        providerPaymentId: payment.providerPaymentId,
        createdAt: payment.createdAt,
        plan: payment.platformSubscription?.plan ? {
          id: payment.platformSubscription.plan.id,
          name: payment.platformSubscription.plan.name,
          price: payment.platformSubscription.plan.price.toNumber().toString(),
        } : null,
      }));

      return {
        success: true,
        data: formattedPayments,
      } as ApiResponse<typeof formattedPayments>;
    }),

  // Manual gym status synchronization endpoint
  syncGymStatuses: createPlatformAdminProcedure('syncGymStatuses')
    .mutation(async ({ ctx }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      try {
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

        // Log sync attempt
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: 'manual-sync',
          action: 'GYM_STATUS_SYNC',
          performedBy: ctx.user.id,
          reason: 'Manual gym status synchronization requested',
          metadata: {
            procedure: 'syncGymStatuses',
            adminProfileId: adminProfile.id,
            timestamp: new Date().toISOString()
          }
        });

        // Perform synchronization
        const syncService = createSubscriptionSyncService(ctx.prisma);
        const syncResult = await syncService.syncGymStatuses(adminProfile.id);

        // Log successful sync
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: syncResult.subscriptionId || 'manual-sync',
          action: 'GYM_STATUS_SYNC',
          performedBy: ctx.user.id,
          reason: 'Manual gym status synchronization completed',
          metadata: {
            procedure: 'syncGymStatuses',
            gymsUpdated: syncResult.gymsUpdated,
            newGymStatus: syncResult.newStatus,
            syncReason: syncResult.reason,
            adminProfileId: adminProfile.id,
            timestamp: new Date().toISOString()
          }
        });

        return {
          success: true,
          data: syncResult,
          message: `Gym status synchronization completed. ${syncResult.gymsUpdated} gyms updated.`,
        } as ApiResponse<typeof syncResult>;

      } catch (error) {
        // Log sync failure
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: 'manual-sync',
          action: 'GYM_STATUS_SYNC',
          performedBy: ctx.user.id,
          reason: `Manual gym status sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          metadata: {
            procedure: 'syncGymStatuses',
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString()
          }
        });

        throw error;
      }
    }),

  // Get subscription details with billing information
  getSubscriptionDetails: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User not authenticated",
      });
    }

    const adminProfile = await ctx.prisma.adminProfile.findUnique({
      where: { userId: ctx.user.id },
    });

    if (!adminProfile) {
      return {
        success: true,
        data: null,
      } as ApiResponse<null>;
    }

    // Use enhanced cache service with fallback for subscription details
    const cacheService = getEnhancedCacheService();
    const cacheKey = `platform_subscription_details:${adminProfile.id}`;

    try {
      const result = await cacheService.get(
        cacheKey,
        async () => {
          // Fallback function - direct database query with includes
          const subscription = await ctx.prisma.platformSubscription.findUnique({
            where: { adminProfileId: adminProfile.id },
            include: {
              plan: true,
              payments: {
                where: { status: "CAPTURED" },
                orderBy: { createdAt: "desc" },
                take: 5, // Last 5 payments
              },
            },
          });

          if (!subscription) {
            return null;
          }

          return {
            id: subscription.id,
            status: subscription.status,
            trialStatus: subscription.trialStatus,
            startDate: subscription.startDate,
            trialEndDate: subscription.trialEndDate,
            currentPeriodEnd: subscription.currentPeriodEnd,
            nextBillingAt: subscription.nextBillingAt,
            razorpaySubscriptionId: subscription.razorpaySubscriptionId,
            plan: {
              id: subscription.plan.id,
              name: subscription.plan.name,
              description: subscription.plan.description,
              price: subscription.plan.price.toNumber().toString(),
              duration: subscription.plan.duration,
              trialDuration: subscription.plan.trialDuration,
              gymLimit: subscription.plan.gymLimit,
            },
            recentPayments: subscription.payments.map((payment) => ({
              id: payment.id,
              amount: payment.amount,
              finalAmount: payment.finalAmount,
              status: payment.status,
              createdAt: payment.createdAt,
              providerPaymentId: payment.providerPaymentId,
            })),
          };
        },
        180 // 3 minutes TTL for detailed subscription data (shorter due to payment history)
      );

      // Log cache performance for monitoring
      if (result.fromCache) {
        console.debug('Platform subscription details served from cache');
      } else if (result.fromFallback) {
        console.debug('Platform subscription details served from database fallback');
      }

      return {
        success: true,
        data: result.data,
      } as ApiResponse<typeof result.data>;

    } catch (error) {
      // Enhanced error handling for Redis failures
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Platform subscription details query failed', {
        adminProfileId: adminProfile.id,
        error: error instanceof Error ? error.message : 'Unknown error',
        cacheAvailable: cacheService.isCacheAvailable()
      });

      // If cache service fails completely, fall back to direct database query
      try {
        const subscription = await ctx.prisma.platformSubscription.findUnique({
          where: { adminProfileId: adminProfile.id },
          include: {
            plan: true,
            payments: {
              where: { status: "CAPTURED" },
              orderBy: { createdAt: "desc" },
              take: 5, // Last 5 payments
            },
          },
        });

        if (!subscription) {
          return {
            success: true,
            data: null,
          } as ApiResponse<null>;
        }

        const subscriptionDetails = {
          id: subscription.id,
          status: subscription.status,
          trialStatus: subscription.trialStatus,
          startDate: subscription.startDate,
          trialEndDate: subscription.trialEndDate,
          currentPeriodEnd: subscription.currentPeriodEnd,
          nextBillingAt: subscription.nextBillingAt,
          razorpaySubscriptionId: subscription.razorpaySubscriptionId,
          plan: {
            id: subscription.plan.id,
            name: subscription.plan.name,
            description: subscription.plan.description,
            price: subscription.plan.price.toNumber().toString(),
            duration: subscription.plan.duration,
            trialDuration: subscription.plan.trialDuration,
            gymLimit: subscription.plan.gymLimit,
          },
          recentPayments: subscription.payments.map((payment) => ({
            id: payment.id,
            amount: payment.amount,
            finalAmount: payment.finalAmount,
            status: payment.status,
            createdAt: payment.createdAt,
            providerPaymentId: payment.providerPaymentId,
          })),
        };

        return {
          success: true,
          data: subscriptionDetails,
        } as ApiResponse<typeof subscriptionDetails>;
      } catch (dbError) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Database fallback also failed for platform subscription details', {
          adminProfileId: adminProfile.id,
          dbError: dbError instanceof Error ? dbError.message : 'Unknown database error'
        });

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve subscription details",
        });
      }
    }
  }),

  // Check if user is eligible for trial
  checkTrialEligibility: protectedProcedure
    .input(
      z.object({
        planId: z.string(),
      })
    )
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      // Get or create admin profile
      const adminProfile = await ctx.prisma.adminProfile.findUnique({
        where: { userId: ctx.user.id },
      });

      if (!adminProfile) {
        // User is eligible for trial if they don't have an admin profile
        const plan = await ctx.prisma.platformPlan.findUnique({
          where: { id: input.planId },
        });

        return {
          success: true,
          data: {
            eligible: plan ? plan.trialDuration > 0 : false,
            reason: plan ? (plan.trialDuration > 0 ? "New user eligible for trial" : "Plan does not offer trial") : "Plan not found",
            trialDuration: plan?.trialDuration || 0,
          },
        } as ApiResponse<{
          eligible: boolean;
          reason: string;
          trialDuration: number;
        }>;
      }

      // Check if user already has or had a subscription
      const existingSubscription = await ctx.prisma.platformSubscription.findUnique({
        where: { adminProfileId: adminProfile.id },
        include: { plan: true },
      });

      if (existingSubscription) {
        return {
          success: true,
          data: {
            eligible: false,
            reason: "User already has a subscription",
            trialDuration: 0,
          },
        } as ApiResponse<{
          eligible: boolean;
          reason: string;
          trialDuration: number;
        }>;
      }

      // Check the plan's trial availability
      const plan = await ctx.prisma.platformPlan.findUnique({
        where: { id: input.planId },
      });

      if (!plan) {
        return {
          success: true,
          data: {
            eligible: false,
            reason: "Plan not found",
            trialDuration: 0,
          },
        } as ApiResponse<{
          eligible: boolean;
          reason: string;
          trialDuration: number;
        }>;
      }

      return {
        success: true,
        data: {
          eligible: plan.trialDuration > 0,
          reason: plan.trialDuration > 0 ? "Eligible for trial" : "Plan does not offer trial",
          trialDuration: plan.trialDuration,
        },
      } as ApiResponse<{
        eligible: boolean;
        reason: string;
        trialDuration: number;
      }>;
    }),

  // Get available platform plans
  getAvailablePlans: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User not authenticated",
      });
    }

    const plans = await ctx.prisma.platformPlan.findMany({
      where: {
        status: "ACTIVE",
      },
      orderBy: {
        price: "asc",
      },
    });

    const formattedPlans = plans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      description: plan.description,
      price: plan.price.toNumber().toString(),
      duration: plan.duration,
      trialDuration: plan.trialDuration,
      gymLimit: plan.gymLimit,
      // Deprecated: features field removed - use platformPlanFeatures through API
      // features: plan.features,
      status: plan.status,
    }));

    return {
      success: true,
      data: formattedPlans,
    } as ApiResponse<typeof formattedPlans>;
  }),

  // Multi-gym management endpoints
  checkGymEligibility: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User not authenticated",
      });
    }

    const adminProfile = await ctx.prisma.adminProfile.findUnique({
      where: { userId: ctx.user.id },
    });

    if (!adminProfile) {
      return {
        success: true,
        data: {
          canRegister: false,
          hasActiveSubscription: false,
          currentGymCount: 0,
          gymLimit: 0,
          reason: "No admin profile found",
        },
      } as ApiResponse<{
        canRegister: boolean;
        hasActiveSubscription: boolean;
        currentGymCount: number;
        gymLimit: number;
        reason: string;
      }>;
    }

    const multiGymService = new MultiGymManagementService(ctx.prisma);
    const eligibility = await multiGymService.checkGymRegistrationEligibility(adminProfile.id);

    return {
      success: true,
      data: eligibility,
    } as ApiResponse<typeof eligibility>;
  }),

  registerGymUnderSubscription: createPlatformAdminProcedure('registerGymUnderSubscription')
    .input(
      z.object({
        gymData: z.object({
          name: z.string().min(1),
          address: z.string().min(1),
          phone: z.string().optional(),
          email: z.string().email().optional(),
          timezone: z.string(),
          description: z.string().optional(),
          latitude: z.number().optional(),
          longitude: z.number().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      const adminProfile = await ctx.prisma.adminProfile.findUnique({
        where: { userId: ctx.user.id },
      });

      if (!adminProfile) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Admin profile not found",
        });
      }

      try {
        // Log gym registration attempt
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: 'pending',
          action: 'CREATED',
          performedBy: ctx.user.id,
          reason: 'Multi-gym registration under existing subscription',
          metadata: {
            procedure: 'registerGymUnderSubscription',
            adminProfileId: adminProfile.id,
            gymName: input.gymData.name,
            timestamp: new Date().toISOString()
          }
        });

        const multiGymService = new MultiGymManagementService(ctx.prisma);
        const result = await multiGymService.registerGymUnderSubscription({
          adminProfileId: adminProfile.id,
          gymData: input.gymData,
        });

        // Log successful gym registration
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: result.subscriptionId || 'none',
          action: 'CREATED',
          performedBy: ctx.user.id,
          newValue: {
            gymId: result.gymId,
            gymStatus: result.gymStatus,
            inheritedFromSubscription: result.inheritedFromSubscription
          },
          metadata: {
            procedure: 'registerGymUnderSubscription',
            gymName: input.gymData.name,
            timestamp: new Date().toISOString()
          }
        });

        return {
          success: true,
          data: result,
          message: result.message,
        } as ApiResponse<typeof result>;

      } catch (error) {
        // Log gym registration failure
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: 'failed',
          action: 'CREATED',
          performedBy: ctx.user.id,
          reason: `Gym registration failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          metadata: {
            procedure: 'registerGymUnderSubscription',
            adminProfileId: adminProfile.id,
            gymName: input.gymData.name,
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString()
          }
        });

        throw error;
      }
    }),

  // Trial expiry management
  handleTrialExpiry: createPlatformAdminProcedure('handleTrialExpiry')
    .input(
      z.object({
        subscriptionId: z.string(),
        gracePeriodDays: z.number().min(0).max(30).default(3),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not authenticated",
        });
      }

      try {
        // Log trial expiry handling attempt
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: input.subscriptionId,
          action: 'STATUS_CHANGED',
          performedBy: ctx.user.id,
          reason: 'Manual trial expiry handling',
          metadata: {
            procedure: 'handleTrialExpiry',
            gracePeriodDays: input.gracePeriodDays,
            timestamp: new Date().toISOString()
          }
        });

        const enhancedTrialService = createEnhancedTrialManagementService(ctx.prisma);
        const result = await enhancedTrialService.handleTrialExpiry(
          input.subscriptionId,
          input.gracePeriodDays
        );

        // Log trial expiry handling result
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: input.subscriptionId,
          action: 'STATUS_CHANGED',
          performedBy: ctx.user.id,
          newValue: {
            action: result.action,
            paymentAttempted: result.paymentAttempted,
            paymentSuccessful: result.paymentSuccessful
          },
          metadata: {
            procedure: 'handleTrialExpiry',
            message: result.message,
            timestamp: new Date().toISOString()
          }
        });

        return {
          success: true,
          data: result,
          message: result.message,
        } as ApiResponse<typeof result>;

      } catch (error) {
        // Log trial expiry handling failure
        await ctx.auditLogger.logSubscriptionEvent({
          subscriptionId: input.subscriptionId,
          action: 'STATUS_CHANGED',
          performedBy: ctx.user.id,
          reason: `Trial expiry handling failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          metadata: {
            procedure: 'handleTrialExpiry',
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString()
          }
        });

        throw error;
      }
    }),

  // Get multi-gym status for admin
  getMultiGymStatus: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User not authenticated",
      });
    }

    const adminProfile = await ctx.prisma.adminProfile.findUnique({
      where: { userId: ctx.user.id },
    });

    if (!adminProfile) {
      return {
        success: true,
        data: {
          gyms: [],
          subscription: null,
          totalGyms: 0,
        },
      } as ApiResponse<{
        gyms: never[];
        subscription: null;
        totalGyms: number;
      }>;
    }

    // Get subscription and associated gyms
    const subscription = await ctx.prisma.platformSubscription.findUnique({
      where: { adminProfileId: adminProfile.id },
      include: { plan: true },
    });

    const gyms = await ctx.prisma.gym.findMany({
      where: {
        OR: [
          {
            creatorId: adminProfile.id
          },
          {
            admins: {
              some: {
                id: adminProfile.id
              }
            }
          }
        ]
      },
      select: {
        id: true,
        name: true,
        status: true,
        createdAt: true,
        address: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const subscriptionData = subscription ? {
      id: subscription.id,
      status: subscription.status,
      trialStatus: subscription.trialStatus,
      trialEndDate: subscription.trialEndDate,
      plan: {
        id: subscription.plan.id,
        name: subscription.plan.name,
        gymLimit: subscription.plan.gymLimit,
        price: subscription.plan.price.toNumber().toString(),
      },
    } : null;

    return {
      success: true,
      data: {
        gyms,
        subscription: subscriptionData,
        totalGyms: gyms.length,
      },
    } as ApiResponse<{
      gyms: typeof gyms;
      subscription: typeof subscriptionData;
      totalGyms: number;
    }>;
  }),

});
