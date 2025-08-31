import { InviteStatus } from "@/types/types";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { prisma } from "@/db";

interface GetInvitationDetailsData {
  inviteId: string;
}

export async function getInvitationDetails(data: GetInvitationDetailsData) {
  return withServiceErrorHandling(
    async () => {
      const { inviteId } = data;

      // Try to find member invite first
      let invite = await prisma.memberInvite.findUnique({
        where: { id: inviteId },
        include: {
          gym: {
            select: {
              id: true,
              name: true,
              address: true,
            },
          },
          invitedByAdminProfile: {
            include: {
              user: {
                select: {
                  name: true,
                },
              },
            },
          },
          // Include pre-created records for enhanced invite details
          createdSubscription: {
            include: {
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
              createdAt: true,
            },
          },
        },
      });

      let inviteType = "member";

      // If not found, try staff invite
      if (!invite) {
        const staffInvite = await prisma.staffInvite.findUnique({
          where: { id: inviteId },
          include: {
            gym: {
              select: {
                id: true,
                name: true,
                address: true,
              },
            },
            invitedByAdminProfile: {
              include: {
                user: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        });

        if (staffInvite) {
          invite = {
            ...staffInvite,
            planId: null, // Staff invites don't have planId
          } as any;
          inviteType = "staff";
        }
      }

      if (!invite || invite.inviteStatus !== InviteStatus.PENDING) {
        throw new Error("Invitation not found or has expired");
      }

      // Enhanced response with pre-populated invite information
      const isPrePopulated = !!(invite as any).createdUserId;

      return {
        id: invite.id,
        name: invite.name,
        email: invite.email,
        role: invite.role,
        gym: invite.gym,
        inviterName: invite.invitedByAdminProfile?.user.name || "Admin",
        createdAt: invite.createdAt,
        inviteType,
        // Pre-populated invite details
        isPrePopulated,
        subscriptionDetails:
          isPrePopulated && (invite as any).createdSubscription
            ? {
                planName: (invite as any).createdSubscription.plan?.name,
                planPrice: (invite as any).createdSubscription.plan?.price,
                planDuration: (invite as any).createdSubscription.plan
                  ?.durationDays,
                planDescription: (invite as any).createdSubscription.plan
                  ?.description,
                planBenefits: (invite as any).createdSubscription.plan
                  ?.benefits,
                startDate: (invite as any).createdSubscription.startDate,
                endDate: (invite as any).createdSubscription.currentPeriodEnd,
                status: (invite as any).createdSubscription.status,
              }
            : null,
        paymentDetails:
          isPrePopulated && (invite as any).createdPayment
            ? {
                amount: (invite as any).createdPayment.amount,
                currency: (invite as any).createdPayment.currency,
                status: (invite as any).createdPayment.status,
                paidAt: (invite as any).createdPayment.createdAt,
              }
            : null,
      };
    },
    {
      operationName: "getInvitationDetails",
    }
  );
}
