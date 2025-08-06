import { protectedProcedure, router } from "@/server/trpc";
import {
  createStaffInviteInput,
  deleteStaffInviteInput,
  getStaffInvitesInput,
} from "../gymSchema";
import {
  createStaffInvite,
  getStaff,
  getStaffInvites,
} from "@/server/services/gym";
import { ApiResponse } from "@/types/types";
import { deleteStaffInvite } from "@/server/services/gym/staff/invites/deleteStaffInvite";

export const staffInvitesRouter = router({
  createStaffInvite: protectedProcedure
    .input(createStaffInviteInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }

      const staffInvite = await createStaffInvite(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        {
          ...input,
          gymId: String(input.gymId),
          name: String(input.name),
          email: String(input.email),
          phone: String(input.phone),
          role: input.role,
          startDate: new Date(input.startDate),
          salary: Number(input.salary),
          invitedByAdminProfileId: String(input.invitedByAdminProfileId),
        }
      );

      return {
        success: true,
        data: staffInvite,
        message: "Staff invite created successfully",
      } as ApiResponse<typeof staffInvite>;
    }),

  getInvites: protectedProcedure
    .input(getStaffInvitesInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }

      const staffInvites = await getStaffInvites(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input.gymId
      );

      return {
        success: true,
        data: staffInvites,
        message: "Staff invites fetched successfully",
      } as ApiResponse<typeof staffInvites>;
    }),

  deleteInvite: protectedProcedure
    .input(deleteStaffInviteInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }

      const deletedInvite = await deleteStaffInvite(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input.inviteId
      );

      return {
        success: true,
        data: deletedInvite,
        message: "Staff invite deleted successfully",
      } as ApiResponse<typeof deletedInvite>;
    }),
});
