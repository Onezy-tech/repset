import { prisma } from "@/db";
import { Gym } from "@/types/types";
import {  Prisma  } from "@/lib/prisma/generated/client";
import { parseAmenitiesJson } from "../../../utils/amenities-parser";

export interface GetAllGymsOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export async function getAllGyms(options: GetAllGymsOptions = {}) {
  const {
    page = 1,
    limit = 10,
    search = "",
    status,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = options;

  const skip = (page - 1) * limit;

  // Build where clause
  const where: Prisma.GymWhereInput = {
    deletedAt: null, // Only non-deleted gyms
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { address: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        {
          creator: {
            user: { name: { contains: search, mode: "insensitive" } },
          },
        },
        {
          creator: {
            user: { email: { contains: search, mode: "insensitive" } },
          },
        },
      ],
    }),
    ...(status && { status: status as any }),
  };

  // Build orderBy clause
  const orderBy: Prisma.GymOrderByWithRelationInput = {};
  if (sortBy === "name") {
    orderBy.name = sortOrder;
  } else if (sortBy === "createdAt") {
    orderBy.createdAt = sortOrder;
  } else if (sortBy === "updatedAt") {
    orderBy.updatedAt = sortOrder;
  } else if (sortBy === "status") {
    orderBy.status = sortOrder;
  }

  try {
    // Get gyms with related data
    const [gyms, totalCount] = await Promise.all([
      prisma.gym.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          creator: {
            include: {
              user: {
                select: {
                  name: true,
                  email: true,
                },
              },
            },
          },
          admins: {
            include: {
              user: {
                select: {
                  name: true,
                  email: true,
                },
              },
            },
          },
          _count: {
            select: {
              userRoles: true,
              GymPlan: true,
            },
          },
        },
      }),
      prisma.gym.count({ where }),
    ]);

    // Get additional stats for each gym
    const gymsWithStats: Gym[] = await Promise.all(
      gyms.map(async (gym) => {
        // Get revenue data (mock calculation - replace with actual payment logic)
        const totalRevenue = await prisma.payment.aggregate({
          where: {
            gymId: gym.id,
            status: "CAPTURED",
          },
          _sum: {
            amount: true,
          },
        });

        // Get active members count
        const activeMembers = await prisma.userRole.count({
          where: {
            gymId: gym.id,
            role: "MEMBER",
          },
        });

        // Get staff count
        const staffCount = await prisma.userRole.count({
          where: {
            gymId: gym.id,
            role: { in: ["ADMIN", "STAFF"] },
          },
        });

        // Parse amenitiesJson into amenities array and remove amenitiesJson from response
        const { amenitiesJson, ...gymWithoutAmenitiesJson } = gym;
        const amenities = parseAmenitiesJson(amenitiesJson as string | string[] | null);

        return {
          ...gymWithoutAmenitiesJson,
          phone: gym.phone ?? undefined,
          totalRevenue: totalRevenue._sum.amount || 0,
          activeMembers,
          staffCount,
          amenities,
        } as Gym;
      })
    );

    return {
      gyms: gymsWithStats,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasNext: page < Math.ceil(totalCount / limit),
        hasPrev: page > 1,
      },
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching gyms:", error);
    throw new Error("Failed to fetch gyms");
  }
}
