import { prisma } from "@/db";
import { InviteStatus } from "@/lib/prisma/generated/client";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

interface ServiceContext {
    prisma: typeof prisma;
    user: {
        id: string;
    };
}

interface UpdateMemberInviteData {
    inviteId: string;
    name?: string;
    email?: string;
    phone?: string;
    planId?: string;
}

/**
 * Update member invite details (for pending invites only)
 */
export async function updateMemberInvite(
    ctx: ServiceContext,
    data: UpdateMemberInviteData
) {
    return withServiceErrorHandling(
        async () => {
            const { inviteId, name, email, phone, planId } = data;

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
                },
            });

            if (!memberInvite) {
                throw new Error("Member invite not found");
            }

            // Check if admin has permission to update invite for this gym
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
                throw new Error("You don't have permission to update invites for this gym");
            }

            // Only allow updating pending and queried invites
            if (memberInvite.inviteStatus !== InviteStatus.PENDING && memberInvite.inviteStatus !== InviteStatus.QUERIED) {
                throw new Error(`Cannot update invite with status: ${memberInvite.inviteStatus}`);
            }

            // Check if email is being changed and if it already exists
            if (email && email !== memberInvite.email) {
                const existingInvite = await ctx.prisma.memberInvite.findUnique({
                    where: {
                        gymId_email: {
                            gymId: memberInvite.gymId,
                            email,
                        },
                    },
                });

                if (existingInvite) {
                    throw new Error("An invite with this email already exists for this gym");
                }

                // Check if user with this email already has access to the gym
                const existingUser = await ctx.prisma.user.findUnique({
                    where: { email },
                    include: {
                        userRoles: {
                            where: { gymId: memberInvite.gymId },
                        },
                    },
                });

                if (existingUser && existingUser.userRoles.length > 0) {
                    throw new Error("A user with this email already has access to this gym");
                }
            }

            // Validate plan if being updated
            if (planId && planId !== memberInvite.planId) {
                const gymPlan = await ctx.prisma.gymPlan.findUnique({
                    where: { id: planId },
                });

                if (!gymPlan) {
                    throw new Error("Selected gym plan not found");
                }

                if (gymPlan.gymId !== memberInvite.gymId) {
                    throw new Error("Selected gym plan does not belong to this gym");
                }
            }

            // Build update data
            const updateData: any = {
                updatedAt: new Date(),
            };

            if (name !== undefined) updateData.name = name;
            if (email !== undefined) updateData.email = email;
            if (phone !== undefined) updateData.phone = phone;
            if (planId !== undefined) updateData.planId = planId;

            // Update the invite
            const updatedInvite = await ctx.prisma.memberInvite.update({
                where: { id: inviteId },
                data: updateData,
                include: {
                    gym: true,
                    invitedByAdminProfile: {
                        include: {
                            user: true,
                        },
                    },
                    createdUser: true, // Include pre-created user
                },
            });

            // If there's a pre-created user, update their details too
            if (updatedInvite.createdUserId && updatedInvite.createdUser) {
                const userUpdateData: any = {};
                if (name !== undefined) userUpdateData.name = name;
                if (email !== undefined) userUpdateData.email = email;
                if (phone !== undefined) userUpdateData.phone = phone;

                await ctx.prisma.user.update({
                    where: { id: updatedInvite.createdUserId },
                    data: userUpdateData,
                });
            }

            return {
                success: true,
                message: "Member invite updated successfully",
                data: updatedInvite,
            };
        },
        {
            operationName: "updateMemberInvite",
            userId: ctx.user.id,
            requestId: "update-invite",
        }
    );
}
