import { autoSeedPlatformPlans } from "@/lib/seed/platformPlans";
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

  // Endpoint to ensure platform plans exist (called from pending page)
  ensurePlansExist: publicProcedure.query(async () => {
    try {
      await autoSeedPlatformPlans();
      return {
        success: true,
        message: "Platform plans are ready",
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : "Failed to ensure plans exist",
      };
    }
  }),

});