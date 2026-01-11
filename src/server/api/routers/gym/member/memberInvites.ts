// src/server/api/routers/gym/memberInvites.ts
import { AuthenticationError } from "@/lib/errors";
import {
  createMemberInvite,
  deleteMemberInvite,
  getMemberInvites,
  resendMemberInvite,
  softDeleteMember,
  updateMemberInvite,
} from "@/server/services/gym";

import { InviteStatus } from "@/lib/prisma/generated/client";
import { createApiResponse, withServiceErrorHandling } from "@/server/utils/errorHandling";
import { GymRole } from "@/types/types";
import { protectedProcedure, router } from "../../../trpc";
import {
  createMemberInviteInput,
  createQueryMemberInput,
  deleteMemberInviteInput,
  getMemberInvitesInput,
  resendMemberInviteInput,
  softDeleteMemberInput,
  updateMemberInviteInput,
} from "../gymSchema";

export const memberInvitesRouter = router({
  // Create a new member invite
  createInvite: protectedProcedure
    .input(createMemberInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "createMemberInvite" }
            });
          }

          const memberInvite = await createMemberInvite(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id }
            },
            {
              gymId: String(input.gymId),
              name: String(input.name),
              email: String(input.email),
              phone: String(input.phone),
              role: GymRole[input.role as keyof typeof GymRole],
              planId: String(input.planId),
              invitedByAdminProfileId: String(input.invitedByAdminProfileId),
              // Include new optional fields
              paymentDetails: input.paymentDetails,
              subscriptionDetails: input.subscriptionDetails,
              memberDetails: input.memberDetails,
            }
          );

          const message = memberInvite.createdUserId
            ? "Pre-populated member invite created successfully with active subscription"
            : "Member invite created successfully";

          return createApiResponse(memberInvite, message);
        },
        {
          operationName: "createMemberInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Get all member invites for a gym
  getInvites: protectedProcedure
    .input(getMemberInvitesInput)
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "getMemberInvites" }
            });
          }

          const memberInvites = await getMemberInvites(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id }
            },
            input.gymId,
            {
              status: input.status,
              sortBy: input.sortBy,
              sortOrder: input.sortOrder,
              includeExpired: input.includeExpired,
            }
          );

          // The service now returns enhanced invites with all the computed fields
          return createApiResponse(memberInvites, "Member invites retrieved successfully");
        },
        {
          operationName: "getMemberInvites",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Delete/revoke a member invite
  deleteInvite: protectedProcedure
    .input(deleteMemberInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "deleteMemberInvite" }
            });
          }

          const result = await deleteMemberInvite(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id }
            },
            input.inviteId
          );

          return createApiResponse(result, result.message);
        },
        {
          operationName: "deleteMemberInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Create a query member (for tracking inquiries)
  createQueryMember: protectedProcedure
    .input(createQueryMemberInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "createQueryMember" }
            });
          }

          // Create a member invite with QUERIED status
          const queryMember = await ctx.prisma.memberInvite.create({
            data: {
              gymId: input.gymId,
              name: input.name,
              email: input.email,
              phone: input.phone,
              role: "MEMBER",
              planId: "", // No plan for query members
              inviteStatus: InviteStatus.QUERIED,
              invitedByAdminProfileId: input.invitedByAdminProfileId,
            },
            include: {
              gym: true,
              invitedByAdminProfile: {
                include: {
                  user: true,
                },
              },
            },
          });

          // Send WhatsApp and Email notifications
          try {
            const { whatsappInvitationService } = await import('@/server/services/whatsapp/invitationService');
            const { getEmailNotificationService } = await import('@/server/services/email/emailNotificationService');
            const emailNotificationService = getEmailNotificationService();

            // Send WhatsApp message (non-blocking)
            whatsappInvitationService.sendQueryMemberMessage({
              queryMemberId: queryMember.id,
            }).catch((error: any) => {
              console.error('Failed to send query member WhatsApp:', error);
            });

            // Send Email (non-blocking)
            emailNotificationService.sendQueryMemberEmail({
              queryMemberId: queryMember.id,
            }).catch((error: any) => {
              console.error('Failed to send query member email:', error);
            });
          } catch (error) {
            console.error('Error sending query member notifications:', error);
            // Don't fail the request if notifications fail
          }

          return createApiResponse(queryMember, "Query member added successfully. Thank you message sent!");
        },
        {
          operationName: "createQueryMember",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Resend invitation to a pending member
  resendInvite: protectedProcedure
    .input(resendMemberInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "resendMemberInvite" }
            });
          }

          const result = await resendMemberInvite(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id }
            },
            input.inviteId
          );

          return createApiResponse(result.data, result.message);
        },
        {
          operationName: "resendMemberInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Update member invite details (for pending invites)
  updateInvite: protectedProcedure
    .input(updateMemberInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "updateMemberInvite" }
            });
          }

          const result = await updateMemberInvite(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id }
            },
            {
              inviteId: input.inviteId,
              name: input.name,
              email: input.email,
              phone: input.phone,
              planId: input.planId,
            }
          );

          return createApiResponse(result.data, result.message);
        },
        {
          operationName: "updateMemberInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Soft delete a member from the gym
  softDeleteMember: protectedProcedure
    .input(softDeleteMemberInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "softDeleteMember" }
            });
          }

          const result = await softDeleteMember(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id }
            },
            {
              memberId: input.memberId,
              gymId: input.gymId,
              reason: input.reason,
            }
          );

          return createApiResponse(result.data, result.message);
        },
        {
          operationName: "softDeleteMember",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),
});
