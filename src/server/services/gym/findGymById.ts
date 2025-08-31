import { TRPCError } from "@trpc/server";
import { parseAmenitiesJson } from "../../utils/amenities-parser";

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
      // amenities: true, // Using amenitiesJson instead
      images: { orderBy: { order: "asc" } },
      // workingHours is now a JSON column, no need for include
      GymPlan: { orderBy: { price: "asc" } },
      classes: {
        where: { startTime: { gte: new Date() } },
        take: 5,
        orderBy: { startTime: "asc" },
      },
      _count: {
        select: {
          userRoles: {
            where: {
              role: "MEMBER",
            },
          },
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

  // Parse amenitiesJson into amenities array and remove amenitiesJson from response
  const { amenitiesJson, ...gymWithoutAmenitiesJson } = gym;
  const amenities = parseAmenitiesJson(
    amenitiesJson as string | string[] | null
  );

  return {
    ...gymWithoutAmenitiesJson,
    amenities,
  };
}
