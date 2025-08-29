import { findGymPlanById, findGymPlans } from "@/server/services/gym/plan";
import { protectedProcedure, createTRPCRouter } from "../../../trpc";
import z from "zod";

export const getGymPlansRouter = createTRPCRouter({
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
