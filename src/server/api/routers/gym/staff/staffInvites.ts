import { AuthenticationError } from "@/lib/errors";
import {
  createStaffInvite,
  deleteStaffInvite,
  getStaffInvites,
} from "@/server/services/gym";
import { createEnhancedStaffInvite } from "@/server/services/gym/staff/enhancedStaffInviteService";
import {
  createApiResponse,
  withServiceErrorHandling,
} from "@/server/utils/errorHandling";
import { GymRole } from "@/types/types";
import { protectedProcedure, router } from "../../../trpc";
import {
  createEnhancedStaffInviteInput,
  createStaffInviteInput,
  deleteStaffInviteInput,
  getStaffInvitesInput
} from "../gymSchema";

export const staffInvitesRouter = router({
  createStaffInvite: protectedProcedure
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
            {
              ...input,
              gymId: String(input.gymId),
              name: String(input.name),
              email: String(input.email),
              phone: String(input.phone),
              role: input.role as GymRole,
              startDate: new Date(input.startDate),
              salary: Number(input.salary),
              invitedByAdminProfileId: String(input.invitedByAdminProfileId),
            }
          );

          return createApiResponse(
            staffInvite,
            "Staff invite created successfully"
          );
        },
        {
          operationName: "createStaffInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  createEnhancedStaffInvite: protectedProcedure
    .input(createEnhancedStaffInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "createEnhancedStaffInvite" },
            });
          }

          const staffInvite = await createEnhancedStaffInvite(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id },
            },
            {
              ...input,
              startDate: new Date(input.startDate),
            }
          );

          return createApiResponse(
            staffInvite,
            "Enhanced staff invite created successfully"
          );
        },
        {
          operationName: "createEnhancedStaffInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  getInvites: protectedProcedure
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
