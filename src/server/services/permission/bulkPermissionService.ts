/**
 * Bulk Permission Service
 * 
 * This service provides efficient bulk permission validation methods
 * that optimize database queries for multiple permission checks.
 */

import { prisma } from "../../../db";
import { ErrorCode, SecurityError } from "../../../lib/errors";
import { GymRole, PlatformRole, toPlatformRole } from "../../../types/database";
import { Permission } from "../../../types/permissions";

/**
 * Bulk permission validation result
 */
export interface BulkPermissionResult {
    userId: string;
    resourceId: string;
    hasPermission: boolean;
    reason?: string;
}

/**
 * Bulk gym permission validation result
 */
export interface BulkGymPermissionResult {
    gymId: string;
    hasPermission: boolean;
    userRole?: GymRole;
    reason?: string;
}

/**
 * User permission summary for efficient lookups
 */
export interface UserPermissionSummary {
    userId: string;
    platformRole: PlatformRole;
    gymIds: string[];
    gymRoles: GymRole[];
    gymCount: number;
    effectivePermissions: Permission[];
}

/**
 * Bulk Permission Service for optimized permission validation
 */
export class BulkPermissionService {
    /**
     * Validates permissions for multiple users against a single resource
     * @param userIds - Array of user IDs to check
     * @param resourceType - Type of resource being accessed
     * @param resourceId - ID of the resource
     * @param action - Action being performed
     * @param gymId - Optional gym context
     * @returns Promise<BulkPermissionResult[]> - Results for each user
     */
    async validateBulkUserPermissions(
        userIds: string[],
        resourceType: string,
        resourceId: string,
        action: string,
        gymId?: string
    ): Promise<BulkPermissionResult[]> {
        if (userIds.length === 0) {
            return [];
        }

        try {
            // Use the database function for bulk validation
            const results = await prisma.$queryRaw<Array<{
                user_id: string;
                has_permission: boolean;
                reason?: string;
            }>>`
                SELECT 
                    u.id as user_id,
                    validate_resource_ownership_with_gym_context(
                        u.id, 
                        ${resourceType}, 
                        ${resourceId}, 
                        ${gymId || null}
                    ) as has_permission,
                    CASE 
                        WHEN validate_resource_ownership_with_gym_context(u.id, ${resourceType}, ${resourceId}, ${gymId || null}) 
                        THEN 'Access granted'
                        ELSE 'Insufficient permissions'
                    END as reason
                FROM "User" u
                WHERE u.id = ANY(${userIds}::text[])
            `;

            return results.map((result: any) => ({
                userId: result.user_id,
                resourceId: resourceId,
                hasPermission: result.has_permission,
                reason: result.reason
            }));
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Bulk user permission validation failed:', error);

            // Return denied for all users on error
            return userIds.map(userId => ({
                userId,
                resourceId,
                hasPermission: false,
                reason: 'Validation error occurred'
            }));
        }
    }

    /**
     * Validates permissions for a single user against multiple resources
     * @param userId - User ID to check permissions for
     * @param resourceType - Type of resources being accessed
     * @param resourceIds - Array of resource IDs
     * @param action - Action being performed
     * @param gymId - Optional gym context
     * @returns Promise<BulkPermissionResult[]> - Results for each resource
     */
    async validateBulkResourcePermissions(
        userId: string,
        resourceType: string,
        resourceIds: string[],
        action: string,
        gymId?: string
    ): Promise<BulkPermissionResult[]> {
        if (resourceIds.length === 0) {
            return [];
        }

        try {
            // Get user's platform role for potential overrides
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { platformRoles: true }
            });

            if (!user) {
                throw new SecurityError(
                    "User not found",
                    ErrorCode.UNAUTHORIZED,
                    { statusCode: 401 }
                );
            }

            // Check if user has platform-level override
            const permission = `${resourceType}.${action}`;
            const hasPlatformOverride = this.checkPlatformOverride(toPlatformRole(user.platformRoles), permission);

            if (hasPlatformOverride) {
                // Grant access to all resources for platform admins
                return resourceIds.map(resourceId => ({
                    userId,
                    resourceId,
                    hasPermission: true,
                    reason: 'Platform admin override'
                }));
            }

            // Validate each resource individually using optimized queries
            const results = await Promise.allSettled(
                resourceIds.map(async (resourceId) => {
                    const hasPermission = await this.validateSingleResourcePermission(
                        userId,
                        resourceType,
                        resourceId,
                        action,
                        gymId
                    );

                    return {
                        userId,
                        resourceId,
                        hasPermission,
                        reason: hasPermission ? 'Access granted' : 'Insufficient permissions'
                    };
                })
            );

            return results.map((result, index) => {
                if (result.status === 'fulfilled') {
                    return result.value;
                } else {
                    return {
                        userId,
                        resourceId: resourceIds[index]!,
                        hasPermission: false,
                        reason: 'Validation error occurred'
                    };
                }
            });
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Bulk resource permission validation failed:', error);

            // Return denied for all resources on error
            return resourceIds.map(resourceId => ({
                userId,
                resourceId,
                hasPermission: false,
                reason: 'Validation error occurred'
            }));
        }
    }

    /**
     * Validates gym permissions for a user across multiple gyms
     * @param userId - User ID to check permissions for
     * @param gymIds - Array of gym IDs to check
     * @param requiredRole - Minimum required role in each gym
     * @returns Promise<BulkGymPermissionResult[]> - Results for each gym
     */
    async validateBulkGymPermissions(
        userId: string,
        gymIds: string[],
        requiredRole: GymRole
    ): Promise<BulkGymPermissionResult[]> {
        if (gymIds.length === 0) {
            return [];
        }

        try {
            // Use the database function for bulk gym permission validation
            const results = await prisma.$queryRaw<Array<{
                gym_id: string;
                has_permission: boolean;
                user_role?: GymRole;
            }>>`
                SELECT * FROM validate_bulk_gym_permissions(
                    ${userId}, 
                    ${gymIds}::text[], 
                    ${requiredRole}
                )
            `;

            return results.map((result: any) => ({
                gymId: result.gym_id,
                hasPermission: result.has_permission,
                userRole: result.user_role,
                reason: result.has_permission
                    ? `Has ${result.user_role || 'sufficient'} role`
                    : `Insufficient role (required: ${requiredRole})`
            }));
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Bulk gym permission validation failed:', error);

            // Return denied for all gyms on error
            return gymIds.map(gymId => ({
                gymId,
                hasPermission: false,
                reason: 'Validation error occurred'
            }));
        }
    }

    /**
     * Gets permission summaries for multiple users efficiently
     * @param userIds - Array of user IDs
     * @param gymId - Optional gym context to scope permissions
     * @returns Promise<UserPermissionSummary[]> - Permission summaries for each user
     */
    async getBulkUserPermissionSummaries(
        userIds: string[],
        gymId?: string
    ): Promise<UserPermissionSummary[]> {
        if (userIds.length === 0) {
            return [];
        }

        try {
            // Use the materialized view for efficient lookups
            const summaries = await prisma.$queryRaw<Array<{
                user_id: string;
                platform_role: PlatformRole;
                gym_ids: string[];
                gym_roles: string[];
                gym_count: number;
            }>>`
                SELECT 
                    user_id,
                    platform_role,
                    gym_ids,
                    gym_roles,
                    gym_count
                FROM user_permission_summary
                WHERE user_id = ANY(${userIds}::text[])
                ${gymId ? prisma.$queryRaw`AND ${gymId} = ANY(gym_ids)` : prisma.$queryRaw``}
            `;

            // Convert to UserPermissionSummary format
            const results: UserPermissionSummary[] = [];

            for (const summary of summaries) {
                const effectivePermissions = await this.calculateEffectivePermissions(
                    summary.platform_role,
                    summary.gym_roles as GymRole[],
                    gymId
                );

                results.push({
                    userId: summary.user_id,
                    platformRole: summary.platform_role,
                    gymIds: summary.gym_ids || [],
                    gymRoles: summary.gym_roles as GymRole[] || [],
                    gymCount: summary.gym_count || 0,
                    effectivePermissions
                });
            }

            return results;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get bulk user permission summaries:', error);
            return [];
        }
    }

    /**
     * Validates cross-gym permissions for bulk operations
     * @param userId - User ID to check permissions for
     * @param sourceGymIds - Array of source gym IDs
     * @param targetGymIds - Array of target gym IDs
     * @param operationType - Type of cross-gym operation
     * @returns Promise<boolean> - True if user has permission for all operations
     */
    async validateBulkCrossGymPermissions(
        userId: string,
        sourceGymIds: string[],
        targetGymIds: string[],
        operationType: string
    ): Promise<boolean> {
        try {
            // Check if user has platform-level override
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { platformRoles: true }
            });

            if (user && this.checkPlatformOverride(toPlatformRole(user.platformRoles), `cross_gym.${operationType}`)) {
                return true;
            }

            // Validate permissions in all source and target gyms
            const allGymIds = [...new Set([...sourceGymIds, ...targetGymIds])];
            const gymPermissions = await this.validateBulkGymPermissions(
                userId,
                allGymIds,
                GymRole.ADMIN // Cross-gym operations typically require admin role
            );

            // All gyms must grant permission
            return gymPermissions.every(result => result.hasPermission);
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Bulk cross-gym permission validation failed:', error);
            return false;
        }
    }

    /**
     * Refreshes the user permission summary materialized view
     * This should be called after role changes to ensure cache consistency
     */
    async refreshPermissionCache(): Promise<void> {
        try {
            await prisma.$executeRaw`SELECT refresh_user_permission_summary()`;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to refresh permission cache:', error);
            // Don't throw as this is a cache refresh operation
        }
    }

    /**
     * Gets users with specific permissions in a gym (useful for notifications, etc.)
     * @param gymId - Gym ID to search in
     * @param requiredPermission - Permission that users must have
     * @param limit - Maximum number of users to return
     * @returns Promise<string[]> - Array of user IDs with the permission
     */
    async getUsersWithPermission(
        gymId: string,
        requiredPermission: string,
        limit: number = 100
    ): Promise<string[]> {
        try {
            const results = await prisma.$queryRaw<Array<{ user_id: string }>>`
                SELECT DISTINCT ur."userId" as user_id
                FROM "UserRole" ur
                JOIN "Gym" g ON ur."gymId" = g.id
                WHERE ur."gymId" = ${gymId}
                AND g."status" = 'ACTIVE'
                AND (
                    (${requiredPermission} LIKE 'admin.%' AND ur.role = 'ADMIN') OR
                    (${requiredPermission} LIKE 'staff.%' AND ur.role IN ('STAFF', 'ADMIN')) OR
                    (${requiredPermission} LIKE 'member.%' AND ur.role IN ('MEMBER', 'STAFF', 'ADMIN'))
                )
                LIMIT ${limit}
            `;

            return results.map((result: any) => result.user_id);
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get users with permission:', error);
            return [];
        }
    }

    // Private helper methods

    /**
     * Validates a single resource permission efficiently
     */
    private async validateSingleResourcePermission(
        userId: string,
        resourceType: string,
        resourceId: string,
        action: string,
        gymId?: string
    ): Promise<boolean> {
        try {
            const result = await prisma.$queryRaw<Array<{ has_permission: boolean }>>`
                SELECT validate_resource_ownership_with_gym_context(
                    ${userId}, 
                    ${resourceType}, 
                    ${resourceId}, 
                    ${gymId || null}
                ) as has_permission
            `;

            return result[0]?.has_permission ?? false;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Failed to validate permission for resource ${resourceId}:`, error);
            return false;
        }
    }

    /**
     * Checks if a platform role has override permissions
     */
    private checkPlatformOverride(platformRole: PlatformRole, permission: string): boolean {
        // SUPERADMIN has access to everything
        if (platformRole === PlatformRole.SUPERADMIN) {
            return true;
        }

        // ADMIN has access to most operations except super admin functions
        if (platformRole === PlatformRole.ADMIN) {
            const adminPermissions = [
                'gym.read', 'gym.write', 'gym.delete',
                'member.read', 'member.write', 'member.delete',
                'staff.read', 'staff.write', 'staff.delete',
                'class.read', 'class.write', 'class.delete',
                'workout.read', 'workout.write',
                'cross_gym.transfer', 'cross_gym.view'
            ];
            return adminPermissions.some(p => permission.startsWith(p));
        }

        return false;
    }

    /**
     * Calculates effective permissions based on platform and gym roles
     */
    private async calculateEffectivePermissions(
        platformRole: PlatformRole,
        gymRoles: GymRole[],
        _gymId?: string // Prefixed with underscore to indicate intentionally unused
    ): Promise<Permission[]> {
        const permissions: Permission[] = [];

        // Add platform-level permissions based on role hierarchy
        // All users get basic permissions
        permissions.push(
            { id: 'profile.read', name: 'Read Profile', resource: 'profile', action: 'read', scope: 'PLATFORM' },
            { id: 'profile.write', name: 'Write Profile', resource: 'profile', action: 'write', scope: 'PLATFORM' }
        );

        // Admin and above get additional permissions
        if (platformRole === PlatformRole.ADMIN || platformRole === PlatformRole.SUPERADMIN) {
            permissions.push(
                { id: 'gym.manage', name: 'Manage Gyms', resource: 'gym', action: 'manage', scope: 'PLATFORM' },
                { id: 'user.manage', name: 'Manage Users', resource: 'user', action: 'manage', scope: 'PLATFORM' }
            );
        }

        // SUPERADMIN gets all permissions
        if (platformRole === PlatformRole.SUPERADMIN) {
            permissions.push(
                { id: 'platform.manage', name: 'Manage Platform', resource: 'platform', action: 'manage', scope: 'PLATFORM' },
                { id: 'platform.view_all', name: 'View All Data', resource: 'platform', action: 'view_all', scope: 'PLATFORM' }
            );
        }

        // Add gym-level permissions
        const highestGymRole = this.getHighestGymRole(gymRoles);
        if (highestGymRole) {
            // All gym members get basic permissions
            permissions.push(
                { id: 'workout.read', name: 'View Workouts', resource: 'workout', action: 'read', scope: 'GYM' },
                { id: 'workout.write', name: 'Create Workouts', resource: 'workout', action: 'write', scope: 'GYM' },
                { id: 'class.book', name: 'Book Classes', resource: 'class', action: 'book', scope: 'GYM' }
            );

            // Staff and above get additional permissions
            if (highestGymRole === GymRole.STAFF || highestGymRole === GymRole.ADMIN) {
                permissions.push(
                    { id: 'class.manage', name: 'Manage Classes', resource: 'class', action: 'manage', scope: 'GYM' },
                    { id: 'attendance.manage', name: 'Manage Attendance', resource: 'attendance', action: 'manage', scope: 'GYM' }
                );
            }

            // Admin gets all permissions
            if (highestGymRole === GymRole.ADMIN) {
                permissions.push(
                    { id: 'gym.admin', name: 'Gym Administration', resource: 'gym', action: 'admin', scope: 'GYM' },
                    { id: 'member.manage', name: 'Manage Members', resource: 'member', action: 'manage', scope: 'GYM' },
                    { id: 'staff.manage', name: 'Manage Staff', resource: 'staff', action: 'manage', scope: 'GYM' }
                );
            }
        }

        return permissions;
    }

    /**
     * Gets the highest gym role from an array of roles
     */
    private getHighestGymRole(gymRoles: GymRole[]): GymRole | null {
        if (gymRoles.includes(GymRole.ADMIN)) return GymRole.ADMIN;
        if (gymRoles.includes(GymRole.STAFF)) return GymRole.STAFF;
        if (gymRoles.includes(GymRole.MEMBER)) return GymRole.MEMBER;
        return null;
    }
}

/**
 * Default instance of the bulk permission service
 */
export const bulkPermissionService = new BulkPermissionService();

/**
 * Creates a new bulk permission service instance
 */
export function createBulkPermissionService(): BulkPermissionService {
    return new BulkPermissionService();
}
