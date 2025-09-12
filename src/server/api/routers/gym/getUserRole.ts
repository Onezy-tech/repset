import { z } from "zod";
import { protectedProcedure, router } from "../../trpc";

export const getUserRoleRouter = router({
    getUserRole: protectedProcedure
        .input(
            z.object({
                gymId: z.string().min(1, "Gym ID is required"),
            })
        )
        .query(async ({ ctx, input }) => {
            if (!ctx.user) {
                return null;
            }

            // Get user's role in the specified gym
            const userRole = await ctx.prisma.userRole.findUnique({
                where: {
                    userId_gymId: {
                        userId: ctx.user.id,
                        gymId: input.gymId,
                    },
                },
                select: {
                    role: true,
                    createdAt: true,
                },
            });

            return userRole;
        }),
});