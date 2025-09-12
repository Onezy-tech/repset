// src/server/api/routers/admin/inviteExpiration.ts
import { AuthorizationError } from "@/lib/errors";
import { inviteExpirationJob } from "@/server/services/scheduled/inviteExpirationJob";
import { createApiResponse, withServiceErrorHandling } from "@/server/utils/errorHandling";
import { z } from "zod";
import { router, secureAdminProcedure, secureSuperAdminProcedure } from "../../trpc";

export const inviteExpirationRouter = router({
  // Manually trigger the invite expiration job (SUPERADMIN only)
  runExpirationJob: secureSuperAdminProcedure
    .mutation(async ({ ctx }) => {
      return await withServiceErrorHandling(
        async () => {
          const result = await inviteExpirationJob.run();

          if (!result.success) {
            throw new Error(result.error || 'Failed to run invite expiration job');
          }

          return createApiResponse(result.result, "Invite expiration job completed successfully");
        },
        {
          operationName: "runInviteExpirationJob",
          userId: ctx.user!.id, // Safe to assert non-null due to secureSuperAdminProcedure
          requestId: ctx.requestId,
        }
      );
    }),

  // Get invite expiration statistics - ADMIN can view their gym, SUPERADMIN can view all
  getExpirationStats: secureAdminProcedure
    .input(z.object({
      gymId: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          // If gymId is provided, check if user has access to that gym
          if (input.gymId) {
            const adminProfile = await ctx.prisma.adminProfile.findFirst({
              where: { userId: ctx.user!.id }, // Safe to assert non-null due to secureAdminProcedure
            });

            if (!adminProfile) {
              throw new AuthorizationError("Admin profile not found", {
                requestId: ctx.requestId,
                context: { operation: "getInviteExpirationStats", userId: ctx.user!.id }
              });
            }

            const gymAccess = await ctx.prisma.gym.findFirst({
              where: {
                id: input.gymId,
                OR: [
                  { creatorId: adminProfile.id },
                  { admins: { some: { id: adminProfile.id } } },
                ],
              },
            });

            if (!gymAccess) {
              throw new AuthorizationError("You don't have permission to view stats for this gym", {
                requestId: ctx.requestId,
                context: { operation: "getInviteExpirationStats", gymId: input.gymId }
              });
            }
          }

          const result = await inviteExpirationJob.getStats(input.gymId);

          if (!result.success) {
            throw new Error(result.error || 'Failed to get invite expiration stats');
          }

          return createApiResponse(result.stats, "Invite expiration stats retrieved successfully");
        },
        {
          operationName: "getInviteExpirationStats",
          userId: ctx.user!.id, // Safe to assert non-null due to secureAdminProcedure
          requestId: ctx.requestId,
        }
      );
    }),

  // Get job status - ADMIN and SUPERADMIN access
  getJobStatus: secureAdminProcedure
    .query(async ({ ctx }) => {
      return await withServiceErrorHandling(
        async () => {
          const isRunning = inviteExpirationJob.isJobRunning();

          return createApiResponse(
            { isRunning },
            isRunning ? "Invite expiration job is currently running" : "Invite expiration job is not running"
          );
        },
        {
          operationName: "getInviteExpirationJobStatus",
          userId: ctx.user!.id, // Safe to assert non-null due to secureAdminProcedure
          requestId: ctx.requestId,
        }
      );
    }),
});