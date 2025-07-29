import { findGymPlans } from "@/server/services/gymServices";
import { protectedProcedure, router } from "@/server/trpc";
import z from "zod";

export const getGymPlansRouter = router({
  getAll: protectedProcedure.input(z.string()).query(async ({ ctx, input }) => {
    const plans = await findGymPlans(ctx, input);
    return { plans };
  }),
});
