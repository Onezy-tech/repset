import { PrismaClient, SubscriptionStatus } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { GymSubscriptionWithDetails } from "../../../types/subscription";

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
    benefits: string[];
  };
  gym: {
    name: string;
    slug: string;
  };
}

/**
 * Subscription Service Class
 * Handles subscription-related business logic and database operations
 */
export class SubscriptionService {
  constructor(private prisma: PrismaClient) { }

  /**
   * Get current subscription for a member in a specific gym
   * Includes plan and gym relations as specified in requirements 1.1, 4.1, 4.2
   */
  async getCurrentSubscription(
    memberProfileId: string,
    gymId: string
  ): Promise<GymSubscriptionWithDetails | null> {
    try {
      const subscription = await this.prisma.gymSubscription.findFirst({
        where: {
          memberProfileId: memberProfileId,
          plan: {
            gymId: gymId,
          },
          status: {
            in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.INACTIVE, SubscriptionStatus.PAUSED],
          },
        },
        include: {
          plan: {
            select: {
              id: true,
              name: true,
              price: true,
              durationDays: true,
              benefits: true,
              gym: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  amenitiesJson: true,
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

      // Transform the Prisma result to match our interface
      return {
        id: subscription.id,
        status: subscription.status,
        startDate: subscription.startDate,
        currentPeriodEnd: subscription.currentPeriodEnd,
        nextBillingAt: subscription.nextBillingAt,
        pausedAt: subscription.pausedAt,
        pauseReason: subscription.pauseReason,
        pauseEndDate: subscription.pauseEndDate,
        plan: {
          id: subscription.plan.id,
          name: subscription.plan.name,
          price: subscription.plan.price,
          durationDays: subscription.plan.durationDays,
          benefits: subscription.plan.benefits,
        },
        gym: {
          id: subscription.plan.gym.id,
          name: subscription.plan.gym.name,
          slug: subscription.plan.gym.slug,
          amenitiesJson: subscription.plan.gym.amenitiesJson,
        },
      };
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching current subscription:", error);
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to fetch subscription data",
      });
    }
  }

  /**
   * Calculate days remaining in current subscription period
   * Requirement 4.1: Calculate and show days remaining in the current period
   */
  calculateDaysRemaining(subscription: GymSubscriptionWithDetails): number {
    if (!subscription.currentPeriodEnd) {
      return 0;
    }

    const now = new Date();
    const endDate = new Date(subscription.currentPeriodEnd);

    // Calculate the difference in milliseconds
    const timeDifference = endDate.getTime() - now.getTime();

    // Convert to days and round down
    const daysRemaining = Math.floor(timeDifference / (1000 * 60 * 60 * 24));

    // Return 0 if subscription has expired
    return Math.max(0, daysRemaining);
  }

  /**
   * Calculate subscription progress as a percentage
   * Requirement 4.2: Display a visual progress bar showing subscription timeline
   */
  calculateProgress(subscription: GymSubscriptionWithDetails): number {
    if (!subscription.currentPeriodEnd) {
      return 0;
    }

    const startDate = new Date(subscription.startDate);
    const endDate = new Date(subscription.currentPeriodEnd);
    const now = new Date();

    // Calculate total duration and elapsed time
    const totalDuration = endDate.getTime() - startDate.getTime();
    const elapsedTime = now.getTime() - startDate.getTime();

    // Calculate progress percentage
    const progress = (elapsedTime / totalDuration) * 100;

    // Ensure progress is between 0 and 100
    return Math.min(100, Math.max(0, progress));
  }

  /**
   * Check if subscription is near expiry (within 7 days)
   * Requirement 4.3: Highlight urgency when subscription is near expiry
   */
  isNearExpiry(subscription: GymSubscriptionWithDetails): boolean {
    const daysRemaining = this.calculateDaysRemaining(subscription);
    return daysRemaining > 0 && daysRemaining <= 7;
  }

  /**
   * Check if subscription has expired
   * Requirement 4.4: Clearly indicate expired status
   */
  isExpired(subscription: GymSubscriptionWithDetails): boolean {
    const daysRemaining = this.calculateDaysRemaining(subscription);
    return daysRemaining === 0;
  }

  /**
   * Cancel subscription for a member
   * Requirement 5.5: Initiate cancellation flow with appropriate confirmations
   */
  async cancelSubscription(
    memberProfileId: string,
    gymId: string,
    reason: string,
    feedback?: string
  ): Promise<GymSubscriptionWithDetails> {
    try {
      // Find the current active subscription
      const currentSubscription = await this.prisma.gymSubscription.findFirst({
        where: {
          memberProfileId: memberProfileId,
          plan: {
            gymId: gymId,
          },
          status: {
            in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.INACTIVE],
          },
        },
        include: {
          plan: {
            select: {
              id: true,
              name: true,
              price: true,
              durationDays: true,
              benefits: true,
              gym: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  amenitiesJson: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      if (!currentSubscription) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "No active subscription found to cancel",
        });
      }

      // Update subscription status to CANCELLED
      const cancelledSubscription = await this.prisma.gymSubscription.update({
        where: {
          id: currentSubscription.id,
        },
        data: {
          status: SubscriptionStatus.CANCELLED,
        },
        include: {
          plan: {
            select: {
              id: true,
              name: true,
              price: true,
              durationDays: true,
              benefits: true,
              gym: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  amenitiesJson: true,
                },
              },
            },
          },
        },
      });

      // Transform the result to match our interface
      return {
        id: cancelledSubscription.id,
        status: cancelledSubscription.status,
        startDate: cancelledSubscription.startDate,
        currentPeriodEnd: cancelledSubscription.currentPeriodEnd,
        nextBillingAt: cancelledSubscription.nextBillingAt,
        plan: {
          id: cancelledSubscription.plan.id,
          name: cancelledSubscription.plan.name,
          price: cancelledSubscription.plan.price,
          durationDays: cancelledSubscription.plan.durationDays,
          benefits: cancelledSubscription.plan.benefits,
        },
        gym: {
          id: cancelledSubscription.plan.gym.id,
          name: cancelledSubscription.plan.gym.name,
          slug: cancelledSubscription.plan.gym.slug,
          amenitiesJson: cancelledSubscription.plan.gym.amenitiesJson,
        },
      };
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error cancelling subscription:", error);
      }

      // Re-throw TRPCError instances to preserve error codes
      if (error instanceof TRPCError) {
        throw error;
      }

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to cancel subscription",
      });
    }
  }

  /**
   * Get subscription history for a member in a specific gym
   * Additional utility method for comprehensive subscription management
   */
  async getSubscriptionHistory(
    memberProfileId: string,
    gymId: string,
    limit: number = 10
  ): Promise<GymSubscriptionWithDetails[]> {
    try {
      const subscriptions = await this.prisma.gymSubscription.findMany({
        where: {
          memberProfileId: memberProfileId,
          plan: {
            gymId: gymId,
          },
        },
        include: {
          plan: {
            select: {
              id: true,
              name: true,
              price: true,
              durationDays: true,
              benefits: true,
              gym: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  amenitiesJson: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: limit,
      });

      return subscriptions.map((subscription) => ({
        id: subscription.id,
        status: subscription.status,
        startDate: subscription.startDate,
        currentPeriodEnd: subscription.currentPeriodEnd,
        nextBillingAt: subscription.nextBillingAt,
        plan: {
          id: subscription.plan.id,
          name: subscription.plan.name,
          price: subscription.plan.price,
          durationDays: subscription.plan.durationDays,
          benefits: subscription.plan.benefits,
        },
        gym: {
          id: subscription.plan.gym.id,
          name: subscription.plan.gym.name,
          slug: subscription.plan.gym.slug,
          amenitiesJson: subscription.plan.gym.amenitiesJson,
        },
      }));
    } catch (error) {

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to fetch subscription history",
      });
    }
  }

  /**
   * Get all member subscriptions across all gyms
   */
  async getAllMemberSubscriptions(
    memberProfileId: string
  ): Promise<MemberSubscriptionWithPlan[]> {
    try {
      const subscriptions = await this.prisma.gymSubscription.findMany({
        where: {
          memberProfileId: memberProfileId,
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
          benefits: subscription.plan.benefits,
        },
        gym: {
          name: subscription.plan.gym.name,
          slug: subscription.plan.gym.slug,
        },
      }));
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching member subscriptions:", error);
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to fetch subscriptions",
      });
    }
  }

  /**
   * Get member's subscription for a specific gym (alternative method)
   */
  async getMemberSubscriptionByGym(
    memberProfileId: string,
    gymId: string
  ): Promise<MemberSubscriptionWithPlan | null> {
    try {
      const subscription = await this.prisma.gymSubscription.findFirst({
        where: {
          memberProfileId: memberProfileId,
          plan: {
            gymId: gymId,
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
        gymId: gymId,
        planId: subscription.planId,
        status: subscription.status,
        startDate: subscription.startDate,
        currentPeriodEnd: subscription.currentPeriodEnd,
        nextBillingAt: subscription.nextBillingAt,
        plan: {
          name: subscription.plan.name,
          price: subscription.plan.price,
          durationDays: subscription.plan.durationDays,
          benefits: subscription.plan.benefits,
        },
        gym: {
          name: subscription.plan.gym.name,
          slug: subscription.plan.gym.slug,
        },
      };
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching member subscription:", error);
      }
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to fetch subscription",
      });
    }
  }
}

/**
 * Standalone functions for member subscription operations
 */
export async function getMemberSubscription(
  ctx: { prisma: PrismaClient; user: { id: string } },
  input: GetMemberSubscriptionInput
): Promise<GymSubscriptionWithDetails | null> {
  const { prisma, user } = ctx;

  try {
    const memberProfile = await prisma.memberProfile.findUnique({
      where: { userId: user.id },
    });

    if (!memberProfile) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Member profile not found",
      });
    }

    const service = new SubscriptionService(prisma);
    return await service.getCurrentSubscription(memberProfile.id, input.gymId);
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching member subscription:", error);
    }
    if (error instanceof TRPCError) {
      throw error;
    }
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to fetch subscription",
    });
  }
}

export async function getAllMemberSubscriptions(
  ctx: { prisma: PrismaClient; user: { id: string } }
): Promise<GymSubscriptionWithDetails[]> {
  const { prisma, user } = ctx;

  try {
    const memberProfile = await prisma.memberProfile.findUnique({
      where: { userId: user.id },
    });

    if (!memberProfile) {
      return [];
    }

    // Get all subscriptions with proper GymSubscriptionWithDetails format
    const subscriptions = await prisma.gymSubscription.findMany({
      where: {
        memberProfileId: memberProfile.id,
      },
      include: {
        plan: {
          select: {
            id: true,
            name: true,
            price: true,
            durationDays: true,
            benefits: true,
            gym: {
              select: {
                id: true,
                name: true,
                slug: true,
                amenitiesJson: true,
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
      status: subscription.status,
      startDate: subscription.startDate,
      currentPeriodEnd: subscription.currentPeriodEnd,
      nextBillingAt: subscription.nextBillingAt,
      plan: {
        id: subscription.plan.id,
        name: subscription.plan.name,
        price: subscription.plan.price,
        durationDays: subscription.plan.durationDays,
        benefits: subscription.plan.benefits,
      },
      gym: {
        id: subscription.plan.gym.id,
        name: subscription.plan.gym.name,
        slug: subscription.plan.gym.slug,
        amenitiesJson: subscription.plan.gym.amenitiesJson,
      },
    }));
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {

    }
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to fetch subscriptions",
    });
  }
}

/**
 * Factory function to create a SubscriptionService instance
 * This allows for easy dependency injection and testing
 */
export function createSubscriptionService(prisma: PrismaClient): SubscriptionService {
  return new SubscriptionService(prisma);
}
