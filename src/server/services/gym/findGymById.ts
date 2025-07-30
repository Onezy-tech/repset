import { TRPCError } from "@trpc/server";

export async function findGymById(ctx: { prisma: any }, id: string) {
  const gym = await ctx.prisma.gym.findUnique({
    where: { id, deletedAt: null },
    include: {
      creator: {
        include: { user: true },
      },
      admins: {
        include: { user: true },
      },
      amenities: true,
      images: { orderBy: { order: "asc" } },
      workingHours: { orderBy: { day: "asc" } },
      GymPlan: { orderBy: { price: "asc" } },
      classes: {
        where: { startTime: { gte: new Date() } },
        take: 5,
        orderBy: { startTime: "asc" },
      },
      _count: {
        select: {
          userRoles: true,
          classes: true,
          routines: true,
        },
      },
      userRoles: {
        include: { user: true },
      },
    },
  });

  if (!gym) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Gym not found" });
  }

  return gym;
}
