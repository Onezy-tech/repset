import { GymPlanInput } from "@/server/api/routers/gym/gymSchema";
import { TRPCError } from "@trpc/server";
import z from "zod";

export async function deleteGymPlan(
  ctx: { prisma: any; user: { id: string } },
  id: string
) {
  const { prisma, user } = ctx;
  if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

  // 1) ensure the plan exists
  const plan = await prisma.gymPlan.findUnique({
    where: { id },
    include: { gym: true },
  });
  if (!plan) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Plan not found" });
  }

  // 2) (Optional) enforce that the user is an admin of this gym
  const role = await prisma.userRole.findUnique({
    where: { userId_gymId: { userId: user.id, gymId: plan.gymId } },
  });
  if (role?.role !== "ADMIN") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Not an admin" });
  }

  // 3) delete the plan
  return prisma.gymPlan.delete({ where: { id } });
}
