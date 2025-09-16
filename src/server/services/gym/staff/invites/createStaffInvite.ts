import { prisma } from "@/db";
import { generateUniqueTemporaryClerkId } from "@/lib/clerk-id-utils";
import { getEmailNotificationService } from "@/server/services/email/emailNotificationService";
import { GymRole } from "@/types/types";

interface createStaffInviteData {
  gymId: string;
  name: string;
  email: string;
  phone: string;
  role: GymRole;
  startDate: Date;
  salary: number;
  invitedByAdminProfileId: string;
}

interface ServiceContext {
  prisma: typeof prisma;
  user: {
    id: string;
  };
}

export async function createStaffInvite(
  ctx: ServiceContext,
  data: createStaffInviteData
) {
  const {
    gymId,
    name,
    email,
    phone,
    role,
    startDate,
    salary,
    invitedByAdminProfileId,
  } = data;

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
  const existingInvite = await ctx.prisma.staffInvite.findUnique({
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

  let staffInvite;

  try {
    // Create staff invite with temporary user in a transaction
    staffInvite = await ctx.prisma.$transaction(async (tx) => {
      try {
        // Get existing Clerk IDs to ensure uniqueness
        const existingUsers = await tx.user.findMany({
          select: { clerkId: true }
        });
        const existingClerkIds = new Set(existingUsers.map(u => u.clerkId));

        // Generate unique temporary Clerk ID
        const tempClerkId = generateUniqueTemporaryClerkId(existingClerkIds);

        // 1. Create User record with temporary Clerk ID
        const user = await tx.user.create({
          data: {
            clerkId: tempClerkId,
            name,
            email,
            phone,
          }
        }).catch((error) => {
          console.error("Failed to create User record:", error);
          throw new Error("Failed to create user record. Please try again.");
        });

        // 2. Create StaffProfile
        const staffProfile = await tx.staffProfile.create({
          data: {
            userId: user.id,
          }
        }).catch((error) => {
          console.error("Failed to create StaffProfile record:", error);
          throw new Error("Failed to create staff profile. Please try again.");
        });

        // 3. Create UserRole for gym access
        await tx.userRole.create({
          data: {
            userId: user.id,
            gymId,
            role,
          }
        }).catch((error) => {
          console.error("Failed to create UserRole record:", error);
          throw new Error("Failed to assign gym role. Please try again.");
        });

        // 4. Create StaffInvite record with references to pre-created records
        const invite = await tx.staffInvite.create({
          data: {
            gymId,
            name,
            email,
            phone,
            role,
            startDate,
            salary,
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
        }).catch((error) => {
          console.error("Failed to create StaffInvite record:", error);
          throw new Error("Failed to create staff invite. Please try again.");
        });

        return invite;
      } catch (error) {
        console.error("Transaction failed, rolling back:", error);
        throw error; // Re-throw to trigger transaction rollback
      }
    });
  } catch (error) {
    console.error("Staff invite creation transaction failed:", error);
    // If it's already a user-friendly error, re-throw it
    if (error instanceof Error && error.message.includes("Failed to")) {
      throw error;
    }
    // Otherwise, provide a generic error message
    throw new Error("Failed to create staff invite. Please check your data and try again.");
  }

  // Send invitation email (outside transaction to prevent rollback on email failure)
  try {
    const emailService = getEmailNotificationService();
    const acceptUrl = `${process.env.NEXTAUTH_URL}/invitations/accept/${staffInvite.id}`;
    const emailSent = await emailService.sendStaffInvitation({
      inviteId: staffInvite.id,
      acceptUrl,
    });

    if (emailSent) {
      console.log('Staff invitation email sent successfully');
    } else {
      console.warn('Failed to send staff invitation email, but invite was created successfully');
    }
  } catch (error) {
    console.error('Failed to send staff invitation email:', error);
    // Don't fail the invitation creation if email fails
    // The invite is still valid and can be resent later
  }

  return staffInvite;
}
