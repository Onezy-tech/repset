import { prisma } from "@/db";
import { InviteStatus } from "@/lib/prisma/generated/client";
import { getEmailNotificationService } from "@/server/services/email/emailNotificationService";
import { whatsappInvitationService } from "@/server/services/whatsapp/invitationService";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

interface ServiceContext {
    prisma: typeof prisma;
    user: {
        id: string;
    };
}

/**
 * Resend invitation to a pending member
 */
export async function resendMemberInvite(ctx: ServiceContext, inviteId: string) {
    return withServiceErrorHandling(
        async () => {
            // Get the admin profile for the current user
            const adminProfile = await ctx.prisma.adminProfile.findFirst({
                where: {
                    userId: ctx.user.id,
                },
            });

            if (!adminProfile) {
                throw new Error("Admin profile not found");
            }

            // Get the member invite
            const memberInvite = await ctx.prisma.memberInvite.findUnique({
                where: { id: inviteId },
                include: {
                    gym: true,
                    invitedByAdminProfile: {
                        include: {
                            user: true,
                        },
                    },
                },
            });

            if (!memberInvite) {
                throw new Error("Member invite not found");
            }

            // Check if admin has permission to resend invite for this gym
            const gymAccess = await ctx.prisma.gym.findFirst({
                where: {
                    id: memberInvite.gymId,
                    OR: [
                        { creatorId: adminProfile.id },
                        { admins: { some: { id: adminProfile.id } } },
                    ],
                },
            });

            if (!gymAccess) {
                throw new Error("You don't have permission to resend invites for this gym");
            }

            // Only allow resending for pending invites
            if (memberInvite.inviteStatus !== InviteStatus.PENDING) {
                throw new Error(`Cannot resend invite with status: ${memberInvite.inviteStatus}`);
            }

            // Update the invite timestamp
            const updatedInvite = await ctx.prisma.memberInvite.update({
                where: { id: inviteId },
                data: {
                    updatedAt: new Date(),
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

            // Send notifications
            const acceptUrl = `${process.env.NEXTAUTH_URL}/invitations/accept/${inviteId}`;
            const isPrePopulated = !!memberInvite.createdUserId;

            try {
                // Send WhatsApp invitation
                await whatsappInvitationService.sendMemberInvitation({
                    inviteId,
                    acceptUrl,
                    isPrePopulated,
                });
            } catch (error) {
                console.error('WhatsApp invitation service error (non-critical):', error);
            }

            try {
                // Send Email invitation
                const emailNotificationService = getEmailNotificationService();
                await emailNotificationService.sendMemberInvitation({
                    inviteId,
                    acceptUrl,
                    isPrePopulated,
                });
            } catch (error) {
                console.error('Email invitation service error (non-critical):', error);
            }

            return {
                success: true,
                message: "Invitation resent successfully",
                data: updatedInvite,
            };
        },
        {
            operationName: "resendMemberInvite",
            userId: ctx.user.id,
            requestId: "resend-invite",
        }
    );
}
