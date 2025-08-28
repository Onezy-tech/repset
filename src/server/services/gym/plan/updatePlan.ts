import { GymPlanInput } from "@/server/api/routers/gym/gymSchema";
import { TRPCError } from "@trpc/server";
import z from "zod";

export async function updateGymPlan(
  ctx: { prisma: any; user: { id: string } },
  input: z.infer<typeof GymPlanInput>
) {
  const { prisma, user } = ctx;
  if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

  // 1) ensure the plan exists
  const plan = await prisma.gymPlan.findUnique({
    where: { id: input.id },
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

  // 3) update the plan
  return prisma.gymPlan.update({
    where: { id: input.id },
    data: {
      name: input.name,
      description: input.description,
      benefits: input.benefits || [],
      price: input.price,
      durationDays: input.durationDays,
    },
  });
}
