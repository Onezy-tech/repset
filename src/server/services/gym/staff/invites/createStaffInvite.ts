/**
 * Comprehensive Staff Invitation Service
 * Handles creation of staff invitations with complete employment details,
 * proper validation, and comprehensive error handling
 */

import { prisma } from "@/db";
import { getEmailNotificationService } from "@/server/services/email/emailNotificationService";
import { triggerStaffInvitationNotification } from "@/server/services/whatsapp/eventHooks";
import { whatsappInvitationService } from "@/server/services/whatsapp/invitationService";
import { StaffRoleType } from "@/types/staff-roles";
import {
  enhanceEmploymentDetailsWithDefaults,
  mapRoleTypeToDepartment,
  prepareEmploymentDetailsForStorage,
  validateEmploymentDetails
} from "./employmentDetailsProcessor";
import {
  createStaffInvitationTransaction,
  getInvitationStats,
  updateInvitationEmailStatus
} from "./staffInviteDatabaseOperations";

interface createStaffInviteData {
  gymId: string;
  name: string;
  email: string;
  phone: string;
  roleType: StaffRoleType;
  department: string;
  startDate: string;
  employmentDetails: any;
  invitedByAdminProfileId: string;
}

interface ServiceContext {
  prisma: typeof prisma;
  user: {
    id: string;
  };
}

// Token generation function removed - using ID-based URLs now

/**
 * Generate a unique employee ID for the gym
 */
async function generateEmployeeId(gymId: string, prisma: typeof import("@/db").prisma): Promise<string> {
  const gym = await prisma.gym.findUnique({
    where: { id: gymId },
    select: { name: true }
  });

  const gymPrefix = gym?.name.substring(0, 3).toUpperCase() || 'GYM';
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.random().toString(36).substring(2, 5).toUpperCase();

  return `${gymPrefix}${timestamp}${random}`;
}

/**
 * Send staff invitation email with retry logic (simplified approach matching member invites)
 */
async function sendStaffInvitationEmailWithRetry(
  ctx: ServiceContext,
  inviteId: string,
  maxRetries: number = 3
): Promise<{ success: boolean; error?: string; attempts: number }> {
  const emailService = getEmailNotificationService();
  const invitationLink = `${process.env.NEXTAUTH_URL}/invitations/accept/${inviteId}`;

  let lastError: string = '';
  let attempts = 0;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    attempts = attempt;

    try {
      // Attempt to send email
      const emailSent = await emailService.sendStaffInvitation({
        inviteId,
        acceptUrl: invitationLink,
      });

      if (emailSent) {
        // Email sent successfully - update status to SENT
        await updateInvitationEmailStatus(
          {
            prisma: ctx.prisma,
            userId: ctx.user.id,
          },
          inviteId,
          true
        );

        return { success: true, attempts };
      } else {
        lastError = `Email service returned false on attempt ${attempt}`;
      }
    } catch (error) {
      lastError = `Email sending failed on attempt ${attempt}: ${error instanceof Error ? error.message : String(error)}`;
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(lastError, {
        inviteId,
        attempt,
        error: error instanceof Error ? error.stack : error
      });
    }

    // Wait before retry (exponential backoff)
    if (attempt < maxRetries) {
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000); // Max 10 seconds
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  // All attempts failed - keep status as PENDING for manual retry
  await updateInvitationEmailStatus(
    {
      prisma: ctx.prisma,
      userId: ctx.user.id,
    },
    inviteId,
    false
  );

  return { success: false, error: lastError, attempts };
}

/**
 * Retry failed email delivery for existing invitation
 */
export async function retryStaffInvitationEmail(
  ctx: ServiceContext,
  inviteId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Get invitation details
    const invite = await ctx.prisma.staffInvite.findUnique({
      where: { id: inviteId },
      select: { id: true, status: true, expiresAt: true }
    });

    if (!invite) {
      throw new Error('Invitation not found');
    }

    if (invite.status === 'SENT') {
      return { success: true }; // Already sent
    }

    if (invite.expiresAt && invite.expiresAt < new Date()) {
      throw new Error('Invitation has expired');
    }

    // Retry email sending using invitation ID
    const result = await sendStaffInvitationEmailWithRetry(ctx, inviteId);

    return {
      success: result.success,
      error: result.error
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to retry staff invitation email:', errorMessage);
    return { success: false, error: errorMessage };
  }
}

/**
 * Get invitation statistics for a gym (simplified approach)
 */
export async function getGymInvitationStats(
  ctx: ServiceContext,
  gymId: string,
  dateRange?: { from: Date; to: Date }
) {
  try {
    // Verify gym access permissions
    const adminProfile = await ctx.prisma.adminProfile.findFirst({
      where: { userId: ctx.user.id },
    });

    if (!adminProfile) {
      throw new Error("Admin profile not found");
    }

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
      throw new Error("You don't have permission to view stats for this gym");
    }

    return await getInvitationStats(
      {
        prisma: ctx.prisma,
        userId: ctx.user.id,
      },
      gymId,
      dateRange
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get gym invitation stats:', errorMessage);
    throw new Error(`Failed to get invitation stats: ${errorMessage}`);
  }
}

/**
 * Create comprehensive staff invitation with all required components
 */
export async function createStaffInvite(
  ctx: ServiceContext,
  data: createStaffInviteData
) {
  const {
    gymId,
    name,
    email,
    phone,
    roleType,
    department,
    startDate,
    employmentDetails,
    invitedByAdminProfileId,
  } = data;

  // Validate admin permissions
  const adminProfile = await ctx.prisma.adminProfile.findFirst({
    where: { userId: ctx.user.id },
  });

  if (!adminProfile) {
    throw new Error("Admin profile not found");
  }

  // Check gym access permissions
  const gymAccess = await ctx.prisma.gym.findFirst({
    where: {
      id: gymId,
      OR: [
        { creatorId: adminProfile.id },
        { admins: { some: { id: adminProfile.id } } },
      ],
    },
    include: {
      creator: {
        include: { user: true }
      }
    }
  });

  if (!gymAccess) {
    throw new Error("You don't have permission to invite staff to this gym");
  }

  // Check for existing user with this email
  const existingUser = await ctx.prisma.user.findUnique({
    where: { email },
    include: {
      userRoles: {
        where: { gymId },
      },
    },
  });

  if (existingUser && existingUser.userRoles.length > 0) {
    throw new Error("This user already has access to the gym");
  }

  // Check for existing invitation (any status)
  const existingInvite = await ctx.prisma.staffInvite.findFirst({
    where: {
      gymId,
      email,
    },
    orderBy: {
      createdAt: 'desc'
    }
  });

  if (existingInvite) {
    // Handle different invitation statuses
    const status = existingInvite.status.toUpperCase();

    if (status === "PENDING" || status === "SENT") {
      throw new Error("An active invitation already exists for this email. Please wait for the user to accept or cancel the existing invitation first.");
    } else if (status === "ACCEPTED") {
      throw new Error("This user has already accepted an invitation and is part of your gym staff.");
    } else if (status === "EXPIRED" || status === "DECLINED" || status === "REJECTED") {
      // For expired, declined, or rejected invitations, delete the old one and create a new one
      try {
        await ctx.prisma.staffInvite.delete({
          where: { id: existingInvite.id }
        });
        console.log(`Deleted old ${status} invitation for ${email} to create a new one`);
      } catch (deleteError) {
        process.env.NODE_ENV === "development" && console.error('Failed to delete old invitation:', deleteError);
        throw new Error("Unable to create new invitation. An invitation for this email already exists. Please try again or contact support.");
      }
    } else {
      // Unknown status - be safe and inform the user
      throw new Error(`An invitation for this email already exists with status: ${existingInvite.status}. Please contact support if you need to resend the invitation.`);
    }
  }

  // Enhance employment details with role-specific defaults
  const enhancedEmploymentDetails = enhanceEmploymentDetailsWithDefaults(employmentDetails, roleType);

  // Validate employment details comprehensively
  const validation = validateEmploymentDetails(enhancedEmploymentDetails);
  if (!validation.isValid) {
    throw new Error(`Employment details validation failed: ${validation.errors.join(", ")}`);
  }

  // Process employment details for storage
  const processedEmploymentDetails = prepareEmploymentDetailsForStorage(enhancedEmploymentDetails);

  // Generate required data
  const employeeId = await generateEmployeeId(gymId, ctx.prisma);
  const finalDepartment = mapRoleTypeToDepartment(roleType, department);

  // Create invitation using comprehensive database operations
  let result;
  try {
    result = await createStaffInvitationTransaction(
      {
        prisma: ctx.prisma,
        requestId: `staff-invite-${Date.now()}`,
        userId: ctx.user.id,
      },
      {
        gymId,
        name,
        email,
        phone,
        roleType,
        department: finalDepartment,
        startDate: new Date(startDate),
        employmentDetails: processedEmploymentDetails,
        invitedByAdminProfileId: adminProfile.id,
        employeeId,
      }
    );
  } catch (error: any) {
    // Handle Prisma unique constraint error as a fallback
    if (error?.code === 'P2002' || error?.message?.includes('Unique constraint failed')) {
      throw new Error("An invitation for this email already exists. Please cancel the existing invitation first or use a different email address.");
    }
    throw error;
  }

  // Send invitation email (outside transaction to prevent rollback on email failure)
  const acceptUrl = `${process.env.NEXTAUTH_URL}/invitations/accept/${result.staffInvite.id}`;

  try {
    const emailResult = await sendStaffInvitationEmailWithRetry(
      ctx,
      result.staffInvite.id
    );

    if (!emailResult.success) {
      // Don't fail the invitation creation if email fails, but log the issue
    }
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send staff invitation email:', error);
    // Don't fail the invitation creation if email fails
  }

  // Send WhatsApp invitation (optional, fails gracefully)
  try {
    const whatsappResult = await whatsappInvitationService.sendStaffInvitation({
      inviteId: result.staffInvite.id,
      acceptUrl,
    });

    if (whatsappResult.sent) {
    } else if (whatsappResult.reason === 'no_phone') {
    } else if (whatsappResult.reason === 'whatsapp_not_connected') {
    } else if (whatsappResult.error) {
    }
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('WhatsApp invitation service error (non-critical):', error);
    // WhatsApp failures are non-critical and shouldn't affect the invitation process
  }

  // Trigger official WhatsApp notification (non-blocking)
  if (phone) {
    triggerStaffInvitationNotification(ctx.prisma, {
      gymId,
      inviteId: result.staffInvite.id,
      recipientPhone: phone,
    }).catch((error: any) => {
      console.error('Failed to trigger staff invitation WhatsApp notification:', error);
      // Don't fail the invitation creation if WhatsApp notification fails
    });
  }

  return result.staffInvite;
}
