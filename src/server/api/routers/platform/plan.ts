import { createTRPCRouter, publicProcedure } from "../../trpc";
import { getPlatformPlans, getPlatformPlanById } from "@/server/services/platform/planService";
import { z } from "zod";
import { ApiResponse } from "@/types/types";

export const planRouter = createTRPCRouter({
  getAll: publicProcedure.query(async ({ ctx }) => {
    const plans = await getPlatformPlans(ctx);
    return {
      success: true,
      data: plans,
    } as ApiResponse<typeof plans>;
  }),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const plan = await getPlatformPlanById(ctx, input.id);
      return {
        success: true,
        data: plan,
      } as ApiResponse<typeof plan>;
    }),
});