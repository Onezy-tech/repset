import { TRPCError } from "@trpc/server";
import { parseAmenitiesJson } from "../../utils/amenities-parser";

export async function findMyGyms(ctx: { prisma: any; user: { id: string } }) {
  const { prisma, user } = ctx;
  if (!user?.id) throw new TRPCError({ code: "UNAUTHORIZED" });

  const adminProfile = await prisma.adminProfile.findUnique({
    where: { userId: user.id },
  });
  if (!adminProfile) return [];

  const gyms = await prisma.gym.findMany({
    where: {
      OR: [
        { creatorId: adminProfile.id },
        { admins: { some: { id: adminProfile.id } } },
      ],
      deletedAt: null,
    },
    include: {
      images: { orderBy: { order: "asc" } },
      // workingHours is now a JSON column, no need for include
      GymPlan: true,
      _count: { select: { userRoles: true, classes: true } },
      userRoles: {
        where: { role: { in: ["MEMBER"] } },
        include: { user: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Parse amenitiesJson into amenities array for each gym and remove amenitiesJson from response
  return gyms.map((gym: any) => {
    const { amenitiesJson, ...gymWithoutAmenitiesJson } = gym;
    const amenities = parseAmenitiesJson(amenitiesJson as string | string[] | null);
    return {
      ...gymWithoutAmenitiesJson,
      amenities,
    };
  });
}
