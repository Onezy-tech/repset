import { PrismaClient, SubscriptionStatus } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { GymSubscription } from "@/types/member/subscription";

export interface GetMemberSubscriptionInput {
  gymId: string;
}

export interface MemberSubscriptionWithPlan {
  id: string;
  gymId: string;
  planId: string;
  status: SubscriptionStatus;
  startDate: Date;
  currentPeriodEnd: Date | null;
  nextBillingAt: Date | null;
  plan: {
    name: string;
    price: number;
    durationDays: number;
    features: string[];
  };
  gym: {
    name: string;
    slug: string;
  };
}

/**
 * Get member's active subscription for a specific gym
 */
export async function getMemberSubscription(
  ctx: { prisma: PrismaClient; user: { id: string } },
  input: GetMemberSubscriptionInput
): Promise<MemberSubscriptionWithPlan | null> {
  const { prisma, user } = ctx;

  try {
    // First, get the member profile
    const memberProfile = await prisma.memberProfile.findUnique({
      where: { userId: user.id },
    });

    if (!memberProfile) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Member profile not found",
      });
    }

    // Get the subscription for this gym
    const subscription = await prisma.gymSubscription.findFirst({
      where: {
        memberProfileId: memberProfile.id,
        plan: {
          gymId: input.gymId,
        },
        status: {
          in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.INACTIVE],
        },
      },
      include: {
        plan: {
          include: {
            gym: {
              select: {
                name: true,
                slug: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (!subscription) {
      return null;
    }

    return {
      id: subscription.id,
      gymId: input.gymId,
      planId: subscription.planId,
      status: subscription.status,
      startDate: subscription.startDate,
      currentPeriodEnd: subscription.currentPeriodEnd,
      nextBillingAt: subscription.nextBillingAt,
      plan: {
        name: subscription.plan.name,
        price: subscription.plan.price,
        durationDays: subscription.plan.durationDays,
        features: subscription.plan.benefits, // Map benefits to features
      },
      gym: {
        name: subscription.plan.gym.name,
        slug: subscription.plan.gym.slug,
      },
    };
  } catch (error) {
    console.error("Error fetching member subscription:", error);
    if (error instanceof TRPCError) {
      throw error;
    }
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to fetch subscription",
    });
  }
}

/**
 * Get all member subscriptions across all gyms
 */
export async function getAllMemberSubscriptions(
  ctx: { prisma: PrismaClient; user: { id: string } }
): Promise<MemberSubscriptionWithPlan[]> {
  const { prisma, user } = ctx;

  try {
    // First, get the member profile
    const memberProfile = await prisma.memberProfile.findUnique({
      where: { userId: user.id },
    });

    if (!memberProfile) {
      return [];
    }

    // Get all subscriptions for this member
    const subscriptions = await prisma.gymSubscription.findMany({
      where: {
        memberProfileId: memberProfile.id,
      },
      include: {
        plan: {
          include: {
            gym: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return subscriptions.map((subscription) => ({
      id: subscription.id,
      gymId: subscription.plan.gym.id,
      planId: subscription.planId,
      status: subscription.status,
      startDate: subscription.startDate,
      currentPeriodEnd: subscription.currentPeriodEnd,
      nextBillingAt: subscription.nextBillingAt,
      plan: {
        name: subscription.plan.name,
        price: subscription.plan.price,
        durationDays: subscription.plan.durationDays,
        features: subscription.plan.benefits,
      },
      gym: {
        name: subscription.plan.gym.name,
        slug: subscription.plan.gym.slug,
      },
    }));
  } catch (error) {
    console.error("Error fetching member subscriptions:", error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to fetch subscriptions",
    });
  }
}