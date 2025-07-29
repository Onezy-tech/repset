import { protectedProcedure, router } from "@/server/trpc";
import { GymPlanInput } from "./gymSchema";
import { createGymPlan } from "@/server/services/gymServices";
import { ApiResponse } from "@/types/types";

export const createPlanRouter = router({
  createPlan: protectedProcedure
    .input(GymPlanInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }
      const plan = await createGymPlan(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input
      );
      return {
        success: true,
        data: plan,
        message: "Plan created successfully",
      } as ApiResponse<typeof plan>;
    }),
});
