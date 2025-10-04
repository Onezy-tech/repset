/**
 * Comprehensive Staff Invitation Service
 * Handles creation of staff invitations with complete employment details,
 * proper validation, and comprehensive error handling
 */

import { prisma } from "@/db";
import { getEmailNotificationService } from "@/server/services/email/emailNotificationService";
import { StaffRoleType } from "@/types/staff-roles";
import { randomBytes } from "crypto";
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
import { whatsappInvitationService } from "@/server/services/whatsapp/invitationService";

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

/**
 * Generate a unique invitation token
 */
function generateInvitationToken(): string {
  return randomBytes(32).toString('hex');
}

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
  token: string,
  maxRetries: number = 3
): Promise<{ success: boolean; error?: string; attempts: number }> {
  const emailService = getEmailNotificationService();
  const invitationLink = `${process.env.NEXTAUTH_URL}/invitations/staff/accept/${token}`;

  let lastError: string = '';
  let attempts = 0;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    attempts = attempt;

    try {
      console.log(`Attempting to send staff invitation email (attempt ${attempt}/${maxRetries})`, {
        inviteId,
        attempt,
        timestamp: new Date().toISOString()
      });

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

        console.log(`Staff invitation email sent successfully on attempt ${attempt}`, {
          inviteId,
          attempt,
          timestamp: new Date().toISOString()
        });

        return { success: true, attempts };
      } else {
        lastError = `Email service returned false on attempt ${attempt}`;
        console.warn(lastError, { inviteId, attempt });
      }
    } catch (error) {
      lastError = `Email sending failed on attempt ${attempt}: ${error instanceof Error ? error.message : String(error)}`;
      console.error(lastError, {
        inviteId,
        attempt,
        error: error instanceof Error ? error.stack : error
      });
    }

    // Wait before retry (exponential backoff)
    if (attempt < maxRetries) {
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000); // Max 10 seconds
      console.log(`Waiting ${delay}ms before retry...`);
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
      select: { token: true, status: true, expiresAt: true }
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

    // Retry email sending
    if (!invite.token) {
      throw new Error('Invitation token is missing');
    }
    const result = await sendStaffInvitationEmailWithRetry(ctx, inviteId, invite.token);

    return {
      success: result.success,
      error: result.error
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Failed to retry staff invitation email:', errorMessage);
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
    console.error('Failed to get gym invitation stats:', errorMessage);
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

  // Check for existing pending invitation
  const existingInvite = await ctx.prisma.staffInvite.findFirst({
    where: {
      gymId,
      email,
      status: "PENDING",
    },
  });

  if (existingInvite) {
    throw new Error("A pending invitation already exists for this email");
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
  const token = generateInvitationToken();
  const employeeId = await generateEmployeeId(gymId, ctx.prisma);
  const finalDepartment = mapRoleTypeToDepartment(roleType, department);

  // Create invitation using comprehensive database operations
  const result = await createStaffInvitationTransaction(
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
      token,
      employeeId,
    }
  );

  // Send invitation email (outside transaction to prevent rollback on email failure)
  const acceptUrl = `${process.env.NEXTAUTH_URL}/invitations/staff/accept/${result.staffInvite.token}`;
  
  try {
    if (!result.staffInvite.token) {
      throw new Error('Invitation token is missing');
    }

    const emailResult = await sendStaffInvitationEmailWithRetry(
      ctx,
      result.staffInvite.id,
      result.staffInvite.token
    );

    if (!emailResult.success) {
      console.warn('Failed to send staff invitation email after retries:', emailResult.error);
      // Don't fail the invitation creation if email fails, but log the issue
    }
  } catch (error) {
    console.error('Failed to send staff invitation email:', error);
    // Don't fail the invitation creation if email fails
  }

  // Send WhatsApp invitation (optional, fails gracefully)
  try {
    const whatsappResult = await whatsappInvitationService.sendStaffInvitation({
      inviteId: result.staffInvite.id,
      acceptUrl,
    });

    if (whatsappResult.sent) {
      console.log('WhatsApp staff invitation sent successfully');
    } else if (whatsappResult.reason === 'no_phone') {
      console.log('WhatsApp invitation skipped: No phone number provided');
    } else if (whatsappResult.reason === 'whatsapp_not_connected') {
      console.log('WhatsApp invitation skipped: WhatsApp not connected for this admin');
    } else if (whatsappResult.error) {
      console.warn('WhatsApp invitation failed:', whatsappResult.error);
    }
  } catch (error) {
    console.error('WhatsApp invitation service error (non-critical):', error);
    // WhatsApp failures are non-critical and shouldn't affect the invitation process
  }

  return result.staffInvite;
}