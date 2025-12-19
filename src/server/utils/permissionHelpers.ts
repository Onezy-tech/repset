import { ValidationResult } from "@/server/types/permission";
import { GymRole, PlatformRole } from "@/types/types";
import { getCachedPermissionService } from "../services/permission/cachedPermissionService";

/**
 * Utility functions for common permission patterns and role hierarchy operations
 * Provides developer-friendly helpers for implementing secure access control
 */

/**
 * Role hierarchy definitions for permission inheritance
 */
export const PLATFORM_ROLE_HIERARCHY: Record<PlatformRole, PlatformRole[]> = {
    [PlatformRole.SUPERADMIN]: [PlatformRole.SUPERADMIN, PlatformRole.ADMIN, PlatformRole.USER],
    [PlatformRole.ADMIN]: [PlatformRole.ADMIN, PlatformRole.USER],
    [PlatformRole.USER]: [PlatformRole.USER]
};

export const GYM_ROLE_HIERARCHY: Record<GymRole, GymRole[]> = {
    [GymRole.ADMIN]: [GymRole.ADMIN, GymRole.STAFF, GymRole.MEMBER],
    [GymRole.STAFF]: [GymRole.STAFF, GymRole.MEMBER],
    [GymRole.MEMBER]: [GymRole.MEMBER]
};

/**
 * Common permission patterns for different resource types
 */
export const PERMISSION_PATTERNS = {
    // Platform-level permissions
    PLATFORM: {
        MANAGE_USERS: 'platform.users.manage',
        MANAGE_GYMS: 'platform.gyms.manage',
        VIEW_ANALYTICS: 'platform.analytics.view',
        SYSTEM_CONFIG: 'platform.system.configure'
    },

    // Gym-level permissions
    GYM: {
        MANAGE_MEMBERS: 'gym.members.manage',
        MANAGE_STAFF: 'gym.staff.manage',
        VIEW_REPORTS: 'gym.reports.view',
        MANAGE_CLASSES: 'gym.classes.manage',
        MANAGE_EQUIPMENT: 'gym.equipment.manage'
    },

    // Resource-level permissions
    WORKOUT: {
        CREATE: 'workout.create',
        READ: 'workout.read',
        UPDATE: 'workout.update',
        DELETE: 'workout.delete',
        SHARE: 'workout.share'
    },

    MEMBER: {
        VIEW_PROFILE: 'member.profile.view',
        EDIT_PROFILE: 'member.profile.edit',
        VIEW_PROGRESS: 'member.progress.view',
        MANAGE_SUBSCRIPTION: 'member.subscription.manage'
    }
} as const;

/**
 * Permission helper class providing utility methods for common permission operations
 */
export class PermissionHelpers {
    private permissionService = getCachedPermissionService();

    constructor() {
        // Use cached permission service by default
    }

    /**
     * Checks if a role has sufficient privileges based on role hierarchy
     * @param currentRole - The user's current role
     * @param requiredRole - The minimum required role
     * @param roleType - Whether this is a platform or gym role
     * @returns boolean - True if current role meets or exceeds required role
     */
    static hasRoleHierarchy(
        currentRole: PlatformRole | GymRole,
        requiredRole: PlatformRole | GymRole,
        roleType: 'platform' | 'gym'
    ): boolean {
        if (roleType === 'platform') {
            const hierarchy = PLATFORM_ROLE_HIERARCHY[currentRole as PlatformRole];
            return hierarchy?.includes(requiredRole as PlatformRole) ?? false;
        } else {
            const hierarchy = GYM_ROLE_HIERARCHY[currentRole as GymRole];
            return hierarchy?.includes(requiredRole as GymRole) ?? false;
        }
    }

    /**
     * Gets all roles that inherit from a given role
     * @param role - The role to get hierarchy for
     * @param roleType - Whether this is a platform or gym role
     * @returns Array of roles in the hierarchy
     */
    static getRoleHierarchy(role: PlatformRole | GymRole, roleType: 'platform' | 'gym'): (PlatformRole | GymRole)[] {
        if (roleType === 'platform') {
            return PLATFORM_ROLE_HIERARCHY[role as PlatformRole] || [];
        } else {
            return GYM_ROLE_HIERARCHY[role as GymRole] || [];
        }
    }

    /**
     * Checks if a user has any of the specified roles
     * @param userId - The user ID to check
     * @param roles - Array of acceptable roles
     * @param gymId - Optional gym ID for gym-specific roles
     * @returns Promise<boolean> - True if user has any of the roles
     */
    async hasAnyRole(userId: string, roles: (PlatformRole | GymRole)[], gymId?: string): Promise<boolean> {
        for (const role of roles) {
            try {
                if (Object.values(PlatformRole).includes(role as PlatformRole)) {
                    const hasRole = await this.permissionService.validatePlatformRole(userId, role as PlatformRole);
                    if (hasRole) return true;
                } else if (gymId && Object.values(GymRole).includes(role as GymRole)) {
                    const hasRole = await this.permissionService.validateGymRole(userId, gymId, role as GymRole);
                    if (hasRole) return true;
                }
            } catch {
                // Continue checking other roles
                continue;
            }
        }
        return false;
    }

    /**
     * Checks if a user has all of the specified roles
     * @param userId - The user ID to check
     * @param roles - Array of required roles
     * @param gymId - Optional gym ID for gym-specific roles
     * @returns Promise<boolean> - True if user has all roles
     */
    async hasAllRoles(userId: string, roles: (PlatformRole | GymRole)[], gymId?: string): Promise<boolean> {
        for (const role of roles) {
            try {
                if (Object.values(PlatformRole).includes(role as PlatformRole)) {
                    const hasRole = await this.permissionService.validatePlatformRole(userId, role as PlatformRole);
                    if (!hasRole) return false;
                } else if (gymId && Object.values(GymRole).includes(role as GymRole)) {
                    const hasRole = await this.permissionService.validateGymRole(userId, gymId, role as GymRole);
                    if (!hasRole) return false;
                } else if (!gymId && Object.values(GymRole).includes(role as GymRole)) {
                    // Gym role specified but no gym ID provided
                    return false;
                }
            } catch {
                return false;
            }
        }
        return true;
    }

    /**
     * Checks if a user has any of the specified permissions
     * @param userId - The user ID to check
     * @param permissions - Array of permission strings
     * @param gymId - Optional gym ID for gym-specific permissions
     * @returns Promise<boolean> - True if user has any permission
     */
    async hasAnyPermission(userId: string, permissions: string[], gymId?: string): Promise<boolean> {
        for (const permission of permissions) {
            try {
                let hasPermission = false;

                if (permission.startsWith('platform.')) {
                    hasPermission = await this.permissionService.hasPlatformPermission(userId, permission);
                } else if (gymId && permission.startsWith('gym.')) {
                    hasPermission = await this.permissionService.hasGymPermission(userId, gymId, permission);
                } else if (gymId) {
                    // Try as resource permission
                    const [resource, action] = permission.split('.');
                    if (resource && action) {
                        hasPermission = await this.permissionService.hasResourcePermission(userId, resource, gymId, action);
                    }
                }

                if (hasPermission) return true;
            } catch {
                // Continue checking other permissions
                continue;
            }
        }
        return false;
    }

    /**
     * Checks if a user has all of the specified permissions
     * @param userId - The user ID to check
     * @param permissions - Array of permission strings
     * @param gymId - Optional gym ID for gym-specific permissions
     * @returns Promise<boolean> - True if user has all permissions
     */
    async hasAllPermissions(userId: string, permissions: string[], gymId?: string): Promise<boolean> {
        for (const permission of permissions) {
            try {
                let hasPermission = false;

                if (permission.startsWith('platform.')) {
                    hasPermission = await this.permissionService.hasPlatformPermission(userId, permission);
                } else if (gymId && permission.startsWith('gym.')) {
                    hasPermission = await this.permissionService.hasGymPermission(userId, gymId, permission);
                } else if (gymId) {
                    // Try as resource permission
                    const [resource, action] = permission.split('.');
                    if (resource && action) {
                        hasPermission = await this.permissionService.hasResourcePermission(userId, resource, gymId, action);
                    }
                }

                if (!hasPermission) return false;
            } catch {
                return false;
            }
        }
        return true;
    }

    /**
     * Validates complex permission requirements with AND/OR logic
     * @param userId - The user ID to check
     * @param requirements - Complex permission requirements
     * @param gymId - Optional gym ID for context
     * @returns Promise<ValidationResult> - Detailed validation result
     */
    async validateComplexPermissions(
        userId: string,
        requirements: PermissionRequirement,
        gymId?: string
    ): Promise<ValidationResult> {
        try {
            const result = await this.evaluatePermissionRequirement(userId, requirements, gymId);
            return {
                allowed: result,
                reason: result ? 'Permission granted' : 'Insufficient permissions',
                requiredPermissions: this.extractRequiredPermissions(requirements)
            };
        } catch (error) {
            return {
                allowed: false,
                reason: error instanceof Error ? error.message : 'Permission validation failed',
                requiredPermissions: this.extractRequiredPermissions(requirements)
            };
        }
    }

    /**
     * Gets the highest role a user has in a specific context
     * @param userId - The user ID to check
     * @param gymId - Optional gym ID for gym-specific roles
     * @returns Promise<{platformRole?: PlatformRole, gymRole?: GymRole}> - User's highest roles
     */
    async getUserHighestRoles(userId: string, gymId?: string): Promise<{
        platformRole?: PlatformRole;
        gymRole?: GymRole;
    }> {
        const result: { platformRole?: PlatformRole; gymRole?: GymRole } = {};

        // Check platform roles in hierarchy order
        for (const role of [PlatformRole.SUPERADMIN, PlatformRole.ADMIN, PlatformRole.USER]) {
            try {
                if (await this.permissionService.validatePlatformRole(userId, role)) {
                    result.platformRole = role;
                    break;
                }
            } catch {
                // Continue to next role
            }
        }

        // Check gym roles if gymId provided
        if (gymId) {
            for (const role of [GymRole.ADMIN, GymRole.STAFF, GymRole.MEMBER]) {
                try {
                    if (await this.permissionService.validateGymRole(userId, gymId, role)) {
                        result.gymRole = role;
                        break;
                    }
                } catch {
                    // Continue to next role
                }
            }
        }

        return result;
    }

    /**
     * Checks if a user can perform a specific action on a resource
     * @param userId - The user ID to check
     * @param resource - The resource type
     * @param action - The action to perform
     * @param context - Additional context (gymId, resourceId, etc.)
     * @returns Promise<boolean> - True if action is allowed
     */
    async canPerformAction(
        userId: string,
        resource: string,
        action: string,
        context: { gymId?: string; resourceId?: string; ownerId?: string } = {}
    ): Promise<boolean> {
        try {
            // Check if user owns the resource
            if (context.ownerId && context.ownerId === userId) {
                return true;
            }

            // Check resource-specific permission
            if (context.resourceId) {
                return await this.permissionService.hasResourcePermission(
                    userId,
                    resource,
                    context.resourceId,
                    action
                );
            }

            // Check gym-level permission
            if (context.gymId) {
                const permission = `${resource}.${action}`;
                return await this.permissionService.hasGymPermission(userId, context.gymId, permission);
            }

            // Check platform-level permission
            const permission = `${resource}.${action}`;
            return await this.permissionService.hasPlatformPermission(userId, permission);
        } catch {
            return false;
        }
    }

    // Private helper methods

    private async evaluatePermissionRequirement(
        userId: string,
        requirement: PermissionRequirement,
        gymId?: string
    ): Promise<boolean> {
        if ('and' in requirement) {
            // All conditions must be true
            for (const subRequirement of requirement.and) {
                if (!(await this.evaluatePermissionRequirement(userId, subRequirement, gymId))) {
                    return false;
                }
            }
            return true;
        }

        if ('or' in requirement) {
            // At least one condition must be true
            for (const subRequirement of requirement.or) {
                if (await this.evaluatePermissionRequirement(userId, subRequirement, gymId)) {
                    return true;
                }
            }
            return false;
        }

        if ('role' in requirement) {
            // Single role requirement
            if (Object.values(PlatformRole).includes(requirement.role as PlatformRole)) {
                return await this.permissionService.validatePlatformRole(userId, requirement.role as PlatformRole);
            } else if (gymId && Object.values(GymRole).includes(requirement.role as GymRole)) {
                return await this.permissionService.validateGymRole(userId, gymId, requirement.role as GymRole);
            }
            return false;
        }

        if ('permission' in requirement) {
            // Single permission requirement
            if (requirement.permission.startsWith('platform.')) {
                return await this.permissionService.hasPlatformPermission(userId, requirement.permission);
            } else if (gymId && requirement.permission.startsWith('gym.')) {
                return await this.permissionService.hasGymPermission(userId, gymId, requirement.permission);
            }
            return false;
        }

        return false;
    }

    private extractRequiredPermissions(requirement: PermissionRequirement): string[] {
        const permissions: string[] = [];

        if ('and' in requirement) {
            requirement.and.forEach(sub => {
                permissions.push(...this.extractRequiredPermissions(sub));
            });
        } else if ('or' in requirement) {
            requirement.or.forEach(sub => {
                permissions.push(...this.extractRequiredPermissions(sub));
            });
        } else if ('permission' in requirement) {
            permissions.push(requirement.permission);
        } else if ('role' in requirement) {
            permissions.push(`role:${requirement.role}`);
        }

        return permissions;
    }
}

/**
 * Complex permission requirement types for advanced validation
 */
export type PermissionRequirement =
    | { and: PermissionRequirement[] }
    | { or: PermissionRequirement[] }
    | { role: PlatformRole | GymRole }
    | { permission: string };

/**
 * Utility functions for role hierarchy operations
 */
export class RoleHierarchyUtils {
    /**
     * Gets all roles that are lower in hierarchy than the given role
     * @param role - The role to get subordinates for
     * @param roleType - Whether this is a platform or gym role
     * @returns Array of subordinate roles
     */
    static getSubordinateRoles(role: PlatformRole | GymRole, roleType: 'platform' | 'gym'): (PlatformRole | GymRole)[] {
        const hierarchy = PermissionHelpers.getRoleHierarchy(role, roleType);
        return hierarchy.slice(1); // Remove the role itself, keep only subordinates
    }

    /**
     * Gets the immediate parent role in the hierarchy
     * @param role - The role to get parent for
     * @param roleType - Whether this is a platform or gym role
     * @returns Parent role or undefined if at top of hierarchy
     */
    static getParentRole(role: PlatformRole | GymRole, roleType: 'platform' | 'gym'): PlatformRole | GymRole | undefined {
        if (roleType === 'platform') {
            switch (role as PlatformRole) {
                case PlatformRole.USER:
                    return PlatformRole.ADMIN;
                case PlatformRole.ADMIN:
                    return PlatformRole.SUPERADMIN;
                default:
                    return undefined;
            }
        } else {
            switch (role as GymRole) {
                case GymRole.MEMBER:
                    return GymRole.STAFF;
                case GymRole.STAFF:
                    return GymRole.ADMIN;
                default:
                    return undefined;
            }
        }
    }

    /**
     * Checks if one role can manage another role
     * @param managerRole - The role attempting to manage
     * @param targetRole - The role being managed
     * @param roleType - Whether these are platform or gym roles
     * @returns boolean - True if manager can manage target
     */
    static canManageRole(
        managerRole: PlatformRole | GymRole,
        targetRole: PlatformRole | GymRole,
        roleType: 'platform' | 'gym'
    ): boolean {
        const managerHierarchy = PermissionHelpers.getRoleHierarchy(managerRole, roleType);
        return managerHierarchy.includes(targetRole);
    }
}

/**
 * Permission composition utilities for combining multiple permission checks
 */
export class PermissionComposer {
    private permissionService = getCachedPermissionService();

    constructor() {
        // Use cached permission service by default
    }

    /**
     * Creates a permission check that requires ownership OR admin role
     * @param userId - The user ID to check
     * @param resourceOwnerId - The owner of the resource
     * @param gymId - Optional gym ID for gym admin check
     * @returns Promise<boolean> - True if user owns resource or is admin
     */
    async requireOwnershipOrAdmin(userId: string, resourceOwnerId: string, gymId?: string): Promise<boolean> {
        // Check ownership first
        if (userId === resourceOwnerId) {
            return true;
        }

        // Check admin roles
        try {
            // Platform admin can access anything
            if (await this.permissionService.validatePlatformRole(userId, PlatformRole.ADMIN)) {
                return true;
            }

            // Gym admin can access gym resources
            if (gymId && await this.permissionService.validateGymRole(userId, gymId, GymRole.ADMIN)) {
                return true;
            }
        } catch {
            // Admin check failed
        }

        return false;
    }

    /**
     * Creates a permission check that requires specific role OR higher
     * @param userId - The user ID to check
     * @param minimumRole - The minimum required role
     * @param gymId - Optional gym ID for gym roles
     * @returns Promise<boolean> - True if user has minimum role or higher
     */
    async requireMinimumRole(userId: string, minimumRole: PlatformRole | GymRole, gymId?: string): Promise<boolean> {
        try {
            if (Object.values(PlatformRole).includes(minimumRole as PlatformRole)) {
                return await this.permissionService.validatePlatformRole(userId, minimumRole as PlatformRole);
            } else if (gymId && Object.values(GymRole).includes(minimumRole as GymRole)) {
                return await this.permissionService.validateGymRole(userId, gymId, minimumRole as GymRole);
            }
        } catch {
            // Role check failed
        }

        return false;
    }

    /**
     * Creates a permission check for cross-gym operations
     * @param userId - The user ID to check
     * @param gymIds - Array of gym IDs involved in the operation
     * @param requiredRole - The role required in each gym
     * @returns Promise<boolean> - True if user has required role in all gyms
     */
    async requireCrossGymRole(userId: string, gymIds: string[], requiredRole: GymRole): Promise<boolean> {
        try {
            // Platform admin can bypass gym-specific checks
            if (await this.permissionService.validatePlatformRole(userId, PlatformRole.ADMIN)) {
                return true;
            }

            // Check role in each gym
            for (const gymId of gymIds) {
                if (!(await this.permissionService.validateGymRole(userId, gymId, requiredRole))) {
                    return false;
                }
            }

            return true;
        } catch {
            return false;
        }
    }
}

/**
 * Factory function to create permission helpers with cached permission service
 */
export function createPermissionHelpers() {
    return {
        helpers: new PermissionHelpers(),
        composer: new PermissionComposer(),
        roleUtils: RoleHierarchyUtils
    };
}
