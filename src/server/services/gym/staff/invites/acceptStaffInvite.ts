import { prisma } from "@/db";
import {
  isTempClerkId,
  validateClerkIdFormat,
  validateClerkIdUpdate,
} from "@/lib/clerk-id-utils";
import { GymRole, InviteStatus } from "@/types/types";

interface AcceptStaffInviteData {
  inviteId: string;
  clerkUserId: string; // Real Clerk ID from authentication
}

export async function acceptStaffInvite(data: AcceptStaffInviteData) {
  const { inviteId, clerkUserId } = data;

  // Validate the real Clerk ID format
  if (!validateClerkIdFormat(clerkUserId)) {
    throw new Error("Invalid Clerk ID format");
  }

  if (isTempClerkId(clerkUserId)) {
    throw new Error("Cannot accept invite with temporary Clerk ID");
  }

  // Find the invitation with all related pre-created records
  const invite = await prisma.staffInvite.findUnique({
    where: { id: inviteId },
    include: {
      gym: true,
      createdUser: true,
      createdStaffProfile: true,
    },
  });

  if (!invite) {
    throw new Error("Invitation not found or has expired");
  }

  if (invite.inviteStatus !== InviteStatus.PENDING) {
    throw new Error("This invitation has already been processed");
  }

  // Check if this is a pre-populated invite (has pre-created user)
  const isPrePopulatedInvite = !!invite.createdUser;
  let targetUser = invite.createdUser;

  console.log(`Processing staff invite acceptance: inviteId=${inviteId}, clerkUserId=${clerkUserId}, isPrePopulated=${isPrePopulatedInvite}`);
  if (targetUser) {
    console.log(`Target user: id=${targetUser.id}, clerkId=${targetUser.clerkId}, email=${targetUser.email}`);
  }

  if (isPrePopulatedInvite) {
    // For pre-populated invites, validate the pre-created user exists
    if (!targetUser) {
      throw new Error(
        "Invalid pre-populated invite: user record not found"
      );
    }

    // Check if the user already has the real Clerk ID (from webhook processing)
    const hasRealClerkId = !isTempClerkId(targetUser.clerkId);

    if (hasRealClerkId) {
      // User already has real Clerk ID - verify it matches the authenticated user
      if (targetUser.clerkId !== clerkUserId) {
        throw new Error(
          `This staff invitation was sent to ${invite.email}. Please sign in with the correct account or contact the gym administrator if you believe this is an error.`
        );
      }
    }

    // Verify invitation email matches pre-created user email
    if (targetUser.email !== invite.email) {
      throw new Error(
        `This staff invitation was sent to ${invite.email}, but you're signed in as ${targetUser.email}. Please sign in with the correct account.`
      );
    }
  } else {
    // For traditional invites, find the authenticated user
    targetUser = await prisma.user.findUnique({
      where: { clerkId: clerkUserId },
    });

    if (!targetUser) {
      throw new Error("User profile not found");
    }

    // Verify invitation email matches authenticated user email
    if (targetUser.email !== invite.email) {
      throw new Error(
        `This staff invitation was sent to ${invite.email}, but you're signed in as ${targetUser.email}. Please sign in with the correct account.`
      );
    }
  }

  // For pre-populated invites, validate the Clerk ID update (if needed)
  if (isPrePopulatedInvite) {
    const hasRealClerkId = !isTempClerkId(targetUser.clerkId);

    if (!hasRealClerkId) {
      // User still has temporary Clerk ID - validate the update
      const existingUsers = await prisma.user.findMany({
        where: {
          clerkId: clerkUserId,
          id: { not: targetUser.id }, // Exclude current user
        },
      });

      const existingClerkIds = new Set(existingUsers.map(u => u.clerkId));
      const validation = validateClerkIdUpdate(
        targetUser.clerkId,
        clerkUserId,
        existingClerkIds
      );

      if (!validation.isValid) {
        throw new Error(`Clerk ID update validation failed: ${validation.error}`);
      }
    }
  }

  // Ensure targetUser is not null before proceeding
  if (!targetUser) {
    throw new Error("User record not found");
  }

  // Process invitation acceptance in transaction
  const result = await prisma.$transaction(async (tx) => {
    if (isPrePopulatedInvite) {
      // For pre-populated invites: Update User record with real Clerk ID (if still temporary)
      const hasRealClerkId = !isTempClerkId(targetUser!.clerkId);

      if (!hasRealClerkId) {
        // User still has temporary Clerk ID - update it
        await tx.user.update({
          where: { id: targetUser!.id },
          data: { clerkId: clerkUserId },
        });
      }
      // If user already has real Clerk ID, skip the update

      // Update staff profile status from 'PENDING' to 'ACTIVE'
      if (invite.createdStaffProfile) {
        await tx.staffProfile.update({
          where: { id: invite.createdStaffProfile.id },
          data: {
            status: "ACTIVE",
            // Note: activatedAt field will be added in a future schema update
          },
        });
      }

      // Verify UserRole is properly configured for gym access
      const userRole = await tx.userRole.upsert({
        where: {
          userId_gymId: {
            userId: targetUser!.id,
            gymId: invite.gymId,
          },
        },
        create: {
          userId: targetUser!.id,
          gymId: invite.gymId,
          role: invite.role as GymRole,
        },
        update: {
          role: invite.role as GymRole,
        },
      });

      // Verify user role was created/updated successfully
      if (!userRole) {
        throw new Error("Failed to configure user role for gym access");
      }
    } else {
      // Traditional invite flow: Create user role
      await tx.userRole.upsert({
        where: {
          userId_gymId: {
            userId: targetUser!.id,
            gymId: invite.gymId,
          },
        },
        create: {
          userId: targetUser!.id,
          gymId: invite.gymId,
          role: invite.role as GymRole,
        },
        update: {
          role: invite.role as GymRole,
        },
      });
    }

    // Update invitation status to ACCEPTED
    const updatedInvite = await tx.staffInvite.update({
      where: { id: inviteId },
      data: {
        inviteStatus: InviteStatus.ACCEPTED,
        // Add acceptance timestamp if the field exists
        // acceptedAt: new Date(),
      },
    });

    return {
      success: true,
      invite: updatedInvite,
      user: targetUser,
      staffProfile: invite.createdStaffProfile,
      gymName: invite.gym?.name || "Unknown Gym",
      role: invite.role,
      redirectUrl: `/${invite.gymId}/staff/dashboard`, // Default staff dashboard URL
    };
  });

  console.log(`Staff invite acceptance completed successfully: inviteId=${inviteId}, userId=${targetUser.id}`);
  return result;
}

/**
 * Validate staff invitation token and get invitation details
 */
export async function validateStaffInvitationToken(token: string) {
  const invite = await prisma.staffInvite.findFirst({
    where: { token },
    include: {
      gym: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!invite) {
    throw new Error("Invalid invitation token");
  }

  if (invite.inviteStatus !== InviteStatus.PENDING) {
    throw new Error("This invitation has already been processed");
  }

  // Check if invitation has expired
  if (invite.expiresAt && invite.expiresAt < new Date()) {
    throw new Error("This invitation has expired");
  }

  return {
    id: invite.id,
    gymName: invite.gym?.name || "Unknown Gym",
    staffName: invite.name,
    email: invite.email,
    roleType: invite.roleType || "Staff",
    department: invite.department || "General",
    startDate: invite.startDate,
  };
}