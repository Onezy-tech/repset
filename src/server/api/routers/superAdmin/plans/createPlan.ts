import z from "zod";
import { createPlatformPlan } from "../../../../services/superAdmin/plans/createPlan";
import { router, superAdminProcedure } from "../../../trpc";

export const createPlatfromPlanRouter = router({
    createPlatformPlan: superAdminProcedure
        .input(z.object({
            name: z.string().min(3).max(100),
            description: z.string().min(10).max(500),
            price: z.number().min(0),
            duration: z.number().min(1),
            gymLimit: z.number().min(1),
            features: z.array(z.string()).optional(),
            status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
        }))
        .mutation(async ({ ctx, input }) => {
            const plan = await createPlatformPlan(ctx, input);
            return {
                success: true,
                data: plan,
                message: "Platform plan created successfully",
            };
        }),
});