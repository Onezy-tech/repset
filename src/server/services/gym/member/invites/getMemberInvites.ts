import { InviteStatus } from "@/lib/prisma/generated/client";
import { ServiceContext } from "@/server/types/serviceContext";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

export interface GetMemberInvitesOptions {
  status?: InviteStatus | InviteStatus[];
  sortBy?: 'createdAt' | 'updatedAt' | 'name' | 'email' | 'inviteStatus';
  sortOrder?: 'asc' | 'desc';
  includeExpired?: boolean;
}

export async function getMemberInvites(
  ctx: ServiceContext,
  gymId: string,
  options: GetMemberInvitesOptions = {}
) {
  return withServiceErrorHandling(
    async () => {
      // Get the admin profile for the current user
      const adminProfile = await ctx.prisma.adminProfile.findFirst({
        where: {
          userId: ctx.user.id,
        },
      });

      if (!adminProfile) {
        throw new Error("Admin profile not found");
      }

      // Check if admin has permission to view invites for this gym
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
        throw new Error("You don't have permission to view invites for this gym");
      }

      // Build where clause with filtering options
      const whereClause: any = {
        gymId,
      };

      // Add status filtering with proper handling of expiration filter
      if (options.status) {
        if (Array.isArray(options.status)) {
          // If we have an array of statuses, use 'in' operator
          if (!options.includeExpired) {
            // Exclude EXPIRED from the array if not included
            const statusesWithoutExpired = options.status.filter(s => s !== InviteStatus.EXPIRED);
            if (statusesWithoutExpired.length > 0) {
              whereClause.inviteStatus = { in: statusesWithoutExpired };
            }
          } else {
            whereClause.inviteStatus = { in: options.status };
          }
        } else {
          // Single status - only apply if it's not EXPIRED or if we want to include expired
          if (options.status !== InviteStatus.EXPIRED || options.includeExpired) {
            whereClause.inviteStatus = options.status;
          }
        }
      } else if (!options.includeExpired) {
        // No specific status filter, but exclude expired
        whereClause.inviteStatus = {
          not: InviteStatus.EXPIRED,
        };
      }

      // Build order by clause
      const orderBy: any = {};
      const sortBy = options.sortBy || 'createdAt';
      const sortOrder = options.sortOrder || 'desc';
      orderBy[sortBy] = sortOrder;

      // Get all member invites for the gym with pre-created records
      const memberInvites = await ctx.prisma.memberInvite.findMany({
        where: whereClause,
        include: {
          gym: {
            select: {
              id: true,
              name: true,
            },
          },
          invitedByAdminProfile: {
            include: {
              user: {
                select: {
                  name: true,
                  email: true,
                },
              },
            },
          },
          // Include pre-created records for enhanced invite details
          createdUser: {
            select: {
              id: true,
              name: true,
              email: true,
              clerkId: true,
            },
          },
          createdMemberProfile: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              dateOfBirth: true,
              gender: true,
              address: true,
              emergencyContact: true,
              emergencyPhone: true,
            },
          },
          createdSubscription: {
            select: {
              id: true,
              status: true,
              startDate: true,
              currentPeriodEnd: true,
              createdAt: true,
              updatedAt: true,
              plan: {
                select: {
                  id: true,
                  name: true,
                  price: true,
                  durationDays: true,
                },
              },
            },
          },
          createdPayment: {
            select: {
              id: true,
              amount: true,
              currency: true,
              status: true,
              providerOrderId: true,
              providerPaymentId: true,
              metadata: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
        orderBy,
      });

      // Enhance the response with computed fields for better UI experience
      const enhancedInvites = memberInvites.map(invite => ({
        ...invite,
        // Pre-created record details
        preCreatedRecords: {
          userId: invite.createdUserId,
          memberProfileId: invite.createdMemberProfileId,
          subscriptionId: invite.createdSubscriptionId,
          paymentId: invite.createdPaymentId,
        },
        // Computed fields for easier frontend consumption
        isPrePopulated: !!(invite.createdUserId),
        hasActiveSubscription: !!(invite.createdSubscription && invite.createdSubscription.status === 'ACTIVE'),
        subscriptionStartDate: invite.createdSubscription?.startDate,
        subscriptionEndDate: invite.createdSubscription?.currentPeriodEnd,
        planName: invite.createdSubscription?.plan?.name,
        planPrice: invite.createdSubscription?.plan?.price,
        // Check if invite is expired (older than 30 days and still pending)
        isExpired: invite.inviteStatus === InviteStatus.PENDING &&
          new Date(invite.createdAt).getTime() < Date.now() - (30 * 24 * 60 * 60 * 1000),
        // Days since invite was created
        daysSinceCreated: Math.floor((Date.now() - new Date(invite.createdAt).getTime()) / (24 * 60 * 60 * 1000)),
      }));

      return enhancedInvites;
    },
    {
      operationName: "getMemberInvites",
      userId: ctx.user.id,
      requestId: ctx.requestId,
    }
  );
}
