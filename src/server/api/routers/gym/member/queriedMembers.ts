import { AuthenticationError } from "@/lib/errors";
import {
    createQueriedMember,
    deleteQueriedMember,
    getQueriedMembers,
    requeryQueriedMember,
    updateQueriedMember,
} from "@/server/services/gym/member/queriedMembers";
import { createApiResponse, withServiceErrorHandling } from "@/server/utils/errorHandling";
import { protectedProcedure, router } from "../../../trpc";
import {
    createQueriedMemberInput,
    deleteQueriedMemberInput,
    getQueriedMembersInput,
    requeryQueriedMemberInput,
    updateQueriedMemberInput,
} from "../gymSchema";

export const queriedMembersRouter = router({
    create: protectedProcedure
        .input(createQueriedMemberInput)
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated", {
                            requestId: ctx.requestId,
                            context: { operation: "createQueriedMember" }
                        });
                    }

                    const queriedMember = await createQueriedMember(
                        { prisma: ctx.prisma, user: { id: ctx.user.id } },
                        {
                            gymId: String(input.gymId),
                            name: String(input.name),
                            phone: String(input.phone),
                            email: input.email ? String(input.email) : undefined,
                            notes: input.notes ? String(input.notes) : undefined,
                            addedByAdminProfileId: String(input.addedByAdminProfileId),
                        }
                    );

                    return createApiResponse(queriedMember, "Queried member created successfully");
                },
                { operationName: "createQueriedMember", userId: ctx.user?.id, requestId: ctx.requestId }
            );
        }),

    getAll: protectedProcedure
        .input(getQueriedMembersInput)
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated", {
                            requestId: ctx.requestId,
                            context: { operation: "getQueriedMembers" }
                        });
                    }

                    const queriedMembers = await getQueriedMembers(
                        { prisma: ctx.prisma, user: { id: ctx.user.id } },
                        input.gymId,
                        {
                            search: input.search,
                            startDate: input.startDate,
                            endDate: input.endDate,
                            page: input.page,
                            limit: input.limit,
                            sortBy: input.sortBy,
                            sortOrder: input.sortOrder
                        }
                    );

                    return createApiResponse(queriedMembers, "Queried members retrieved successfully");
                },
                { operationName: "getQueriedMembers", userId: ctx.user?.id, requestId: ctx.requestId }
            );
        }),

    update: protectedProcedure
        .input(updateQueriedMemberInput)
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated", {
                            requestId: ctx.requestId,
                            context: { operation: "updateQueriedMember" }
                        });
                    }

                    const queriedMember = await updateQueriedMember(
                        { prisma: ctx.prisma, user: { id: ctx.user.id } },
                        {
                            id: String(input.id),
                            name: input.name ? String(input.name) : undefined,
                            phone: input.phone ? String(input.phone) : undefined,
                            email: input.email ? String(input.email) : undefined,
                            notes: input.notes ? String(input.notes) : undefined,
                        }
                    );

                    return createApiResponse(queriedMember, "Queried member updated successfully");
                },
                { operationName: "updateQueriedMember", userId: ctx.user?.id, requestId: ctx.requestId }
            );
        }),

    delete: protectedProcedure
        .input(deleteQueriedMemberInput)
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated", {
                            requestId: ctx.requestId,
                            context: { operation: "deleteQueriedMember" }
                        });
                    }

                    const result = await deleteQueriedMember(
                        { prisma: ctx.prisma, user: { id: ctx.user.id } },
                        String(input.id)
                    );

                    return createApiResponse(result, "Queried member deleted successfully");
                },
                { operationName: "deleteQueriedMember", userId: ctx.user?.id, requestId: ctx.requestId }
            );
        }),

    requery: protectedProcedure
        .input(requeryQueriedMemberInput)
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated", {
                            requestId: ctx.requestId,
                            context: { operation: "requeryQueriedMember" }
                        });
                    }

                    const result = await requeryQueriedMember(
                        { prisma: ctx.prisma, user: { id: ctx.user.id } },
                        String(input.id),
                        String(input.gymId)
                    );

                    return createApiResponse(result, "Requery sent successfully");
                },
                { operationName: "requeryQueriedMember", userId: ctx.user?.id, requestId: ctx.requestId }
            );
        }),
});
