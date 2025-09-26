/**
 * Debug router for authentication issues
 */

import { z } from "zod";
import { publicProcedure, router } from "../../trpc";

export const authDebugRouter = router({
    /**
     * Check authentication state
     */
    checkAuth: publicProcedure
        .query(async ({ ctx }) => {
            return {
                auth: {
                    hasAuth: !!ctx.auth,
                    userId: ctx.auth?.userId || null,
                    sessionId: ctx.auth?.sessionId || null,
                },
                user: {
                    hasUser: !!ctx.user,
                    userId: ctx.user?.id || null,
                    clerkId: ctx.user?.clerkId || null,
                    platformRoles: ctx.user?.platformRoles || null,
                },
                requestId: ctx.requestId,
                timestamp: new Date().toISOString()
            };
        }),

    /**
     * Check gym access for a specific gym
     */
    checkGymAccess: publicProcedure
        .input(z.object({ gymId: z.string() }))
        .query(async ({ input, ctx }) => {
            const result = {
                auth: {
                    hasAuth: !!ctx.auth,
                    userId: ctx.auth?.userId || null,
                },
                user: {
                    hasUser: !!ctx.user,
                    userId: ctx.user?.id || null,
                },
                gymId: input.gymId,
                userRole: null as any,
                staffProfile: null as any,
                error: null as string | null
            };

            try {
                if (ctx.user) {
                    // Check user role in gym
                    const userRole = await ctx.prisma.userRole.findFirst({
                        where: {
                            userId: ctx.user.id,
                            gymId: input.gymId
                        }
                    });
                    result.userRole = userRole ? { role: userRole.role, id: userRole.id } : null;

                    // Check staff profile
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: {
                            userId: ctx.user.id
                        }
                    });
                    result.staffProfile = staffProfile ? { id: staffProfile.id, employeeId: staffProfile.employeeId } : null;
                }
            } catch (error) {
                result.error = error instanceof Error ? error.message : 'Unknown error';
            }

            return result;
        })
});