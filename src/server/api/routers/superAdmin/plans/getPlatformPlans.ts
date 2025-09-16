import { findPlatformPlans } from "../../../../services/superAdmin/plans";
import { publicProcedure, router } from "../../../trpc";

export const getPlatformPlansRouter = router({
    getAllPlatformPlans: publicProcedure.query(async ({ ctx }) => {
        const plans = await findPlatformPlans(ctx);
        return { plans };
    }),
});