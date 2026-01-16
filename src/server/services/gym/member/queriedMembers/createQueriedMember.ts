import { prisma } from "@/db";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

interface ServiceContext {
    prisma: typeof prisma;
    user: { id: string };
}

interface CreateQueriedMemberData {
    gymId: string;
    name: string;
    phone: string;
    email?: string;
    notes?: string;
    addedByAdminProfileId: string;
}

export async function createQueriedMember(
    ctx: ServiceContext,
    data: CreateQueriedMemberData
) {
    return withServiceErrorHandling(
        async () => {
            const { gymId, name, phone, email, notes, addedByAdminProfileId } = data;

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
                throw new Error("You don't have permission to add queried members for this gym");
            }

            const queriedMember = await ctx.prisma.queriedMember.create({
                data: { gymId, name, phone, email, notes, addedByAdminProfileId },
            });

            return queriedMember;
        },
        { operationName: "createQueriedMember", userId: ctx.user.id }
    );
}
