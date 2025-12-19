/**
 * Database types that exactly match Prisma schema
 * These types ensure compatibility between custom types and Prisma-generated types
 */

// Import Prisma-generated enums to ensure compatibility
import type {  GymRole as PrismaGymRole, Role as PrismaRole  } from "@/lib/prisma/generated/client";

/**
 * Platform roles that match Prisma schema exactly
 * This ensures compatibility between custom types and Prisma types
 */
export enum PlatformRole {
    SUPERADMIN = "SUPERADMIN",
    ADMIN = "ADMIN",
    USER = "USER",
}

/**
 * Gym roles that match Prisma schema exactly
 * This ensures compatibility between custom types and Prisma types
 */
export enum GymRole {
    ADMIN = "ADMIN",
    STAFF = "STAFF",
    MEMBER = "MEMBER",
}

/**
 * Type assertion helpers to convert between Prisma and custom types
 */
export function toPlatformRole(prismaRole: PrismaRole): PlatformRole {
    return prismaRole as unknown as PlatformRole;
}

export function toGymRole(prismaGymRole: PrismaGymRole): GymRole {
    return prismaGymRole as unknown as GymRole;
}

export function toPrismaRole(platformRole: PlatformRole): PrismaRole {
    return platformRole as unknown as PrismaRole;
}

export function toPrismaGymRole(gymRole: GymRole): PrismaGymRole {
    return gymRole as unknown as PrismaGymRole;
}

/**
 * Type guards for role validation
 */
export function isPlatformRole(role: string): role is PlatformRole {
    return Object.values(PlatformRole).includes(role as PlatformRole);
}

export function isGymRole(role: string): role is GymRole {
    return Object.values(GymRole).includes(role as GymRole);
}

/**
 * Role hierarchy definitions
 */
export const PLATFORM_ROLE_HIERARCHY: Record<PlatformRole, PlatformRole[]> = {
    [PlatformRole.SUPERADMIN]: [PlatformRole.SUPERADMIN, PlatformRole.ADMIN, PlatformRole.USER],
    [PlatformRole.ADMIN]: [PlatformRole.ADMIN, PlatformRole.USER],
    [PlatformRole.USER]: [PlatformRole.USER],
};

export const GYM_ROLE_HIERARCHY: Record<GymRole, GymRole[]> = {
    [GymRole.ADMIN]: [GymRole.ADMIN, GymRole.STAFF, GymRole.MEMBER],
    [GymRole.STAFF]: [GymRole.STAFF, GymRole.MEMBER],
    [GymRole.MEMBER]: [GymRole.MEMBER],
};

/**
 * Helper functions for role hierarchy checking
 */
export function checkPlatformRoleHierarchy(userRole: PlatformRole, requiredRole: PlatformRole): boolean {
    const hierarchy = PLATFORM_ROLE_HIERARCHY[userRole];
    return hierarchy?.includes(requiredRole) ?? false;
}

export function checkGymRoleHierarchy(userRole: GymRole, requiredRole: GymRole): boolean {
    const hierarchy = GYM_ROLE_HIERARCHY[userRole];
    return hierarchy?.includes(requiredRole) ?? false;
}
