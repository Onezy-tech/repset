import { ServiceContext } from "@/server/types/serviceContext";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import {  InviteStatus  } from "@/lib/prisma/generated/client";

export interface InviteExpirationResult {
  expiredInvites: number;
  remindersSent: number;
  errors: string[];
}

/**
 * Handle invite expiration and send reminder emails
 * - Mark invites older than 30 days as EXPIRED
 * - Send reminder emails for invites pending for 7+ days
 * - Mark associated records as inactive when invites expire
 */
export async function handleInviteExpiration(
  ctx: ServiceContext
): Promise<InviteExpirationResult> {
  return withServiceErrorHandling(
    async () => {
      const result: InviteExpirationResult = {
        expiredInvites: 0,
        remindersSent: 0,
        errors: [],
      };

      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
      const sevenDaysAgo = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));

      try {
        // Find invites that should be expired (older than 30 days and still pending)
        const expiredInvites = await ctx.prisma.memberInvite.findMany({
          where: {
            inviteStatus: InviteStatus.PENDING,
            createdAt: {
              lt: thirtyDaysAgo,
            },
          },
          include: {
            createdUser: true,
            createdMemberProfile: true,
            createdSubscription: true,
            createdPayment: true,
          },
        });

        // Process expired invites
        for (const invite of expiredInvites) {
          try {
            await ctx.prisma.$transaction(async (tx) => {
              // Mark invite as expired
              await tx.memberInvite.update({
                where: { id: invite.id },
                data: { inviteStatus: InviteStatus.EXPIRED },
              });

              // Mark associated subscription as inactive if it exists
              if (invite.createdSubscriptionId) {
                await tx.gymSubscription.update({
                  where: { id: invite.createdSubscriptionId },
                  data: { status: 'INACTIVE' },
                });
              }

              // Mark associated payment as failed/cancelled if it exists
              if (invite.createdPaymentId) {
                await tx.payment.update({
                  where: { id: invite.createdPaymentId },
                  data: { 
                    status: 'FAILED',
                    metadata: {
                      ...(invite.createdPayment?.metadata as any || {}),
                      cancelledReason: 'Invite expired',
                      cancelledAt: now.toISOString(),
                    },
                  },
                });
              }
            });

            result.expiredInvites++;
          } catch (error) {
            result.errors.push(`Failed to expire invite ${invite.id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
          }
        }

        // Find invites that need reminder emails (7+ days old, still pending, not expired)
        const reminderInvites = await ctx.prisma.memberInvite.findMany({
          where: {
            inviteStatus: InviteStatus.PENDING,
            createdAt: {
              lt: sevenDaysAgo,
              gte: thirtyDaysAgo, // Not yet expired
            },
            // Only send reminder if we haven't sent one recently
            updatedAt: {
              lt: new Date(now.getTime() - (24 * 60 * 60 * 1000)), // Last updated more than 1 day ago
            },
          },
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
            createdSubscription: {
              include: {
                plan: {
                  select: {
                    name: true,
                    price: true,
                  },
                },
              },
            },
          },
        });

        // Send reminder emails
        for (const invite of reminderInvites) {
          try {
            // Import email service dynamically to avoid circular dependencies
            const { sendMemberInviteReminderEmail } = await import("@/lib/email-service");
            
            await sendMemberInviteReminderEmail({
              to: invite.email,
              memberName: invite.name,
              gymName: invite.gym.name,
              invitedByName: invite.invitedByAdminProfile?.user?.name || 'Gym Admin',
              planName: invite.createdSubscription?.plan?.name,
              planPrice: invite.createdSubscription?.plan?.price,
              inviteId: invite.id,
              daysRemaining: Math.ceil((thirtyDaysAgo.getTime() - invite.createdAt.getTime()) / (24 * 60 * 60 * 1000)),
            });

            // Update the invite's updatedAt timestamp to track that we sent a reminder
            await ctx.prisma.memberInvite.update({
              where: { id: invite.id },
              data: { updatedAt: now },
            });

            result.remindersSent++;
          } catch (error) {
            result.errors.push(`Failed to send reminder for invite ${invite.id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
          }
        }

        return result;
      } catch (error) {
        result.errors.push(`General error in handleInviteExpiration: ${error instanceof Error ? error.message : 'Unknown error'}`);
        return result;
      }
    },
    {
      operationName: "handleInviteExpiration",
      userId: "system",
      requestId: ctx.requestId || "system-expiration-job",
    }
  );
}

/**
 * Get statistics about invite expiration status
 */
export async function getInviteExpirationStats(
  ctx: ServiceContext,
  gymId?: string
): Promise<{
  pendingInvites: number;
  expiredInvites: number;
  invitesNeedingReminder: number;
  invitesExpiringSoon: number;
}> {
  return withServiceErrorHandling(
    async () => {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
      const sevenDaysAgo = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
      const threeDaysFromNow = new Date(now.getTime() + (3 * 24 * 60 * 60 * 1000));

      const whereClause = gymId ? { gymId } : {};

      const [pendingInvites, expiredInvites, invitesNeedingReminder, invitesExpiringSoon] = await Promise.all([
        // Count pending invites
        ctx.prisma.memberInvite.count({
          where: {
            ...whereClause,
            inviteStatus: InviteStatus.PENDING,
          },
        }),

        // Count expired invites
        ctx.prisma.memberInvite.count({
          where: {
            ...whereClause,
            inviteStatus: InviteStatus.EXPIRED,
          },
        }),

        // Count invites needing reminder (7+ days old, still pending)
        ctx.prisma.memberInvite.count({
          where: {
            ...whereClause,
            inviteStatus: InviteStatus.PENDING,
            createdAt: {
              lt: sevenDaysAgo,
              gte: thirtyDaysAgo,
            },
          },
        }),

        // Count invites expiring soon (27+ days old, still pending)
        ctx.prisma.memberInvite.count({
          where: {
            ...whereClause,
            inviteStatus: InviteStatus.PENDING,
            createdAt: {
              lt: new Date(now.getTime() - (27 * 24 * 60 * 60 * 1000)),
              gte: thirtyDaysAgo,
            },
          },
        }),
      ]);

      return {
        pendingInvites,
        expiredInvites,
        invitesNeedingReminder,
        invitesExpiringSoon,
      };
    },
    {
      operationName: "getInviteExpirationStats",
      userId: ctx.user?.id || "system",
      requestId: ctx.requestId || "system-stats-request",
    }
  );
}
