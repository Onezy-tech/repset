import { TRPCError } from "@trpc/server";
import { parseAmenitiesJson } from "../../utils/amenities-parser";

export async function findGymById(ctx: { prisma: any }, id: string) {
  // Use a timeout wrapper for the database query
  const queryPromise = ctx.prisma.gym.findUnique({
    where: { id, deletedAt: null },
    include: {
      creator: {
        select: {
          id: true,
          user: { select: { id: true, name: true, email: true } }
        },
      },
      admins: {
        select: {
          id: true,
          user: { select: { id: true, name: true, email: true } }
        },
      },
      // amenities: true, // Using amenitiesJson instead
      images: {
        select: { id: true, url: true, order: true, imageType: true, caption: true },
        orderBy: { order: "asc" }
      },
      // workingHours is now a JSON column, no need for include
      GymPlan: {
        select: { id: true, name: true, price: true, benefits: true },
        orderBy: { price: "asc" }
      },
      classes: {
        where: { startTime: { gte: new Date() } },
        take: 5,
        select: { id: true, title: true, startTime: true, endTime: true },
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
        },
      },
      // Limit userRoles to avoid large datasets
      userRoles: {
        take: 100, // Limit to first 100 members
        select: {
          id: true,
          role: true,
          user: { select: { id: true, name: true } }
        },
      },
    },
  });

  // Add a timeout to the database query
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Database query timeout')), 8000); // 8 second timeout
  });

  const gym = await Promise.race([queryPromise, timeoutPromise]);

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
