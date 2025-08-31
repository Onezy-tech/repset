import { TRPCError } from "@trpc/server";
import {
  PrismaClient,
  SubscriptionStatus,
  PaymentStatus,
  PlanScope,
} from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";

export interface CreatePlatformSubscriptionInput {
  planId: string;
  adminProfileId: string;
}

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
    price: number;
    duration: number;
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

  // Check if admin already has an active subscription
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

  // Get the plan details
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
  const currentPeriodEnd = new Date(
    startDate.getTime() + plan.duration * 24 * 60 * 60 * 1000
  );

  const subscription = await prisma.platformSubscription.create({
    data: {
      planId: input.planId,
      adminProfileId: input.adminProfileId,
      startDate,
      currentPeriodEnd,
      nextBillingAt: currentPeriodEnd,
      status: SubscriptionStatus.INACTIVE, // Will be activated after payment
    },
    include: {
      plan: true,
    },
  });

  return {
    ...subscription,
    plan: {
      ...subscription.plan,
      price: subscription.plan.price.toNumber(),
    },
  };
}

export async function getPlatformSubscriptionByAdminId(
  ctx: { prisma: PrismaClient },
  adminProfileId: string
): Promise<PlatformSubscriptionWithPlan | null> {
  const subscription = await ctx.prisma.platformSubscription.findUnique({
    where: { adminProfileId },
    include: {
      plan: true,
    },
  });

  if (!subscription) {
    return null;
  }

  return {
    ...subscription,
    plan: {
      ...subscription.plan,
      price: subscription.plan.price.toNumber(),
    },
  };
}

export async function activatePlatformSubscription(
  ctx: { prisma: PrismaClient },
  subscriptionId: string,
  providerSubscriptionId?: string
): Promise<PlatformSubscriptionWithPlan> {
  const { prisma } = ctx;

  // Get subscription with admin profile info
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

  // Check gym limits for the new plan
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
      message: `You have ${currentGymCount} gym${
        currentGymCount === 1 ? "" : "s"
      } but your ${
        subscriptionWithAdmin.plan.name
      } plan only allows ${gymLimit}. Please upgrade to a higher plan or delete some gyms.`,
    });
  }

  const subscription = await prisma.platformSubscription.update({
    where: { id: subscriptionId },
    data: {
      status: SubscriptionStatus.ACTIVE,
      providerSubscriptionId,
    },
    include: {
      plan: true,
    },
  });

  return {
    ...subscription,
    plan: {
      ...subscription.plan,
      price: subscription.plan.price.toNumber(),
    },
  };
}

export async function createPlatformPayment(
  ctx: { prisma: PrismaClient },
  input: {
    userId: string;
    subscriptionId: string;
    amount: number;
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
      amount: input.amount,
      currency: "INR",
      providerOrderId: input.providerOrderId,
      providerPaymentId: input.providerPaymentId,
      providerSignature: input.providerSignature,
      status: PaymentStatus.PENDING,
    },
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

  // Get admin's current subscription
  const subscription = await prisma.platformSubscription.findUnique({
    where: { adminProfileId },
    include: {
      plan: true,
    },
  });

  if (!subscription || subscription.status !== SubscriptionStatus.ACTIVE) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message:
        "No active platform subscription found. Please subscribe to a plan to create gyms.",
    });
  }

  // Count current gyms created by this admin
  const currentGymCount = await prisma.gym.count({
    where: {
      creatorId: adminProfileId,
      deletedAt: null, // Only count non-deleted gyms
    },
  });

  const gymLimit = subscription.plan.gymLimit;
  const canCreateGym = gymLimit === -1 || currentGymCount < gymLimit; // -1 means unlimited

  return {
    canCreateGym,
    currentCount: currentGymCount,
    limit: gymLimit,
    planName: subscription.plan.name,
  };
}
