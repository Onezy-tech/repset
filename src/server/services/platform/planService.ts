


export async function getPlatformPlans(ctx: { prisma: any }) {
  const plans = await ctx.prisma.platformPlan.findMany({
    orderBy: { price: "asc" },

  });

  return plans;
}


