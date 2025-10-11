// src/server/routers/createPlanRouter.ts
import { featureGuards, protectedProcedure, router } from "../../../trpc";
import { GymPlanInput } from "../gymSchema";
import { ApiResponse } from "@/types/types";
import { PermissionLevel } from "@prisma/client";
import z from "zod";
import { createGymPlan, updateGymPlan } from "@/server/services/gym/plan";

export const createPlanRouter = router({
  createPlan: protectedProcedure
    .use(featureGuards.custom('CORE_PLAN_MANAGEMENT', { minimumLevel: PermissionLevel.FULL }))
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
    .use(featureGuards.custom('CORE_PLAN_MANAGEMENT', { minimumLevel: PermissionLevel.FULL }))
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
    .use(featureGuards.custom('CORE_PLAN_MANAGEMENT', { minimumLevel: PermissionLevel.FULL }))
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
