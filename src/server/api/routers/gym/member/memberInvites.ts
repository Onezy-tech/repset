// src/server/api/routers/gym/memberInvites.ts
import { createTRPCRouter, protectedProcedure } from "../../../trpc";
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
import { createApiResponse, withServiceErrorHandling } from "@/server/utils/errorHandling";
import { AuthenticationError } from "@/lib/errors";

export const memberInvitesRouter = createTRPCRouter({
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

          // Enhanced response format with pre-created record references
          const responseData = {
            id: memberInvite.id,
            gymId: memberInvite.gymId,
            name: memberInvite.name,
            email: memberInvite.email,
            phone: memberInvite.phone,
            role: memberInvite.role,
            planId: memberInvite.planId,
            inviteStatus: memberInvite.inviteStatus,
            createdAt: memberInvite.createdAt,
            updatedAt: memberInvite.updatedAt,
            gym: memberInvite.gym,
            invitedByAdminProfile: memberInvite.invitedByAdminProfile,
            // Pre-created record references (if pre-populated)
            preCreatedRecords: {
              userId: memberInvite.createdUserId,
              memberProfileId: memberInvite.createdMemberProfileId,
              subscriptionId: memberInvite.createdSubscriptionId,
              paymentId: memberInvite.createdPaymentId,
            },
            // Include associated data if available
            createdUser: memberInvite.createdUser,
            createdMemberProfile: memberInvite.createdMemberProfile,
            createdSubscription: memberInvite.createdSubscription,
            createdPayment: memberInvite.createdPayment,
            isPrePopulated: !!(memberInvite.createdUserId),
          };

          const message = memberInvite.createdUserId 
            ? "Pre-populated member invite created successfully with active subscription"
            : "Member invite created successfully";

          return createApiResponse(responseData, message);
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
});
