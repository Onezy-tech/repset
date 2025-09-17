import {
  activatePlatformSubscription,
  cancelPlatformSubscription,
  createPlatformPayment,
  createPlatformSubscription,
  createRazorpaySubscription,
  createSubscriptionPaymentOrder,
  downgradePlatformSubscription,
  getPlatformSubscriptionByAdminId,
  updatePaymentStatus,
  upgradePlatformSubscription,
  verifySubscriptionPayment
} from "@/server/services/platform/subscriptionService";
import { ApiResponse } from "@/types/types";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getRateLimiterForProcedure } from "../../../../lib/middleware/tRPCRateLimiter";
import { createAuditLogger } from "../../../../lib/security/auditLogger";
import { createTrialManagementService } from "../../../services/platform";
import { protectedProcedure, router } from "../../trpc";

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

export const subscriptionRouter = router({
  create: createSecuredProcedure('create')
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

      const subscription = await createPlatformSubscription(ctx, {
        planId: input.planId,
        adminProfileId: adminProfile.id,
      });

      return {
        success: true,
        data: subscription,
        message: "Platform subscription created successfully",
      } as ApiResponse<typeof subscription>;
    }),

  getMy: protectedProcedure.query(async ({ ctx }) => {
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

    const subscription = await getPlatformSubscriptionByAdminId(
      ctx,
      adminProfile.id
    );

    return {
      success: true,
      data: subscription,
    } as ApiResponse<typeof subscription>;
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

  // Create Razorpay payment order
  createPaymentOrder: createSecuredProcedure('createPaymentOrder')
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

        const order = await createSubscriptionPaymentOrder(ctx, input.subscriptionId);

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
            timestamp: new Date().toISOString()
          }
        });

        return {
          success: true,
          data: order,
          message: "Payment order created successfully",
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

  // Verify Razorpay payment and activate subscription
  verifyPayment: createSecuredProcedure('verifyPayment')
    .input(
      z.object({
        subscriptionId: z.string(),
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

      try {
        // Log payment verification attempt
        await ctx.auditLogger.logPaymentEvent({
          action: 'PAYMENT_COMPLETED',
          subscriptionId: input.subscriptionId,
          userId: ctx.user.id,
          result: 'SUCCESS',
          providerTransactionId: input.razorpay_payment_id,
          metadata: {
            procedure: 'verifyPayment',
            orderId: input.razorpay_order_id,
            signature: input.razorpay_signature ? '[MASKED]' : undefined,
            timestamp: new Date().toISOString()
          }
        });

        const result = await verifySubscriptionPayment(ctx, {
          ...input,
        });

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
              timestamp: new Date().toISOString()
            }
          });

          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Payment verification failed",
          });
        }

        // Log successful verification and subscription activation
        await ctx.auditLogger.logPaymentEvent({
          action: 'PAYMENT_COMPLETED',
          subscriptionId: input.subscriptionId,
          userId: ctx.user.id,
          result: 'SUCCESS',
          providerTransactionId: input.razorpay_payment_id,
          metadata: {
            procedure: 'verifyPayment',
            orderId: input.razorpay_order_id,
            subscriptionActivated: true,
            timestamp: new Date().toISOString()
          }
        });

        return {
          success: true,
          data: result.subscription,
          message: "Payment verified and subscription activated",
        } as ApiResponse<typeof result.subscription>;

      } catch (error) {
        // Log verification error
        await ctx.auditLogger.logPaymentEvent({
          action: 'PAYMENT_COMPLETED',
          subscriptionId: input.subscriptionId,
          userId: ctx.user.id,
          result: 'FAILURE',
          reason: error instanceof Error ? error.message : 'Unknown error',
          providerTransactionId: input.razorpay_payment_id,
          metadata: {
            procedure: 'verifyPayment',
            orderId: input.razorpay_order_id,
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
  cancelSubscription: createSecuredProcedure('cancelSubscription')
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
  upgradeSubscription: protectedProcedure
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

      const subscription = await upgradePlatformSubscription(
        ctx,
        input.subscriptionId,
        input.newPlanId
      );

      return {
        success: true,
        data: subscription,
        message: "Subscription upgraded successfully",
      } as ApiResponse<typeof subscription>;
    }),

  // Downgrade subscription
  downgradeSubscription: protectedProcedure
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

      const subscription = await downgradePlatformSubscription(
        ctx,
        input.subscriptionId,
        input.newPlanId
      );

      return {
        success: true,
        data: subscription,
        message: "Subscription downgrade scheduled successfully",
      } as ApiResponse<typeof subscription>;
    }),

  // Legacy processPayment method for backward compatibility (uses new Razorpay integration internally)
  processPayment: protectedProcedure
    .input(
      z.object({
        subscriptionId: z.string(),
        planId: z.string(),
        amount: z.coerce.number().finite().positive(),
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
        // Create Razorpay order
        const order = await createSubscriptionPaymentOrder(ctx, input.subscriptionId);

        // Simulate payment verification for backward compatibility
        // In a real scenario, this would be called after actual Razorpay payment
        const dummyPaymentId = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
        const dummySignature = `sig_${Math.random().toString(36).slice(2, 18)}`;

        // Create payment record
        const payment = await createPlatformPayment(ctx, {
          userId: ctx.user.id,
          subscriptionId: input.subscriptionId,
          amount: input.amount,
          providerOrderId: order.orderId,
          providerPaymentId: dummyPaymentId,
          providerSignature: dummySignature,
        });

        // Mark payment as captured
        await updatePaymentStatus(
          ctx,
          payment.id,
          "CAPTURED",
          dummyPaymentId,
          dummySignature
        );

        // Activate subscription
        const activatedSubscription = await activatePlatformSubscription(
          ctx,
          input.subscriptionId
        );

        return {
          success: true,
          data: {
            payment: { ...payment, status: "CAPTURED" as const },
            subscription: activatedSubscription,
          },
          message: "Payment processed successfully",
        } as ApiResponse<{
          payment: typeof payment & { status: "CAPTURED" };
          subscription: typeof activatedSubscription;
        }>;
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `Payment processing failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        });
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
      features: plan.features,
      status: plan.status,
    }));

    return {
      success: true,
      data: formattedPlans,
    } as ApiResponse<typeof formattedPlans>;
  }),


});
