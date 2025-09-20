import { getPlatformPlans } from "@/server/services/platform/planService";
import { ApiResponse } from "@/types/types";
import { publicProcedure, router } from "../../trpc";

export const planRouter = router({
  getAll: publicProcedure.query(async ({ ctx }) => {
    const plans = await getPlatformPlans(ctx);
    return {
      success: true,
      data: plans,
    } as ApiResponse<typeof plans>;
  }),

});