import {
  PaymentStatus,
  PlanScope,
  PrismaClient,
  SubscriptionStatus,
} from "@prisma/client";
import { TRPCError } from "@trpc/server";

export interface CreatePlatformSubscriptionInput {
  planId: string;
  adminProfileId: string;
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
  const subscription = await ctx.prisma.platformSubscription.findUnique({
    where: { adminProfileId },
    include: { plan: true },
  });

  if (!subscription) return null;

  return {
    ...subscription,
    plan: {
      ...subscription.plan,
      price: subscription.plan.price.toNumber().toString(),
    },
  };
}

export async function activatePlatformSubscription(
  ctx: { prisma: PrismaClient },
  subscriptionId: string,
  providerSubscriptionId?: string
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
      creatorId: subscriptionWithAdmin.adminProfileId, // assuming Gym.creatorId references AdminProfile.id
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

  const subscription = await prisma.platformSubscription.update({
    where: { id: subscriptionId },
    data: {
      status: SubscriptionStatus.ACTIVE,
      providerSubscriptionId,
    },
    include: { plan: true },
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
