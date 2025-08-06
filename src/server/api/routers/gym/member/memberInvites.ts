// src/server/api/routers/gym/memberInvites.ts
import { router, protectedProcedure } from "../../../../trpc";
import {
  createMemberInviteInput,
  getMemberInvitesInput,
  deleteMemberInviteInput,
} from "../gymSchema";
import {
  createMemberInvite,
  getMemberInvites,
  deleteMemberInvite,
} from "@/server/services/gym";
import { ApiResponse, GymRole } from "@/types/types";

export const memberInvitesRouter = router({
  // Create a new member invite
  createInvite: protectedProcedure
    .input(createMemberInviteInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }

      const memberInvite = await createMemberInvite(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        {
          ...input,
          gymId: String(input.gymId),
          name: String(input.name),
          email: String(input.email),
          phone: String(input.phone),
          role: GymRole[input.role as keyof typeof GymRole],
          planId: String(input.planId),
          invitedByAdminProfileId: String(input.invitedByAdminProfileId),

          
        }
      );

      return {
        success: true,
        data: memberInvite,
        message: "Member invite created successfully",
      } as ApiResponse<typeof memberInvite>;
    }),

  // Get all member invites for a gym
  getInvites: protectedProcedure
    .input(getMemberInvitesInput)
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }

      const memberInvites = await getMemberInvites(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input.gymId
      );

      return {
        success: true,
        data: memberInvites,
        message: "Member invites retrieved successfully",
      } as ApiResponse<typeof memberInvites>;
    }),

  // Delete/revoke a member invite
  deleteInvite: protectedProcedure
    .input(deleteMemberInviteInput)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }

      const result = await deleteMemberInvite(
        { prisma: ctx.prisma, user: { id: ctx.user.id } },
        input.inviteId
      );

      return {
        success: true,
        data: result,
        message: result.message,
      } as ApiResponse<typeof result>;
    }),
});
