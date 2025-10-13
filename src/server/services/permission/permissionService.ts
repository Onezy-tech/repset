import { prisma } from "../../../db";
import { ErrorCode, SecurityError } from "../../../lib/errors";
import {
    GymRole,
    PlatformRole,
    checkGymRoleHierarchy,
    checkPlatformRoleHierarchy,
    toGymRole,
    toPlatformRole
} from "../../../types/database";
import {
    PermissionService as IPermissionService,
    Permission
} from "../../../types/permissions";

/**
 * Enhanced permission validation service implementing comprehensive RBAC
 * Provides platform-level, gym-specific, and resource-level permission validation
 */
export class PermissionService implements IPermissionService {
    /**
     * Validates if a user has a specific platform-level permission
     * @param userId - The user ID to check permissions for
     * @param permission - The permission string to validate
     * @returns Promise<boolean> - True if user has the permission
     */
    async hasPlatformPermission(userId: string, permission: string): Promise<boolean> {
        try {
            // Get user with platform role
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { platformRoles: true, id: true }
            });

            if (!user) {
                throw new SecurityError(
                    "User not found",
                    ErrorCode.UNAUTHORIZED,
                    {
                        statusCode: 401,
                        requiredPermissions: [permission]
                    }
                );
            }

            // Check platform role hierarchy and permissions
            const hasPermission = await this.checkPlatformRolePermission(toPlatformRole(user.platformRoles), permission);

            // Log the permission check
            await this.logPermissionCheck({
                userId,
                action: 'platform_permission_check',
                resource: 'platform',
                permission,
                result: hasPermission ? 'ALLOWED' : 'DENIED',
                platformRole: toPlatformRole(user.platformRoles)
            });

            return hasPermission;
        } catch (error) {
            // Log security violation
            await this.logSecurityViolation({
                userId,
                action: 'platform_permission_check',
                resource: 'platform',
                permission,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            if (error instanceof SecurityError) {
                throw error;
            }

            throw new SecurityError(
                "Permission validation failed",
                ErrorCode.FORBIDDEN,
                { requiredPermissions: [permission] }
            );
        }
    }

    /**
     * Validates if a user has the required platform role
     * @param userId - The user ID to validate
     * @param requiredRole - The minimum required platform role
     * @returns Promise<boolean> - True if user has sufficient role
     */
    async validatePlatformRole(userId: string, requiredRole: PlatformRole): Promise<boolean> {
        try {
            // Get user with platform role
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { platformRoles: true, id: true }
            });

            if (!user) {
                throw new SecurityError(
                    "User not found",
                    ErrorCode.UNAUTHORIZED,
                    {
                        statusCode: 401,
                        requiredRole: requiredRole
                    }
                );
            }

            // Check role hierarchy
            const hasRole = checkPlatformRoleHierarchy(toPlatformRole(user.platformRoles), requiredRole);

            // Log the role validation
            await this.logPermissionCheck({
                userId,
                action: 'platform_role_validation',
                resource: 'platform',
                result: hasRole ? 'ALLOWED' : 'DENIED',
                platformRole: toPlatformRole(user.platformRoles),
                requiredRole: requiredRole
            });

            if (!hasRole) {
                throw new SecurityError(
                    `Insufficient platform role. Required: ${requiredRole}, Current: ${user.platformRoles}`,
                    ErrorCode.FORBIDDEN,
                    {
                        requiredRole: requiredRole,
                        currentRole: user.platformRoles.toString()
                    }
                );
            }

            return true;
        } catch (error) {
            // Log security violation
            await this.logSecurityViolation({
                userId,
                action: 'platform_role_validation',
                resource: 'platform',
                requiredRole: requiredRole,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            if (error instanceof SecurityError) {
                throw error;
            }

            throw new SecurityError(
                "Role validation failed",
                ErrorCode.FORBIDDEN,
                { requiredRole: requiredRole }
            );
        }
    }

    /**
     * Validates if a user has a specific gym-level permission
     * @param userId - The user ID to check permissions for
     * @param gymId - The gym ID to check permissions in
     * @param permission - The permission string to validate
     * @returns Promise<boolean> - True if user has the permission
     */
    async hasGymPermission(userId: string, gymId: string, permission: string): Promise<boolean> {
        try {
            // Validate gym exists and is active
            const gym = await prisma.gym.findUnique({
                where: { id: gymId },
                select: { id: true, name: true, status: true }
            });

            if (!gym) {
                throw new SecurityError(
                    `Gym ${gymId} not found`,
                    ErrorCode.NOT_FOUND,
                    {
                        gymId: gymId,
                        requiredPermissions: [permission]
                    }
                );
            }

            if (gym.status !== 'ACTIVE' && gym.status !== 'ON_TRIAL') {
                throw new SecurityError(
                    `Gym ${gymId} is not accessible`,
                    ErrorCode.FORBIDDEN,
                    {
                        gymId: gymId,
                        requiredPermissions: [permission]
                    }
                );
            }

            // Get user's role in the specific gym
            const userRole = await prisma.userRole.findUnique({
                where: {
                    userId_gymId: {
                        userId: userId,
                        gymId: gymId
                    }
                },
                include: {
                    user: {
                        select: { platformRoles: true }
                    }
                }
            });

            if (!userRole) {
                // Check if user has platform-level access that bypasses gym membership
                const user = await prisma.user.findUnique({
                    where: { id: userId },
                    select: { platformRoles: true }
                });

                if (user && await this.checkPlatformOverride(toPlatformRole(user.platformRoles), permission)) {
                    // Log platform override access
                    await this.logPermissionCheck({
                        userId,
                        gymId,
                        action: 'gym_permission_check_platform_override',
                        resource: 'gym',
                        permission,
                        result: 'ALLOWED',
                        platformRole: toPlatformRole(user.platformRoles)
                    });
                    return true;
                }

                throw new SecurityError(
                    `No access to gym ${gymId}`,
                    ErrorCode.FORBIDDEN,
                    {
                        gymId: gymId,
                        requiredPermissions: [permission]
                    }
                );
            }

            // Check if user has platform-level override
            const hasPlatformOverride = userRole.user?.platformRoles
                ? await this.checkPlatformOverride(toPlatformRole(userRole.user.platformRoles), permission)
                : false;

            // Check gym-specific permission
            const hasGymPermission = await this.checkGymRolePermission(toGymRole(userRole.role), permission);

            const hasPermission = hasPlatformOverride || hasGymPermission;

            // Log the permission check
            await this.logPermissionCheck({
                userId,
                gymId,
                action: 'gym_permission_check',
                resource: 'gym',
                permission,
                result: hasPermission ? 'ALLOWED' : 'DENIED',
                gymRole: toGymRole(userRole.role),
                platformRole: userRole.user?.platformRoles ? toPlatformRole(userRole.user.platformRoles) : undefined
            });

            if (!hasPermission) {
                throw new SecurityError(
                    `Insufficient permissions for ${permission} in gym ${gymId}`,
                    ErrorCode.FORBIDDEN,
                    {
                        gymId: gymId,
                        requiredPermissions: [permission],
                        currentRole: userRole.role
                    }
                );
            }

            return true;
        } catch (error) {
            // Log security violation
            await this.logSecurityViolation({
                userId,
                gymId,
                action: 'gym_permission_check',
                resource: 'gym',
                permission,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            if (error instanceof SecurityError) {
                throw error;
            }

            throw new SecurityError("Gym permission validation failed", ErrorCode.FORBIDDEN, {
                gymId: gymId,
                requiredPermissions: [permission]
            });
        }
    }

    /**
     * Validates if a user has the required gym role
     * @param userId - The user ID to validate
     * @param gymId - The gym ID to validate role in
     * @param requiredRole - The minimum required gym role
     * @returns Promise<boolean> - True if user has sufficient role
     */
    async validateGymRole(userId: string, gymId: string, requiredRole: GymRole): Promise<boolean> {
        try {
            // Validate gym exists and is active
            const gym = await prisma.gym.findUnique({
                where: { id: gymId },
                select: { id: true, status: true }
            });

            if (!gym) {
                throw new SecurityError(
                    `Gym ${gymId} not found`,
                    ErrorCode.NOT_FOUND,
                    {
                        gymId: gymId,
                        requiredRole: requiredRole
                    }
                );
            }

            if (gym.status !== 'ACTIVE' && gym.status !== 'ON_TRIAL') {
                throw new SecurityError(
                    `Gym ${gymId} is not accessible`,
                    ErrorCode.FORBIDDEN,
                    {
                        gymId: gymId,
                        requiredRole: requiredRole
                    }
                );
            }

            // Get user's role in the specific gym
            const userRole = await prisma.userRole.findUnique({
                where: {
                    userId_gymId: {
                        userId: userId,
                        gymId: gymId
                    }
                },
                include: {
                    user: {
                        select: { platformRoles: true }
                    }
                }
            });

            if (!userRole) {
                // Check if user has platform-level access that bypasses gym membership
                const user = await prisma.user.findUnique({
                    where: { id: userId },
                    select: { platformRoles: true }
                });

                if (user && checkPlatformRoleHierarchy(toPlatformRole(user.platformRoles), PlatformRole.ADMIN)) {
                    // Log platform override access
                    await this.logPermissionCheck({
                        userId,
                        gymId,
                        action: 'gym_role_validation_platform_override',
                        resource: 'gym',
                        result: 'ALLOWED',
                        platformRole: toPlatformRole(user.platformRoles),
                        requiredRole: requiredRole
                    });
                    return true;
                }

                throw new SecurityError(
                    `No role in gym ${gymId}`,
                    ErrorCode.FORBIDDEN,
                    {
                        gymId: gymId,
                        requiredRole: requiredRole
                    }
                );
            }

            // Check if user has platform-level override (SUPERADMIN/ADMIN can override gym roles)
            const hasPlatformOverride = userRole.user?.platformRoles
                ? checkPlatformRoleHierarchy(toPlatformRole(userRole.user.platformRoles), PlatformRole.ADMIN)
                : false;

            // Check gym role hierarchy
            const hasGymRole = checkGymRoleHierarchy(toGymRole(userRole.role), requiredRole);

            const hasRole = hasPlatformOverride || hasGymRole;

            // Log the role validation
            await this.logPermissionCheck({
                userId,
                gymId,
                action: 'gym_role_validation',
                resource: 'gym',
                result: hasRole ? 'ALLOWED' : 'DENIED',
                gymRole: toGymRole(userRole.role),
                platformRole: userRole.user?.platformRoles ? toPlatformRole(userRole.user.platformRoles) : undefined,
                requiredRole: requiredRole
            });

            if (!hasRole) {
                throw new SecurityError(
                    `Insufficient gym role. Required: ${requiredRole}, Current: ${userRole.role}`,
                    ErrorCode.FORBIDDEN,
                    {
                        gymId: gymId,
                        requiredRole: requiredRole,
                        currentRole: userRole.role
                    }
                );
            }

            return true;
        } catch (error) {
            // Log security violation
            await this.logSecurityViolation({
                userId,
                gymId,
                action: 'gym_role_validation',
                resource: 'gym',
                requiredRole: requiredRole,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            if (error instanceof SecurityError) {
                throw error;
            }

            throw new SecurityError("Gym role validation failed", ErrorCode.FORBIDDEN, {
                gymId: gymId,
                requiredRole: requiredRole
            });
        }
    }

    /**
     * Validates cross-gym permissions for users with multiple gym memberships
     * @param userId - The user ID to check permissions for
     * @param gymIds - Array of gym IDs to validate access across
     * @param permission - The permission string to validate
     * @returns Promise<boolean> - True if user has permission in all specified gyms
     */
    async validateCrossGymPermission(userId: string, gymIds: string[], permission: string): Promise<boolean> {
        try {
            // Check if user has platform-level override that bypasses gym-specific checks
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { platformRoles: true }
            });

            if (user && await this.checkPlatformOverride(toPlatformRole(user.platformRoles), permission)) {
                // Log platform override for cross-gym access
                await this.logPermissionCheck({
                    userId,
                    action: 'cross_gym_permission_check_platform_override',
                    resource: 'cross_gym',
                    permission,
                    result: 'ALLOWED',
                    platformRole: toPlatformRole(user.platformRoles)
                });
                return true;
            }

            // Check permission in each gym
            const permissionChecks = await Promise.allSettled(
                gymIds.map(gymId => this.hasGymPermission(userId, gymId, permission))
            );

            // All gyms must grant permission
            const allGranted = permissionChecks.every(result =>
                result.status === 'fulfilled' && result.value === true
            );

            // Log cross-gym permission check
            await this.logPermissionCheck({
                userId,
                action: 'cross_gym_permission_check',
                resource: 'cross_gym',
                permission,
                result: allGranted ? 'ALLOWED' : 'DENIED'
            });

            if (!allGranted) {
                const failedGyms = gymIds.filter((_, index) => {
                    const result = permissionChecks[index];
                    return result?.status === 'rejected' ||
                        (result?.status === 'fulfilled' && !result.value);
                });

                throw new SecurityError(
                    `Cross-gym permission denied. Failed gyms: ${failedGyms.join(', ')}`,
                    ErrorCode.FORBIDDEN,
                    {
                        requiredPermissions: [permission]
                    }
                );
            }

            return true;
        } catch (error) {
            // Log security violation
            await this.logSecurityViolation({
                userId,
                action: 'cross_gym_permission_check',
                resource: 'cross_gym',
                permission,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            if (error instanceof SecurityError) {
                throw error;
            }

            throw new SecurityError("Cross-gym permission validation failed", ErrorCode.FORBIDDEN, {
                requiredPermissions: [permission]
            });
        }
    }

    /**
     * Gets all gym memberships for a user with their roles
     * @param userId - The user ID to get memberships for
     * @returns Promise<Array> - Array of gym memberships with roles
     */
    async getUserGymMemberships(userId: string): Promise<Array<{
        gymId: string;
        gymName: string;
        role: GymRole;
        isActive: boolean;
    }>> {
        try {
            const memberships = await prisma.userRole.findMany({
                where: { userId },
                include: {
                    gym: {
                        select: {
                            id: true,
                            name: true,
                            status: true
                        }
                    }
                }
            });

            return memberships.map(membership => ({
                gymId: membership.gymId,
                gymName: membership.gym?.name || 'Unknown Gym',
                role: toGymRole(membership.role),
                isActive: membership.gym?.status === 'ACTIVE' || membership.gym?.status === 'ON_TRIAL'
            }));
        } catch (error) {
            throw new SecurityError("Failed to retrieve user gym memberships"
                , ErrorCode.UNAUTHORIZED, {});
        }
    }

    /**
     * Validates if a user has permission to access a specific resource
     * @param userId - The user ID to check permissions for
     * @param resourceType - The type of resource (e.g., 'workout', 'member')
     * @param resourceId - The specific resource ID
     * @param action - The action being performed (e.g., 'read', 'write', 'delete')
     * @returns Promise<boolean> - True if user has the permission
     */
    async hasResourcePermission(userId: string, resourceType: string, resourceId: string, action: string): Promise<boolean> {
        try {
            // Get user information
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { platformRoles: true }
            });

            if (!user) {
                throw new SecurityError("User not found", ErrorCode.UNAUTHORIZED, {
                    resourceId: resourceId
                });
            }

            // Check platform-level override first
            const permission = `${resourceType}.${action}`;
            if (await this.checkPlatformOverride(toPlatformRole(user.platformRoles), permission)) {
                await this.logPermissionCheck({
                    userId,
                    action: 'resource_permission_check_platform_override',
                    resource: resourceType,
                    permission,
                    result: 'ALLOWED',
                    platformRole: toPlatformRole(user.platformRoles)
                });
                return true;
            }

            // Resource-specific permission validation
            const hasPermission = await this.validateResourceAccess(userId, resourceType, resourceId, action);

            // Log the permission check
            await this.logPermissionCheck({
                userId,
                action: 'resource_permission_check',
                resource: resourceType,
                permission,
                result: hasPermission ? 'ALLOWED' : 'DENIED',
                platformRole: toPlatformRole(user.platformRoles)
            });

            if (!hasPermission) {
                throw new SecurityError(
                    `Access denied to ${resourceType} ${resourceId} for action ${action}`,
                    ErrorCode.FORBIDDEN,
                    {
                        resourceId: resourceId,
                        requiredPermissions: [permission]
                    }
                );
            }

            return true;
        } catch (error) {
            // Log security violation
            await this.logSecurityViolation({
                userId,
                action: 'resource_permission_check',
                resource: resourceType,
                permission: `${resourceType}.${action}`,
                error: error instanceof Error ? error.message : 'Unknown error'
            });

            if (error instanceof SecurityError) {
                throw error;
            }

            throw new SecurityError(
                "Resource permission validation failed",
                ErrorCode.FORBIDDEN,
                {
                    resourceId: resourceId,
                    requiredPermissions: [`${resourceType}.${action}`]
                }
            );
        }
    }

    /**
     * Gets all permissions for a user, optionally scoped to a specific gym
     * @param userId - The user ID to get permissions for
     * @param gymId - Optional gym ID to scope permissions
     * @returns Promise<Permission[]> - Array of user permissions
     */
    async getUserPermissions(userId: string, gymId?: string): Promise<Permission[]> {
        try {
            const permissions: Permission[] = [];

            // Get user with platform role
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { platformRoles: true }
            });

            if (!user) {
                throw new SecurityError("User not found"
                    , ErrorCode.UNAUTHORIZED, {});
            }

            // Add platform-level permissions
            const platformPermissions = await this.getPlatformPermissions(toPlatformRole(user.platformRoles));
            permissions.push(...platformPermissions);

            // Add gym-specific permissions if gymId is provided
            if (gymId) {
                const gymPermissions = await this.getGymPermissions(userId, gymId);
                permissions.push(...gymPermissions);
            } else {
                // Get permissions for all gyms user is a member of
                const userRoles = await prisma.userRole.findMany({
                    where: { userId },
                    include: {
                        gym: {
                            select: { id: true, status: true }
                        }
                    }
                });

                for (const userRole of userRoles) {
                    if (userRole.gym?.status === 'ACTIVE' || userRole.gym?.status === 'ON_TRIAL') {
                        const gymPermissions = await this.getGymPermissions(userId, userRole.gymId);
                        permissions.push(...gymPermissions);
                    }
                }
            }

            // Remove duplicates based on permission name and scope
            const uniquePermissions = permissions.filter((permission, index, self) =>
                index === self.findIndex(p =>
                    p.name === permission.name &&
                    p.scope === permission.scope &&
                    p.resource === permission.resource &&
                    p.action === permission.action
                )
            );

            return uniquePermissions;
        } catch (error) {
            if (error instanceof SecurityError) {
                throw error;
            }

            throw new SecurityError("Failed to retrieve user permissions"
                , ErrorCode.UNAUTHORIZED, {});
        }
    }

    /**
     * Type guard to check if a role is a valid PlatformRole
     */
    private isPlatformRole(role: string): role is PlatformRole {
        return Object.values(PlatformRole).includes(role as PlatformRole);
    }

    /**
     * Type guard to check if a role is a valid GymRole
     */
    private isGymRole(role: string): role is GymRole {
        return Object.values(GymRole).includes(role as GymRole);
    }

    /**
     * Safe property access utility to prevent undefined errors
     */
    private safeAccess<T, K extends keyof T>(obj: T | null | undefined, key: K): T[K] | undefined {
        return obj?.[key];
    }

    /**
     * Safe nested property access utility
     */
    private safeNestedAccess<T, K extends keyof T, L extends keyof T[K]>(
        obj: T | null | undefined,
        key1: K,
        key2: L
    ): T[K][L] | undefined {
        return obj?.[key1]?.[key2];
    }

    /**
     * Gets the role hierarchy for a given role
     * @param role - The role to get hierarchy for
     * @returns Promise<(PlatformRole | GymRole)[]> - Array of roles in hierarchy
     */
    async getRoleHierarchy(role: PlatformRole | GymRole): Promise<(PlatformRole | GymRole)[]> {
        const hierarchy: (PlatformRole | GymRole)[] = [];

        // Check if it's a platform role
        if (this.isPlatformRole(role)) {
            switch (role) {
                case PlatformRole.SUPERADMIN:
                    hierarchy.push(PlatformRole.SUPERADMIN, PlatformRole.ADMIN, PlatformRole.USER);
                    break;
                case PlatformRole.ADMIN:
                    hierarchy.push(PlatformRole.ADMIN, PlatformRole.USER);
                    break;
                case PlatformRole.USER:
                    hierarchy.push(PlatformRole.USER);
                    break;
                default:
                    // This should never happen due to type guard, but handle gracefully
                    hierarchy.push(PlatformRole.USER);
                    break;
            }
        }

        // Check if it's a gym role
        if (this.isGymRole(role)) {
            switch (role) {
                case GymRole.ADMIN:
                    hierarchy.push(GymRole.ADMIN, GymRole.STAFF, GymRole.MEMBER);
                    break;
                case GymRole.STAFF:
                    hierarchy.push(GymRole.STAFF, GymRole.MEMBER);
                    break;
                case GymRole.MEMBER:
                    hierarchy.push(GymRole.MEMBER);
                    break;
                default:
                    // This should never happen due to type guard, but handle gracefully
                    hierarchy.push(GymRole.MEMBER);
                    break;
            }
        }

        return hierarchy;
    }

    /**
     * Validates permissions for multiple users against a single resource (bulk operation)
     * @param userIds - Array of user IDs to check
     * @param resourceType - Type of resource being accessed
     * @param resourceId - ID of the resource
     * @param action - Action being performed
     * @param gymId - Optional gym context
     * @returns Promise<Map<string, boolean>> - Map of userId to permission result
     */
    async validateBulkUserPermissions(
        userIds: string[],
        resourceType: string,
        resourceId: string,
        action: string,
        gymId?: string
    ): Promise<Map<string, boolean>> {
        const results = new Map<string, boolean>();

        if (userIds.length === 0) {
            return results;
        }

        try {
            // Use optimized database query for bulk validation
            const dbResults = await prisma.$queryRaw<Array<{
                user_id: string;
                has_permission: boolean;
            }>>`
                SELECT 
                    u.id as user_id,
                    validate_resource_ownership_with_gym_context(
                        u.id, 
                        ${resourceType}, 
                        ${resourceId}, 
                        ${gymId || null}
                    ) as has_permission
                FROM "User" u
                WHERE u.id = ANY(${userIds}::text[])
            `;

            // Convert to Map
            for (const result of dbResults) {
                results.set(result.user_id, result.has_permission);
            }

            // Fill in any missing users with false
            for (const userId of userIds) {
                if (!results.has(userId)) {
                    results.set(userId, false);
                }
            }

            // Log bulk permission check
            await this.logPermissionCheck({
                userId: 'BULK_OPERATION',
                action: 'bulk_user_permission_check',
                resource: resourceType,
                permission: `${resourceType}.${action}`,
                result: 'ALLOWED',
                metadata: {
                    user_count: userIds.length,
                    resource_id: resourceId,
                    gym_id: gymId
                }
            });

            return results;
        } catch (error) {
            // Log security violation
            await this.logSecurityViolation({
                userId: 'BULK_OPERATION',
                action: 'bulk_user_permission_check',
                resource: resourceType,
                permission: `${resourceType}.${action}`,
                error: error instanceof Error ? error.message : 'Unknown error',
                metadata: {
                    user_count: userIds.length,
                    resource_id: resourceId,
                    gym_id: gymId
                }
            });

            // Return false for all users on error
            for (const userId of userIds) {
                results.set(userId, false);
            }

            return results;
        }
    }

    /**
     * Validates permissions for a single user against multiple resources (bulk operation)
     * @param userId - User ID to check permissions for
     * @param resourceType - Type of resources being accessed
     * @param resourceIds - Array of resource IDs
     * @param action - Action being performed
     * @param gymId - Optional gym context
     * @returns Promise<Map<string, boolean>> - Map of resourceId to permission result
     */
    async validateBulkResourcePermissions(
        userId: string,
        resourceType: string,
        resourceIds: string[],
        action: string,
        gymId?: string
    ): Promise<Map<string, boolean>> {
        const results = new Map<string, boolean>();

        if (resourceIds.length === 0) {
            return results;
        }

        try {
            // Get user's platform role for potential overrides
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { platformRoles: true }
            });

            if (!user) {
                throw new SecurityError("User not found"
                    , ErrorCode.UNAUTHORIZED, {});
            }

            // Check if user has platform-level override
            const permission = `${resourceType}.${action}`;
            const hasPlatformOverride = await this.checkPlatformOverride(toPlatformRole(user.platformRoles), permission);

            if (hasPlatformOverride) {
                // Grant access to all resources for platform admins
                for (const resourceId of resourceIds) {
                    results.set(resourceId, true);
                }

                await this.logPermissionCheck({
                    userId,
                    action: 'bulk_resource_permission_check_platform_override',
                    resource: resourceType,
                    permission,
                    result: 'ALLOWED',
                    platformRole: toPlatformRole(user.platformRoles),
                    metadata: {
                        resource_count: resourceIds.length,
                        gym_id: gymId
                    }
                });

                return results;
            }

            // Validate each resource using optimized batch queries
            const batchSize = 50; // Process in batches to avoid query size limits
            for (let i = 0; i < resourceIds.length; i += batchSize) {
                const batch = resourceIds.slice(i, i + batchSize);

                const batchResults = await Promise.allSettled(
                    batch.map(async (resourceId) => {
                        const hasPermission = await this.validateResourceAccess(userId, resourceType, resourceId, action);
                        return { resourceId, hasPermission };
                    })
                );

                for (let j = 0; j < batchResults.length; j++) {
                    const result = batchResults[j];
                    const resourceId = batch[j]!;

                    if (result?.status === 'fulfilled') {
                        results.set(resourceId, result.value?.hasPermission ?? false);
                    } else {
                        results.set(resourceId, false);
                    }
                }
            }

            // Log bulk permission check
            await this.logPermissionCheck({
                userId,
                action: 'bulk_resource_permission_check',
                resource: resourceType,
                permission,
                result: 'ALLOWED',
                platformRole: toPlatformRole(user.platformRoles),
                metadata: {
                    resource_count: resourceIds.length,
                    gym_id: gymId,
                    granted_count: Array.from(results.values()).filter(Boolean).length
                }
            });

            return results;
        } catch (error) {
            // Log security violation
            await this.logSecurityViolation({
                userId,
                action: 'bulk_resource_permission_check',
                resource: resourceType,
                permission: `${resourceType}.${action}`,
                error: error instanceof Error ? error.message : 'Unknown error',
                metadata: {
                    resource_count: resourceIds.length,
                    gym_id: gymId
                }
            });

            // Return false for all resources on error
            for (const resourceId of resourceIds) {
                results.set(resourceId, false);
            }

            return results;
        }
    }

    /**
     * Validates gym permissions for a user across multiple gyms (bulk operation)
     * @param userId - User ID to check permissions for
     * @param gymIds - Array of gym IDs to check
     * @param requiredRole - Minimum required role in each gym
     * @returns Promise<Map<string, boolean>> - Map of gymId to permission result
     */
    async validateBulkGymPermissions(
        userId: string,
        gymIds: string[],
        requiredRole: GymRole
    ): Promise<Map<string, boolean>> {
        const results = new Map<string, boolean>();

        if (gymIds.length === 0) {
            return results;
        }

        try {
            // Use the database function for bulk gym permission validation
            const dbResults = await prisma.$queryRaw<Array<{
                gym_id: string;
                has_permission: boolean;
            }>>`
                SELECT * FROM validate_bulk_gym_permissions(
                    ${userId}, 
                    ${gymIds}::text[], 
                    ${requiredRole}
                )
            `;

            // Convert to Map
            for (const result of dbResults) {
                results.set(result.gym_id, result.has_permission);
            }

            // Fill in any missing gyms with false
            for (const gymId of gymIds) {
                if (!results.has(gymId)) {
                    results.set(gymId, false);
                }
            }

            // Log bulk gym permission check
            await this.logPermissionCheck({
                userId,
                action: 'bulk_gym_permission_check',
                resource: 'gym',
                result: 'ALLOWED',
                metadata: {
                    gym_count: gymIds.length,
                    required_role: requiredRole,
                    granted_count: Array.from(results.values()).filter(Boolean).length
                }
            });

            return results;
        } catch (error) {
            // Log security violation
            await this.logSecurityViolation({
                userId,
                action: 'bulk_gym_permission_check',
                resource: 'gym',
                error: error instanceof Error ? error.message : 'Unknown error',
                metadata: {
                    gym_count: gymIds.length,
                    required_role: requiredRole
                }
            });

            // Return false for all gyms on error
            for (const gymId of gymIds) {
                results.set(gymId, false);
            }

            return results;
        }
    }

    /**
     * Efficiently gets user permission summaries using the materialized view
     * @param userIds - Array of user IDs
     * @param gymId - Optional gym context to scope permissions
     * @returns Promise<Map<string, any>> - Map of userId to permission summary
     */
    async getBulkUserPermissionSummaries(
        userIds: string[],
        gymId?: string
    ): Promise<Map<string, any>> {
        const results = new Map<string, any>();

        if (userIds.length === 0) {
            return results;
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

            // Convert to Map
            for (const summary of summaries) {
                results.set(summary.user_id, {
                    userId: summary.user_id,
                    platformRole: summary.platform_role,
                    gymIds: summary.gym_ids || [],
                    gymRoles: summary.gym_roles || [],
                    gymCount: summary.gym_count || 0
                });
            }

            return results;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get bulk user permission summaries:', error);
            return results;
        }
    }

    // Private helper methods

    /**
     * Validates resource-specific access based on resource type and ownership
     */
    private async validateResourceAccess(userId: string, resourceType: string, resourceId: string, action: string): Promise<boolean> {
        switch (resourceType.toLowerCase()) {
            case 'workout':
            case 'workoutroutine':
                return await this.validateWorkoutAccess(userId, resourceId, action);

            case 'member':
            case 'memberprofile':
                return await this.validateMemberAccess(userId, resourceId, action);

            case 'class':
                return await this.validateClassAccess(userId, resourceId, action);

            case 'attendance':
                return await this.validateAttendanceAccess(userId, resourceId, action);

            default:
                // For unknown resource types, default to gym-level permission check
                return await this.validateGenericResourceAccess(userId, resourceType, resourceId, action);
        }
    }

    /**
     * Validates workout/routine access
     */
    private async validateWorkoutAccess(userId: string, routineId: string, action: string): Promise<boolean> {
        try {
            // TODO: Re-enable when workoutRoutine model is available
            return false;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error validating workout access:', error);
            return false;
        }
    }

    /**
     * Validates member profile access
     */
    private async validateMemberAccess(userId: string, memberProfileId: string, action: string): Promise<boolean> {
        try {
            const memberProfile = await prisma.memberProfile.findUnique({
                where: { id: memberProfileId },
                select: { userId: true }
            });

            if (!memberProfile) {
                return false;
            }

            // Owner can perform read and update actions
            if (memberProfile.userId === userId) {
                return ['read', 'update', 'view'].includes(action.toLowerCase());
            }

            // For non-owners, check if they have staff/admin permissions in any shared gym
            const userGyms = await prisma.userRole.findMany({
                where: { userId },
                select: { gymId: true, role: true }
            });

            const memberGyms = await prisma.userRole.findMany({
                where: { userId: memberProfile?.userId || '' },
                select: { gymId: true }
            });

            // Find shared gyms
            const sharedGymIds = userGyms
                .filter((userGym: { gymId: string; role: string }) =>
                    memberGyms.some((memberGym: { gymId: string }) => memberGym.gymId === userGym.gymId) &&
                    (userGym.role === GymRole.ADMIN || userGym.role === GymRole.STAFF)
                )
                .map((userGym: { gymId: string; role: string }) => userGym.gymId);

            // Check if user has appropriate permissions in any shared gym
            for (const gymId of sharedGymIds) {
                const permission = `member.${action}`;
                try {
                    if (await this.hasGymPermission(userId, gymId, permission)) {
                        return true;
                    }
                } catch {
                    // Continue checking other gyms
                }
            }

            return false;
        } catch (error) {
            return false;
        }
    }

    /**
     * Validates class access
     */
    private async validateClassAccess(userId: string, classId: string, action: string): Promise<boolean> {
        try {
            // TODO: Re-enable when class model is available
            // const classInfo = await prisma.class.findUnique({
            //     where: { id: classId },
            //     select: {
            //         gymId: true,
            //         staffProfileId: true,
            //         staffProfile: {
            //             select: { userId: true }
            //         }
            //     }
            // });

            // if(!classInfo) {
            //     return false;
            // }

            // // Class instructor can manage their own classes
            // if(classInfo?.staffProfile?.userId === userId) {
            //     return ['read', 'update', 'manage'].includes(action.toLowerCase());
            // }

            // // Check gym-level permissions
            // const permission = `class.${action}`;
            // return await this.hasGymPermission(userId, classInfo.gymId, permission);

            // Temporary: return false until class model is implemented
            return false;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error validating class access:', error);
            return false;
        }
    }

    /**
     * Validates attendance access
     */
    private async validateAttendanceAccess(userId: string, attendanceId: string, action: string): Promise<boolean> {
        try {
            const attendance = await prisma.attendance.findUnique({
                where: { id: attendanceId },
                select: {
                    userId: true,
                    gymId: true,
                    staffProfileId: true,
                    StaffProfile: {
                        select: { userId: true }
                    }
                }
            });

            if (!attendance) {
                return false;
            }

            // User can view their own attendance
            if (attendance.userId === userId && action.toLowerCase() === 'read') {
                return true;
            }

            // Staff who recorded the attendance can manage it
            if (attendance?.StaffProfile?.userId === userId) {
                return ['read', 'update', 'manage'].includes(action.toLowerCase());
            }

            // Check gym-level permissions
            const permission = `attendance.${action}`;
            return await this.hasGymPermission(userId, attendance.gymId, permission);
        } catch (error) {
            return false;
        }
    }

    /**
     * Generic resource access validation for unknown resource types
     */
    private async validateGenericResourceAccess(userId: string, resourceType: string, resourceId: string, action: string): Promise<boolean> {
        // For unknown resource types, we can't determine ownership or gym association
        // So we fall back to checking if the user has platform-level permissions
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { platformRoles: true }
        });

        if (!user) {
            return false;
        }

        const permission = `${resourceType}.${action}`;
        return await this.checkPlatformOverride(toPlatformRole(user.platformRoles), permission);
    }

    /**
     * Gets platform-level permissions for a role
     */
    private async getPlatformPermissions(role: PlatformRole): Promise<Permission[]> {
        const permissions: Permission[] = [];
        const basePermissions: Permission[] = [
            { id: `platform_${role}_view_profile`, name: 'view_profile', resource: 'platform', action: 'read', scope: 'PLATFORM' as const },
            { id: `platform_${role}_update_profile`, name: 'update_profile', resource: 'platform', action: 'update', scope: 'PLATFORM' as const },
        ];

        const adminPermissions: Permission[] = [
            { id: `platform_${role}_manage_gyms`, name: 'manage_gyms', resource: 'platform', action: 'manage', scope: 'PLATFORM' as const },
            { id: `platform_${role}_manage_users`, name: 'manage_users', resource: 'platform', action: 'manage', scope: 'PLATFORM' as const },
            { id: `platform_${role}_view_analytics`, name: 'view_analytics', resource: 'platform', action: 'read', scope: 'PLATFORM' as const },
        ];

        const superAdminPermissions: Permission[] = [
            { id: `platform_${role}_manage_platform`, name: 'manage_platform', resource: 'platform', action: 'manage', scope: 'PLATFORM' as const },
            { id: `platform_${role}_system_admin`, name: 'system_admin', resource: 'platform', action: 'admin', scope: 'PLATFORM' as const },
        ];

        // Add permissions based on role hierarchy
        // All users get base permissions
        permissions.push(...basePermissions);

        // Admin and above get additional permissions
        if (role === PlatformRole.ADMIN || role === PlatformRole.SUPERADMIN) {
            permissions.push(...adminPermissions);
        }

        // SUPERADMIN gets all permissions
        if (role === PlatformRole.SUPERADMIN) {
            permissions.push(...superAdminPermissions);
        }

        return permissions;
    }

    /**
     * Gets gym-specific permissions for a user in a gym
     */
    private async getGymPermissions(userId: string, gymId: string): Promise<Permission[]> {
        try {
            const userRole = await prisma.userRole.findUnique({
                where: {
                    userId_gymId: {
                        userId: userId,
                        gymId: gymId
                    }
                },
                select: { role: true }
            });

            if (!userRole) {
                return [];
            }

            const permissions: Permission[] = [];
            const memberPermissions: Permission[] = [
                { id: `gym_${gymId}_${userRole.role}_view_gym`, name: 'view_gym', resource: 'gym', action: 'read', scope: 'GYM' as const },
                { id: `gym_${gymId}_${userRole.role}_book_classes`, name: 'book_classes', resource: 'gym', action: 'book', scope: 'GYM' as const },
                { id: `gym_${gymId}_${userRole.role}_view_own_profile`, name: 'view_own_profile', resource: 'member', action: 'read', scope: 'GYM' as const },
                { id: `gym_${gymId}_${userRole.role}_update_own_profile`, name: 'update_own_profile', resource: 'member', action: 'update', scope: 'GYM' as const },
            ];

            const staffPermissions: Permission[] = [
                { id: `gym_${gymId}_${userRole.role}_manage_classes`, name: 'manage_classes', resource: 'gym', action: 'manage', scope: 'GYM' as const },
                { id: `gym_${gymId}_${userRole.role}_manage_attendance`, name: 'manage_attendance', resource: 'gym', action: 'manage', scope: 'GYM' as const },
                { id: `gym_${gymId}_${userRole.role}_view_members`, name: 'view_members', resource: 'member', action: 'read', scope: 'GYM' as const },
            ];

            const adminPermissions: Permission[] = [
                { id: `gym_${gymId}_${userRole.role}_manage_gym`, name: 'manage_gym', resource: 'gym', action: 'manage', scope: 'GYM' as const },
                { id: `gym_${gymId}_${userRole.role}_manage_staff`, name: 'manage_staff', resource: 'staff', action: 'manage', scope: 'GYM' as const },
                { id: `gym_${gymId}_${userRole.role}_manage_members`, name: 'manage_members', resource: 'member', action: 'manage', scope: 'GYM' as const },
                { id: `gym_${gymId}_${userRole.role}_view_analytics`, name: 'view_analytics', resource: 'gym', action: 'analytics', scope: 'GYM' as const },
            ];

            // Add permissions based on role hierarchy
            const gymRole = toGymRole(userRole.role);

            // All gym members get basic permissions
            permissions.push(...memberPermissions);

            // Staff and above get additional permissions
            if (gymRole === GymRole.STAFF || gymRole === GymRole.ADMIN) {
                permissions.push(...staffPermissions);
            }

            // Admin gets all permissions
            if (gymRole === GymRole.ADMIN) {
                permissions.push(...adminPermissions);
            }

            return permissions;
        } catch (error) {
            return [];
        }
    }

    /**
     * Checks if a platform role has a specific permission
     */
    private async checkPlatformRolePermission(role: PlatformRole, permission: string): Promise<boolean> {
        // Define platform role permissions
        const platformPermissions: Record<PlatformRole, string[]> = {
            [PlatformRole.SUPERADMIN]: ['*'], // All permissions
            [PlatformRole.ADMIN]: [
                'platform.manage_gyms',
                'platform.manage_users',
                'platform.view_analytics',
                'gym.*', // All gym permissions
            ],
            [PlatformRole.USER]: [
                'platform.view_profile',
                'platform.update_profile',
            ]
        };

        const rolePermissions = platformPermissions[role] || [];

        // Check for wildcard permissions
        if (rolePermissions.includes('*')) {
            return true;
        }

        // Check for exact match
        if (rolePermissions.includes(permission)) {
            return true;
        }

        // Check for wildcard prefix match
        return rolePermissions.some(p =>
            p.endsWith('*') && permission.startsWith(p.slice(0, -1))
        );
    }

    /**
     * Checks if a gym role has a specific permission
     */
    private async checkGymRolePermission(role: GymRole, permission: string): Promise<boolean> {
        // Define gym role permissions
        const gymPermissions: Record<GymRole, string[]> = {
            [GymRole.ADMIN]: [
                'gym.*', // All gym permissions
                'member.*', // All member permissions
                'staff.*', // All staff permissions
            ],
            [GymRole.STAFF]: [
                'gym.view',
                'gym.manage_classes',
                'gym.manage_attendance',
                'member.view',
                'member.manage_attendance',
            ],
            [GymRole.MEMBER]: [
                'gym.view',
                'gym.book_classes',
                'member.view_own',
                'member.update_own',
            ]
        };

        const rolePermissions = gymPermissions[role] || [];

        // Check for wildcard permissions
        if (rolePermissions.includes('*')) {
            return true;
        }

        // Check for exact match
        if (rolePermissions.includes(permission)) {
            return true;
        }

        // Check for wildcard prefix match
        return rolePermissions.some(p =>
            p.endsWith('*') && permission.startsWith(p.slice(0, -1))
        );
    }

    /**
     * Checks if a platform role provides override permissions
     */
    private async checkPlatformOverride(role: PlatformRole, permission: string): Promise<boolean> {
        // SUPERADMIN and ADMIN have override permissions for most operations
        if (role === PlatformRole.SUPERADMIN) {
            return true;
        }

        if (role === PlatformRole.ADMIN) {
            // ADMIN can override most gym-level permissions
            return permission.startsWith('gym.') || permission.startsWith('member.') || permission.startsWith('staff.');
        }

        return false;
    }

    /**
     * Logs a permission check event
     */
    private async logPermissionCheck(event: {
        userId: string;
        gymId?: string;
        action: string;
        resource: string;
        permission?: string;
        result: 'ALLOWED' | 'DENIED';
        platformRole?: PlatformRole;
        gymRole?: GymRole;
        requiredRole?: string;
        metadata?: any;
    }): Promise<void> {
        try {
            // In a real implementation, this would write to a security audit log table
            // For now, we'll use console logging in development
            if (process.env.NODE_ENV === 'development') {
                console.log(`Permission check: ${event.userId} ${event.action} on ${event.resource}${event.gymId ? ` (gym: ${event.gymId})` : ''} - ${event.result}`);
            }

            // TODO: Implement proper audit logging in task 3.1
        } catch (error) {
            // Don't throw on logging errors to avoid breaking the main flow
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to log permission check:', error);
        }
    }

    /**
     * Logs a security violation event
     */
    private async logSecurityViolation(event: {
        userId: string;
        gymId?: string;
        action: string;
        resource: string;
        permission?: string;
        requiredRole?: string;
        error: string;
        metadata?: any;
    }): Promise<void> {
        try {
            // In a real implementation, this would write to a security audit log table
            // For now, we'll use console logging
            console.warn(`Security violation: ${event.userId} attempted ${event.action} on ${event.resource}${event.gymId ? ` (gym: ${event.gymId})` : ''}: ${event.error}`);

            // TODO: Implement proper security violation logging in task 3.1
        } catch (error) {
            // Don't throw on logging errors
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to log security violation:', error);
        }
    }
}

// Export singleton instance
export const permissionService = new PermissionService();

