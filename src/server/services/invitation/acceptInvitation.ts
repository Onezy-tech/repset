import { acceptMemberInvite } from "../gym/member/invites/acceptMemberInvite";
import { acceptStaffInvite } from "../gym/staff/invites/acceptStaffInvite";
import { prisma } from "@/db";
import { InviteStatus } from "@/types/types";

interface AcceptInvitationData {
  inviteId: string;
  clerkUserId: string;
}

export async function acceptInvitation(data: AcceptInvitationData) {
  const { inviteId, clerkUserId } = data;

  // First, determine the type of invitation
  const memberInvite = await prisma.memberInvite.findUnique({
    where: { id: inviteId },
    select: { id: true, inviteStatus: true },
  });

  if (memberInvite) {
    if (memberInvite.inviteStatus !== InviteStatus.PENDING) {
      throw new Error("This invitation has already been processed");
    }
    const result = await acceptMemberInvite({ inviteId, clerkUserId });
    // Return with enhanced properties for member invites
    return {
      gymName: result.gymName,
      role: result.role,
      redirectUrl: result.redirectUrl,
      isPrePopulated: result.isPrePopulated,
      hasActiveSubscription: result.hasActiveSubscription,
    };
  }

  const staffInvite = await prisma.staffInvite.findUnique({
    where: { id: inviteId },
    select: { id: true, inviteStatus: true },
  });

  if (staffInvite) {
    if (staffInvite.inviteStatus !== InviteStatus.PENDING) {
      throw new Error("This invitation has already been processed");
    }
    const result = await acceptStaffInvite({ inviteId, clerkUserId });
    // Return with default values for staff invites (not pre-populated)
    return {
      gymName: result.gymName,
      role: result.role,
      redirectUrl: result.redirectUrl,
      isPrePopulated: false,
      hasActiveSubscription: false,
    };
  }

  throw new Error("Invitation not found or has expired");
}
