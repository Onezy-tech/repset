import { prisma } from "@/db";
import {
  isTempClerkId,
  validateClerkIdFormat,
  validateClerkIdUpdate,
} from "@/lib/clerk-id-utils";
import { ValidationError } from "@/lib/errors/error-types";
import { GymRole, InviteStatus } from "@/types/types";

interface AcceptMemberInviteData {
  inviteId: string;
  clerkUserId: string; // Real Clerk ID from authentication
}

export async function acceptMemberInvite(data: AcceptMemberInviteData) {
  const { inviteId, clerkUserId } = data;

  // Validate the real Clerk ID format
  if (!validateClerkIdFormat(clerkUserId)) {
    throw new Error("Invalid Clerk ID format");
  }

  if (isTempClerkId(clerkUserId)) {
    throw new Error("Cannot accept invite with temporary Clerk ID");
  }

  // Find the invitation with all related pre-created records
  const invite = await prisma.memberInvite.findUnique({
    where: { id: inviteId },
    include: {
      gym: true,
      createdUser: true,
      createdMemberProfile: true,
      createdSubscription: true,
      createdPayment: true,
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
            userMessage: "This invitation is linked to a different account. Please sign out and sign in with the correct account, or contact the gym administrator.",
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
          userMessage: `This invitation was sent to ${invite.email}. You are currently signed in as ${targetUser.email}. Please sign out and sign in with the correct account to accept this invitation.`,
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
          id: { not: targetUser.id }, // Exclude the current user
        },
        select: { clerkId: true },
      });

      const existingClerkIds = new Set(existingUsers.map((u) => u.clerkId));

      // Validate the Clerk ID update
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
              userMessage: `You are signed in with the wrong account. This invitation was sent to ${invite.email}. Please sign out and sign in with the correct account to accept this invitation.`,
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
    // If user already has real Clerk ID, no validation needed (already done above)
  } else {
    // For traditional invites, validate that the real Clerk ID is not already in use
    const existingUserWithClerkId = await prisma.user.findUnique({
      where: { clerkId: clerkUserId },
    });

    if (
      existingUserWithClerkId &&
      existingUserWithClerkId.id !== targetUser.id
    ) {
      throw new ValidationError(
        "This Clerk ID is already associated with another user account",
        {
          userMessage: `You are signed in with the wrong account. This invitation was sent to ${invite.email}. Please sign out and sign in with the correct account to accept this invitation.`,
        }
      );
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

      // Update user's phone number if provided in invitation
      if (invite.phone) {
        await tx.user.update({
          where: { id: targetUser!.id },
          data: { phone: invite.phone },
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

      // Ensure GymSubscription is active and accessible
      if (invite.createdSubscription) {
        const updatedSubscription = await tx.gymSubscription.update({
          where: { id: invite.createdSubscription.id },
          data: { status: "ACTIVE" },
        });

        // Verify subscription is properly linked and active
        if (updatedSubscription.status !== "ACTIVE") {
          throw new Error("Failed to activate gym subscription");
        }
      }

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

      // Create member profile
      await tx.memberProfile.upsert({
        where: { userId: targetUser!.id },
        create: { userId: targetUser!.id },
        update: {},
      });

      // Create subscription if plan specified
      if (invite.planId) {
        const memberProfile = await tx.memberProfile.findUnique({
          where: { userId: targetUser!.id },
          select: { id: true },
        });

        if (memberProfile) {
          // Get plan details for subscription creation
          const plan = await tx.gymPlan.findUnique({
            where: { id: invite.planId },
            select: { price: true, durationDays: true }
          });

          if (plan) {
            // Calculate subscription end date
            const startDate = new Date();
            const currentPeriodEnd = new Date(startDate);
            currentPeriodEnd.setDate(currentPeriodEnd.getDate() + plan.durationDays);

            // Create subscription directly within the transaction
            await tx.gymSubscription.create({
              data: {
                planId: invite.planId,
                memberProfileId: memberProfile.id,
                startDate,
                currentPeriodEnd,
                status: "ACTIVE", // Member gets immediate access, outstanding tracked separately
                autoRenewal: false,
                gracePeriodDays: 0,
                // totalPaid and outstandingAmount are calculated dynamically
                lastStatusChange: new Date(),
                statusChangedBy: targetUser!.id
              },
            });
          }
        }
      }
    }

    // Update invite status to ACCEPTED
    const updatedInvite = await tx.memberInvite.update({
      where: { id: inviteId },
      data: { inviteStatus: InviteStatus.ACCEPTED },
    });

    // Verify invite status was updated successfully
    if (updatedInvite.inviteStatus !== InviteStatus.ACCEPTED) {
      throw new Error("Failed to update invite status to ACCEPTED");
    }

    // Determine appropriate redirect URL based on role and invite type
    let redirectUrl: string;

    switch (invite.role) {
      case GymRole.ADMIN:
        redirectUrl = `/${invite.gymId}/admin/dashboard`;
        break;
      case GymRole.STAFF:
        redirectUrl = `/${invite.gymId}/staff/dashboard`;
        break;
      case GymRole.MEMBER:
      default:
        redirectUrl = `/${invite.gymId}/member/me/dashboard`;
        break;
    }

    return {
      gymName: invite.gym.name,
      role: invite.role,
      redirectUrl,
      isPrePopulated: isPrePopulatedInvite,
      hasActiveSubscription:
        isPrePopulatedInvite && !!invite.createdSubscription,
    };
  });

  return result;
}
