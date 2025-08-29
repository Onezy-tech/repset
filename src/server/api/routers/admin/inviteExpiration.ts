// src/server/api/routers/admin/inviteExpiration.ts
import { createTRPCRouter, protectedProcedure } from "../../trpc";
import { z } from "zod";
import { inviteExpirationJob } from "@/server/services/scheduled/inviteExpirationJob";
import { createApiResponse, withServiceErrorHandling } from "@/server/utils/errorHandling";
import { AuthenticationError, AuthorizationError } from "@/lib/errors";

export const inviteExpirationRouter = createTRPCRouter({
  // Manually trigger the invite expiration job (admin only)
  runExpirationJob: protectedProcedure
    .mutation(async ({ ctx }) => {
      return await withServiceErrorHandling(
        async () => {
      if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "runInviteExpirationJob" }
            });
          }

          // Check if user is admin
          const user = await ctx.prisma.user.findUnique({
            where: { id: ctx.user.id },
            select: { platformRoles: true },
          });

          if (!user || (user.platformRoles !== 'ADMIN' && user.platformRoles !== 'SUPERADMIN')) {
            throw new AuthorizationError("Admin access required", {
              requestId: ctx.requestId,
              context: { operation: "runInviteExpirationJob", userId: ctx.user.id }
            });
          }

          const result = await inviteExpirationJob.run();

          if (!result.success) {
            throw new Error(result.error || 'Failed to run invite expiration job');
          }

          return createApiResponse(result.result, "Invite expiration job completed successfully");
        },
        {
          operationName: "runInviteExpirationJob",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Get invite expiration statistics
  getExpirationStats: protectedProcedure
    .input(z.object({
      gymId: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "getInviteExpirationStats" }
            });
          }

          // If gymId is provided, check if user has access to that gym
          if (input.gymId) {
            const adminProfile = await ctx.prisma.adminProfile.findFirst({
              where: { userId: ctx.user.id },
            });

            if (!adminProfile) {
              throw new AuthorizationError("Admin profile not found", {
                requestId: ctx.requestId,
                context: { operation: "getInviteExpirationStats", userId: ctx.user.id }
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
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Get job status
  getJobStatus: protectedProcedure
    .query(async ({ ctx }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "getInviteExpirationJobStatus" }
            });
          }

          const isRunning = inviteExpirationJob.isJobRunning();

          return createApiResponse(
            { isRunning },
            isRunning ? "Invite expiration job is currently running" : "Invite expiration job is not running"
          );
        },
        {
          operationName: "getInviteExpirationJobStatus",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),
});