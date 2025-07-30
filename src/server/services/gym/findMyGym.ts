import { TRPCError } from "@trpc/server";

export async function findMyGyms(ctx: { prisma: any; user: { id: string } }) {
  const { prisma, user } = ctx;
  if (!user?.id) throw new TRPCError({ code: "UNAUTHORIZED" });

  const adminProfile = await prisma.adminProfile.findUnique({
    where: { userId: user.id },
  });
  if (!adminProfile) return [];

  return prisma.gym.findMany({
    where: {
      OR: [
        { creatorId: adminProfile.id },
        { admins: { some: { id: adminProfile.id } } },
      ],
      deletedAt: null,
    },
    include: {
      amenities: true,
      images: { orderBy: { order: "asc" } },
      workingHours: { orderBy: { day: "asc" } }, // Include working hours
      GymPlan: true,
      _count: { select: { userRoles: true, classes: true } },
      userRoles: {
        where: { role: { in: ["MEMBER"] } },
        include: { user: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}
