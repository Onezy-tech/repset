import { InviteStatus, SubscriptionStatus } from "@/lib/prisma/generated/client";
import { FinancialCalculationService } from "@/server/services/gym/financial/FinancialCalculationService";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { ServiceContext } from "@/types/service";

export interface GetMembersOptions {
  search?: string;
  status?: string[];
  planIds?: string[];
  sortBy?: "name" | "joinDate" | "lastCheckIn" | "totalVisits" | "plan";
  sortOrder?: "asc" | "desc";
  limit?: number;
  offset?: number;

  // New filter options
  outstandingAmountFilter?: "all" | "has_outstanding" | "no_outstanding" | "high_amount";
  inviteStatusFilter?: "all" | "pending" | "accepted" | "expired" | "direct" | "queried";
  hasDiscount?: boolean;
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

      // Get member profiles with subscriptions and invite data
      let memberProfiles = await ctx.prisma.memberProfile.findMany({
        where: whereClause,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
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
                take: 5, // Get more payment history for better financial calculations
                select: {
                  id: true,
                  amount: true,
                  status: true,
                  discountAmount: true,
                  discountType: true,
                  originalAmount: true,
                  finalAmount: true,
                  metadata: true,
                  createdAt: true,
                },
              },
            },
            orderBy: {
              createdAt: "desc",
            },
          },
          // Include member invites directly in the query
          memberInvites: {
            select: {
              id: true,
              inviteStatus: true,
              createdAt: true,
              updatedAt: true,
            },
            take: 1,
            orderBy: {
              createdAt: "desc",
            },
          },
        },
        skip: offset,
        take: limit,
      });

      // Get invite data for all members (if MemberInvite model exists)
      const memberIds = memberProfiles.map(profile => profile.id);
      const memberEmails = memberProfiles.map(profile => profile.user.email);
      let memberInvites: any[] = [];

      try {
        // Try to fetch member invites using Prisma ORM
        // Query by both createdMemberProfileId (for accepted invites) and email (for pending invites)
        memberInvites = await ctx.prisma.memberInvite.findMany({
          where: {
            gymId: gymId,
            OR: [
              {
                createdMemberProfileId: {
                  in: memberIds
                }
              },
              {
                email: {
                  in: memberEmails
                }
              }
            ]
          },
          select: {
            id: true,
            email: true,
            createdMemberProfileId: true,
            inviteStatus: true,
            createdAt: true,
            updatedAt: true,
          }
        });

        // Transform to match expected format
        memberInvites = memberInvites.map(invite => ({
          inviteId: invite.id,
          email: invite.email,
          memberProfileId: invite.createdMemberProfileId,
          inviteStatus: invite.inviteStatus,
          inviteDate: invite.createdAt,
          inviteAcceptedDate: invite.inviteStatus === 'ACCEPTED' ? invite.updatedAt : null,
        }));
      } catch (error) {
        // MemberInvite model doesn't exist or query failed, continue without invite data
        // Set all members to 'direct' invite status as fallback
        memberInvites = [];
      }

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
      const financialService = new FinancialCalculationService();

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

        // Calculate financial information across ALL subscriptions for this member
        // Requirements: 1.1, 1.2, 1.3, 10.3
        let totalOutstanding = 0;
        let totalPaidAcrossAll = 0;
        let totalDiscountsAcrossAll = 0;

        // Calculate outstanding for each subscription and sum them up
        profile.gymSubscriptions.forEach((subscription) => {
          const planPrice = subscription.plan?.price ?? 0;
          const financials = financialService.calculateFinancials({
            planPrice,
            payments: subscription.payments ?? [],
          });

          totalOutstanding += financials.outstandingAmount;
          totalPaidAcrossAll += financials.totalPaid;
          totalDiscountsAcrossAll += financials.totalDiscounts;
        });

        // Use active subscription's plan price for display
        const planPrice = activeSubscription?.plan?.price ?? 0;
        const totalPaid = totalPaidAcrossAll;
        const outstandingAmount = totalOutstanding;
        const totalDiscounts = totalDiscountsAcrossAll;

        // Extract discount information from latest payment
        let discountInfo = {
          hasDiscount: false,
          discountAmount: 0,
          discountType: null as string | null,
          originalAmount: planPrice,
          finalAmount: planPrice,
        };

        if (activeSubscription?.payments && activeSubscription.payments.length > 0) {
          const latestPayment = activeSubscription.payments[0];
          if (latestPayment?.discountAmount && latestPayment.discountAmount > 0) {
            discountInfo = {
              hasDiscount: true,
              discountAmount: latestPayment.discountAmount,
              discountType: latestPayment.discountType || null,
              originalAmount: latestPayment.originalAmount ?? latestPayment.amount,
              finalAmount: latestPayment.finalAmount ?? latestPayment.amount,
            };
          }
        }

        // Determine invite status
        let inviteStatus = "direct";
        let inviteDate = null;
        let inviteAcceptedDate = null;
        let inviteId = null;

        // Use the included memberInvites relation first, fallback to separate query
        // Match by memberProfileId OR by email (for pending invites)
        const includedInvite = (profile as any).memberInvites?.[0];
        const separateInvite = memberInvites.find(
          (invite: any) =>
            invite.memberProfileId === profile.id ||
            invite.email === profile.user.email
        );
        const memberInvite = includedInvite || separateInvite;

        if (memberInvite) {
          // For included invites, use 'id' directly; for separate query, use 'inviteId'
          inviteId = memberInvite.id || memberInvite.inviteId;
          inviteDate = memberInvite.createdAt || memberInvite.inviteDate;

          switch (memberInvite.inviteStatus) {
            case "PENDING":
              inviteStatus = "pending";
              break;
            case "ACCEPTED":
              inviteStatus = "accepted";
              inviteAcceptedDate = memberInvite.updatedAt || memberInvite.inviteAcceptedDate;
              break;
            case "DECLINED":
            case "EXPIRED":
              inviteStatus = "expired";
              break;
            case "QUERIED":
              inviteStatus = "queried";
              break;
            default:
              inviteStatus = "direct";
          }
        }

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
          biometricId: profile.biometricId,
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

          // Financial information
          outstandingAmount,
          totalPaid,
          originalPlanPrice: discountInfo.originalAmount || planPrice,
          hasDiscount: discountInfo.hasDiscount,
          discountAmount: discountInfo.discountAmount,
          discountType: discountInfo.discountType,
          originalAmount: discountInfo.originalAmount,
          finalAmount: discountInfo.finalAmount,
          lastPaymentDate: activeSubscription?.lastPaymentDate || null,

          // Invite information
          inviteStatus,
          inviteDate,
          inviteAcceptedDate,
          inviteId,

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

      // Fetch query members (QUERIED status) and add them to the list
      const queryMembers = await ctx.prisma.memberInvite.findMany({
        where: {
          gymId: gymId,
          inviteStatus: InviteStatus.QUERIED,
          ...(search ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
              { phone: { contains: search, mode: "insensitive" } },
            ],
          } : {}),
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      // Transform query members to match member format
      const transformedQueryMembers = queryMembers.map((qm) => {

        return {
          id: qm.id,
          user: {
            id: qm.id, // Use invite ID as user ID for query members
            name: qm.name || "",
            email: qm.email || "",
            phone: qm.phone || "",
            imageUrl: null,
            createdAt: qm.createdAt,
            updatedAt: qm.updatedAt,
          },
          gymId: gymId,
          joinDate: qm.createdAt,
          status: "none" as any, // No subscription status for queried members
          avatar: null,
          lastCheckIn: null,
          totalVisits: 0,
          renewalDate: null,
          paymentStatus: "pending" as any,
          monthlyVisits: 0,
          averageSessionDuration: 0,
          outstandingAmount: 0,
          totalPaid: 0,
          originalPlanPrice: 0,
          hasDiscount: false,
          discountAmount: 0,
          discountType: null,
          originalAmount: 0,
          finalAmount: 0,
          lastPaymentDate: null,
          inviteStatus: "queried",
          inviteDate: qm.createdAt,
          inviteAcceptedDate: null,
          plan: null,
          subscription: null,
          createdAt: qm.createdAt,
          updatedAt: qm.updatedAt,
        };
      });

      // Merge query members with regular members
      const allMembers = [...members, ...transformedQueryMembers];

      // Apply new filters
      let filteredMembers = allMembers;

      // Filter by outstanding amount
      if (options.outstandingAmountFilter && options.outstandingAmountFilter !== "all") {
        switch (options.outstandingAmountFilter) {
          case "has_outstanding":
            filteredMembers = filteredMembers.filter(member => member.outstandingAmount > 0);
            break;
          case "no_outstanding":
            filteredMembers = filteredMembers.filter(member => member.outstandingAmount === 0);
            break;
          case "high_amount":
            filteredMembers = filteredMembers.filter(member => member.outstandingAmount > 5000);
            break;
        }
      }

      // Filter by invite status
      if (options.inviteStatusFilter && options.inviteStatusFilter !== "all") {
        filteredMembers = filteredMembers.filter(member => member.inviteStatus === options.inviteStatusFilter);
      }

      // Filter by discount status
      if (options.hasDiscount !== undefined) {
        filteredMembers = filteredMembers.filter(member => member.hasDiscount === options.hasDiscount);
      }

      // Sort members
      filteredMembers.sort((a, b) => {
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
        members: filteredMembers,
        pagination: {
          total: filteredMembers.length, // Update total to reflect filtered count
          limit,
          offset,
          hasMore: offset + limit < filteredMembers.length,
        },
      };
    },
    {
      operationName: "getMembers",
      userId: ctx.user.id,
    }
  );
}
