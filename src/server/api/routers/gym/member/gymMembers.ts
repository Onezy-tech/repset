import { z } from "zod";
import { router, protectedProcedure } from "@/server/trpc";
import { AuthenticationError } from "@/lib/errors";
import { getMembers } from "@/server/services/gym/member/getMembers";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

const getMembersInput = z.object({
  gymId: z.string(),
  search: z.string().optional(),
  status: z.array(z.string()).optional(),
  planIds: z.array(z.string()).optional(),
  sortBy: z
    .enum(["name", "joinDate", "lastCheckIn", "totalVisits", "plan"])
    .optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  limit: z.number().min(1).max(100).optional(),
  offset: z.number().min(0).optional(),
});

export const gymMembersRouter = router({
  // Get all members for a gym
  getMembers: protectedProcedure
    .input(getMembersInput)
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              context: { operation: "getMembers" },
            });
          }

          const result = await getMembers(
            {
              prisma: ctx.prisma,
              user: ctx.user,
            },
            input.gymId,
            {
              search: input.search,
              status: input.status,
              planIds: input.planIds,
              sortBy: input.sortBy,
              sortOrder: input.sortOrder,
              limit: input.limit,
              offset: input.offset,
            }
          );

          return {
            success: true,
            data: result,
          };
        },
        {
          operationName: "getMembers",
          userId: ctx.user?.id,
        }
      );
    }),

  // Get member statistics for a gym
  getMemberStats: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              context: { operation: "getMemberStats" },
            });
          }

          // Get all members for stats calculation
          const result = await getMembers(
            {
              prisma: ctx.prisma,
              user: ctx.user,
            },
            input.gymId,
            { limit: 1000 } // Get all members for stats
          );

          const members = result.members;
          const totalMembers = members.length;
          const activeMembers = members.filter(
            (m) => m.status === "active"
          ).length;
          const monthlyRevenue = members
            .filter((m) => m.status === "active")
            .reduce((sum, m) => sum + (m.plan?.price || 0), 0);
          const avgVisitsPerMonth =
            totalMembers > 0
              ? Math.round(
                  members.reduce((sum, m) => sum + (m.monthlyVisits || 0), 0) /
                    totalMembers
                )
              : 0;

          return {
            success: true,
            data: {
              totalMembers,
              activeMembers,
              monthlyRevenue,
              avgVisitsPerMonth,
              expiredMembers: members.filter((m) => m.status === "expired")
                .length,
              suspendedMembers: members.filter((m) => m.status === "suspended")
                .length,
            },
          };
        },
        {
          operationName: "getMemberStats",
          userId: ctx.user?.id,
        }
      );
    }),
});
