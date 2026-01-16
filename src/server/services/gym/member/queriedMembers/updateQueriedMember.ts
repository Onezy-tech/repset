import { prisma } from "@/db";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

interface ServiceContext {
    prisma: typeof prisma;
    user: { id: string };
}

interface UpdateQueriedMemberData {
    id: string;
    name?: string;
    phone?: string;
    email?: string;
    notes?: string;
}

export async function updateQueriedMember(
    ctx: ServiceContext,
    data: UpdateQueriedMemberData
) {
    return withServiceErrorHandling(
        async () => {
            const { id, ...updateData } = data;

            const adminProfile = await ctx.prisma.adminProfile.findFirst({
                where: { userId: ctx.user.id },
            });

            if (!adminProfile) {
                throw new Error("Admin profile not found");
            }

            const queriedMember = await ctx.prisma.queriedMember.findUnique({
                where: { id },
            });

            if (!queriedMember) {
                throw new Error("Queried member not found");
            }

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
                throw new Error("You don't have permission to update this queried member");
            }

            const updated = await ctx.prisma.queriedMember.update({
                where: { id },
                data: updateData,
            });

            return updated;
        },
        { operationName: "updateQueriedMember", userId: ctx.user.id }
    );
}
