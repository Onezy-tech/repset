import {  PaymentStatus, SubscriptionStatus  } from "@/lib/prisma/generated/client";

export async function findGymPlans(ctx: { prisma: any }, gymId: string) {
  const plans = await ctx.prisma.gymPlan.findMany({
    where: { gymId },
    include: {
      subscriptions: {
        where: {
          status: SubscriptionStatus.ACTIVE,
        },
        include: {
          payments: {
            where: {
              status: PaymentStatus.CAPTURED,
            },
          },
        },
      },
      _count: {
        select: {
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
    const totalRevenue = plan.subscriptions.reduce(
      (sum: number, subscription: any) => {
        return (
          sum +
          subscription.payments.reduce((paymentSum: number, payment: any) => {
            return paymentSum + payment.amount;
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
