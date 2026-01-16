import { prisma } from "@/db";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

interface ServiceContext {
    prisma: typeof prisma;
    user: { id: string };
}

interface GetQueriedMembersOptions {
    search?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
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
            const { search, startDate, endDate, page = 1, limit = 12, sortBy = "createdAt", sortOrder = "desc" } = options;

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

            // Build where clause with filters
            const whereClause: any = { gymId };

            // Search filter
            if (search) {
                whereClause.OR = [
                    { name: { contains: search, mode: 'insensitive' } },
                    { phone: { contains: search } },
                    { email: { contains: search, mode: 'insensitive' } },
                ];
            }

            // Date range filter
            if (startDate || endDate) {
                whereClause.createdAt = {};
                if (startDate) {
                    whereClause.createdAt.gte = startDate;
                }
                if (endDate) {
                    // Set to end of day
                    const endOfDay = new Date(endDate);
                    endOfDay.setHours(23, 59, 59, 999);
                    whereClause.createdAt.lte = endOfDay;
                }
            }

            // Get total count for pagination
            const total = await ctx.prisma.queriedMember.count({
                where: whereClause,
            });

            // Calculate pagination
            const skip = (page - 1) * limit;
            const totalPages = Math.ceil(total / limit);

            const queriedMembers = await ctx.prisma.queriedMember.findMany({
                where: whereClause,
                orderBy: { [sortBy]: sortOrder },
                skip,
                take: limit,
            });

            return {
                data: queriedMembers,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages,
                },
            };
        },
        { operationName: "getQueriedMembers", userId: ctx.user.id }
    );
}
