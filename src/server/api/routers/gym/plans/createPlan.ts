// src/server/routers/createPlanRouter.ts
import { protectedProcedure, router } from "@/server/trpc";
import { GymPlanInput } from "../gymSchema";
import { createGymPlan, updateGymPlan } from "@/server/services/gymServices";
import { ApiResponse } from "@/types/types";
import z from "zod";

export const createPlanRouter = router({
  createPlan: protectedProcedure
    .input(GymPlanInput)
    .mutation(async ({ ctx, input }) => {
      const plan = await createGymPlan(
        { prisma: ctx.prisma, user: { id: ctx.user!.id } },
        input
      );
      return {
        success: true,
        data: plan,
        message: "Plan created successfully",
      } as ApiResponse<typeof plan>;
    }),

  updatePlan: protectedProcedure
    .input(GymPlanInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }
      const updatedPlan = await updateGymPlan(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input
      );
      return {
        success: true,
        data: updatedPlan,
        message: "Plan updated successfully",
      } as ApiResponse<typeof updatedPlan>;
    }),

  deletePlan: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }
      const deletedPlan = await ctx.prisma.gymPlan.delete({
        where: { id: input.id },
      });
      return {
        success: true,
        data: deletedPlan,
        message: "Plan deleted successfully",
      } as ApiResponse<typeof deletedPlan>;
    }),
});
