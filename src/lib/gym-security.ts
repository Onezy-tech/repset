/**
 * Gym Security Utilities
 * Handles gym approval status checks and access control
 */

import { prisma } from "@/db";
import { GymStatus } from "@/types/types";
import { TRPCError } from "@trpc/server";

export interface GymAccessResult {
  gym: {
    id: string;
    name: string;
    status: GymStatus;
    slug: string;
  };
  hasAccess: boolean;
  reason?: string;
}

/**
 * Check if a gym is approved and accessible
 */
export async function checkGymAccess(gymId: string): Promise<GymAccessResult> {
  const gym = await prisma.gym.findUnique({
    where: { id: gymId },
    select: {
      id: true,
      name: true,
      status: true,
      slug: true,
      deletedAt: true,
    },
  });

  if (!gym) {
    return {
      gym: {
        id: gymId,
        name: "Unknown",
        status: GymStatus.PENDING_APPROVAL,
        slug: "",
      },
      hasAccess: false,
      reason: "Gym not found",
    };
  }

  if (gym.deletedAt) {
    return {
      gym: {
        id: gym.id,
        name: gym.name,
        status: gym.status as GymStatus,
        slug: gym.slug,
      },
      hasAccess: false,
      reason: "Gym has been deleted",
    };
  }

  const hasAccess = gym.status === GymStatus.ACTIVE || gym.status === GymStatus.ON_TRIAL;
  const reason = !hasAccess ? getAccessDeniedReason(gym.status as GymStatus) : undefined;

  return {
    gym: {
      id: gym.id,
      name: gym.name,
      status: gym.status as GymStatus,
      slug: gym.slug,
    },
    hasAccess,
    reason,
  };
}

/**
 * Get user-friendly reason for access denial based on gym status
 */
function getAccessDeniedReason(status: GymStatus): string {
  switch (status) {
    case GymStatus.PENDING_APPROVAL:
      return "This gym is pending approval and not yet accessible";
    case GymStatus.ON_TRIAL:
      return "This gym is on trial and has full access";
    case GymStatus.SUSPENDED:
      return "This gym has been temporarily suspended";
    case GymStatus.CLOSED:
      return "This gym is permanently closed";
    default:
      return "This gym is not currently accessible";
  }
}

/**
 * Middleware function to check gym access and throw appropriate errors
 */
export async function requireApprovedGym(
  gymId: string
): Promise<GymAccessResult["gym"]> {
  const result = await checkGymAccess(gymId);

  if (!result.hasAccess) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: result.reason || "Access denied to this gym",
    });
  }

  return result.gym;
}

/**
 * Check if user has permission to access a gym based on their role
 */
export async function checkUserGymPermission(
  userId: string,
  gymId: string
): Promise<{
  hasPermission: boolean;
  role?: string;
  reason?: string;
}> {
  const userRole = await prisma.userRole.findUnique({
    where: {
      userId_gymId: {
        userId,
        gymId,
      },
    },
    select: {
      role: true,
    },
  });

  if (!userRole) {
    return {
      hasPermission: false,
      reason: "User is not a member of this gym",
    };
  }

  return {
    hasPermission: true,
    role: userRole.role,
  };
}
