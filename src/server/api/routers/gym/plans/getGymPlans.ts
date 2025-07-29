import { findGymPlanById, findGymPlans } from "@/server/services/gymServices";
import { protectedProcedure, router } from "@/server/trpc";
import z from "zod";

export const getGymPlansRouter = router({
  getAll: protectedProcedure.input(z.string()).query(async ({ ctx, input }) => {
    const plans = await findGymPlans(ctx, input);
    return { plans };
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const plan = await findGymPlanById(ctx, input.id);
      if (!plan) {
        throw new Error("Plan not found");
      }
      return { plan };
    }),
});
