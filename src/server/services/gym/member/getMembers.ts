import { InviteStatus, SubscriptionStatus } from "@/lib/prisma/generated/client";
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
      let memberInvites: any[] = [];

      try {
        // Try to fetch member invites using Prisma ORM
        memberInvites = await ctx.prisma.memberInvite.findMany({
          where: {
            createdMemberProfileId: {
              in: memberIds
            }
          },
          select: {
            createdMemberProfileId: true,
            inviteStatus: true,
            createdAt: true,
            updatedAt: true,
          }
        });

        // Transform to match expected format
        memberInvites = memberInvites.map(invite => ({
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

        // Calculate financial information with enhanced error handling
        let planPrice = 0;
        let totalPaid = 0;
        let outstandingAmount = 0;

        try {
          // Get plan price (original price before any discounts)
          planPrice = typeof activeSubscription?.plan?.price === 'number' ? activeSubscription.plan.price : 0;

          if (activeSubscription?.payments && activeSubscription.payments.length > 0) {
            // Calculate total paid from CAPTURED payments only (using actual payment amounts)
            totalPaid = activeSubscription.payments
              .filter(payment => payment.status === 'CAPTURED')
              .reduce((sum, payment) => {
                // Use finalAmount (after discount) if available, otherwise fall back to amount
                const paymentAmount = typeof payment.finalAmount === 'number'
                  ? payment.finalAmount
                  : typeof payment.amount === 'number'
                    ? payment.amount
                    : 0;
                return sum + paymentAmount;
              }, 0);

            // For outstanding calculation, compare total payments against plan price
            // This matches the subscription management service logic
            // If payments (including discounted amounts) >= plan price, then fully paid
            outstandingAmount = Math.max(0, planPrice - totalPaid);

            // Handle the case where the member got a discount but paid the discounted amount
            // Check if there's a discount and if payments cover the discounted amount
            const latestPayment = activeSubscription.payments[0];
            if (latestPayment &&
              typeof latestPayment.discountAmount === 'number' &&
              latestPayment.discountAmount > 0) {

              // Calculate what the member actually owes after discount
              let discountedPrice = planPrice;

              if (typeof latestPayment.finalAmount === 'number' && latestPayment.finalAmount > 0) {
                // If finalAmount exists, that's what the member owes
                discountedPrice = latestPayment.finalAmount;
              } else if (typeof latestPayment.originalAmount === 'number') {
                // Calculate discounted price from original amount minus discount
                discountedPrice = Math.max(0, latestPayment.originalAmount - latestPayment.discountAmount);
              } else {
                // Fallback: subtract discount from plan price
                discountedPrice = Math.max(0, planPrice - latestPayment.discountAmount);
              }

              // Outstanding = discounted price - total paid
              // If member paid the discounted amount, outstanding should be 0
              outstandingAmount = Math.max(0, discountedPrice - totalPaid);
            }
          } else {
            // No payments recorded yet
            // Use subscription's totalPaid field if available
            totalPaid = typeof activeSubscription?.totalPaid === 'number' ? activeSubscription.totalPaid : 0;

            // Prefer the subscription's stored outstanding amount if it exists and is valid
            // This handles cases where the subscription was manually adjusted or recalculated
            if (activeSubscription &&
              typeof activeSubscription.outstandingAmount === 'number' &&
              !isNaN(activeSubscription.outstandingAmount)) {
              outstandingAmount = Math.max(0, activeSubscription.outstandingAmount);
            } else {
              // Calculate as plan price minus any recorded payments
              outstandingAmount = Math.max(0, planPrice - totalPaid);
            }
          }

          // Final validation: if subscription has stored outstanding amount that differs significantly
          // from our calculation, prefer the stored value (it might have been manually adjusted)
          if (activeSubscription &&
            typeof activeSubscription.outstandingAmount === 'number' &&
            !isNaN(activeSubscription.outstandingAmount) &&
            Math.abs(outstandingAmount - activeSubscription.outstandingAmount) > 0.01) {

            // Log the discrepancy for debugging
            // Use stored value if it seems more accurate (e.g., manually adjusted)
            outstandingAmount = Math.max(0, activeSubscription.outstandingAmount);
          }

          // Ensure all values are valid numbers
          planPrice = isNaN(planPrice) ? 0 : Math.max(0, planPrice);
          totalPaid = isNaN(totalPaid) ? 0 : Math.max(0, totalPaid);
          outstandingAmount = isNaN(outstandingAmount) ? 0 : Math.max(0, outstandingAmount);

        } catch (error) {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error calculating financial data for member ${profile.id}:`, error);
          planPrice = 0;
          totalPaid = 0;
          outstandingAmount = 0;
        }

        // Extract discount information from latest payment with error handling
        let discountInfo = {
          hasDiscount: false,
          discountAmount: 0,
          discountType: null as string | null,
          originalAmount: planPrice,
          finalAmount: planPrice,
        };

        try {
          if (activeSubscription?.payments && activeSubscription.payments.length > 0) {
            const latestPayment = activeSubscription.payments[0];
            if (latestPayment?.discountAmount && typeof latestPayment.discountAmount === 'number' && latestPayment.discountAmount > 0) {
              discountInfo = {
                hasDiscount: true,
                discountAmount: latestPayment.discountAmount,
                discountType: latestPayment.discountType || null,
                originalAmount: typeof latestPayment.originalAmount === 'number' ? latestPayment.originalAmount : latestPayment.amount,
                finalAmount: typeof latestPayment.finalAmount === 'number' ? latestPayment.finalAmount : latestPayment.amount,
              };
            }
          }
        } catch (error) {
          // Keep default discountInfo values
        }

        // Determine invite status with error handling
        let inviteStatus = "direct";
        let inviteDate = null;
        let inviteAcceptedDate = null;

        try {
          // Use the included memberInvites relation first, fallback to separate query
          const memberInvite = (profile as any).memberInvites?.[0] || memberInvites.find(
            (invite: any) => invite.memberProfileId === profile.id
          );

          if (memberInvite) {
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
        } catch (error) {
          inviteStatus = "direct"; // Default to direct if invite processing fails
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
      const transformedQueryMembers = queryMembers.map((qm) => ({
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
        status: "queried" as any,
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
        inviteStatus: "queried" as any,
        inviteDate: qm.createdAt,
        inviteAcceptedDate: null,
        plan: null,
        subscription: null,
        createdAt: qm.createdAt,
        updatedAt: qm.updatedAt,
      }));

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
