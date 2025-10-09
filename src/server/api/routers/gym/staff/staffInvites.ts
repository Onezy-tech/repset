import { AuthenticationError } from "@/lib/errors";
import { featureGuards } from "@/server/api/trpc";
import {
  createStaffInvite,
  deleteStaffInvite,
  getStaffInvites,
} from "@/server/services/gym";

import {
  createApiResponse,
  withServiceErrorHandling,
} from "@/server/utils/errorHandling";
import { protectedProcedure, router } from "../../../trpc";
import {
  createStaffInviteInput,
  deleteStaffInviteInput,
  getStaffInvitesInput
} from "../gymSchema";

export const staffInvitesRouter = router({
  // Comprehensive staff invite endpoint
  createStaffInvite: protectedProcedure
    .use(featureGuards.staffManagement())
    .input(createStaffInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "createStaffInvite" },
            });
          }

          const staffInvite = await createStaffInvite(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id },
            },
            input
          );

          return createApiResponse(
            staffInvite,
            "Staff invitation created successfully"
          );
        },
        {
          operationName: "createStaffInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  getInvites: protectedProcedure
    .use(featureGuards.staffManagement())
    .input(getStaffInvitesInput)
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "getStaffInvites" },
            });
          }

          const staffInvites = await getStaffInvites(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id },
            },
            input.gymId
          );

          return createApiResponse(
            staffInvites,
            "Staff invites fetched successfully"
          );
        },
        {
          operationName: "getStaffInvites",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  deleteInvite: protectedProcedure
    .use(featureGuards.staffManagement())
    .input(deleteStaffInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "deleteStaffInvite" },
            });
          }

          const deletedInvite = await deleteStaffInvite(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id },
            },
            input.inviteId
          );

          return createApiResponse(
            deletedInvite,
            "Staff invite deleted successfully"
          );
        },
        {
          operationName: "deleteStaffInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),


});
