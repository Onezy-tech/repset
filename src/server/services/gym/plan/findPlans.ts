export async function findGymPlans(ctx: { prisma: any }, gymId: string) {
  const plans = await ctx.prisma.gymPlan.findMany({
    where: { gymId },
    orderBy: { price: "asc" },
  });
  return plans;
}
