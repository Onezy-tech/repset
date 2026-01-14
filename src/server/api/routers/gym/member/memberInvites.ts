// src/server/api/routers/gym/memberInvites.ts
import { AuthenticationError } from "@/lib/errors";
import {
  createMemberInvite,
  deleteMemberInvite,
  getMemberInvites,
  resendMemberInvite,
  softDeleteMember,
  updateMemberInvite,
} from "@/server/services/gym";

import { InviteStatus } from "@/lib/prisma/generated/client";
import { createApiResponse, withServiceErrorHandling } from "@/server/utils/errorHandling";
import { GymRole } from "@/types/types";
import { protectedProcedure, router } from "../../../trpc";
import {
  createMemberInviteInput,
  createQueryMemberInput,
  deleteMemberInviteInput,
  getMemberInvitesInput,
  resendMemberInviteInput,
  sendRequeryInput,
  softDeleteMemberInput,
  updateMemberInviteInput,
} from "../gymSchema";

export const memberInvitesRouter = router({
  // Create a new member invite
  createInvite: protectedProcedure
    .input(createMemberInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "createMemberInvite" }
            });
          }

          const memberInvite = await createMemberInvite(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id }
            },
            {
              gymId: String(input.gymId),
              name: String(input.name),
              email: String(input.email),
              phone: String(input.phone),
              role: GymRole[input.role as keyof typeof GymRole],
              planId: String(input.planId),
              invitedByAdminProfileId: String(input.invitedByAdminProfileId),
              // Include new optional fields
              paymentDetails: input.paymentDetails,
              subscriptionDetails: input.subscriptionDetails,
              memberDetails: input.memberDetails,
            }
          );

          const message = memberInvite.createdUserId
            ? "Pre-populated member invite created successfully with active subscription"
            : "Member invite created successfully";

          return createApiResponse(memberInvite, message);
        },
        {
          operationName: "createMemberInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Get all member invites for a gym
  getInvites: protectedProcedure
    .input(getMemberInvitesInput)
    .query(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "getMemberInvites" }
            });
          }

          const memberInvites = await getMemberInvites(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id }
            },
            input.gymId,
            {
              status: input.status,
              sortBy: input.sortBy,
              sortOrder: input.sortOrder,
              includeExpired: input.includeExpired,
            }
          );

          // The service now returns enhanced invites with all the computed fields
          return createApiResponse(memberInvites, "Member invites retrieved successfully");
        },
        {
          operationName: "getMemberInvites",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Delete/revoke a member invite
  deleteInvite: protectedProcedure
    .input(deleteMemberInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "deleteMemberInvite" }
            });
          }

          const result = await deleteMemberInvite(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id }
            },
            input.inviteId
          );

          return createApiResponse(result, result.message);
        },
        {
          operationName: "deleteMemberInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Create a query member (for tracking inquiries)
  createQueryMember: protectedProcedure
    .input(createQueryMemberInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "createQueryMember" }
            });
          }

          // Create a member invite with QUERIED status
          const queryMember = await ctx.prisma.memberInvite.create({
            data: {
              gymId: input.gymId,
              name: input.name,
              email: input.email,
              phone: input.phone,
              role: "MEMBER",
              planId: "", // No plan for query members
              inviteStatus: InviteStatus.QUERIED,
              invitedByAdminProfileId: input.invitedByAdminProfileId,
            },
            include: {
              gym: true,
              invitedByAdminProfile: {
                include: {
                  user: true,
                },
              },
            },
          });

          // Send WhatsApp and Email notifications
          try {
            const { whatsappInvitationService } = await import('@/server/services/whatsapp/invitationService');
            const { getEmailNotificationService } = await import('@/server/services/email/emailNotificationService');
            const emailNotificationService = getEmailNotificationService();

            // Send WhatsApp message (non-blocking)
            whatsappInvitationService.sendQueryMemberMessage({
              queryMemberId: queryMember.id,
            }).catch((error: any) => {
              console.error('Failed to send query member WhatsApp:', error);
            });

            // Send Email (non-blocking)
            emailNotificationService.sendQueryMemberEmail({
              queryMemberId: queryMember.id,
            }).catch((error: any) => {
              console.error('Failed to send query member email:', error);
            });
          } catch (error) {
            console.error('Error sending query member notifications:', error);
            // Don't fail the request if notifications fail
          }

          return createApiResponse(queryMember, "Query member added successfully. Thank you message sent!");
        },
        {
          operationName: "createQueryMember",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Resend invitation to a pending member
  resendInvite: protectedProcedure
    .input(resendMemberInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "resendMemberInvite" }
            });
          }

          const result = await resendMemberInvite(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id }
            },
            input.inviteId
          );

          return createApiResponse(result.data, result.message);
        },
        {
          operationName: "resendMemberInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Update member invite details (for pending invites)
  updateInvite: protectedProcedure
    .input(updateMemberInviteInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "updateMemberInvite" }
            });
          }

          const result = await updateMemberInvite(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id }
            },
            {
              inviteId: input.inviteId,
              name: input.name,
              email: input.email,
              phone: input.phone,
              planId: input.planId,
            }
          );

          return createApiResponse(result.data, result.message);
        },
        {
          operationName: "updateMemberInvite",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Soft delete a member from the gym
  softDeleteMember: protectedProcedure
    .input(softDeleteMemberInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "softDeleteMember" }
            });
          }

          const result = await softDeleteMember(
            {
              prisma: ctx.prisma,
              user: { id: ctx.user.id }
            },
            {
              memberId: input.memberId,
              gymId: input.gymId,
              reason: input.reason,
            }
          );

          return createApiResponse(result.data, result.message);
        },
        {
          operationName: "softDeleteMember",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),

  // Send requery to a member (email and WhatsApp)
  sendRequery: protectedProcedure
    .input(sendRequeryInput)
    .mutation(async ({ ctx, input }) => {
      return await withServiceErrorHandling(
        async () => {
          if (!ctx.user) {
            throw new AuthenticationError("User not authenticated", {
              requestId: ctx.requestId,
              context: { operation: "sendRequery" }
            });
          }

          // First, try to find if this is a member invite (for queried/pending members)
          const memberInvite = await ctx.prisma.memberInvite.findFirst({
            where: {
              OR: [
                { id: input.memberId },
                { createdMemberProfileId: input.memberId },
              ],
              gymId: input.gymId,
            },
          });

          // Get gym details
          const gym = await ctx.prisma.gym.findUnique({
            where: { id: input.gymId },
            include: {
              creator: true,
              GymPlan: {
                orderBy: {
                  price: 'asc',
                },
                take: 10,
              },
            },
          });

          if (!gym) {
            throw new Error("Gym not found");
          }

          // If this is a queried member (no MemberProfile yet), handle differently
          if (memberInvite && memberInvite.inviteStatus === InviteStatus.QUERIED) {
            // Get the plan details
            const plan = await ctx.prisma.gymPlan.findUnique({
              where: { id: memberInvite.planId },
            });

            // Parse amenities
            let facilities: string[] = [];
            if (gym.amenitiesJson) {
              try {
                const amenities = typeof gym.amenitiesJson === 'string'
                  ? JSON.parse(gym.amenitiesJson as string)
                  : gym.amenitiesJson;

                if (Array.isArray(amenities)) {
                  facilities = amenities.map((a: any) =>
                    typeof a === 'string' ? a : a.name || a.label || ''
                  ).filter(Boolean);
                }
              } catch (error) {
                console.error('Error parsing amenities:', error);
              }
            }

            const { queryMemberTemplate } = require('@/lib/email-templates');

            const template = queryMemberTemplate({
              memberName: memberInvite.name,
              gymName: gym.name,
              gymAddress: gym.address,
              plans: gym.GymPlan?.map((p: any) => ({
                name: p.name,
                price: p.price,
                durationDays: p.durationDays,
                description: p.description,
              })),
              gymPhone: gym.phone,
              gymEmail: gym.email,
              facilities,
            });

            // Send email
            const emailService = await import("@/server/services/email/emailNotificationService");
            const emailNotificationService = new emailService.EmailNotificationService();

            try {
              await emailNotificationService.sendRawEmail({
                to: memberInvite.email,
                subject: template.subject,
                html: template.html,
              });
            } catch (error) {
              console.error("Failed to send email:", error);
            }

            // Send WhatsApp message if phone is available
            if (memberInvite.phone) {
              try {
                const whatsappService = await import("@/server/services/whatsapp/whatsappService");
                const service = new whatsappService.WhatsAppService();

                const whatsappMessage = `Hello ${memberInvite.name}! Thank you for your interest in ${gym.name}. We'd love to have you join us! Our plans start from ₹${gym.GymPlan?.[0]?.price || 'contact us'}. Contact us at ${gym.phone || gym.email} to get started!`;

                if (gym.creator?.id) {
                  await service.sendMessage(
                    gym.creator.id,
                    memberInvite.phone,
                    whatsappMessage
                  );
                }
              } catch (error) {
                console.error("Failed to send WhatsApp message:", error);
              }
            }

            return createApiResponse(
              { memberId: input.memberId },
              "Requery sent successfully via email and WhatsApp"
            );
          }

          // For accepted members, get member profile details
          const member = await ctx.prisma.memberProfile.findUnique({
            where: { id: input.memberId },
            include: {
              user: true,
              gymSubscriptions: {
                where: {
                  plan: {
                    gymId: input.gymId,
                  },
                },
                include: {
                  plan: true,
                },
                orderBy: {
                  createdAt: 'desc',
                },
                take: 1,
              },
            },
          });

          if (!member) {
            throw new Error("Member not found");
          }

          // Get the active subscription for this gym
          const subscription = member.gymSubscriptions[0];

          // Check if there's a pending invite for this member
          const pendingInvite = await ctx.prisma.memberInvite.findFirst({
            where: {
              email: member.user.email,
              gymId: input.gymId,
              inviteStatus: InviteStatus.PENDING,
            },
          });

          // If there's a pending invite, get the plan details
          let pendingInvitePlan = null;
          if (pendingInvite) {
            pendingInvitePlan = await ctx.prisma.gymPlan.findUnique({
              where: { id: pendingInvite.planId },
            });
          }

          // Determine message based on invite and subscription status
          let emailSubject = "";
          let emailBody = "";
          let whatsappMessage = "";

          if (pendingInvite) {
            // Pending invite - use memberInvitationTemplate
            const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL}/invitations/accept/${pendingInvite.id}`;

            const { memberInvitationTemplate } = require('@/lib/email-templates');
            const template = memberInvitationTemplate({
              inviteeName: member.user.name,
              gymName: gym.name,
              role: 'MEMBER',
              inviterName: gym.name,
              acceptUrl: inviteUrl,
              planName: pendingInvitePlan?.name,
              isPrePopulated: false,
            });

            emailSubject = template.subject;
            emailBody = template.html;
            whatsappMessage = `🏋️ *Gym Membership Reminder*\n\nHello ${member.user.name}! 👋\n\nYou have a pending invitation to join *${gym.name}*\n\n📋 *Plan:* ${pendingInvitePlan?.name || 'Selected Plan'}\n💰 *Price:* INR ${pendingInvitePlan?.price || 0}\n\n🔗 *Accept your invitation:*\n${inviteUrl}\n\nWelcome to ${gym.name}! 💪`;
          } else if (subscription) {
            const subscriptionStatus = subscription.status;
            const planName = subscription.plan?.name || 'your plan';
            const nextBilling = subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd) : null;
            const daysUntilBilling = nextBilling ? Math.ceil((nextBilling.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : null;

            if (subscriptionStatus === 'ACTIVE') {
              if (daysUntilBilling && daysUntilBilling <= 7 && daysUntilBilling > 0) {
                // Subscription expiring soon - use subscriptionExpiryReminderTemplate
                const { subscriptionExpiryReminderTemplate } = require('@/lib/email-templates');
                const endDate = subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd).toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' }) : 'N/A';
                const template = subscriptionExpiryReminderTemplate({
                  userName: member.user.name,
                  planName,
                  gymName: gym.name,
                  expiryDate: subscription.currentPeriodEnd?.toISOString() || new Date().toISOString(),
                  renewUrl: `${process.env.NEXT_PUBLIC_APP_URL}/${gym.id}/member/me/dashboard`,
                  daysRemaining: daysUntilBilling,
                });

                emailSubject = template.subject;
                emailBody = template.html;
                whatsappMessage = `⏰ *Membership Expiring Soon*\n\nHello ${member.user.name}! 👋\n\nYour gym membership at *${gym.name}* will expire in *${daysUntilBilling} day${daysUntilBilling > 1 ? 's' : ''}*\n\n📋 *Plan:* ${planName}\n📅 *End Date:* ${endDate}\n⏰ *Days Remaining:* ${daysUntilBilling}\n\n💡 Renew now to avoid interruption!\n\n📞 Contact: ${gym.phone || gym.email}\n\nKeep crushing your fitness goals! 💪`;
              } else {
                // Active subscription - general follow-up
                const { activeMembershipFollowUpTemplate } = require('@/lib/email-templates');
                const template = activeMembershipFollowUpTemplate({
                  memberName: member.user.name,
                  planName,
                  gymName: gym.name,
                  gymAddress: gym.address,
                  gymPhone: gym.phone,
                  gymEmail: gym.email,
                });

                emailSubject = template.subject;
                emailBody = template.html;
                whatsappMessage = `💪 *We Miss You at the Gym!*\n\nHello ${member.user.name}! 👋\n\nWe hope you're doing well! We wanted to check in on your fitness journey.\n\n✅ *Your Active Membership*\n📋 *Plan:* ${planName}\n🏋️ *Gym:* ${gym.name}\n\nIf you haven't visited us recently, we'd love to see you back! Our trainers are here to help you reach your goals.\n\n📞 *Contact:* ${gym.phone || gym.email}\n\nSee you at the gym! 🎯`;
              }
            } else if (subscriptionStatus === 'EXPIRED' || subscriptionStatus === 'CANCELLED') {
              // Expired or cancelled subscription
              const { expiredMembershipTemplate } = require('@/lib/email-templates');
              const template = expiredMembershipTemplate({
                memberName: member.user.name,
                planName,
                gymName: gym.name,
                gymAddress: gym.address,
                gymPhone: gym.phone,
                gymEmail: gym.email,
                status: subscriptionStatus as 'EXPIRED' | 'CANCELLED',
                plans: gym.GymPlan?.slice(0, 3).map((p: any) => ({
                  name: p.name,
                  price: p.price,
                  durationDays: p.durationDays,
                })),
              });

              emailSubject = template.subject;
              emailBody = template.html;
              whatsappMessage = `🎯 *We'd Love to Have You Back!*\n\nHello ${member.user.name}! 👋\n\nWe noticed your gym membership at *${gym.name}* has ${subscriptionStatus === 'EXPIRED' ? 'expired' : 'been cancelled'}.\n\n💪 We'd love to have you back! Our team is ready to help you restart your fitness journey.\n\n💳 *Special renewal offers available!*\n\n📞 *Contact us:* ${gym.phone || gym.email}\n\nLet's get you back on track! 🏋️`;
            } else if (subscriptionStatus === 'PAUSED') {
              // Paused subscription
              const { pausedMembershipTemplate } = require('@/lib/email-templates');
              const template = pausedMembershipTemplate({
                memberName: member.user.name,
                planName,
                gymName: gym.name,
                gymAddress: gym.address,
                gymPhone: gym.phone,
                gymEmail: gym.email,
                dashboardUrl: `${process.env.NEXT_PUBLIC_APP_URL}/${gym.id}/member/me/dashboard`,
              });

              emailSubject = template.subject;
              emailBody = template.html;
              whatsappMessage = `⏸️ *Your Paused Membership*\n\nHello ${member.user.name}! 👋\n\nYour gym membership (${planName}) at *${gym.name}* is currently paused.\n\n🏋️ *Ready to Resume?*\nWhenever you're ready to get back to your fitness routine, we're here for you!\n\n📞 *Contact us:* ${gym.phone || gym.email}\n\nWe look forward to seeing you back! 💪`;
            } else {
              // Default message for other statuses
              const { activeMembershipFollowUpTemplate } = require('@/lib/email-templates');
              const template = activeMembershipFollowUpTemplate({
                memberName: member.user.name,
                planName,
                gymName: gym.name,
                gymAddress: gym.address,
                gymPhone: gym.phone,
                gymEmail: gym.email,
              });

              emailSubject = template.subject;
              emailBody = template.html;
              whatsappMessage = `Hello ${member.user.name}! 👋\n\nWe wanted to follow up with you regarding your gym membership at *${gym.name}*.\n\nIf you have any questions or need assistance, please let us know!\n\n📞 *Contact:* ${gym.phone || gym.email}`;
            }
          } else {
            // No subscription - general follow-up
            const { noSubscriptionFollowUpTemplate } = require('@/lib/email-templates');
            const template = noSubscriptionFollowUpTemplate({
              memberName: member.user.name,
              gymName: gym.name,
              gymAddress: gym.address,
              gymPhone: gym.phone,
              gymEmail: gym.email,
              plans: gym.GymPlan?.slice(0, 3).map((p: any) => ({
                name: p.name,
                price: p.price,
                durationDays: p.durationDays,
                description: p.description,
              })),
            });

            emailSubject = template.subject;
            emailBody = template.html;
            whatsappMessage = `🎉 *Start Your Fitness Journey!*\n\nHello ${member.user.name}! 👋\n\nWe'd love to help you begin your fitness journey at *${gym.name}*!\n\n💳 *Flexible membership plans available*\n🏋️ *Expert trainers and support*\n✨ *State-of-the-art equipment*\n\n📞 *Contact us:* ${gym.phone || gym.email}\n\nLet's get started! 💪`;
          }

          // Send email notification
          const emailService = await import("@/server/services/email/emailNotificationService");
          const emailNotificationService = new emailService.EmailNotificationService();

          try {
            await emailNotificationService.sendRawEmail({
              to: member.user.email,
              subject: emailSubject,
              html: emailBody,
            });
          } catch (error) {
            console.error("Failed to send email:", error);
          }

          // Send WhatsApp message if phone is available
          if (member.user.phone) {
            try {
              const whatsappService = await import("@/server/services/whatsapp/whatsappService");
              const service = new whatsappService.WhatsAppService();

              // Use the gym creator's admin profile ID for WhatsApp
              if (gym.creator?.id) {
                await service.sendMessage(
                  gym.creator.id,
                  member.user.phone,
                  whatsappMessage
                );
              }
            } catch (error) {
              console.error("Failed to send WhatsApp message:", error);
            }
          }

          return createApiResponse(
            { memberId: input.memberId },
            "Requery sent successfully via email and WhatsApp"
          );
        },
        {
          operationName: "sendRequery",
          userId: ctx.user?.id,
          requestId: ctx.requestId,
        }
      );
    }),
});
