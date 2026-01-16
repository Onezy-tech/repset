import { prisma } from "@/db";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

interface ServiceContext {
    prisma: typeof prisma;
    user: { id: string };
}

interface GetQueriedMembersOptions {
    sortBy?: "createdAt" | "updatedAt" | "name";
    sortOrder?: "asc" | "desc";
}

export async function getQueriedMembers(
    ctx: ServiceContext,
    gymId: string,
    options: GetQueriedMembersOptions = {}
) {
    return withServiceErrorHandling(
        async () => {
            const { sortBy = "createdAt", sortOrder = "desc" } = options;

            const adminProfile = await ctx.prisma.adminProfile.findFirst({
                where: { userId: ctx.user.id },
            });

            if (!adminProfile) {
                throw new Error("Admin profile not found");
            }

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
                throw new Error("You don't have permission to view queried members");
            }

            const queriedMembers = await ctx.prisma.queriedMember.findMany({
                where: { gymId },
                orderBy: { [sortBy]: sortOrder },
            });

            return queriedMembers;
        },
        { operationName: "getQueriedMembers", userId: ctx.user.id }
    );
}
