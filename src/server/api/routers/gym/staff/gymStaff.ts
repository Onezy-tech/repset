import { AuthenticationError } from "@/lib/errors";

import { GymRole } from "@/lib/prisma/generated/client";
import { getStaff } from "@/server/services/gym/staff/getStaff";
import { getStaffById } from "@/server/services/gym/staff/getStaffById";
import { protectedProcedure, router } from "@/server/trpc";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { z } from "zod";

const getStaffInput = z.object({
  gymId: z.string(),
  search: z.string().optional(),
  status: z.array(z.string()).optional(),
  roles: z.array(z.nativeEnum(GymRole)).optional(),
  sortBy: z.enum(["name", "role", "startDate", "salary"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  limit: z.number().min(1).max(100).optional(),
  offset: z.number().min(0).optional(),
});

export const gymStaffRouter = router({
  // Get all staff for a gym
  getStaff: protectedProcedure
    .input(getStaffInput)
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "getStaff" },
            });
          }

          const result = await getStaff(
            {
              prisma: ctx.prisma,
              user: ctx.user,
            },
            input.gymId,
            {
              search: input.search,
              status: input.status,
              roles: input.roles,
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
          operationName: "getStaff",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Get individual staff member details
  getStaffById: protectedProcedure
    .input(z.object({ staffId: z.string() }))
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "getStaffById" },
            });
          }

          return await getStaffById(
            {
              prisma: ctx.prisma,
              user: ctx.user,
            },
            input.staffId
          );
        },
        {
          operationName: "getStaffById",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Get staff statistics for a gym
  getStaffStats: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "getStaffStats" },
            });
          }

          try {
            // Get all staff for stats calculation with error handling
            const result = await getStaff(
              {
                prisma: ctx.prisma,
                user: ctx.user,
              },
              input.gymId,
              { limit: 1000 } // Get all staff for stats
            );

            const staff = result.staff || [];
            const totalStaff = staff.length;
            const activeStaff = staff.filter((s) => s.status === "active").length;
            const pendingStaff = staff.filter(
              (s) => s.status === "pending"
            ).length;
            const inactiveStaff = staff.filter(
              (s) => s.status === "inactive"
            ).length;

            // Calculate average salary (only for staff with salary data)
            const staffWithSalary = staff.filter((s) => s.salary && s.salary > 0);
            const avgSalary =
              staffWithSalary.length > 0
                ? Math.round(
                  staffWithSalary.reduce((sum, s) => sum + (s.salary || 0), 0) /
                  staffWithSalary.length
                )
                : 0;

            return {
              success: true,
              data: {
                totalStaff,
                activeStaff,
                pendingStaff,
                inactiveStaff,
                avgSalary,
                adminCount: staff.filter((s) => s.role === GymRole.ADMIN).length,
                staffCount: staff.filter((s) => s.role === GymRole.STAFF).length,
              },
            };
          } catch (error) {
            console.error('Error in getStaffStats:', error);
            // Return default stats if there's an error
            return {
              success: false,
              data: {
                totalStaff: 0,
                activeStaff: 0,
                pendingStaff: 0,
                inactiveStaff: 0,
                avgSalary: 0,
                adminCount: 0,
                staffCount: 0,
              },
              error: error instanceof Error ? error.message : 'Failed to load staff statistics'
            };
          }
        },
        {
          operationName: "getStaffStats",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),
});
