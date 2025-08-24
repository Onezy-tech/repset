import { prisma } from "@/db";
import { InviteStatus, GymRole } from "@/types/types";

interface AcceptStaffInviteData {
  inviteId: string;
  clerkUserId: string;
}

export async function acceptStaffInvite(data: AcceptStaffInviteData) {
  const { inviteId, clerkUserId } = data;

  // Find the invitation
  const invite = await prisma.staffInvite.findUnique({
    where: { id: inviteId },
    include: { gym: true },
  });

  if (!invite) {
    throw new Error("Invitation not found or has expired");
  }

  if (invite.inviteStatus !== InviteStatus.PENDING) {
    throw new Error("This invitation has already been processed");
  }

  // Get the user from database
  const user = await prisma.user.findUnique({
    where: { clerkId: clerkUserId },
  });

  if (!user) {
    throw new Error("User profile not found");
  }

  // Verify invitation email matches user email
  if (user.email !== invite.email) {
    throw new Error("This invitation was sent to a different email address");
  }

  // Process invitation acceptance in transaction
  const result = await prisma.$transaction(async (tx) => {
    // Update invitation status
    await tx.staffInvite.update({
      where: { id: inviteId },
      data: { inviteStatus: InviteStatus.ACCEPTED },
    });

    // Create user role
    await tx.userRole.upsert({
      where: {
        userId_gymId: {
          userId: user.id,
          gymId: invite.gymId,
        },
      },
      create: {
        userId: user.id,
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
        where: { id: user.id },
        data: { phone: invite.phone },
      });
    }

    // Create appropriate profile based on role
    if (invite.role === GymRole.STAFF) {
      await tx.staffProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id },
        update: {},
      });
    } else if (invite.role === GymRole.ADMIN) {
      await tx.adminProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id },
        update: {},
      });
    }

    return {
      gymName: invite.gym.name,
      role: invite.role,
      redirectUrl: invite.role === GymRole.ADMIN
        ? `/${invite.gymId}/admin/dashboard`
        : `/${invite.gymId}/staff/dashboard`,
    };
  });

  return result;
}
