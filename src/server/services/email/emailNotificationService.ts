// src/server/services/email/emailNotificationService.ts
import { prisma } from '@/db';
import { EmailData, getEmailService } from '@/lib/email';
import {
  contactFormTemplate,
  gymRegistrationNotificationTemplate,
  invoiceEmailTemplate,
  memberInvitationTemplate,
  memberInviteReminderTemplate,
  paymentConfirmationTemplate,
  paymentFailedTemplate,
  paymentFailureNotificationTemplate,
  staffInvitationTemplate,
  staffRoleAssignmentTemplate,
  subscriptionExpiryReminderTemplate,
  subscriptionRenewalTemplate,
  welcomeEmailTemplate
} from '@/lib/email-templates';
import { whatsappInvitationService } from '../whatsapp/invitationService';

export class EmailNotificationService {
  private emailService;

  constructor() {
    this.emailService = getEmailService();
  }

  // Expose a safe connection verification method
  async verifyConnection(): Promise<boolean> {
    return this.emailService.verifyConnection();
  }

  // Expose a raw email send method for simple test / admin utilities
  async sendRawEmail(data: EmailData): Promise<boolean> {
    return this.emailService.sendEmail(data);
  }

  // Send member invitation email
  async sendMemberInvitation(data: {
    inviteId: string;
    acceptUrl: string;
    isPrePopulated?: boolean;
  }): Promise<boolean> {
    try {
      // Fetch invitation details from database with enhanced data for pre-populated invites
      const invite = await prisma.memberInvite.findUnique({
        where: { id: data.inviteId },
        include: {
          gym: true,
          invitedByAdminProfile: {
            include: {
              user: true,
            },
          },
          createdSubscription: {
            include: {
              plan: true,
            },
          },
          createdPayment: true,
          createdMemberProfile: true,
        },
      });

      if (!invite) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Invitation not found:', data.inviteId);
        return false;
      }

      // Get plan name - prefer from created subscription if available
      let planName;
      if (invite.createdSubscription?.plan) {
        planName = invite.createdSubscription.plan.name;
      } else if (invite.planId) {
        const plan = await prisma.gymPlan.findUnique({
          where: { id: invite.planId },
        });
        planName = plan?.name;
      }

      const template = memberInvitationTemplate({
        inviteeName: invite.name,
        gymName: invite.gym.name,
        role: invite.role,
        inviterName: invite.invitedByAdminProfile?.user.name || 'Admin',
        acceptUrl: data.acceptUrl,
        planName,
        isPrePopulated: data.isPrePopulated || !!invite.createdSubscription,
        subscriptionDetails: invite.createdSubscription
          ? {
            startDate: invite.createdSubscription.startDate.toISOString(),
            endDate: invite.createdSubscription.currentPeriodEnd?.toISOString() || '',
            status: invite.createdSubscription.status,
          }
          : undefined,
        paymentDetails: invite.createdPayment
          ? {
            amount: invite.createdPayment.amount,
            currency: invite.createdPayment.currency,
            paymentDate: invite.createdPayment.createdAt.toISOString(),
          }
          : undefined,
      });

      return await this.emailService.sendEmail({
        to: invite.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send member invitation email:', error);
      return false;
    }
  }

  // Send staff invitation email (Enhanced)
  async sendStaffInvitation(data: {
    inviteId: string;
    acceptUrl: string;
  }): Promise<boolean> {
    try {
      const invite = await prisma.staffInvite.findUnique({
        where: { id: data.inviteId },
        include: {
          gym: true,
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
        },
      });

      if (!invite) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Staff invite not found:', data.inviteId);
        return false;
      }

      // Parse employment details from JSON if available
      let employmentDetails;
      if (invite.employmentDetails || invite.enhancedEmploymentDetails) {
        try {
          employmentDetails = invite.employmentDetails || invite.enhancedEmploymentDetails;
        } catch (error) {
        }
      }

      const template = staffInvitationTemplate({
        inviteeName: invite.name,
        gymName: invite.gym.name,
        gymAddress: invite.gym.address,
        role: invite.role,
        roleType: invite.roleType || undefined,
        department: invite.department || undefined,
        inviterName: invite.invitedByAdminProfile?.user.name || 'Admin',
        acceptUrl: data.acceptUrl,
        startDate: invite.startDate?.toISOString(),
        salary: invite.salary || undefined,
        currency: 'INR', // Default currency, could be made configurable
        employmentDetails: employmentDetails as any,
        message: invite.message || undefined,
        expiryDate: invite.expiresAt?.toISOString(),
      });

      return await this.emailService.sendEmail({
        to: invite.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send staff invitation email:', error);
      return false;
    }
  }

  // Send welcome email to new users
  async sendWelcomeEmail(userId: string): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('User not found:', userId);
        return false;
      }

      const template = welcomeEmailTemplate({
        userName: user.name || 'New User',
        userEmail: user.email,
      });

      return await this.emailService.sendEmail({
        to: user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send welcome email:', error);
      return false;
    }
  }

  // Send gym registration notification to admin
  async sendGymRegistrationNotification(gymId: string): Promise<boolean> {
    try {
      const gym = await prisma.gym.findUnique({
        where: { id: gymId },
        include: {
          creator: {
            include: {
              user: true,
            },
          },
        },
      });

      if (!gym) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Gym not found:', gymId);
        return false;
      }

      const template = gymRegistrationNotificationTemplate({
        gymName: gym.name,
        ownerName: gym.creator.user.name || 'Unknown',
        ownerEmail: gym.creator.user.email,
        gymAddress: gym.address,
        approvalUrl: `${process.env.NEXTAUTH_URL}/admin/gyms/${gym.id}/approve`,
      });

      // Send to platform admins
      const adminEmail = process.env.ADMIN_EMAIL || 'admin@repset.com';

      return await this.emailService.sendEmail({
        to: adminEmail,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send gym registration notification:', error);
      return false;
    }
  }

  // Send payment confirmation email
  async sendPaymentConfirmation(paymentId: string): Promise<boolean> {
    try {
      const payment = await prisma.payment.findUnique({
        where: { id: paymentId },
        include: {
          user: true,
          gymSubscription: {
            include: {
              plan: {
                include: {
                  gym: true,
                },
              },
            },
          },
          platformSubscription: {
            include: {
              plan: true,
            },
          },
        },
      });

      if (!payment || !payment.user) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Payment or user not found:', paymentId);
        return false;
      }

      const isGymPayment = payment.planScope === 'GYM';
      const planName = isGymPayment
        ? payment.gymSubscription?.plan.name || 'Gym Membership'
        : payment.platformSubscription?.plan.name || 'Platform Subscription';
      const gymName = isGymPayment ? payment.gymSubscription?.plan.gym.name : undefined;

      const template = paymentConfirmationTemplate({
        userName: payment.user.name || 'Customer',
        amount: payment.amount,
        currency: payment.currency,
        planName,
        gymName,
        transactionId: payment.providerPaymentId || payment.providerOrderId,
        nextBillingDate: isGymPayment
          ? payment.gymSubscription?.nextBillingAt?.toISOString()
          : payment.platformSubscription?.nextBillingAt?.toISOString(),
      });

      return await this.emailService.sendEmail({
        to: payment.user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send payment confirmation email:', error);
      return false;
    }
  }

  // Send payment failed email
  async sendPaymentFailedNotification(paymentId: string, reason?: string): Promise<boolean> {
    try {
      const payment = await prisma.payment.findUnique({
        where: { id: paymentId },
        include: {
          user: true,
          gymSubscription: {
            include: {
              plan: {
                include: {
                  gym: true,
                },
              },
            },
          },
          platformSubscription: {
            include: {
              plan: true,
            },
          },
        },
      });

      if (!payment || !payment.user) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Payment or user not found:', paymentId);
        return false;
      }

      const isGymPayment = payment.planScope === 'GYM';
      const planName = isGymPayment
        ? payment.gymSubscription?.plan.name || 'Gym Membership'
        : payment.platformSubscription?.plan.name || 'Platform Subscription';

      const template = paymentFailedTemplate({
        userName: payment.user.name || 'Customer',
        amount: payment.amount,
        currency: payment.currency,
        planName,
        reason,
        retryUrl: `${process.env.NEXTAUTH_URL}/billing/retry/${payment.id}`,
      });

      return await this.emailService.sendEmail({
        to: payment.user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send payment failed email:', error);
      return false;
    }
  }

  // Send class booking confirmation
  async sendClassBookingConfirmation(registrationData: {
    classId: string;
    userId: string;
  }): Promise<boolean> {
    try {
      // TODO: Re-enable when classRegistration model is available
      return false;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send class booking confirmation:', error);
      return false;
    }
  }

  // Send staff role assignment notification
  async sendStaffRoleAssignment(data: {
    staffProfileId: string;
    roleDefinitionId: string;
    assignedByAdminId?: string;
  }): Promise<boolean> {
    try {
      const assignment = await prisma.staffRoleAssignment.findUnique({
        where: {
          staffProfileId_roleDefinitionId: {
            staffProfileId: data.staffProfileId,
            roleDefinitionId: data.roleDefinitionId,
          },
        },
        include: {
          staffProfile: {
            include: {
              user: true,
            },
          },
          roleDefinition: {
            include: {
              gym: true,
            },
          },
          assignedByAdmin: {
            include: {
              user: true,
            },
          },
        },
      });

      if (!assignment) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Staff role assignment not found');
        return false;
      }

      const template = staffRoleAssignmentTemplate({
        staffName: assignment.staffProfile.user.name || 'Staff Member',
        gymName: assignment.roleDefinition.gym.name,
        roleName: assignment.roleDefinition.name,
        assignerName: assignment.assignedByAdmin?.user.name || 'Admin',
        responsibilities: assignment.roleDefinition.description ? [assignment.roleDefinition.description] : undefined,
        dashboardUrl: `${process.env.NEXTAUTH_URL}/staff/dashboard`,
      });

      return await this.emailService.sendEmail({
        to: assignment.staffProfile.user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send staff role assignment email:', error);
      return false;
    }
  }

  // Send contact form submission to admin
  async sendContactFormSubmission(data: {
    name: string;
    email: string;
    subject: string;
    message: string;
    source: string;
  }): Promise<boolean> {
    try {
      const template = contactFormTemplate(data);
      const adminEmail = process.env.ADMIN_EMAIL || 'support@repset.com';

      return await this.emailService.sendEmail({
        to: adminEmail,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send contact form submission:', error);
      return false;
    }
  }

  // Send member invite reminder email
  async sendMemberInviteReminderEmail(data: {
    to: string;
    memberName: string;
    gymName: string;
    invitedByName: string;
    planName?: string;
    planPrice?: number;
    inviteId: string;
    daysRemaining: number;
  }): Promise<boolean> {
    try {
      const template = memberInviteReminderTemplate({
        memberName: data.memberName,
        gymName: data.gymName,
        invitedByName: data.invitedByName,
        planName: data.planName,
        planPrice: data.planPrice,
        inviteId: data.inviteId,
        daysRemaining: data.daysRemaining,
      });

      return await this.emailService.sendEmail({
        to: data.to,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send member invite reminder email:', error);
      return false;
    }
  }

  // Send invoice email
  async sendInvoiceEmail(invoiceId: string): Promise<boolean> {
    try {
      const invoice = await prisma.invoice.findUnique({
        where: { id: invoiceId },
        include: {
          user: true,
          payment: true,
          gym: true,
          gymSubscription: {
            include: {
              plan: {
                include: {
                  gym: true,
                },
              },
            },
          },
          platformSubscription: {
            include: {
              plan: true,
            },
          },
        },
      });

      if (!invoice || !invoice.user) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Invoice or user not found:', invoiceId);
        return false;
      }

      const isGymPayment = invoice.planScope === 'GYM';
      const planName = isGymPayment
        ? invoice.gymSubscription?.plan.name || 'Gym Membership'
        : invoice.platformSubscription?.plan.name || 'Platform Subscription';
      const gymName = isGymPayment ? invoice.gymSubscription?.plan.gym.name : undefined;

      const template = invoiceEmailTemplate({
        userName: invoice.user.name || 'Customer',
        invoiceNumber: invoice.invoiceNumber,
        amount: invoice.totalAmount,
        currency: invoice.currency,
        planName,
        gymName,
        issueDate: invoice.issueDate.toISOString(),
        billingPeriodStart: invoice.billingPeriodStart?.toISOString(),
        billingPeriodEnd: invoice.billingPeriodEnd?.toISOString(),
        transactionId: invoice.payment.providerPaymentId || invoice.payment.providerOrderId,
        downloadUrl: invoice.pdfUrl ?? undefined,
      });

      const success = await this.emailService.sendEmail({
        to: invoice.user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });

      if (success) {
        // Update invoice to mark as sent using the invoice service
        const { createInvoiceService } = await import("../../services/platform/invoiceService");
        const invoiceService = createInvoiceService(prisma);

        await invoiceService.markInvoiceAsSent(invoiceId, invoice.user.email);
      }

      return success;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send invoice email:', error);
      return false;
    }
  }

  // Send subscription renewal confirmation
  async sendSubscriptionRenewalConfirmation(data: {
    userId: string;
    planName: string;
    gymName?: string;
    amount: number;
    currency: string;
    renewalDate: string;
    nextBillingDate: string;
    invoiceNumber?: string;
    transactionId?: string;
  }): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: data.userId },
      });

      if (!user) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('User not found:', data.userId);
        return false;
      }

      const template = subscriptionRenewalTemplate({
        userName: user.name || 'Customer',
        planName: data.planName,
        gymName: data.gymName,
        amount: data.amount,
        currency: data.currency,
        renewalDate: data.renewalDate,
        nextBillingDate: data.nextBillingDate,
        invoiceNumber: data.invoiceNumber,
        transactionId: data.transactionId,
      });

      return await this.emailService.sendEmail({
        to: user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send renewal confirmation email:', error);
      return false;
    }
  }

  // Send enhanced payment failure notification
  async sendPaymentFailureNotification(data: {
    userId: string;
    planName: string;
    gymName?: string;
    amount: number;
    currency: string;
    failureReason?: string;
    retryUrl: string;
    gracePeriodDays?: number;
    suspensionDate?: string;
  }): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: data.userId },
      });

      if (!user) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('User not found:', data.userId);
        return false;
      }

      const template = paymentFailureNotificationTemplate({
        userName: user.name || 'Customer',
        planName: data.planName,
        gymName: data.gymName,
        amount: data.amount,
        currency: data.currency,
        failureReason: data.failureReason,
        retryUrl: data.retryUrl,
        gracePeriodDays: data.gracePeriodDays,
        suspensionDate: data.suspensionDate,
      });

      return await this.emailService.sendEmail({
        to: user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send payment failure notification:', error);
      return false;
    }
  }

  // Send subscription expiry reminder
  async sendSubscriptionExpiryReminder(subscriptionId: string, subscriptionType: 'gym' | 'platform'): Promise<boolean> {
    try {
      let subscription;
      let user;
      let planName;
      let gymName;

      if (subscriptionType === 'gym') {
        subscription = await prisma.gymSubscription.findUnique({
          where: { id: subscriptionId },
          include: {
            memberProfile: {
              include: {
                user: true,
              },
            },
            plan: {
              include: {
                gym: true,
              },
            },
          },
        });
        user = subscription?.memberProfile.user;
        planName = subscription?.plan.name;
        gymName = subscription?.plan.gym.name;
      } else {
        subscription = await prisma.platformSubscription.findUnique({
          where: { id: subscriptionId },
          include: {
            adminProfile: {
              include: {
                user: true,
              },
            },
            plan: true,
          },
        });
        user = subscription?.adminProfile.user;
        planName = subscription?.plan.name;
      }

      if (!subscription || !user || !subscription.currentPeriodEnd) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Subscription or user not found:', subscriptionId);
        return false;
      }

      const daysRemaining = Math.ceil(
        (subscription.currentPeriodEnd.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
      );

      const template = subscriptionExpiryReminderTemplate({
        userName: user.name || 'User',
        planName: planName || 'Subscription',
        gymName,
        expiryDate: subscription.currentPeriodEnd.toISOString(),
        renewUrl: `${process.env.NEXTAUTH_URL}/billing/renew/${subscriptionId}`,
        daysRemaining,
      });

      return await this.emailService.sendEmail({
        to: user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send subscription expiry reminder:', error);
      return false;
    }
  }

  // Send bulk notifications (for system-wide announcements)
  async sendBulkNotification(data: {
    subject: string;
    message: string;
    userIds?: string[];
    userRoles?: string[];
  }): Promise<{ sent: number; failed: number }> {
    const results = { sent: 0, failed: 0 };

    try {
      let users;

      if (data.userIds && data.userIds.length > 0) {
        users = await prisma.user.findMany({
          where: {
            id: { in: data.userIds },
          },
        });
      } else if (data.userRoles && data.userRoles.length > 0) {
        users = await prisma.user.findMany({
          where: {
            platformRoles: { in: data.userRoles as any[] },
          },
        });
      } else {
        // Send to all users
        users = await prisma.user.findMany();
      }

      for (const user of users) {
        try {
          const success = await this.emailService.sendEmail({
            to: user.email,
            subject: data.subject,
            html: `<p>${data.message.replace(/\n/g, '<br>')}</p>`,
            text: data.message,
          });

          if (success) {
            results.sent++;
          } else {
            results.failed++;
          }
        } catch (error) {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Failed to send email to ${user.email}:`, error);
          results.failed++;
        }
      }
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send bulk notification:', error);
    }

    return results;
  }

  // Enhanced member invitation with WhatsApp support
  async sendEnhancedMemberInvitation(data: {
    inviteId: string;
    acceptUrl: string;
    isPrePopulated?: boolean;
  }): Promise<{ email: boolean; whatsapp: boolean; whatsappReason?: string }> {
    const results = {
      email: false,
      whatsapp: false,
      whatsappReason: undefined as string | undefined
    };

    try {
      // Send email first
      results.email = await this.sendMemberInvitation(data);

      // Send WhatsApp invitation (optional)
      try {
        const whatsappResult = await whatsappInvitationService.sendMemberInvitation(data);
        results.whatsapp = whatsappResult.sent;

        if (!whatsappResult.sent && whatsappResult.reason) {
          results.whatsappReason = whatsappResult.reason;
        }
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('WhatsApp invitation service error (non-critical):', error);
        results.whatsappReason = 'service_error';
      }
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Enhanced member invitation error:', error);
    }

    return results;
  }

  // Enhanced staff invitation with WhatsApp support
  async sendEnhancedStaffInvitation(data: {
    inviteId: string;
    acceptUrl: string;
  }): Promise<{ email: boolean; whatsapp: boolean; whatsappReason?: string }> {
    const results = {
      email: false,
      whatsapp: false,
      whatsappReason: undefined as string | undefined
    };

    try {
      // Send email first
      results.email = await this.sendStaffInvitation(data);

      // Send WhatsApp invitation (optional)
      try {
        const whatsappResult = await whatsappInvitationService.sendStaffInvitation(data);
        results.whatsapp = whatsappResult.sent;

        if (!whatsappResult.sent && whatsappResult.reason) {
          results.whatsappReason = whatsappResult.reason;
        }
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('WhatsApp invitation service error (non-critical):', error);
        results.whatsappReason = 'service_error';
      }
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Enhanced staff invitation error:', error);
    }

    return results;
  }

  // Send query member thank you email
  async sendQueryMemberEmail(data: {
    queryMemberId: string;
  }): Promise<boolean> {
    try {
      // Fetch query member details from database
      const queryMember = await prisma.memberInvite.findUnique({
        where: { id: data.queryMemberId },
        include: {
          gym: {
            include: {
              GymPlan: {
                orderBy: {
                  price: 'asc',
                },
                take: 10, // Show up to 10 plans
              },
            },
          },
          invitedByAdminProfile: {
            include: {
              user: true,
            },
          },
        },
      });

      if (!queryMember) {
        process.env.NODE_ENV === "development" && console.error('Query member not found:', data.queryMemberId);
        return false;
      }

      // Parse amenities if they exist
      let facilities: string[] = [];
      if (queryMember.gym.amenitiesJson) {
        try {
          const amenities = typeof queryMember.gym.amenitiesJson === 'string'
            ? JSON.parse(queryMember.gym.amenitiesJson)
            : queryMember.gym.amenitiesJson;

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
        memberName: queryMember.name,
        gymName: queryMember.gym.name,
        gymAddress: queryMember.gym.address,
        plans: queryMember.gym.GymPlan?.map((plan: any) => ({
          name: plan.name,
          price: plan.price,
          durationDays: plan.durationDays,
          description: plan.description,
        })),
        gymPhone: queryMember.gym.phone,
        gymEmail: queryMember.gym.email,
        facilities,
      });

      return await this.emailService.sendEmail({
        to: queryMember.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && console.error('Failed to send query member email:', error);
      return false;
    }
  }

  // Send payment reminder for upcoming billing cycle end
  async sendPaymentReminder(subscriptionId: string): Promise<boolean> {
    try {
      const subscription = await prisma.gymSubscription.findUnique({
        where: { id: subscriptionId },
        include: {
          memberProfile: {
            include: {
              user: true,
            },
          },
          plan: {
            include: {
              gym: true,
            },
          },
        },
      });

      if (!subscription || !subscription.memberProfile?.user || !subscription.currentPeriodEnd) {
        process.env.NODE_ENV === "development" && console.error('Subscription or user not found:', subscriptionId);
        return false;
      }

      const daysRemaining = Math.ceil(
        (subscription.currentPeriodEnd.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
      );

      const { paymentReminderTemplate } = require('@/lib/email-templates');

      const template = paymentReminderTemplate({
        userName: subscription.memberProfile.user.name || 'Member',
        planName: subscription.plan.name,
        gymName: subscription.plan.gym.name,
        cycleEndDate: subscription.currentPeriodEnd.toISOString(),
        amount: subscription.plan.price,
        currency: 'INR', // Default currency, could be made configurable
        paymentUrl: `${process.env.NEXTAUTH_URL}/${subscription.plan.gymId}/member/billing`,
        daysRemaining,
      });

      return await this.emailService.sendEmail({
        to: subscription.memberProfile.user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && console.error('Failed to send payment reminder:', error);
      return false;
    }
  }

  /**
   * Send plan change scheduled notification
   * Requirement 11.3: Notify member of scheduled plan change
   */
  async sendPlanChangeScheduledNotification(data: {
    userId: string;
    memberName: string;
    currentPlanName: string;
    newPlanName: string;
    effectiveDate: Date;
    gymName: string;
  }): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: data.userId },
      });

      if (!user) {
        console.error('User not found:', data.userId);
        return false;
      }

      const { planChangeScheduledTemplate } = await import('@/lib/email-templates');

      const template = planChangeScheduledTemplate({
        memberName: data.memberName,
        currentPlanName: data.currentPlanName,
        newPlanName: data.newPlanName,
        effectiveDate: data.effectiveDate.toISOString(),
        gymName: data.gymName,
      });

      return await this.emailService.sendEmail({
        to: user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      console.error('Failed to send plan change scheduled notification:', error);
      return false;
    }
  }

  /**
   * Send plan change applied notification
   * Requirement 11.4: Notify member when plan change is applied
   */
  async sendPlanChangeAppliedNotification(data: {
    userId: string;
    memberName: string;
    oldPlanName: string;
    newPlanName: string;
    newPlanPrice: number;
    gymName: string;
  }): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: data.userId },
      });

      if (!user) {
        console.error('User not found:', data.userId);
        return false;
      }

      const { planChangeAppliedTemplate } = await import('@/lib/email-templates');

      const template = planChangeAppliedTemplate({
        memberName: data.memberName,
        oldPlanName: data.oldPlanName,
        newPlanName: data.newPlanName,
        newPlanPrice: data.newPlanPrice,
        gymName: data.gymName,
      });

      return await this.emailService.sendEmail({
        to: user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      console.error('Failed to send plan change applied notification:', error);
      return false;
    }
  }
}

// Singleton instance
let emailNotificationServiceInstance: EmailNotificationService | null = null;

export const getEmailNotificationService = (): EmailNotificationService => {
  if (!emailNotificationServiceInstance) {
    emailNotificationServiceInstance = new EmailNotificationService();
  }
  return emailNotificationServiceInstance;
};
