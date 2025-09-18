import { findPlatformPlans } from "../../../../services/superAdmin/plans";
import { router, superAdminProcedure } from "../../../trpc";

export const getPlatformPlansRouter = router({
    getAllPlatformPlans: superAdminProcedure.query(async ({ ctx }) => {
        const plans = await findPlatformPlans(ctx);
        return { plans };
    }),
});