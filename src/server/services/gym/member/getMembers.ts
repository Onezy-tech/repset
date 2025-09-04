import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { ServiceContext } from "@/types/service";
import { SubscriptionStatus } from "@prisma/client";

export interface GetMembersOptions {
  search?: string;
  status?: string[];
  planIds?: string[];
  sortBy?: "name" | "joinDate" | "lastCheckIn" | "totalVisits" | "plan";
  sortOrder?: "asc" | "desc";
  limit?: number;
  offset?: number;
}

export async function getMembers(
  ctx: ServiceContext,
  gymId: string,
  options: GetMembersOptions = {}
) {
  return withServiceErrorHandling(
    async () => {
      const {
        search,
        status,
        planIds,
        sortBy = "name",
        sortOrder = "asc",
        limit = 50,
        offset = 0,
      } = options;

      // Build where clause
      const whereClause: any = {
        gymSubscriptions: {
          some: {
            plan: {
              gymId: gymId,
            },
          },
        },
      };

      // Add search filter
      if (search) {
        whereClause.user = {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        };
      }

      // Get member profiles with subscriptions
      let memberProfiles = await ctx.prisma.memberProfile.findMany({
        where: whereClause,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              imageUrl: true,
              createdAt: true,
              updatedAt: true,
            },
          },
          gymSubscriptions: {
            where: {
              plan: {
                gymId: gymId,
              },
            },
            include: {
              plan: {
                include: {
                  gym: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
              payments: {
                orderBy: {
                  createdAt: "desc",
                },
                take: 1,
              },
            },
            orderBy: {
              createdAt: "desc",
            },
          },
        },
        skip: offset,
        take: limit,
      });

      // Filter by subscription status if provided
      if (status && status.length > 0) {
        memberProfiles = memberProfiles.filter((profile) =>
          profile.gymSubscriptions.some((sub) =>
            status.includes(sub.status.toLowerCase())
          )
        );
      }

      // Filter by plan IDs if provided
      if (planIds && planIds.length > 0) {
        memberProfiles = memberProfiles.filter((profile) =>
          profile.gymSubscriptions.some((sub) => planIds.includes(sub.planId))
        );
      }

      // Get attendance data for each member
      const userIds = memberProfiles.map((profile) => profile.user.id);
      const attendanceData = await ctx.prisma.attendance.groupBy({
        by: ["userId"],
        where: {
          userId: {
            in: userIds,
          },
          gymId: gymId,
        },
        _count: {
          id: true,
        },
        _max: {
          checkInAt: true,
        },
      });

      // Get monthly attendance data
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const monthlyAttendanceData = await ctx.prisma.attendance.groupBy({
        by: ["userId"],
        where: {
          userId: {
            in: userIds,
          },
          gymId: gymId,
          checkInAt: {
            gte: thirtyDaysAgo,
          },
        },
        _count: {
          id: true,
        },
      });

      // Transform data to match the expected format
      const members = memberProfiles.map((profile) => {
        const activeSubscription =
          profile.gymSubscriptions.find(
            (sub) => sub.status === SubscriptionStatus.ACTIVE
          ) || profile.gymSubscriptions[0];

        const attendance = attendanceData.find(
          (att) => att.userId === profile.user.id
        );
        const monthlyAttendance = monthlyAttendanceData.find(
          (att) => att.userId === profile.user.id
        );

        // Determine member status based on subscription
        let memberStatus = "expired";
        if (activeSubscription) {
          if (activeSubscription.status === SubscriptionStatus.ACTIVE) {
            if (
              activeSubscription.currentPeriodEnd &&
              activeSubscription.currentPeriodEnd > new Date()
            ) {
              memberStatus = "active";
            }
          } else if (
            activeSubscription.status === SubscriptionStatus.INACTIVE
          ) {
            memberStatus = "suspended";
          }
        }

        // Determine payment status
        let paymentStatus = "failed";
        if (
          activeSubscription?.payments &&
          activeSubscription.payments.length > 0
        ) {
          const lastPayment = activeSubscription.payments[0];
          if (lastPayment) {
            switch (lastPayment.status) {
              case "CAPTURED":
                paymentStatus = "paid";
                break;
              case "PENDING":
              case "AUTHORIZED":
                paymentStatus = "pending";
                break;
              default:
                paymentStatus = "failed";
            }
          }
        }

        return {
          id: profile.id,
          user: profile.user,
          gymId: gymId,
          joinDate: activeSubscription?.startDate || profile.createdAt,
          status: memberStatus,
          avatar: profile.user.imageUrl,
          lastCheckIn: attendance?._max?.checkInAt || null,
          totalVisits: attendance?._count?.id || 0,
          renewalDate: activeSubscription?.currentPeriodEnd || null,
          paymentStatus,
          monthlyVisits: monthlyAttendance?._count?.id || 0,
          averageSessionDuration: 60, // TODO: Calculate from actual session data
          plan: activeSubscription?.plan
            ? {
                id: activeSubscription.plan.id,
                name: activeSubscription.plan.name,
                price: activeSubscription.plan.price,
                gymId: activeSubscription.plan.gymId,
                isActive: true,
                createdAt: activeSubscription.plan.createdAt,
                updatedAt: activeSubscription.plan.updatedAt,
                benefits: activeSubscription.plan.benefits,
              }
            : null,
          subscription: activeSubscription
            ? {
                id: activeSubscription.id,
                memberId: activeSubscription.memberProfileId,
                planId: activeSubscription.planId,
                status: activeSubscription.status,
                startDate: activeSubscription.startDate,
                endDate: activeSubscription.currentPeriodEnd,
                autoRenew: true, // TODO: Add autoRenew field to schema
                createdAt: activeSubscription.createdAt,
                updatedAt: activeSubscription.updatedAt,
              }
            : null,
          createdAt: profile.createdAt,
          updatedAt: profile.updatedAt,
        };
      });

      // Sort members
      members.sort((a, b) => {
        let aValue: any, bValue: any;

        switch (sortBy) {
          case "name":
            aValue = a.user.name || "";
            bValue = b.user.name || "";
            break;
          case "joinDate":
            aValue = new Date(a.joinDate);
            bValue = new Date(b.joinDate);
            break;
          case "lastCheckIn":
            aValue = a.lastCheckIn ? new Date(a.lastCheckIn) : new Date(0);
            bValue = b.lastCheckIn ? new Date(b.lastCheckIn) : new Date(0);
            break;
          case "totalVisits":
            aValue = a.totalVisits;
            bValue = b.totalVisits;
            break;
          case "plan":
            aValue = a.plan?.name || "";
            bValue = b.plan?.name || "";
            break;
          default:
            aValue = a.user.name || "";
            bValue = b.user.name || "";
        }

        if (sortOrder === "desc") {
          return aValue < bValue ? 1 : -1;
        }
        return aValue > bValue ? 1 : -1;
      });

      // Get total count for pagination
      const totalCount = await ctx.prisma.memberProfile.count({
        where: whereClause,
      });

      return {
        members,
        pagination: {
          total: totalCount,
          limit,
          offset,
          hasMore: offset + limit < totalCount,
        },
      };
    },
    {
      operationName: "getMembers",
      userId: ctx.user.id,
    }
  );
}
