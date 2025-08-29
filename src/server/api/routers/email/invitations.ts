// src/server/api/routers/email/invitations.ts
import { createTRPCRouter, publicProcedure } from "../../trpc";
import { acceptInvitationInput } from "./emailSchema";
import { ApiResponse } from "@/types/types";
import { z } from "zod";
import { acceptInvitation, getInvitationDetails } from "../../../services/invitation";
import { createApiResponse, createErrorResponse, withServiceErrorHandling } from "../../../utils/errorHandling";
import { AuthenticationError } from "@/lib/errors";

export const invitationsRouter = createTRPCRouter({
  // Accept invitation
  accept: publicProcedure
    .input(acceptInvitationInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          const { inviteId } = input;

          // Check if user is authenticated
          if (!ctx.auth.userId) {
            throw new AuthenticationError("You must be logged in to accept invitations", {
              requestId: ctx.requestId,
              context: { operation: "acceptInvitation" }
            });
          }

          const result = await acceptInvitation({
            inviteId,
            clerkUserId: ctx.auth.userId,
          });

          // Enhanced response format for pre-created user linking
          const responseData = {
            redirectUrl: result.redirectUrl,
            gymName: result.gymName,
            role: result.role,
            isPrePopulated: result.isPrePopulated,
            hasActiveSubscription: result.hasActiveSubscription,
          };

          const message = result.isPrePopulated 
            ? `Successfully linked your account and joined ${result.gymName} as ${result.role.toLowerCase()}. Your subscription is now active!`
            : `Successfully joined ${result.gymName} as ${result.role.toLowerCase()}`;

          return createApiResponse(responseData, message);
        },
        {
          operationName: "acceptInvitation",
          userId: ctx.auth.userId || undefined,
          requestId: ctx.requestId,
        }
      );
    }),

  // Get invitation details (for invitation page)
  getDetails: publicProcedure
    .input(z.object({ inviteId: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          const responseData = await getInvitationDetails({
            inviteId: input.inviteId,
          });

          return createApiResponse(responseData, "Invitation details retrieved successfully");
        },
        {
          operationName: "getInvitationDetails",
          requestId: ctx.requestId,
        }
      );
    }),
});
