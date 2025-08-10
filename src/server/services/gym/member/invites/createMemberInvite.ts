import { prisma } from "@/db";
import { GymRole } from "@/types/types";
import { getEmailNotificationService } from "@/server/services/email/emailNotificationService";

interface CreateMemberInviteData {
  gymId: string;
  name: string;
  email: string;
  phone: string;
  role: GymRole;
  planId: string;
  invitedByAdminProfileId: string;
}

interface ServiceContext {
  prisma: typeof prisma;
  user: {
    id: string;
  };
}

export async function createMemberInvite(
  ctx: ServiceContext,
  data: CreateMemberInviteData
) {
  const { gymId, name, email, phone, role, planId, invitedByAdminProfileId } =
    data;

  console.log("Creating member invite with data:", {
    gymId,
    email,
    invitedByAdminProfileId,
  });

  // Get the admin profile for the current user (who is making the request)
  const adminProfile = await ctx.prisma.adminProfile.findFirst({
    where: {
      userId: ctx.user.id,
    },
  });

  if (!adminProfile) {
    throw new Error("Admin profile not found");
  }

  // Check if admin has permission to invite to this gym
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
    throw new Error("You don't have permission to invite members to this gym");
  }

  // Check if user already has access to the gym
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

  // Check if there's already a pending invite for this email and gym
  const existingInvite = await ctx.prisma.memberInvite.findUnique({
    where: {
      gymId_email: {
        gymId,
        email,
      },
    },
  });

  if (existingInvite) {
    throw new Error("An invite for this email already exists for this gym");
  }

  // Create the member invite
  const memberInvite = await ctx.prisma.memberInvite.create({
    data: {
      gymId,
      name,
      email,
      phone,
      role,
      planId,
      invitedByAdminProfileId: adminProfile.id,
    },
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

  // Send invitation email
  try {
    const emailService = getEmailNotificationService();
    const acceptUrl = `${process.env.NEXTAUTH_URL}/invitations/accept/${memberInvite.id}`;
    await emailService.sendMemberInvitation({
      inviteId: memberInvite.id,
      acceptUrl,
    });
    console.log('Invitation email sent successfully');
  } catch (error) {
    console.error('Failed to send invitation email:', error);
    // Don't fail the invitation creation if email fails
  }

  return memberInvite;
}
