import { PaymentStatus, SubscriptionStatus } from "@/lib/prisma/generated/client";

export async function findGymPlans(ctx: { prisma: any }, gymId: string) {
  const plans = await ctx.prisma.gymPlan.findMany({
    where: { gymId },
    include: {
      // Include ALL subscriptions for total revenue calculation
      subscriptions: {
        include: {
          payments: {
            where: {
              status: PaymentStatus.CAPTURED,
              gymSubscriptionId: { not: null }, // Only payments with valid subscription
            },
          },
        },
      },
      _count: {
        select: {
          // Count only ACTIVE subscriptions for active count
          subscriptions: {
            where: {
              status: SubscriptionStatus.ACTIVE,
            },
          },
        },
      },
    },
    orderBy: { price: "asc" },
  });

  // Calculate additional metrics for each plan
  const plansWithMetrics = plans.map((plan: any) => {
    const activeSubscriptions = plan._count.subscriptions;

    // Calculate total revenue from ALL subscriptions (not just active ones)
    // This gives true all-time revenue for the plan
    const totalRevenue = plan.subscriptions.reduce(
      (sum: number, subscription: any) => {
        return (
          sum +
          subscription.payments.reduce((paymentSum: number, payment: any) => {
            // Use finalAmount if available (includes discounts), otherwise use amount
            return paymentSum + (payment.finalAmount || payment.amount);
          }, 0)
        );
      },
      0
    );

    // Determine if plan is popular (most subscriptions)
    const isPopular =
      plans.length > 0 &&
      activeSubscriptions ===
      Math.max(...plans.map((p: any) => p._count.subscriptions));

    return {
      id: plan.id,
      name: plan.name,
      price: plan.price,
      durationDays: plan.durationDays,
      description: plan.description,
      benefits: plan.benefits,
      activeSubscriptions,
      totalRevenue,
      createdAt: plan.createdAt.toISOString(),
      isPopular,
    };
  });

  return plansWithMetrics;
}
