import {
  PaymentStatus,
  PlanScope,
  PrismaClient,
  SubscriptionStatus,
  TrialStatus
} from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { logger } from "../../../lib/logger";
import { razorpayService } from "../../../lib/services/razorpay";
import { getEnhancedCacheService } from "../cache/enhancedCacheService";
import { createGymStatusManagementService } from "./gymStatusManagementService";
import { createInvoiceNotificationService } from "./invoiceNotificationService";

export interface CreatePlatformSubscriptionInput {
  planId: string;
  adminProfileId: string;
}

/**
 * Helper function to invalidate subscription cache
 */
async function invalidateSubscriptionCache(adminProfileId: string): Promise<void> {
  try {
    const cacheService = getEnhancedCacheService();

    // Invalidate both basic subscription and detailed subscription cache
    await Promise.all([
      cacheService.delete(`platform_subscription:${adminProfileId}`),
      cacheService.delete(`platform_subscription_details:${adminProfileId}`)
    ]);

    logger.info('Subscription cache invalidated', { adminProfileId });
  } catch (error) {
    // Don't fail the operation if cache invalidation fails
    logger.warn('Failed to invalidate subscription cache', {
      adminProfileId,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

// Extend to include plan details

export interface PlatformSubscriptionWithPlan {
  id: string;
  planId: string;
  adminProfileId: string;
  providerSubscriptionId: string | null;
  startDate: Date;
  currentPeriodEnd: Date | null;
  nextBillingAt: Date | null;
  status: SubscriptionStatus;
  plan: {
    id: string;
    name: string;
    description: string | null;
    price: string; // returned as string for FE
    duration: number; // period length (months recommended)
    gymLimit: number;
    createdAt: Date;
    updatedAt: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

export async function createPlatformSubscription(
  ctx: { prisma: PrismaClient },
  input: CreatePlatformSubscriptionInput
): Promise<PlatformSubscriptionWithPlan> {
  const { prisma } = ctx;

  // One subscription per adminProfile (adjust if you support multiple)
  const existingSubscription = await prisma.platformSubscription.findUnique({
    where: { adminProfileId: input.adminProfileId },
    include: { plan: true },
  });

  if (
    existingSubscription &&
    existingSubscription.status === SubscriptionStatus.ACTIVE
  ) {
    throw new TRPCError({
      code: "CONFLICT",
      message: "Admin already has an active platform subscription",
    });
  }

  const plan = await prisma.platformPlan.findUnique({
    where: { id: input.planId },
  });

  if (!plan) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Platform plan not found",
    });
  }

  const startDate = new Date();

  // RECOMMENDED: treat duration as MONTHS
  const currentPeriodEnd = new Date(startDate);
  currentPeriodEnd.setMonth(currentPeriodEnd.getMonth() + plan.duration);

  const subscription = await prisma.platformSubscription.create({
    data: {
      planId: input.planId,
      adminProfileId: input.adminProfileId,
      startDate,
      currentPeriodEnd,
      nextBillingAt: currentPeriodEnd,
      status: SubscriptionStatus.INACTIVE, // activated after payment
    },
    include: {
      plan: true,
    },
  });

  return {
    ...subscription,
    plan: {
      ...subscription.plan,
      // Prisma Decimal -> string for FE
      price: subscription.plan.price.toNumber().toString(),
    },
  };
}

export async function getPlatformSubscriptionByAdminId(
  ctx: { prisma: PrismaClient },
  adminProfileId: string
): Promise<PlatformSubscriptionWithPlan | null> {
  try {
    const subscription = await ctx.prisma.platformSubscription.findUnique({
      where: { adminProfileId },
      include: {
        plan: {
          select: {
            id: true,
            name: true,
            description: true,
            price: true,
            duration: true,
            gymLimit: true,
            createdAt: true,
            updatedAt: true
          }
        }
      },
    });

    if (!subscription) return null;

    return {
      ...subscription,
      plan: {
        ...subscription.plan,
        price: subscription.plan.price.toNumber().toString(),
      },
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error fetching platform subscription:', {
      adminProfileId,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    throw error;
  }
}

export async function activatePlatformSubscription(
  ctx: { prisma: PrismaClient },
  subscriptionId: string,
  razorpaySubscriptionId?: string,
  isManualActivation?: boolean
): Promise<PlatformSubscriptionWithPlan> {
  const { prisma } = ctx;

  const subscriptionWithAdmin = await prisma.platformSubscription.findUnique({
    where: { id: subscriptionId },
    include: {
      plan: true,
      adminProfile: true,
    },
  });

  if (!subscriptionWithAdmin) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Subscription not found",
    });
  }

  // Ensure admin stays within gym limits for this plan
  const currentGymCount = await prisma.gym.count({
    where: {
      creatorId: subscriptionWithAdmin.adminProfileId,
      deletedAt: null,
    },
  });

  const gymLimit = subscriptionWithAdmin.plan.gymLimit;
  if (gymLimit !== -1 && currentGymCount > gymLimit) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: `You have ${currentGymCount} gym${currentGymCount === 1 ? "" : "s"
        } but your ${subscriptionWithAdmin.plan.name} plan only allows ${gymLimit}. Please upgrade to a higher plan or delete some gyms.`,
    });
  }

  // Calculate subscription period
  const now = new Date();
  const currentPeriodEnd = new Date(now);
  currentPeriodEnd.setDate(currentPeriodEnd.getDate() + subscriptionWithAdmin.plan.duration);

  const subscription = await prisma.platformSubscription.update({
    where: { id: subscriptionId },
    data: {
      status: SubscriptionStatus.ACTIVE,
      razorpaySubscriptionId,
      currentPeriodEnd,
      nextBillingAt: currentPeriodEnd,
      trialStatus: TrialStatus.CONVERTED,
    },
    include: { plan: true },
  });

  // Update gym status to ACTIVE using gym status management service
  const gymStatusService = createGymStatusManagementService(prisma);
  await gymStatusService.handleSubscriptionStatusChange(
    subscriptionId,
    SubscriptionStatus.ACTIVE,
    TrialStatus.CONVERTED
  );

  // Invalidate subscription cache after activation
  await invalidateSubscriptionCache(subscriptionWithAdmin.adminProfileId);

  logger.info("Platform subscription activated", {
    subscriptionId,
    adminProfileId: subscriptionWithAdmin.adminProfileId,
    razorpaySubscriptionId,
    isManualActivation: isManualActivation || false,
  });

  return {
    ...subscription,
    plan: {
      ...subscription.plan,
      price: subscription.plan.price.toNumber().toString(),
    },
  };
}

export async function createPlatformPayment(
  ctx: { prisma: PrismaClient },
  input: {
    userId: string;
    subscriptionId: string;
    amount: number; // keep numeric through to Prisma (Decimal/Float in schema)
    providerOrderId: string;
    providerPaymentId?: string;
    providerSignature?: string;
  }
) {
  const payment = await ctx.prisma.payment.create({
    data: {
      userId: input.userId,
      platformSubscriptionId: input.subscriptionId,
      planScope: PlanScope.PLATFORM,
      amount: input.amount, // Prisma expects Float/Decimal; number is OK
      currency: "INR",
      providerOrderId: input.providerOrderId,
      providerPaymentId: input.providerPaymentId,
      providerSignature: input.providerSignature,
      status: PaymentStatus.PENDING,
    },
  });

  return payment;
}

/**
 * Create manual platform payment (for super admin use)
 */
export async function createManualPlatformPayment(
  ctx: { prisma: PrismaClient },
  input: {
    userId: string;
    subscriptionId: string;
    amount: number;
    recordedByAdminId: string;
    paymentType?: "CASH" | "BANK_TRANSFER" | "CHEQUE" | "UPI" | "OTHER";
    notes?: string;
    paymentDate?: Date;
  }
) {
  const { prisma } = ctx;

  // Verify subscription exists
  const subscription = await prisma.platformSubscription.findUnique({
    where: { id: input.subscriptionId },
    include: { plan: true },
  });

  if (!subscription) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Subscription not found",
    });
  }

  // Generate receipt number
  const timestamp = Date.now();
  const receiptNumber = `PLAT-MAN-${timestamp}`;
  const providerOrderId = `manual_order_${timestamp}`;

  const payment = await prisma.payment.create({
    data: {
      userId: input.userId,
      platformSubscriptionId: input.subscriptionId,
      planScope: PlanScope.PLATFORM,
      amount: input.amount,
      finalAmount: input.amount,
      currency: "INR",
      providerOrderId,
      status: PaymentStatus.CAPTURED,
      paymentType: input.paymentType || "CASH",
      isManual: true,
      recordedByAdminId: input.recordedByAdminId,
      receiptNumber,
      notes: input.notes,
      createdAt: input.paymentDate || new Date(),
    },
  });

  logger.info("Manual platform payment created", {
    paymentId: payment.id,
    subscriptionId: input.subscriptionId,
    amount: input.amount,
    recordedBy: input.recordedByAdminId,
  });

  return payment;
}

export async function updatePaymentStatus(
  ctx: { prisma: PrismaClient },
  paymentId: string,
  status: PaymentStatus,
  providerPaymentId?: string,
  providerSignature?: string
) {
  const payment = await ctx.prisma.payment.update({
    where: { id: paymentId },
    data: {
      status,
      providerPaymentId,
      providerSignature,
    },
  });

  return payment;
}

export async function checkGymLimit(
  ctx: { prisma: PrismaClient },
  adminProfileId: string
): Promise<{
  canCreateGym: boolean;
  currentCount: number;
  limit: number;
  planName: string;
}> {
  const { prisma } = ctx;

  const subscription = await prisma.platformSubscription.findUnique({
    where: { adminProfileId },
    include: { plan: true },
  });

  if (!subscription || subscription.status !== SubscriptionStatus.ACTIVE) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message:
        "No active platform subscription found. Please subscribe to a plan to create gyms.",
    });
  }

  const currentGymCount = await prisma.gym.count({
    where: {
      creatorId: adminProfileId,
      deletedAt: null,
    },
  });

  const gymLimit = subscription.plan.gymLimit;
  const canCreateGym = gymLimit === -1 || currentGymCount < gymLimit;

  return {
    canCreateGym,
    currentCount: currentGymCount,
    limit: gymLimit,
    planName: subscription.plan.name,
  };
}

/**
 * Create Razorpay subscription for platform subscription
 */
export async function createRazorpaySubscription(
  ctx: { prisma: PrismaClient },
  subscriptionId: string
): Promise<{ razorpaySubscriptionId: string; shortUrl?: string }> {
  const { prisma } = ctx;

  const subscription = await prisma.platformSubscription.findUnique({
    where: { id: subscriptionId },
    include: { plan: true },
  });

  if (!subscription) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Subscription not found",
    });
  }

  try {
    // Ensure plan exists in Razorpay or create it
    let razorpayPlanId = subscription.plan.razorpayPlanId;

    if (!razorpayPlanId) {
      const razorpayPlan = await razorpayService.createPlan({
        id: subscription.plan.id,
        name: subscription.plan.name,
        description: subscription.plan.description || undefined,
        price: subscription.plan.price.toNumber(),
        duration: subscription.plan.duration,
        trialDuration: subscription.plan.trialDuration,
        gymLimit: subscription.plan.gymLimit,
      });

      razorpayPlanId = razorpayPlan.id;

      // Update plan with Razorpay plan ID
      await prisma.platformPlan.update({
        where: { id: subscription.plan.id },
        data: { razorpayPlanId },
      });
    }

    // Create Razorpay subscription
    const razorpaySubscription = await razorpayService.createSubscription({
      plan_id: razorpayPlanId,
      customer_notify: true,
      total_count: 12, // 12 months by default
      notes: {
        platform_subscription_id: subscriptionId,
        admin_profile_id: subscription.adminProfileId,
      },
    });

    // Update subscription with Razorpay subscription ID
    await prisma.platformSubscription.update({
      where: { id: subscriptionId },
      data: { razorpaySubscriptionId: razorpaySubscription.id },
    });

    logger.info("Razorpay subscription created", {
      subscriptionId,
      razorpaySubscriptionId: razorpaySubscription.id,
    });

    return {
      razorpaySubscriptionId: razorpaySubscription.id,
      shortUrl: razorpaySubscription.short_url,
    };
  } catch (error) {
    logger.error("Failed to create Razorpay subscription", { error, subscriptionId });
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: `Failed to create Razorpay subscription: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
  }
}

/**
 * Cancel platform subscription through Razorpay
 */
export async function cancelPlatformSubscription(
  ctx: { prisma: PrismaClient },
  subscriptionId: string,
  cancelAtCycleEnd: boolean = true
): Promise<PlatformSubscriptionWithPlan> {
  const { prisma } = ctx;

  const subscription = await prisma.platformSubscription.findUnique({
    where: { id: subscriptionId },
    include: { plan: true },
  });

  if (!subscription) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Subscription not found",
    });
  }

  try {
    // Cancel in Razorpay if subscription exists there
    if (subscription.razorpaySubscriptionId) {
      await razorpayService.cancelSubscription(
        subscription.razorpaySubscriptionId,
        cancelAtCycleEnd
      );
    }

    // Update subscription status
    const updatedSubscription = await prisma.platformSubscription.update({
      where: { id: subscriptionId },
      data: {
        status: cancelAtCycleEnd ? SubscriptionStatus.CANCELLED : SubscriptionStatus.EXPIRED,
      },
      include: { plan: true },
    });

    // If immediate cancellation, update gym status using gym status management service
    if (!cancelAtCycleEnd) {
      const gymStatusService = createGymStatusManagementService(prisma);
      await gymStatusService.handleSubscriptionStatusChange(
        subscriptionId,
        SubscriptionStatus.EXPIRED
      );
    }

    // Invalidate subscription cache after cancellation
    await invalidateSubscriptionCache(subscription.adminProfileId);

    logger.info("Platform subscription cancelled", {
      subscriptionId,
      razorpaySubscriptionId: subscription.razorpaySubscriptionId,
      cancelAtCycleEnd,
    });

    return {
      ...updatedSubscription,
      plan: {
        ...updatedSubscription.plan,
        price: updatedSubscription.plan.price.toNumber().toString(),
      },
    };
  } catch (error) {
    logger.error("Failed to cancel subscription", { error, subscriptionId });
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: `Failed to cancel subscription: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
  }
}

/**
 * Upgrade platform subscription to a new plan with proration
 */
export async function upgradePlatformSubscription(
  ctx: { prisma: PrismaClient },
  subscriptionId: string,
  newPlanId: string
): Promise<PlatformSubscriptionWithPlan> {
  const { prisma } = ctx;

  const subscription = await prisma.platformSubscription.findUnique({
    where: { id: subscriptionId },
    include: { plan: true },
  });

  if (!subscription) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Subscription not found",
    });
  }

  const newPlan = await prisma.platformPlan.findUnique({
    where: { id: newPlanId },
  });

  if (!newPlan) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "New plan not found",
    });
  }

  try {
    // Ensure new plan exists in Razorpay
    let razorpayPlanId = newPlan.razorpayPlanId;

    if (!razorpayPlanId) {
      const razorpayPlan = await razorpayService.createPlan({
        id: newPlan.id,
        name: newPlan.name,
        description: newPlan.description || undefined,
        price: newPlan.price.toNumber(),
        duration: newPlan.duration,
        trialDuration: newPlan.trialDuration,
        gymLimit: newPlan.gymLimit,
      });

      razorpayPlanId = razorpayPlan.id;

      await prisma.platformPlan.update({
        where: { id: newPlan.id },
        data: { razorpayPlanId },
      });
    }

    // Update subscription in Razorpay if it exists
    if (subscription.razorpaySubscriptionId) {
      await razorpayService.updateSubscription(subscription.razorpaySubscriptionId, {
        plan_id: razorpayPlanId,
        schedule_change_at: 'now', // Immediate upgrade with proration
      });
    }

    // Update subscription in database
    const updatedSubscription = await prisma.platformSubscription.update({
      where: { id: subscriptionId },
      data: {
        planId: newPlanId,
      },
      include: { plan: true },
    });

    // Invalidate subscription cache after upgrade
    await invalidateSubscriptionCache(subscription.adminProfileId);

    logger.info("Platform subscription upgraded", {
      subscriptionId,
      oldPlanId: subscription.planId,
      newPlanId,
      razorpaySubscriptionId: subscription.razorpaySubscriptionId,
    });

    return {
      ...updatedSubscription,
      plan: {
        ...updatedSubscription.plan,
        price: updatedSubscription.plan.price.toNumber().toString(),
      },
    };
  } catch (error) {
    logger.error("Failed to upgrade subscription", { error, subscriptionId, newPlanId });
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: `Failed to upgrade subscription: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
  }
}

/**
 * Downgrade platform subscription to a new plan (applied at next billing cycle)
 */
export async function downgradePlatformSubscription(
  ctx: { prisma: PrismaClient },
  subscriptionId: string,
  newPlanId: string
): Promise<PlatformSubscriptionWithPlan> {
  const { prisma } = ctx;

  const subscription = await prisma.platformSubscription.findUnique({
    where: { id: subscriptionId },
    include: { plan: true },
  });

  if (!subscription) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Subscription not found",
    });
  }

  const newPlan = await prisma.platformPlan.findUnique({
    where: { id: newPlanId },
  });

  if (!newPlan) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "New plan not found",
    });
  }

  // Check if downgrade is valid (new plan should have lower price)
  if (newPlan.price.gte(subscription.plan.price)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Downgrade requires selecting a plan with lower price",
    });
  }

  try {
    // Ensure new plan exists in Razorpay
    let razorpayPlanId = newPlan.razorpayPlanId;

    if (!razorpayPlanId) {
      const razorpayPlan = await razorpayService.createPlan({
        id: newPlan.id,
        name: newPlan.name,
        description: newPlan.description || undefined,
        price: newPlan.price.toNumber(),
        duration: newPlan.duration,
        trialDuration: newPlan.trialDuration,
        gymLimit: newPlan.gymLimit,
      });

      razorpayPlanId = razorpayPlan.id;

      await prisma.platformPlan.update({
        where: { id: newPlan.id },
        data: { razorpayPlanId },
      });
    }

    // Schedule downgrade in Razorpay for next billing cycle
    if (subscription.razorpaySubscriptionId) {
      await razorpayService.updateSubscription(subscription.razorpaySubscriptionId, {
        plan_id: razorpayPlanId,
        schedule_change_at: 'cycle_end', // Apply at next billing cycle
      });
    }

    // Note: We don't update the plan in database immediately for downgrades
    // The plan change will be applied when the next billing cycle starts
    // This could be handled by webhook events or a scheduled job

    logger.info("Platform subscription downgrade scheduled", {
      subscriptionId,
      currentPlanId: subscription.planId,
      newPlanId,
      razorpaySubscriptionId: subscription.razorpaySubscriptionId,
    });

    return {
      ...subscription,
      plan: {
        ...subscription.plan,
        price: subscription.plan.price.toNumber().toString(),
      },
    };
  } catch (error) {
    logger.error("Failed to downgrade subscription", { error, subscriptionId, newPlanId });
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: `Failed to downgrade subscription: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
  }
}

/**
 * Create Razorpay order for subscription payment
 */
export async function createSubscriptionPaymentOrder(
  ctx: { prisma: PrismaClient },
  subscriptionId: string
): Promise<{ orderId: string; amount: number; currency: string }> {
  const { prisma } = ctx;

  // Check if Razorpay service is healthy before proceeding
  const healthStatus = razorpayService.getHealthStatus();
  if (!healthStatus.initialized || !healthStatus.healthy) {
    logger.error("Razorpay service is not healthy", { healthStatus });
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Payment service is currently unavailable",
    });
  }

  const subscription = await prisma.platformSubscription.findUnique({
    where: { id: subscriptionId },
    include: { plan: true },
  });

  if (!subscription) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Subscription not found",
    });
  }

  try {
    const amount = razorpayService.rupeesToPaise(subscription.plan.price.toNumber());

    logger.info("Creating Razorpay order for subscription", {
      subscriptionId,
      planPrice: subscription.plan.price.toNumber(),
      amount,
      planId: subscription.planId,
    });

    const orderData = {
      amount,
      currency: "INR",
      receipt: razorpayService.generateReceiptId("sub"),
      notes: {
        subscription_id: subscriptionId,
        plan_id: subscription.planId,
        admin_profile_id: subscription.adminProfileId,
      },
    };

    logger.info("Razorpay order data prepared", { orderData });

    const order = await razorpayService.createOrder(orderData);

    logger.info("Razorpay order created for subscription", {
      subscriptionId,
      orderId: order.id,
      amount,
    });

    return {
      orderId: order.id,
      amount,
      currency: "INR",
    };
  } catch (error) {
    logger.error("Failed to create payment order", { error, subscriptionId });

    // Handle Razorpay-specific error structure
    let errorMessage = "Unknown error";
    if (error && typeof error === 'object') {
      if ('error' in error && error.error && typeof error.error === 'object') {
        // Razorpay error structure: { error: { code, description, ... } }
        const razorpayError = error.error as any;
        errorMessage = razorpayError.description || razorpayError.message || razorpayError.code || "Razorpay API error";
      } else if ('message' in error && typeof error.message === 'string') {
        // Standard Error object
        errorMessage = error.message;
      } else {
        // Try to stringify the error object
        try {
          errorMessage = JSON.stringify(error);
        } catch {
          errorMessage = String(error);
        }
      }
    } else if (typeof error === 'string') {
      errorMessage = error;
    }

    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: `Failed to create payment order: ${errorMessage}`,
    });
  }
}

/**
 * Verify payment and activate subscription
 */
export async function verifySubscriptionPayment(
  ctx: { prisma: PrismaClient },
  input: {
    subscriptionId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }
): Promise<{ verified: boolean; subscription?: PlatformSubscriptionWithPlan }> {
  const { prisma } = ctx;

  try {
    // Verify payment signature
    const isValid = await razorpayService.verifyPayment({
      razorpay_order_id: input.razorpay_order_id,
      razorpay_payment_id: input.razorpay_payment_id,
      razorpay_signature: input.razorpay_signature,
    });

    if (!isValid) {
      logger.warn("Invalid payment signature", { input });
      return { verified: false };
    }

    // Get payment details from Razorpay
    const paymentResult = await razorpayService.getPayment(input.razorpay_payment_id);

    if (!paymentResult.success || !paymentResult.payment) {
      logger.warn("Failed to retrieve payment details from Razorpay", {
        paymentId: input.razorpay_payment_id,
        subscriptionId: input.subscriptionId
      });
      return { verified: false };
    }

    const payment = paymentResult.payment;

    // Check if payment was actually successful (captured)
    if (payment.status !== 'captured') {
      logger.warn("Payment not captured, cannot activate subscription", {
        paymentId: input.razorpay_payment_id,
        paymentStatus: payment.status,
        subscriptionId: input.subscriptionId
      });
      return { verified: false };
    }

    // Get subscription details for invoice generation
    const subscription = await prisma.platformSubscription.findUnique({
      where: { id: input.subscriptionId },
      include: {
        adminProfile: {
          include: {
            user: true,
          },
        },
        plan: true,
      },
    });

    if (!subscription) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Subscription not found",
      });
    }

    // Create payment record
    const paymentRecord = await createPlatformPayment(ctx, {
      userId: subscription.adminProfile.userId,
      subscriptionId: input.subscriptionId,
      amount: razorpayService.paiseToRupees(payment.amount),
      providerOrderId: input.razorpay_order_id,
      providerPaymentId: input.razorpay_payment_id,
      providerSignature: input.razorpay_signature,
    });

    // Update payment status to captured
    await updatePaymentStatus(
      ctx,
      paymentRecord.id,
      PaymentStatus.CAPTURED,
      input.razorpay_payment_id,
      input.razorpay_signature
    );

    // Create Razorpay subscription for recurring billing
    let razorpaySubscriptionId: string | undefined;
    try {
      const razorpaySubscriptionResult = await createRazorpaySubscription(ctx, input.subscriptionId);
      razorpaySubscriptionId = razorpaySubscriptionResult.razorpaySubscriptionId;

      logger.info("Razorpay subscription created after payment verification", {
        subscriptionId: input.subscriptionId,
        razorpaySubscriptionId,
      });
    } catch (error) {
      logger.warn("Failed to create Razorpay subscription, continuing with local activation", {
        error,
        subscriptionId: input.subscriptionId,
      });
      // Continue without Razorpay subscription - local subscription will still be activated
    }

    // Activate subscription (this will also invalidate cache)
    const activatedSubscription = await activatePlatformSubscription(
      ctx,
      input.subscriptionId,
      razorpaySubscriptionId
    );

    // Generate invoice and send notification
    try {
      const invoiceService = createInvoiceNotificationService(prisma);
      const billingPeriodStart = new Date();
      const billingPeriodEnd = new Date(billingPeriodStart);
      billingPeriodEnd.setDate(billingPeriodEnd.getDate() + subscription.plan.duration);

      await invoiceService.processSuccessfulPayment({
        paymentId: paymentRecord.id,
        userId: subscription.adminProfile.userId,
        planScope: PlanScope.PLATFORM,
        platformSubscriptionId: input.subscriptionId,
        billingPeriodStart,
        billingPeriodEnd,
        isRenewal: false,
        nextBillingDate: activatedSubscription.nextBillingAt || undefined,
      });

      logger.info("Invoice generated for subscription activation", {
        subscriptionId: input.subscriptionId,
        paymentId: paymentRecord.id,
      });
    } catch (invoiceError) {
      logger.error("Failed to generate invoice for subscription", {
        error: invoiceError,
        subscriptionId: input.subscriptionId,
        paymentId: paymentRecord.id,
      });
      // Don't fail the payment verification if invoice generation fails
    }

    logger.info("Subscription payment verified and activated", {
      subscriptionId: input.subscriptionId,
      paymentId: input.razorpay_payment_id,
    });

    return {
      verified: true,
      subscription: activatedSubscription,
    };
  } catch (error) {
    logger.error("Failed to verify subscription payment", { error, input });
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: `Failed to verify payment: ${error instanceof Error ? error.message : "Unknown error"}`,
    });
  }
}
