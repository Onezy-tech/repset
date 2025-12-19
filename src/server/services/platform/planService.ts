
import {  PlatformPlan, PrismaClient  } from "@/lib/prisma/generated/client";

// Type for platform plan with converted price field
type PlatformPlanWithNumberPrice = Omit<PlatformPlan, 'price'> & {
  price: number;
  subscriptions: { id: string }[];
  _count: { subscriptions: number };
};

export async function getPlatformPlans(ctx: { prisma: PrismaClient }): Promise<PlatformPlanWithNumberPrice[]> {
  const plans = await ctx.prisma.platformPlan.findMany({
    orderBy: { price: "asc" },
    include: {
      subscriptions: { select: { id: true } },
      _count: {
        select: { subscriptions: true },
      },
    },
  });

  // Convert Decimal price to number for frontend consumption
  return plans.map(plan => ({
    ...plan,
    price: plan.price.toNumber(),
  }));
}


