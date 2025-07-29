import { TRPCError } from "@trpc/server";

export async function findGymPlanById(ctx: { prisma: any }, id: string) {
  const plan = await ctx.prisma.gymPlan.findUnique({
    where: { id },
    include: { gym: true },
  });
  if (!plan) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Plan not found" });
  }
  return plan;
}
