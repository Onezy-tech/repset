import { TRPCError } from "@trpc/server";
import { PrismaClient } from "@prisma/client";

export interface PlatformPlanWithFeatures {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration: number;
  gymLimit: number;
  features: Array<{
    id: string;
    name: string;
    description: string | null;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export async function getPlatformPlans(ctx: {
  prisma: PrismaClient;
}): Promise<PlatformPlanWithFeatures[]> {
  const plans = await ctx.prisma.platformPlan.findMany({
    include: {
      features: true,
    },
    orderBy: {
      price: "asc",
    },
  });

  return plans.map((plan) => ({
    ...plan,
    price: plan.price.toNumber(),
  }));
}

export async function getPlatformPlanById(
  ctx: { prisma: PrismaClient },
  planId: string
): Promise<PlatformPlanWithFeatures> {
  const plan = await ctx.prisma.platformPlan.findUnique({
    where: { id: planId },
    include: {
      features: true,
    },
  });

  if (!plan) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Platform plan not found",
    });
  }

  return {
    ...plan,
    price: plan.price.toNumber(),
  };
}
