import { AuthenticationError } from "@/lib/errors";
import { getMembers } from "@/server/services/gym/member/getMembers";

import { protectedProcedure, router } from "@/server/trpc";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { z } from "zod";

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

  // New filter parameters
  outstandingAmountFilter: z.enum(["all", "has_outstanding", "no_outstanding", "high_amount"]).optional(),
  inviteStatusFilter: z.enum(["all", "pending", "accepted", "expired", "direct", "queried"]).optional(),
  hasDiscount: z.boolean().optional(),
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
              outstandingAmountFilter: input.outstandingAmountFilter,
              inviteStatusFilter: input.inviteStatusFilter,
              hasDiscount: input.hasDiscount,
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

  // Get individual member details
  getMemberById: protectedProcedure
    .input(z.object({
      gymId: z.string(),
      memberId: z.string()
    }))
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              context: { operation: "getMemberById" },
            });
          }

          const memberProfile = await ctx.prisma.memberProfile.findFirst({
            where: {
              id: input.memberId,
              gymSubscriptions: {
                some: {
                  plan: {
                    gymId: input.gymId,
                  },
                },
              },
            },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  phone: true,
                  imageUrl: true,
                  createdAt: true,
                },
              },
              gymSubscriptions: {
                where: {
                  plan: {
                    gymId: input.gymId,
                  },
                },
                include: {
                  plan: true,
                  payments: {
                    orderBy: {
                      createdAt: "desc",
                    },
                    take: 5,
                  },
                },
                orderBy: {
                  createdAt: "desc",
                },
              },
              measurements: {
                include: {
                  type: true,
                },
                orderBy: {
                  recordedAt: "desc",
                },
                take: 12,
              },
            },
          });

          if (!memberProfile) {
            throw new Error("Member not found");
          }

          // Get attendance data (including biometric check-ins)
          const attendanceData = await ctx.prisma.attendance.findMany({
            where: {
              userId: memberProfile.user.id,
              gymId: input.gymId,
            },
            orderBy: {
              checkInAt: "desc",
            },
            take: 10,
          });

          // Count total visits (including biometric)
          const totalVisits = await ctx.prisma.attendance.count({
            where: {
              userId: memberProfile.user.id,
              gymId: input.gymId,
            },
          });

          // Get this week's attendance
          const weekStart = new Date();
          weekStart.setDate(weekStart.getDate() - weekStart.getDay());
          weekStart.setHours(0, 0, 0, 0);

          const thisWeekVisits = await ctx.prisma.attendance.count({
            where: {
              userId: memberProfile.user.id,
              gymId: input.gymId,
              checkInAt: {
                gte: weekStart,
              },
            },
          });

          const activeSubscription = memberProfile.gymSubscriptions.find(
            sub => sub.status === 'ACTIVE'
          ) || memberProfile.gymSubscriptions[0];

          return {
            success: true,
            data: {
              id: memberProfile.id,
              name: memberProfile.name || memberProfile.user.name || 'Unknown',
              email: memberProfile.email || memberProfile.user.email,
              phone: memberProfile.phone || memberProfile.user.phone,
              avatar: memberProfile.user.imageUrl,
              joinDate: activeSubscription?.startDate || memberProfile.createdAt,
              dateOfBirth: memberProfile.dateOfBirth,
              address: memberProfile.address,
              emergencyContact: {
                name: memberProfile.emergencyContact,
                phone: memberProfile.emergencyPhone,
                relationship: 'Emergency Contact',
              },
              plan: activeSubscription?.plan ? {
                id: activeSubscription.plan.id,
                name: activeSubscription.plan.name,
                price: activeSubscription.plan.price,
                duration: `${activeSubscription.plan.durationDays} days`,
              } : null,
              subscription: activeSubscription ? {
                status: activeSubscription.status.toLowerCase(),
                startDate: activeSubscription.startDate,
                currentPeriodEnd: activeSubscription.currentPeriodEnd,
                nextBilling: activeSubscription.nextBillingAt,
              } : null,
              lastCheckIn: attendanceData[0]?.checkInAt || null,
              totalVisits,
              classesThisWeek: thisWeekVisits,
              hasMeasurements: memberProfile.measurements.length > 0,
              hasDietPlan: false, // TODO: Implement diet plans
              hasRoutine: false, // TODO: Implement routines
              tags: [], // TODO: Implement member tags
              goals: memberProfile.fitnessGoals || [],
              medicalNotes: memberProfile.medicalConditions || '',
              recentAttendance: attendanceData.map(att => ({
                date: att.checkInAt,
                checkIn: att.checkInAt,
                checkOut: att.checkOutAt,
                duration: att.checkOutAt ?
                  Math.round((att.checkOutAt.getTime() - att.checkInAt.getTime()) / (1000 * 60)) + ' min' :
                  'Ongoing',
              })),
              recentPayments: activeSubscription?.payments.map(payment => ({
                id: payment.id,
                date: payment.createdAt,
                amount: payment.amount,
                status: payment.status.toLowerCase(),
                method: 'card', // TODO: Add payment method to schema
              })) || [],
              measurements: memberProfile.measurements.map(measurement => ({
                type: measurement.type.name,
                value: measurement.value.toString(),
                unit: measurement.unit || measurement.type.unit,
                date: measurement.recordedAt,
              })),
            },
          };
        },
        {
          operationName: "getMemberById",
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
          // Calculate actual monthly revenue from payments (current month)
          const currentMonth = new Date();
          const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
          const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0, 23, 59, 59, 999);

          const monthlyPayments = await ctx.prisma.payment.aggregate({
            where: {
              gymId: input.gymId,
              status: 'CAPTURED',
              planScope: 'GYM',
              gymSubscriptionId: { not: null }, // Only payments with valid subscription
              createdAt: {
                gte: monthStart,
                lte: monthEnd,
              },
            },
            _sum: {
              finalAmount: true,
            },
          });

          const monthlyRevenue = monthlyPayments._sum.finalAmount || 0;
          const avgVisitsPerMonth =
            totalMembers > 0
              ? Math.round(
                members.reduce((sum, m) => sum + (m.monthlyVisits || 0), 0) /
                totalMembers
              )
              : 0;

          // Calculate new statistics with enhanced validation
          const totalOutstandingAmount = members.reduce((sum, m) => {
            const outstanding = typeof m.outstandingAmount === 'number' ? m.outstandingAmount : 0;
            return sum + Math.max(0, outstanding);
          }, 0);
          const membersWithOutstanding = members.filter((m) => {
            const outstanding = typeof m.outstandingAmount === 'number' ? m.outstandingAmount : 0;
            return outstanding > 0;
          }).length;

          // Invite statistics - only count pending invites for "Invited Members"
          const invitedMembers = members.filter((m) => m.inviteStatus === "pending").length; // Only pending invites
          const pendingInvites = members.filter((m) => m.inviteStatus === "pending").length;
          const acceptedInvites = members.filter((m) => m.inviteStatus === "accepted").length;
          const expiredInvites = members.filter((m) => m.inviteStatus === "expired").length;

          // Discount statistics
          const membersWithDiscounts = members.filter((m) => m.hasDiscount).length;
          const totalDiscountAmount = members.reduce((sum, m) => sum + (m.discountAmount || 0), 0);
          const averageDiscount = membersWithDiscounts > 0 ? totalDiscountAmount / membersWithDiscounts : 0;

          // Query member statistics (this month) - from QueriedMember table
          const queriesThisMonth = await ctx.prisma.queriedMember.count({
            where: {
              gymId: input.gymId,
              createdAt: {
                gte: monthStart,
                lte: monthEnd,
              },
            },
          });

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

              // New statistics
              totalOutstandingAmount,
              membersWithOutstanding,
              invitedMembers,
              pendingInvites,
              acceptedInvites,
              expiredInvites,
              membersWithDiscounts,
              averageDiscount,
              queriesThisMonth,
            },
          };
        },
        {
          operationName: "getMemberStats",
          userId: ctx.user?.id,
        }
      );
    }),

  // Update member details
  updateMember: protectedProcedure
    .input(z.object({
      memberId: z.string(),
      gymId: z.string(),
      name: z.string().optional(),
      email: z.string().email().optional(),
      phone: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              context: { operation: "updateMember" },
            });
          }

          // Get the member profile
          const memberProfile = await ctx.prisma.memberProfile.findUnique({
            where: { id: input.memberId },
            include: {
              user: true,
            },
          });

          if (!memberProfile) {
            throw new Error("Member not found");
          }

          // Check if email is being changed and if it already exists
          if (input.email && input.email !== memberProfile.email) {
            const existingUser = await ctx.prisma.user.findUnique({
              where: { email: input.email },
            });

            if (existingUser && existingUser.id !== memberProfile.user.id) {
              throw new Error("A user with this email already exists");
            }
          }

          // Update both User and MemberProfile
          const updateData: any = {};
          if (input.name) updateData.name = input.name;
          if (input.email) updateData.email = input.email;
          if (input.phone) updateData.phone = input.phone;

          // Update User table
          await ctx.prisma.user.update({
            where: { id: memberProfile.user.id },
            data: updateData,
          });

          // Update MemberProfile table
          const updatedProfile = await ctx.prisma.memberProfile.update({
            where: { id: input.memberId },
            data: updateData,
          });

          return {
            success: true,
            message: "Member details updated successfully",
            data: {
              id: updatedProfile.id,
              name: updatedProfile.name,
              email: updatedProfile.email,
              phone: updatedProfile.phone,
            },
          };
        },
        {
          operationName: "updateMember",
          userId: ctx.user?.id,
        }
      );
    }),
});
