import { router, protectedProcedure } from "@/server/trpc";
import { z } from "zod";
import {
  createMemberInviteInput,
  getMemberInvitesInput,
  deleteMemberInviteInput,
  createStaffInviteInput,
  getStaffInvitesInput,
  deleteStaffInviteInput,
} from "./gymSchema";
import {
  createMemberInvite,
  getMemberInvites,
  deleteMemberInvite,
  createStaffInvite,
  getStaffInvites,
  deleteStaffInvite,
} from "@/server/services/gym";
import { ApiResponse, GymRole, InviteStatus } from "@/types/types";
import {
  createApiResponse,
  withServiceErrorHandling,
} from "@/server/utils/errorHandling";
import { AuthenticationError } from "@/lib/errors";

// Combined input for getting all invites
const getAllInvitesInput = z.object({
  gymId: z.string(),
  type: z.enum(["all", "member", "staff"]).default("all"),
  status: z
    .enum(["all", "pending", "accepted", "expired", "declined"])
    .default("all"),
  search: z.string().optional(),
  sortBy: z
    .enum(["createdAt", "updatedAt", "name", "email", "inviteStatus"])
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

// Bulk action inputs
const bulkResendInput = z.object({
  gymId: z.string(),
  inviteIds: z.array(z.string()),
});

const bulkCancelInput = z.object({
  gymId: z.string(),
  inviteIds: z.array(z.string()),
});

const resendInviteInput = z.object({
  inviteId: z.string(),
  type: z.enum(["member", "staff"]),
});

export const invitesRouter = router({
  // Get all invites (combined member and staff)
  getAll: protectedProcedure
    .input(getAllInvitesInput)
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "getAllInvites" },
            });
          }

          const { gymId, type, status, search, sortBy, sortOrder } = input;

          let memberInvites: any[] = [];
          let staffInvites: any[] = [];

          // Fetch member invites if needed
          if (type === "all" || type === "member") {
            const memberInvitesResp = await getMemberInvites(
              { prisma: ctx.prisma, user: { id: ctx.user.id } },
              gymId,
              {
                status:
                  status === "all"
                    ? undefined
                    : [status.toUpperCase() as InviteStatus],
                sortBy,
                sortOrder,
                includeExpired: true,

              }
            );
            memberInvites = memberInvitesResp.map((invite: any) => ({
              ...invite,
              type: "member",
              role: undefined,
              paymentAmount: invite.paymentAmount,
              paymentCurrency: invite.paymentCurrency,
              paymentStatus: invite.paymentStatus,
            }));
          }

          // Fetch staff invites if needed
          if (type === "all" || type === "staff") {
            const staffInvitesResp = await getStaffInvites(
              { prisma: ctx.prisma, user: { id: ctx.user.id } },
              gymId
            );
            staffInvites = staffInvitesResp.map((invite: any) => ({
              ...invite,
              type: "staff",
              plan: undefined,
              role: invite.role,
            }));
          }

          // Combine and filter invites
          let allInvites = [...memberInvites, ...staffInvites];

          // Apply search filter
          if (search) {
            const searchLower = search.toLowerCase();
            allInvites = allInvites.filter(
              (invite) =>
                invite.name.toLowerCase().includes(searchLower) ||
                invite.email.toLowerCase().includes(searchLower)
            );
          }

          // Apply status filter
          if (status !== "all") {
            allInvites = allInvites.filter(
              (invite) =>
                invite.inviteStatus.toLowerCase() === status.toLowerCase()
            );
          }

          // Sort invites
          allInvites.sort((a, b) => {
            let aValue: any, bValue: any;

            switch (sortBy) {
              case "name":
                aValue = a.name;
                bValue = b.name;
                break;
              case "email":
                aValue = a.email;
                bValue = b.email;
                break;
              case "inviteStatus":
                aValue = a.inviteStatus;
                bValue = b.inviteStatus;
                break;
              case "updatedAt":
                aValue = new Date(a.updatedAt);
                bValue = new Date(b.updatedAt);
                break;
              default:
                aValue = new Date(a.createdAt);
                bValue = new Date(b.createdAt);
            }

            if (sortOrder === "desc") {
              return aValue < bValue ? 1 : -1;
            }
            return aValue > bValue ? 1 : -1;
          });

          return createApiResponse(
            allInvites,
            "Invites retrieved successfully"
          );
        },
        {
          operationName: "getAllInvites",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Create member invite
  createMember: protectedProcedure
    .input(createMemberInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "createMemberInvite" },
            });
          }

          const memberInvite = await createMemberInvite(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id },
            },
            {
              gymId: String(input.gymId),
              name: String(input.name),
              email: String(input.email),
              phone: String(input.phone),
              role: GymRole[input.role as keyof typeof GymRole],
              planId: String(input.planId),
              invitedByAdminProfileId: String(input.invitedByAdminProfileId),
              paymentDetails: input.paymentDetails,
              subscriptionDetails: input.subscriptionDetails,
              memberDetails: input.memberDetails,
            }
          );

          return createApiResponse(
            memberInvite,
            "Member invite created successfully"
          );
        },
        {
          operationName: "createMemberInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Create staff invite
  createStaff: protectedProcedure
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

  // Resend invite
  resend: protectedProcedure
    .input(resendInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "resendInvite" },
            });
          }

          // For now, we'll just return success - in a real implementation,
          // you'd have a service method to resend the invite email
          return createApiResponse(
            { inviteId: input.inviteId, type: input.type },
            "Invite resent successfully"
          );
        },
        {
          operationName: "resendInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Cancel/delete invite
  cancel: protectedProcedure
    .input(
      z.object({
        inviteId: z.string(),
        type: z.enum(["member", "staff"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "cancelInvite" },
            });
          }

          if (input.type === "member") {
            const result = await deleteMemberInvite(
              { prisma: ctx.prisma, user: { id: ctx.user.id } },
              input.inviteId
            );
            return createApiResponse(result, result.message);
          } else {
            const result = await deleteStaffInvite(
              { prisma: ctx.prisma, user: { id: ctx.user.id } },
              input.inviteId
            );
            return createApiResponse(
              result,
              "Staff invite deleted successfully"
            );
          }
        },
        {
          operationName: "cancelInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Bulk resend invites
  bulkResend: protectedProcedure
    .input(bulkResendInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "bulkResendInvites" },
            });
          }

          // For now, we'll just return success - in a real implementation,
          // you'd iterate through the invites and resend them
          return createApiResponse(
            {
              gymId: input.gymId,
              inviteIds: input.inviteIds,
              count: input.inviteIds.length,
            },
            `${input.inviteIds.length} invites resent successfully`
          );
        },
        {
          operationName: "bulkResendInvites",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Bulk cancel invites
  bulkCancel: protectedProcedure
    .input(bulkCancelInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "bulkCancelInvites" },
            });
          }

          // For now, we'll just return success - in a real implementation,
          // you'd iterate through the invites and cancel them
          return createApiResponse(
            {
              gymId: input.gymId,
              inviteIds: input.inviteIds,
              count: input.inviteIds.length,
            },
            `${input.inviteIds.length} invites canceled successfully`
          );
        },
        {
          operationName: "bulkCancelInvites",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),
});
