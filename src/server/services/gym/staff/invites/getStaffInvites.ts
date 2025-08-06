import { prisma } from "@/db";

interface ServiceContext {
  prisma: typeof prisma;
  user: {
    id: string;
  };
}

export async function getStaffInvites(
  ctx: ServiceContext,
  gymId: string
) {
  // Get the admin profile for the current user
  const adminProfile = await ctx.prisma.adminProfile.findFirst({
    where: {
      userId: ctx.user.id,
    },
  });

  if (!adminProfile) {
    throw new Error("Admin profile not found");
  }

  // Check if admin has permission to view invites for this gym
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
    throw new Error("You don't have permission to view invites for this gym");
  }

  // Get all staff invites for the gym
  const staffInvites = await ctx.prisma.staffInvite.findMany({
    where: {
      gymId,
    },
    include: {
      gym: {
        select: {
          id: true,
          name: true,
        },
      },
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
    orderBy: {
      createdAt: 'desc',
    },
  });

  return staffInvites;
}
