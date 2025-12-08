import { prisma } from "@/db";
import {
  isTempClerkId,
  validateClerkIdFormat,
  validateClerkIdUpdate,
} from "@/lib/clerk-id-utils";
import { ValidationError } from "@/lib/errors/error-types";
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

  if (targetUser) {
  }

  if (isPrePopulatedInvite) {
    // For pre-populated invites, validate the pre-created user exists
    if (!targetUser) {
      throw new ValidationError(
        "Invalid pre-populated invite: user record not found",
        {
          userMessage: "This invitation link is invalid or has expired. Please contact the gym administrator.",
        }
      );
    }

    // Check if the user already has the real Clerk ID (from webhook processing)
    const hasRealClerkId = !isTempClerkId(targetUser.clerkId);

    if (hasRealClerkId) {
      // User already has real Clerk ID - verify it matches the authenticated user
      if (targetUser.clerkId !== clerkUserId) {
        throw new ValidationError(
          "This invitation is linked to a different user account",
          {
            userMessage: `This staff invitation was sent to ${invite.email}. Please sign out and sign in with the correct account to accept this invitation.`,
          }
        );
      }
    }

    // Verify invitation email matches pre-created user email
    if (targetUser.email !== invite.email) {
      throw new ValidationError(
        "Data integrity error: invite email doesn't match pre-created user",
        {
          userMessage: "This invitation link is invalid. Please contact the gym administrator.",
        }
      );
    }
  } else {
    // For traditional invites, find the authenticated user
    targetUser = await prisma.user.findUnique({
      where: { clerkId: clerkUserId },
    });

    if (!targetUser) {
      throw new ValidationError("User profile not found", {
        userMessage: "Your user profile was not found. Please try signing in again.",
      });
    }

    // Verify invitation email matches authenticated user email
    if (targetUser.email !== invite.email) {
      throw new ValidationError(
        "Email mismatch: invitation sent to different email",
        {
          userMessage: `This staff invitation was sent to ${invite.email}. You are currently signed in as ${targetUser.email}. Please sign out and sign in with the correct account to accept this invitation.`,
        }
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
        // Check if it's the "already in use" error - this means user signed in with wrong account
        if (validation.error?.includes("already in use")) {
          throw new ValidationError(
            `Clerk ID update validation failed: ${validation.error}`,
            {
              userMessage: `You are signed in with the wrong account. This staff invitation was sent to ${invite.email}. Please sign out and sign in with the correct account to accept this invitation.`,
            }
          );
        }
        throw new ValidationError(
          `Clerk ID update validation failed: ${validation.error}`,
          {
            userMessage: "Unable to process this invitation. Please contact the gym administrator.",
          }
        );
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

      // Update user's phone number if provided
      if (invite.phone) {
        await tx.user.update({
          where: { id: targetUser!.id },
          data: { phone: invite.phone },
        });
      }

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

      // Update user's phone number if provided
      if (invite.phone) {
        await tx.user.update({
          where: { id: targetUser!.id },
          data: { phone: invite.phone },
        });
      }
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
      redirectUrl: `/${invite.gymId}/staff/attendance`, // Redirect to staff attendance page
    };
  });

  return result;
}

