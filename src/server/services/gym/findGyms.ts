import { z } from "zod";
import { paginationInput } from "@/server/api/routers/gym/gymSchema";
import { parseAmenitiesJson } from "../../utils/amenities-parser";

export async function findGyms(
  ctx: { prisma: any },
  input: z.infer<typeof paginationInput>
) {
  const { prisma } = ctx;
  const { page, limit, search, status, sortBy, sortOrder } = input;
  const skip = (page - 1) * limit;

  const where: any = { deletedAt: null };
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { address: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.gym.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        // amenities: true, // Using amenitiesJson instead
        images: { orderBy: { order: "asc" } },
        // workingHours is now a JSON column, no need for include
        _count: { select: { userRoles: true, classes: true } },
      },
    }),
    prisma.gym.count({ where }),
  ]);

  // Parse amenitiesJson into amenities array for each gym and remove amenitiesJson from response
  const gymsWithParsedAmenities = data.map((gym: any) => {
    const { amenitiesJson, ...gymWithoutAmenitiesJson } = gym;
    const amenities = parseAmenitiesJson(amenitiesJson as string | string[] | null);
    return {
      ...gymWithoutAmenitiesJson,
      amenities,
    };
  });

  return { data: gymsWithParsedAmenities, total };
}
