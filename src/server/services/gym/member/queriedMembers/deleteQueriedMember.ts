import { prisma } from "@/db";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

interface ServiceContext {
    prisma: typeof prisma;
    user: {
        id: string;
    };
}

/**
 * Delete a queried member
 */
export async function deleteQueriedMember(
    ctx: ServiceContext,
    id: string
) {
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

            // Get the queried member
            const queriedMember = await ctx.prisma.queriedMember.findUnique({
                where: { id },
            });

            if (!queriedMember) {
                throw new Error("Queried member not found");
            }

            // Check if admin has permission for this gym
            const gymAccess = await ctx.prisma.gym.findFirst({
                where: {
                    id: queriedMember.gymId,
                    OR: [
                        { creatorId: adminProfile.id },
                        { admins: { some: { id: adminProfile.id } } },
                    ],
                },
            });

            if (!gymAccess) {
                throw new Error("You don't have permission to delete queried members for this gym");
            }

            // Delete the queried member
            await ctx.prisma.queriedMember.delete({
                where: { id },
            });

            return { success: true, message: "Queried member deleted successfully" };
        },
        {
            operationName: "deleteQueriedMember",
            userId: ctx.user.id,
        }
    );
}
