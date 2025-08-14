// src/server/api/routers/email/invitations.ts
import { router, publicProcedure, protectedProcedure } from "../../../trpc";
import { acceptInvitationInput } from "./emailSchema";
import { prisma } from "@/db";
import { InviteStatus, GymRole, ApiResponse } from "@/types/types";
import { z } from "zod";

export const invitationsRouter = router({
  // Accept invitation
  accept: publicProcedure
    .input(acceptInvitationInput)
    .mutation(async ({ ctx, input }) => {
      try {
        const { inviteId } = input;

        // Check if user is authenticated
        if (!ctx.auth.userId) {
          return {
            success: false,
            message: "You must be logged in to accept invitations",
          } as ApiResponse<null>;
        }

        // Find the invitation - check member invites first
        let invite = await prisma.memberInvite.findUnique({
          where: { id: inviteId },
          include: { gym: true },
        });

        let inviteType = "member";

        // If not found, check staff invites
        if (!invite) {
          const staffInvite = await prisma.staffInvite.findUnique({
            where: { id: inviteId },
            include: { gym: true },
          });

          if (staffInvite) {
            invite = {
              ...staffInvite,
              planId: null, // Staff invites don't have planId
            } as any;
            inviteType = "staff";
          }
        }

        if (!invite) {
          return {
            success: false,
            message: "Invitation not found or has expired",
          } as ApiResponse<null>;
        }

        if (invite.inviteStatus !== InviteStatus.PENDING) {
          return {
            success: false,
            message: "This invitation has already been processed",
          } as ApiResponse<null>;
        }

        // Get the user from database
        const user = await prisma.user.findUnique({
          where: { clerkId: ctx.auth.userId },
        });

        if (!user) {
          return {
            success: false,
            message: "User profile not found",
          } as ApiResponse<null>;
        }

        // Verify invitation email matches user email
        if (user.email !== invite.email) {
          return {
            success: false,
            message: "This invitation was sent to a different email address",
          } as ApiResponse<null>;
        }

        // Process invitation acceptance
        const result = await prisma.$transaction(async (tx) => {
          // Update invitation status based on type
          if (inviteType === "member") {
            await tx.memberInvite.update({
              where: { id: inviteId },
              data: { inviteStatus: InviteStatus.ACCEPTED },
            });
          } else {
            await tx.staffInvite.update({
              where: { id: inviteId },
              data: { inviteStatus: InviteStatus.ACCEPTED },
            });
          }

          // Create user role
          await tx.userRole.upsert({
            where: {
              userId_gymId: {
                userId: user.id,
                gymId: invite.gymId,
              },
            },
            create: {
              userId: user.id,
              gymId: invite.gymId,
              role: invite.role as GymRole,
            },
            update: {
              role: invite.role as GymRole,
            },
          });

          // update the user's phone number if provided
          if (invite.phone) {
            await tx.user.update({
              where: { id: user.id },
              data: { phone: invite.phone },
            });
          }


          // Create appropriate profile based on role
          if (invite.role === GymRole.MEMBER) {
            await tx.memberProfile.upsert({
              where: { userId: user.id },
              create: { userId: user.id },
              update: {},
            });

            // Create subscription if plan specified (only for member invites)
            if (inviteType === "member" && invite.planId) {
              const memberProfile = await tx.memberProfile.findUnique({
                where: { userId: user.id },
                select: { id: true },
              });

              if (memberProfile) {
                await tx.gymSubscription.create({
                  data: {
                    planId: invite.planId,
                    memberProfileId: memberProfile.id,
                    startDate: new Date(),
                    status: "INACTIVE", // Will activate after payment
                  },
                });
              }
            }
          } else if (invite.role === GymRole.STAFF) {
            await tx.staffProfile.upsert({
              where: { userId: user.id },
              create: { userId: user.id },
              update: {},
            });
          } else if (invite.role === GymRole.ADMIN) {
            await tx.adminProfile.upsert({
              where: { userId: user.id },
              create: { userId: user.id },
              update: {},
            });
          }

          return {
            gymName: invite.gym.name,
            role: invite.role,
            redirectUrl: invite.role === GymRole.ADMIN
              ? `/admin/${invite.gymId}/dashboard`
              : `user/${invite.gymId}/${user.id}/dashboard`,
          };
        });

        return {
          success: true,
          message: `Successfully joined ${result.gymName} as ${result.role.toLowerCase()}`,
          data: { redirectUrl: result.redirectUrl },
        } as ApiResponse<{ redirectUrl: string }>;

      } catch (error) {
        console.error("Error accepting invitation:", error);
        return {
          success: false,
          message: "Failed to accept invitation. Please try again.",
        } as ApiResponse<null>;
      }
    }),

  // Get invitation details (for invitation page)
  getDetails: publicProcedure
    .input(z.object({ inviteId: z.string().cuid() }))
    .query(async ({ input }) => {
      try {
        // Try to find member invite first
        let invite = await prisma.memberInvite.findUnique({
          where: { id: input.inviteId },
          include: {
            gym: {
              select: {
                id: true,
                name: true,
                description: true,
                address: true,
              },
            },
            invitedByAdminProfile: {
              include: {
                user: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        });

        let inviteType = "member";

        // If not found, try staff invite
        if (!invite) {
          const staffInvite = await prisma.staffInvite.findUnique({
            where: { id: input.inviteId },
            include: {
              gym: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                  address: true,
                },
              },
              invitedByAdminProfile: {
                include: {
                  user: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          });

          if (staffInvite) {
            invite = {
              ...staffInvite,
              planId: null, // Staff invites don't have planId
            } as any;
            inviteType = "staff";
          }
        }

        if (!invite || invite.inviteStatus !== InviteStatus.PENDING) {
          return {
            success: false,
            message: "Invitation not found or has expired",
          } as ApiResponse<null>;
        }

        const responseData = {
          id: invite.id,
          name: invite.name,
          email: invite.email,
          role: invite.role,
          gym: invite.gym,
          inviterName: invite.invitedByAdminProfile?.user.name || "Admin",
          createdAt: invite.createdAt,
          inviteType,
        };

        return {
          success: true,
          data: responseData,
          message: "Invitation details retrieved successfully",
        } as ApiResponse<typeof responseData>;

      } catch (error) {
        console.error("Error getting invitation details:", error);
        return {
          success: false,
          message: "Failed to retrieve invitation details",
        } as ApiResponse<null>;
      }
    }),
});
