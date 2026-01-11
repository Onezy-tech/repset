import { prisma } from "@/db";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

interface ServiceContext {
    prisma: typeof prisma;
    user: {
        id: string;
    };
}

interface SoftDeleteMemberData {
    memberId: string;
    gymId: string;
    reason?: string;
}

/**
 * Soft delete a member from a gym
 * This removes their access but preserves all historical data
 */
export async function softDeleteMember(
    ctx: ServiceContext,
    data: SoftDeleteMemberData
) {
    return withServiceErrorHandling(
        async () => {
            const { memberId, gymId, reason } = data;

            // Get the admin profile for the current user
            const adminProfile = await ctx.prisma.adminProfile.findFirst({
                where: {
                    userId: ctx.user.id,
                },
            });

            if (!adminProfile) {
                throw new Error("Admin profile not found");
            }

            // Check if admin has permission to delete members from this gym
            const gymAccess = await ctx.prisma.gym.findFirst({
                where: {
                    id: gymId,
                    OR: [
                        { creatorId: adminProfile.id },
                        { admins: { some: { id: adminProfile.id } } },
                    ],
                },
            });

            if (!gymAccess) {
                throw new Error("You don't have permission to delete members from this gym");
            }

            // Get the member's user record
            const user = await ctx.prisma.user.findUnique({
                where: { id: memberId },
                include: {
                    memberProfile: {
                        include: {
                            gymSubscriptions: {
                                where: {
                                    plan: {
                                        gymId,
                                    },
                                },
                                include: {
                                    plan: true,
                                },
                            },
                        },
                    },
                    userRoles: {
                        where: { gymId },
                    },
                },
            });

            if (!user) {
                throw new Error("Member not found");
            }

            if (!user.memberProfile) {
                throw new Error("Member profile not found");
            }

            // Check if user has any active subscriptions in this gym
            const hasActiveSubscription = user.memberProfile.gymSubscriptions.some(
                (sub) => sub.status === "ACTIVE"
            );

            // Perform soft delete in a transaction
            await ctx.prisma.$transaction(async (tx) => {
                // 1. Cancel all active subscriptions for this gym
                if (hasActiveSubscription) {
                    await tx.gymSubscription.updateMany({
                        where: {
                            memberProfileId: user.memberProfile!.id,
                            plan: {
                                gymId,
                            },
                            status: "ACTIVE",
                        },
                        data: {
                            status: "CANCELLED",
                            lastStatusChange: new Date(),
                            statusChangedBy: adminProfile.id,
                        },
                    });
                }

                // 2. Remove user role for this gym
                await tx.userRole.deleteMany({
                    where: {
                        userId: user.id,
                        gymId,
                    },
                });

                // 3. Create a security audit log entry
                await tx.securityAuditLog.create({
                    data: {
                        userId: ctx.user.id,
                        action: "DELETE",
                        resource: "MEMBER",
                        resourceId: memberId,
                        gymId,
                        result: "ALLOWED",
                        reason: reason || "Member soft delete",
                        ipAddress: "0.0.0.0", // TODO: Get actual IP from request
                        userAgent: "Admin Panel",
                        severity: "MEDIUM",
                        metadata: {
                            memberName: user.name,
                            memberEmail: user.email,
                            deletedBy: adminProfile.id,
                            deletedAt: new Date().toISOString(),
                        },
                    },
                });
            });

            return {
                success: true,
                message: "Member removed successfully. All data has been preserved.",
                data: {
                    memberId,
                    gymId,
                    deletedAt: new Date(),
                },
            };
        },
        {
            operationName: "softDeleteMember",
            userId: ctx.user.id,
            requestId: "soft-delete-member",
        }
    );
}
