import { z } from "zod";
import { paginationInput } from "@/server/api/routers/gym/gymSchema";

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
        amenities: true,
        images: { orderBy: { order: "asc" } },
        workingHours: { orderBy: { day: "asc" } }, // Include working hours
        _count: { select: { userRoles: true, classes: true } },
      },
    }),
    prisma.gym.count({ where }),
  ]);

  return { data, total };
}
