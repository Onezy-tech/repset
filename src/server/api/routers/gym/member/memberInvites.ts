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
            const emailNotificationService = new emailService.EmailNotificationService(ctx.prisma);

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
                const service = new whatsappService.WhatsAppService(ctx.prisma);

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
            // Pending invite - remind them to accept
            emailSubject = "Reminder: Complete Your Gym Membership Registration";
            emailBody = `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>Hello ${member.user.name},</h2>
                <p>We noticed you haven't completed your gym membership registration yet.</p>
                <p><strong>Plan:</strong> ${pendingInvitePlan?.name || 'Selected Plan'}</p>
                <p><strong>Price:</strong> ₹${pendingInvitePlan?.price || 0}/month</p>
                <p>Please complete your registration to start your fitness journey with us!</p>
                <p>If you have any questions or need assistance, please don't hesitate to reach out.</p>
                <br>
                <p>Best regards,<br>${gym.name}</p>
              </div>
            `;
            whatsappMessage = `Hello ${member.user.name}, this is a reminder to complete your gym membership registration for ${pendingInvitePlan?.name || 'your selected plan'} at ${gym.name}. Please complete your registration to get started! If you need help, feel free to reach out.`;
          } else if (subscription) {
            const subscriptionStatus = subscription.status;
            const planName = subscription.plan?.name || 'your plan';
            const nextBilling = subscription.endDate ? new Date(subscription.endDate) : null;
            const daysUntilBilling = nextBilling ? Math.ceil((nextBilling.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : null;

            if (subscriptionStatus === 'ACTIVE') {
              if (daysUntilBilling && daysUntilBilling <= 7 && daysUntilBilling > 0) {
                // Subscription expiring soon
                emailSubject = "Reminder: Your Gym Membership is Expiring Soon";
                emailBody = `
                  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2>Hello ${member.user.name},</h2>
                    <p>Your gym membership (${planName}) will expire in ${daysUntilBilling} day${daysUntilBilling > 1 ? 's' : ''}.</p>
                    <p><strong>Expiry Date:</strong> ${nextBilling?.toLocaleDateString()}</p>
                    <p>Please renew your membership to continue enjoying our facilities without interruption.</p>
                    <p>If you have any questions, feel free to contact us.</p>
                    <br>
                    <p>Best regards,<br>${gym.name}</p>
                  </div>
                `;
                whatsappMessage = `Hello ${member.user.name}, your gym membership (${planName}) at ${gym.name} will expire in ${daysUntilBilling} day${daysUntilBilling > 1 ? 's' : ''}. Please renew to continue without interruption!`;
              } else {
                // Active subscription - general follow-up
                emailSubject = "We Miss You at the Gym!";
                emailBody = `
                  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2>Hello ${member.user.name},</h2>
                    <p>We hope you're doing well! We wanted to check in and see how your fitness journey is going.</p>
                    <p><strong>Your Plan:</strong> ${planName}</p>
                    <p>If you haven't visited us recently, we'd love to see you back at the gym!</p>
                    <p>If you have any questions or need assistance with your workout routine, our team is here to help.</p>
                    <br>
                    <p>Best regards,<br>${gym.name}</p>
                  </div>
                `;
                whatsappMessage = `Hello ${member.user.name}, we hope you're doing well! We wanted to check in on your fitness journey at ${gym.name}. If you need any assistance or have questions, we're here to help!`;
              }
            } else if (subscriptionStatus === 'EXPIRED' || subscriptionStatus === 'CANCELLED') {
              // Expired or cancelled subscription
              emailSubject = "We'd Love to Have You Back!";
              emailBody = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                  <h2>Hello ${member.user.name},</h2>
                  <p>We noticed your gym membership has ${subscriptionStatus === 'EXPIRED' ? 'expired' : 'been cancelled'}.</p>
                  <p>We'd love to have you back! Our team is ready to help you restart your fitness journey.</p>
                  <p>Contact us to discuss renewal options and any special offers we might have for you.</p>
                  <br>
                  <p>Best regards,<br>${gym.name}</p>
                </div>
              `;
              whatsappMessage = `Hello ${member.user.name}, we noticed your gym membership at ${gym.name} has ${subscriptionStatus === 'EXPIRED' ? 'expired' : 'been cancelled'}. We'd love to have you back! Contact us to discuss renewal options.`;
            } else if (subscriptionStatus === 'PAUSED') {
              // Paused subscription
              emailSubject = "Your Paused Membership - Ready to Resume?";
              emailBody = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                  <h2>Hello ${member.user.name},</h2>
                  <p>Your gym membership (${planName}) is currently paused.</p>
                  <p>Whenever you're ready to get back to your fitness routine, we're here for you!</p>
                  <p>Contact us to resume your membership and we'll help you get started again.</p>
                  <br>
                  <p>Best regards,<br>${gym.name}</p>
                </div>
              `;
              whatsappMessage = `Hello ${member.user.name}, your gym membership (${planName}) at ${gym.name} is currently paused. Ready to resume? Contact us and we'll help you get back on track!`;
            } else {
              // Default message for other statuses
              emailSubject = "Follow-up: Your Gym Membership";
              emailBody = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                  <h2>Hello ${member.user.name},</h2>
                  <p>We wanted to follow up with you regarding your gym membership.</p>
                  <p>If you have any questions or need assistance, please don't hesitate to reach out to us.</p>
                  <p>We look forward to seeing you at the gym!</p>
                  <br>
                  <p>Best regards,<br>${gym.name}</p>
                </div>
              `;
              whatsappMessage = `Hello ${member.user.name}, we wanted to follow up with you regarding your gym membership at ${gym.name}. If you have any questions or need assistance, please let us know!`;
            }
          } else {
            // No subscription - general follow-up
            emailSubject = "Complete Your Gym Membership";
            emailBody = `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>Hello ${member.user.name},</h2>
                <p>We noticed you haven't started a membership with us yet.</p>
                <p>We'd love to help you begin your fitness journey! Contact us to discuss our available plans and find the perfect fit for you.</p>
                <br>
                <p>Best regards,<br>${gym.name}</p>
              </div>
            `;
            whatsappMessage = `Hello ${member.user.name}, we'd love to help you start your fitness journey at ${gym.name}! Contact us to discuss our available plans.`;
          }

          // Send email notification
          const emailService = await import("@/server/services/email/emailNotificationService");
          const emailNotificationService = new emailService.EmailNotificationService(ctx.prisma);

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
              const service = new whatsappService.WhatsAppService(ctx.prisma);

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
