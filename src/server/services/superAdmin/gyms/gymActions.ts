// src/server/services/superAdmin/gyms/gymActions.ts

import { prisma } from "@/db";
import { GymStatus } from "@prisma/client";
import { parseAmenitiesJson } from "../../../utils/amenities-parser";

export interface UpdateGymStatusData {
  gymId: string;
  status: GymStatus;
  reason?: string;
  adminId: string;
}

export interface DeleteGymData {
  gymId: string;
  adminId: string;
  reason?: string;
}

/**
 * Update gym status (approve, suspend, close)
 */
export async function updateGymStatus(data: UpdateGymStatusData) {
  const { gymId, status, reason, adminId } = data;

  try {
    // Verify gym exists
    const gym = await prisma.gym.findUnique({
      where: { id: gymId },
      include: {
        creator: {
          include: {
            user: true,
          },
        },
      },
    });

    if (!gym) {
      throw new Error("Gym not found");
    }

    // Update gym status
    const updatedGym = await prisma.gym.update({
      where: { id: gymId },
      data: {
        status,
        updatedAt: new Date(),
      },
      include: {
        creator: {
          include: {
            user: true,
          },
        },
      },
    });

    // Log the action (you might want to create an audit log table)
    console.log(
      `Gym ${
        gym.name
      } status changed to ${status} by admin ${adminId}. Reason: ${
        reason || "No reason provided"
      }`
    );

    return {
      success: true,
      gym: updatedGym,
      message: `Gym status updated to ${status}`,
    };
  } catch (error) {
    console.error("Error updating gym status:", error);
    throw new Error("Failed to update gym status");
  }
}

/**
 * Soft delete a gym
 */
export async function deleteGym(data: DeleteGymData) {
  const { gymId, adminId, reason } = data;

  try {
    // Verify gym exists
    const gym = await prisma.gym.findUnique({
      where: { id: gymId },
      include: {
        creator: {
          include: {
            user: true,
          },
        },
      },
    });

    if (!gym) {
      throw new Error("Gym not found");
    }

    if (gym.deletedAt) {
      throw new Error("Gym is already deleted");
    }

    // Soft delete the gym
    const deletedGym = await prisma.gym.update({
      where: { id: gymId },
      data: {
        deletedAt: new Date(),
        deletedByAdminId: adminId,
        status: "CLOSED",
      },
    });

    // Log the action
    console.log(
      `Gym ${gym.name} deleted by admin ${adminId}. Reason: ${
        reason || "No reason provided"
      }`
    );

    return {
      success: true,
      gym: deletedGym,
      message: "Gym deleted successfully",
    };
  } catch (error) {
    console.error("Error deleting gym:", error);
    throw new Error("Failed to delete gym");
  }
}

/**
 * Get gym details with comprehensive stats
 */
export async function getGymDetails(gymId: string) {
  try {
    const gym = await prisma.gym.findUnique({
      where: { id: gymId },
      include: {
        creator: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                createdAt: true,
              },
            },
          },
        },
        admins: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
              },
            },
          },
        },
        userRoles: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
              },
            },
          },
        },
        classes: {
          where: {
            startTime: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
            },
          },
        },
        GymPlan: true,
        // amenities: true, // Using amenitiesJson instead

        // workingHours is now a JSON column, no need for include
        _count: {
          select: {
            userRoles: true,
            classes: true,
            GymPlan: true,
          },
        },
      },
    });

    if (!gym) {
      throw new Error("Gym not found");
    }

    // Get additional stats
    const [totalRevenue, recentPayments, memberStats, classStats] =
      await Promise.all([
        // Total revenue
        prisma.payment.aggregate({
          where: {
            gymId,
            status: "CAPTURED",
          },
          _sum: {
            amount: true,
          },
        }),
        // Recent payments
        prisma.payment.findMany({
          where: {
            gymId,
            status: "CAPTURED",
          },
          take: 10,
          orderBy: {
            createdAt: "desc",
          },
          include: {
            user: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        }),
        // Member statistics
        prisma.userRole.groupBy({
          by: ["role"],
          where: {
            gymId,
          },
          _count: {
            role: true,
          },
        }),
        // Class statistics
        prisma.class.aggregate({
          where: {
            gymId,
            startTime: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            },
          },
          _count: true,
        }),
      ]);

    // Parse amenitiesJson into amenities array and remove amenitiesJson from response
    const { amenitiesJson, ...gymWithoutAmenitiesJson } = gym;
    const amenities = parseAmenitiesJson(amenitiesJson as string | string[] | null);

    return {
      gym: {
        ...gymWithoutAmenitiesJson,
        amenities,
      },
      stats: {
        totalRevenue: totalRevenue._sum.amount || 0,
        memberStats,
        totalClasses: classStats._count,
        recentPayments,
      },
    };
  } catch (error) {
    console.error("Error fetching gym details:", error);
    throw new Error("Failed to fetch gym details");
  }
}
