import { router, publicProcedure } from "../../trpc";
import { getPlatformPlans } from "@/server/services/platform/planService";
import { z } from "zod";
import { ApiResponse } from "@/types/types";

export const planRouter = router({
  getAll: publicProcedure.query(async ({ ctx }) => {
    const plans = await getPlatformPlans(ctx);
    return {
      success: true,
      data: plans,
    } as ApiResponse<typeof plans>;
  }),

});