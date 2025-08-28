import { GymPlanInput } from "@/server/api/routers/gym/gymSchema";
import { TRPCError } from "@trpc/server";
import z from "zod";

export async function createGymPlan(
  ctx: { prisma: any; user: { id: string } },
  input: z.infer<typeof GymPlanInput>
) {
  const { prisma, user } = ctx;
  if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

  // 1) ensure the gym exists and isn’t soft-deleted
  const gym = await prisma.gym.findFirst({
    where: { id: input.gymId, deletedAt: null },
  });
  if (!gym) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Gym not found" });
  }

  // 2) (Optional) enforce that the user is an admin of this gym
  const role = await prisma.userRole.findUnique({
    where: { userId_gymId: { userId: user.id, gymId: gym.id } },
  });
  if (role?.role !== "ADMIN") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Not an admin" });
  }

  // 3) create the plan
  const plan = await prisma.gymPlan.create({
    data: {
      gymId: gym.id,
      name: input.name,
      description: input.description,
      benefits: input.benefits || [],
      price: input.price,
      durationDays: input.durationDays,
    },
  });

  return plan;
}
