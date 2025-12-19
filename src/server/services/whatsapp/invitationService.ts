/**
 * WhatsApp Invitation Notification Service
 * 
 * Handles sending WhatsApp messages for member and staff invitations.
 * This service is optional and fails gracefully when WhatsApp is not connected.
 */

import { prisma } from '@/db';
import {
  memberWhatsAppInvitationTemplate,
  simpleWhatsAppInvitationTemplate,
  staffWhatsAppInvitationTemplate
} from '@/lib/whatsapp-invitation-templates';
import { WhatsAppService } from './whatsappService';

interface WhatsAppInvitationResult {
  success: boolean;
  sent: boolean;
  error?: string;
  reason?: 'no_whatsapp' | 'no_phone' | 'whatsapp_not_connected' | 'send_failed' | 'admin_not_found';
}

/**
 * Service for sending WhatsApp invitations
 */
export class WhatsAppInvitationService {
  private whatsappService: WhatsAppService;

  constructor() {
    this.whatsappService = new WhatsAppService();
  }

  /**
   * Send WhatsApp message for member invitation
   */
  async sendMemberInvitation(data: {
    inviteId: string;
    acceptUrl: string;
    isPrePopulated?: boolean;
  }): Promise<WhatsAppInvitationResult> {
    try {
      // Get invitation details with all related data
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
        return {
          success: false,
          sent: false,
          error: 'Invitation not found',
          reason: 'send_failed'
        };
      }

      // Check if phone number exists
      if (!invite.phone || invite.phone.trim() === '') {
        return {
          success: true,
          sent: false,
          reason: 'no_phone'
        };
      }

      // Get admin profile ID
      const adminProfileId = invite.invitedByAdminProfile?.id;
      if (!adminProfileId) {
        return {
          success: false,
          sent: false,
          error: 'Admin profile not found',
          reason: 'admin_not_found'
        };
      }

      // Check if WhatsApp is ready for this admin
      const isWhatsAppReady = await this.whatsappService.isWhatsAppReady(adminProfileId);
      if (!isWhatsAppReady) {
        return {
          success: true,
          sent: false,
          reason: 'whatsapp_not_connected'
        };
      }

      // Generate WhatsApp message
      const whatsappMessage = this.generateMemberWhatsAppMessage(invite, data);

      // Send WhatsApp message
      const result = await this.whatsappService.sendMessage(
        adminProfileId,
        invite.phone,
        whatsappMessage
      );

      if (result.success) {
        console.log(`WhatsApp invitation sent to member: ${this.maskPhoneNumber(invite.phone)}`);

        return {
          success: true,
          sent: true
        };
      } else {
        return {
          success: false,
          sent: false,
          error: result.message || 'Failed to send WhatsApp message',
          reason: 'send_failed'
        };
      }

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error sending member WhatsApp invitation:', error);
      return {
        success: false,
        sent: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        reason: 'send_failed'
      };
    }
  }

  /**
   * Send WhatsApp message for staff invitation
   */
  async sendStaffInvitation(data: {
    inviteId: string;
    acceptUrl: string;
  }): Promise<WhatsAppInvitationResult> {
    try {
      // Get invitation details with all related data
      const invite = await prisma.staffInvite.findUnique({
        where: { id: data.inviteId },
        include: {
          gym: true,
          invitedByAdminProfile: {
            include: {
              user: true,
            },
          },
        },
      });

      if (!invite) {
        return {
          success: false,
          sent: false,
          error: 'Invitation not found',
          reason: 'send_failed'
        };
      }

      // Check if phone number exists
      if (!invite.phone || invite.phone.trim() === '') {
        return {
          success: true,
          sent: false,
          reason: 'no_phone'
        };
      }

      // Get admin profile ID
      const adminProfileId = invite.invitedByAdminProfile?.id;
      if (!adminProfileId) {
        return {
          success: false,
          sent: false,
          error: 'Admin profile not found',
          reason: 'admin_not_found'
        };
      }

      // Check if WhatsApp is ready for this admin
      const isWhatsAppReady = await this.whatsappService.isWhatsAppReady(adminProfileId);
      if (!isWhatsAppReady) {
        return {
          success: true,
          sent: false,
          reason: 'whatsapp_not_connected'
        };
      }

      // Generate WhatsApp message
      const whatsappMessage = this.generateStaffWhatsAppMessage(invite, data);

      // Try to extract employmentDetails for logging
      let employmentDetails: any = undefined;
      if (invite.employmentDetails || invite.enhancedEmploymentDetails) {
        try {
          const rawDetails = invite.employmentDetails || invite.enhancedEmploymentDetails;
          if (typeof rawDetails === 'string') {
            employmentDetails = JSON.parse(rawDetails);
          } else if (typeof rawDetails === 'object' && rawDetails !== null) {
            employmentDetails = rawDetails;
          }
        } catch (error) {
          employmentDetails = undefined;
        }
      }

      // Send WhatsApp message
      const result = await this.whatsappService.sendMessage(
        adminProfileId,
        invite.phone,
        whatsappMessage
      );

      if (result.success) {
        console.log(`WhatsApp invitation sent to staff: ${this.maskPhoneNumber(invite.phone)}`, {
          employmentDetailsKeys: employmentDetails ? Object.keys(employmentDetails) : 'none'
        });

        return {
          success: true,
          sent: true
        };
      } else {
        return {
          success: false,
          sent: false,
          error: result.message || 'Failed to send WhatsApp message',
          reason: 'send_failed'
        };
      }

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error sending staff WhatsApp invitation:', error);
      return {
        success: false,
        sent: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        reason: 'send_failed'
      };
    }
  }

  /**
   * Generate WhatsApp message for member invitation
   */
  private generateMemberWhatsAppMessage(invite: any, data: { acceptUrl: string; isPrePopulated?: boolean }): string {
    try {
      // Get plan name
      let planName;
      if (invite.createdSubscription?.plan) {
        planName = invite.createdSubscription.plan.name;
      } else if (invite.planId) {
        // We could fetch the plan here, but for now use a fallback
        planName = 'Selected Plan';
      }

      const templateData = {
        inviteeName: invite.name,
        gymName: invite.gym.name,
        role: invite.role,
        inviterName: invite.invitedByAdminProfile?.user?.name || 'Admin',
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
      };

      return memberWhatsAppInvitationTemplate(templateData);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error generating member WhatsApp message, using simple template:', error);
      return simpleWhatsAppInvitationTemplate('member', invite.name, invite.gym.name, data.acceptUrl);
    }
  }

  /**
   * Generate WhatsApp message for staff invitation
   */
  private generateStaffWhatsAppMessage(invite: any, data: { acceptUrl: string }): string {
    try {
      // Parse employment details if available
      let employmentDetails;
      if (invite.employmentDetails || invite.enhancedEmploymentDetails) {
        try {
          const rawDetails = invite.employmentDetails || invite.enhancedEmploymentDetails;

          // Handle if it's a JSON string
          if (typeof rawDetails === 'string') {
            employmentDetails = JSON.parse(rawDetails);
          } else if (typeof rawDetails === 'object' && rawDetails !== null) {
            employmentDetails = rawDetails;
          }

          // Also check for individual fields on the invite object itself
          const directFields: any = {};

          // Only add direct fields if they exist and are not undefined
          if ((invite as any).workingHours !== undefined) directFields.workingHours = (invite as any).workingHours;
          if ((invite as any).probationPeriod !== undefined) directFields.probationPeriod = (invite as any).probationPeriod;
          if ((invite as any).probationPeriodDays !== undefined) directFields.probationPeriod = (invite as any).probationPeriodDays;
          if ((invite as any).benefits !== undefined) directFields.benefits = (invite as any).benefits;
          if ((invite as any).joiningBonus !== undefined) directFields.joiningBonus = (invite as any).joiningBonus;
          if ((invite as any).workLocation !== undefined) directFields.workLocation = (invite as any).workLocation;
          if ((invite as any).reportingManager !== undefined) directFields.reportingManager = (invite as any).reportingManager;
          if ((invite as any).employmentType !== undefined) directFields.employmentType = (invite as any).employmentType;
          if ((invite as any).shiftType !== undefined) directFields.shiftType = (invite as any).shiftType;
          if ((invite as any).noticePeriod !== undefined) directFields.noticePeriod = (invite as any).noticePeriod;
          if ((invite as any).noticePeriodDays !== undefined) directFields.noticePeriod = (invite as any).noticePeriodDays;
          if ((invite as any).specialInstructions !== undefined) directFields.specialInstructions = (invite as any).specialInstructions;
          if ((invite as any).additionalNotes !== undefined) directFields.specialInstructions = (invite as any).additionalNotes;

          // Merge direct fields with parsed employment details (direct fields override only if they exist)
          if (employmentDetails) {
            employmentDetails = { ...employmentDetails, ...directFields };
          } else {
            employmentDetails = directFields;
          }

        } catch (error) {
          employmentDetails = null;
        }
      }

      const templateData = {
        inviteeName: invite.name,
        gymName: invite.gym.name,
        gymAddress: invite.gym.address,
        role: invite.role,
        roleType: invite.roleType || undefined,
        department: invite.department || undefined,
        inviterName: invite.invitedByAdminProfile?.user?.name || 'Admin',
        acceptUrl: data.acceptUrl,
        startDate: invite.startDate?.toISOString(),
        salary: invite.salary || undefined,
        currency: 'INR', // Default currency
        employmentDetails: employmentDetails as any,
        message: invite.message || undefined,
        expiryDate: invite.expiresAt?.toISOString(),
        // Additional fields that might be available
        phone: invite.phone,
        email: invite.email,
      };

      return staffWhatsAppInvitationTemplate(templateData);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error generating staff WhatsApp message, using simple template:', error);
      return simpleWhatsAppInvitationTemplate('staff', invite.name, invite.gym.name, data.acceptUrl);
    }
  }

  /**
   * Generate WhatsApp message for query member
   */
  private generateQueryMemberWhatsAppMessage(queryMember: any): string {
    try {
      const { queryMemberWhatsAppTemplate } = require('@/lib/whatsapp-invitation-templates');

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

      const templateData = {
        memberName: queryMember.name,
        gymName: queryMember.gym.name,
        gymAddress: queryMember.gym.address,
        plans: queryMember.gym.GymPlan?.map((plan: any) => ({
          name: plan.name,
          price: plan.price,
          durationDays: plan.durationDays,
        })),
        gymPhone: queryMember.gym.phone,
        gymEmail: queryMember.gym.email,
        facilities,
      };

      return queryMemberWhatsAppTemplate(templateData);
    } catch (error) {
      process.env.NODE_ENV === "development" && console.error('Error generating query member WhatsApp message:', error);
      // Fallback message
      return `🏋️ Thank You for Visiting ${queryMember.gym.name}!\n\nHello ${queryMember.name}! 👋\n\nThank you for your interest in ${queryMember.gym.name}. We're excited to help you achieve your fitness goals!\n\n${queryMember.gym.phone ? `📞 Phone: ${queryMember.gym.phone}\n` : ''}${queryMember.gym.email ? `📧 Email: ${queryMember.gym.email}\n` : ''}\nWe look forward to welcoming you to our fitness family! 🤝`;
    }
  }

  /**
   * Mask phone number for logging
   */
  private maskPhoneNumber(phone: string): string {
    if (!phone || phone.length < 4) {
      return '****';
    }
    const start = phone.substring(0, 2);
    const end = phone.substring(phone.length - 2);
    const middle = '*'.repeat(phone.length - 4);
    return `${start}${middle}${end}`;
  }

  /**
   * Send WhatsApp message for query member (thank you + gym info)
   */
  async sendQueryMemberMessage(data: {
    queryMemberId: string;
  }): Promise<WhatsAppInvitationResult> {
    try {
      // Get query member details
      const queryMember = await prisma.memberInvite.findUnique({
        where: { id: data.queryMemberId },
        include: {
          gym: {
            include: {
              GymPlan: {
                orderBy: {
                  price: 'asc',
                },
                take: 5, // Show top 5 plans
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
        return {
          success: false,
          sent: false,
          error: 'Query member not found',
          reason: 'send_failed'
        };
      }

      // Check if phone number exists
      if (!queryMember.phone || queryMember.phone.trim() === '') {
        return {
          success: true,
          sent: false,
          reason: 'no_phone'
        };
      }

      // Get admin profile ID
      const adminProfileId = queryMember.invitedByAdminProfile?.id;
      if (!adminProfileId) {
        return {
          success: false,
          sent: false,
          error: 'Admin profile not found',
          reason: 'admin_not_found'
        };
      }

      // Check if WhatsApp is ready for this admin
      const isWhatsAppReady = await this.whatsappService.isWhatsAppReady(adminProfileId);
      if (!isWhatsAppReady) {
        return {
          success: true,
          sent: false,
          reason: 'whatsapp_not_connected'
        };
      }

      // Generate WhatsApp message
      const whatsappMessage = this.generateQueryMemberWhatsAppMessage(queryMember);

      // Send WhatsApp message
      const result = await this.whatsappService.sendMessage(
        adminProfileId,
        queryMember.phone,
        whatsappMessage
      );

      if (result.success) {
        console.log(`WhatsApp query message sent to: ${this.maskPhoneNumber(queryMember.phone)}`);

        return {
          success: true,
          sent: true
        };
      } else {
        return {
          success: false,
          sent: false,
          error: result.message || 'Failed to send WhatsApp message',
          reason: 'send_failed'
        };
      }

    } catch (error) {
      process.env.NODE_ENV === "development" && console.error('Error sending query member WhatsApp message:', error);
      return {
        success: false,
        sent: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        reason: 'send_failed'
      };
    }
  }

  /**
   * Check if WhatsApp is available for a specific admin
   */
  async isWhatsAppAvailable(adminProfileId: string): Promise<boolean> {
    try {
      return await this.whatsappService.isWhatsAppReady(adminProfileId);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error checking WhatsApp availability:', error);
      return false;
    }
  }

  /**
   * Get WhatsApp connection status for an admin
   */
  async getConnectionStatus(adminProfileId: string) {
    try {
      return await this.whatsappService.getConnectionStatus(adminProfileId);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error getting WhatsApp connection status:', error);
      return {
        ready: false,
        hasCredentials: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}

// Export singleton instance
export const whatsappInvitationService = new WhatsAppInvitationService();
