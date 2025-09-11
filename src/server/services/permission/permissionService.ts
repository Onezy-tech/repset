import { prisma } from "@/db";
import {
    PermissionService as IPermissionService,
    Permission,
    SecurityError,
    SecurityErrorCode
} from "@/server/types/permission";
import { GymRole, PlatformRole } from "@/types/types";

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
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: "User not found",
                    currentRole: undefined,
                    requiredPermissions: [permission]
                });
            }

            // Check platform role hierarchy and permissions
            const hasPermission = await this.checkPlatformRolePermission(user.platformRoles, permission);

            // Log the permission check
            await this.logPermissionCheck({
                userId,
                action: 'platform_permission_check',
                resource: 'platform',
                permission,
                result: hasPermission ? 'ALLOWED' : 'DENIED',
                platformRole: user.platformRoles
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

            throw new SecurityError({
                code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                message: "Permission validation failed",
                requiredPermissions: [permission]
            });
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
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: "User not found",
                    requiredRole: requiredRole
                });
            }

            // Check role hierarchy
            const hasRole = this.checkPlatformRoleHierarchy(user.platformRoles, requiredRole);

            // Log the role validation
            await this.logPermissionCheck({
                userId,
                action: 'platform_role_validation',
                resource: 'platform',
                result: hasRole ? 'ALLOWED' : 'DENIED',
                platformRole: user.platformRoles,
                requiredRole: requiredRole
            });

            if (!hasRole) {
                throw new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: `Insufficient platform role. Required: ${requiredRole}, Current: ${user.platformRoles}`,
                    requiredRole: requiredRole,
                    currentRole: user.platformRoles
                });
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

            throw new SecurityError({
                code: SecurityErrorCode.INVALID_ROLE,
                message: "Role validation failed",
                requiredRole: requiredRole
            });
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
                throw new SecurityError({
                    code: SecurityErrorCode.GYM_ACCESS_DENIED,
                    message: `Gym ${gymId} not found`,
                    gymId: gymId,
                    requiredPermissions: [permission]
                });
            }

            if (gym.status !== 'ACTIVE') {
                throw new SecurityError({
                    code: SecurityErrorCode.GYM_ACCESS_DENIED,
                    message: `Gym ${gymId} is not active`,
                    gymId: gymId,
                    requiredPermissions: [permission]
                });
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

                if (user && await this.checkPlatformOverride(user.platformRoles, permission)) {
                    // Log platform override access
                    await this.logPermissionCheck({
                        userId,
                        gymId,
                        action: 'gym_permission_check_platform_override',
                        resource: 'gym',
                        permission,
                        result: 'ALLOWED',
                        platformRole: user.platformRoles
                    });
                    return true;
                }

                throw new SecurityError({
                    code: SecurityErrorCode.GYM_ACCESS_DENIED,
                    message: `No access to gym ${gymId}`,
                    gymId: gymId,
                    requiredPermissions: [permission]
                });
            }

            // Check if user has platform-level override
            const hasPlatformOverride = await this.checkPlatformOverride(userRole.user.platformRoles, permission);

            // Check gym-specific permission
            const hasGymPermission = await this.checkGymRolePermission(userRole.role, permission);

            const hasPermission = hasPlatformOverride || hasGymPermission;

            // Log the permission check
            await this.logPermissionCheck({
                userId,
                gymId,
                action: 'gym_permission_check',
                resource: 'gym',
                permission,
                result: hasPermission ? 'ALLOWED' : 'DENIED',
                gymRole: userRole.role,
                platformRole: userRole.user.platformRoles
            });

            if (!hasPermission) {
                throw new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: `Insufficient permissions for ${permission} in gym ${gymId}`,
                    gymId: gymId,
                    requiredPermissions: [permission],
                    currentRole: userRole.role
                });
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

            throw new SecurityError({
                code: SecurityErrorCode.GYM_ACCESS_DENIED,
                message: "Gym permission validation failed",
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
                throw new SecurityError({
                    code: SecurityErrorCode.GYM_ACCESS_DENIED,
                    message: `Gym ${gymId} not found`,
                    gymId: gymId,
                    requiredRole: requiredRole
                });
            }

            if (gym.status !== 'ACTIVE') {
                throw new SecurityError({
                    code: SecurityErrorCode.GYM_ACCESS_DENIED,
                    message: `Gym ${gymId} is not active`,
                    gymId: gymId,
                    requiredRole: requiredRole
                });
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

                if (user && this.checkPlatformRoleHierarchy(user.platformRoles, PlatformRole.ADMIN)) {
                    // Log platform override access
                    await this.logPermissionCheck({
                        userId,
                        gymId,
                        action: 'gym_role_validation_platform_override',
                        resource: 'gym',
                        result: 'ALLOWED',
                        platformRole: user.platformRoles,
                        requiredRole: requiredRole
                    });
                    return true;
                }

                throw new SecurityError({
                    code: SecurityErrorCode.GYM_ACCESS_DENIED,
                    message: `No role in gym ${gymId}`,
                    gymId: gymId,
                    requiredRole: requiredRole
                });
            }

            // Check if user has platform-level override (SUPERADMIN/ADMIN can override gym roles)
            const hasPlatformOverride = this.checkPlatformRoleHierarchy(userRole.user.platformRoles, PlatformRole.ADMIN);

            // Check gym role hierarchy
            const hasGymRole = this.checkGymRoleHierarchy(userRole.role, requiredRole);

            const hasRole = hasPlatformOverride || hasGymRole;

            // Log the role validation
            await this.logPermissionCheck({
                userId,
                gymId,
                action: 'gym_role_validation',
                resource: 'gym',
                result: hasRole ? 'ALLOWED' : 'DENIED',
                gymRole: userRole.role,
                platformRole: userRole.user.platformRoles,
                requiredRole: requiredRole
            });

            if (!hasRole) {
                throw new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: `Insufficient gym role. Required: ${requiredRole}, Current: ${userRole.role}`,
                    gymId: gymId,
                    requiredRole: requiredRole,
                    currentRole: userRole.role
                });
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

            throw new SecurityError({
                code: SecurityErrorCode.INVALID_ROLE,
                message: "Gym role validation failed",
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

            if (user && await this.checkPlatformOverride(user.platformRoles, permission)) {
                // Log platform override for cross-gym access
                await this.logPermissionCheck({
                    userId,
                    action: 'cross_gym_permission_check_platform_override',
                    resource: 'cross_gym',
                    permission,
                    result: 'ALLOWED',
                    platformRole: user.platformRoles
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
                const failedGyms = gymIds.filter((_, index) =>
                    permissionChecks[index].status === 'rejected' ||
                    (permissionChecks[index].status === 'fulfilled' && !permissionChecks[index].value)
                );

                throw new SecurityError({
                    code: SecurityErrorCode.GYM_ACCESS_DENIED,
                    message: `Cross-gym permission denied. Failed gyms: ${failedGyms.join(', ')}`,
                    requiredPermissions: [permission]
                });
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

            throw new SecurityError({
                code: SecurityErrorCode.GYM_ACCESS_DENIED,
                message: "Cross-gym permission validation failed",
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
                gymName: membership.gym.name,
                role: membership.role,
                isActive: membership.gym.status === 'ACTIVE'
            }));
        } catch (error) {
            throw new SecurityError({
                code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                message: "Failed to retrieve user gym memberships"
            });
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
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: "User not found",
                    resourceId: resourceId
                });
            }

            // Check platform-level override first
            const permission = `${resourceType}.${action}`;
            if (await this.checkPlatformOverride(user.platformRoles, permission)) {
                await this.logPermissionCheck({
                    userId,
                    action: 'resource_permission_check_platform_override',
                    resource: resourceType,
                    permission,
                    result: 'ALLOWED',
                    platformRole: user.platformRoles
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
                platformRole: user.platformRoles
            });

            if (!hasPermission) {
                throw new SecurityError({
                    code: SecurityErrorCode.RESOURCE_ACCESS_DENIED,
                    message: `Access denied to ${resourceType} ${resourceId} for action ${action}`,
                    resourceId: resourceId,
                    requiredPermissions: [permission]
                });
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

            throw new SecurityError({
                code: SecurityErrorCode.RESOURCE_ACCESS_DENIED,
                message: "Resource permission validation failed",
                resourceId: resourceId,
                requiredPermissions: [`${resourceType}.${action}`]
            });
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
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: "User not found"
                });
            }

            // Add platform-level permissions
            const platformPermissions = await this.getPlatformPermissions(user.platformRoles);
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
                    if (userRole.gym.status === 'ACTIVE') {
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

            throw new SecurityError({
                code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                message: "Failed to retrieve user permissions"
            });
        }
    }

    /**
     * Gets the role hierarchy for a given role
     * @param role - The role to get hierarchy for
     * @returns Promise<(PlatformRole | GymRole)[]> - Array of roles in hierarchy
     */
    async getRoleHierarchy(role: PlatformRole | GymRole): Promise<(PlatformRole | GymRole)[]> {
        const hierarchy: (PlatformRole | GymRole)[] = [];

        // Check if it's a platform role
        if (Object.values(PlatformRole).includes(role as PlatformRole)) {
            const platformRole = role as PlatformRole;
            switch (platformRole) {
                case PlatformRole.SUPERADMIN:
                    hierarchy.push(PlatformRole.SUPERADMIN, PlatformRole.ADMIN, PlatformRole.USER);
                    break;
                case PlatformRole.ADMIN:
                    hierarchy.push(PlatformRole.ADMIN, PlatformRole.USER);
                    break;
                case PlatformRole.USER:
                    hierarchy.push(PlatformRole.USER);
                    break;
            }
        }

        // Check if it's a gym role
        if (Object.values(GymRole).includes(role as GymRole)) {
            const gymRole = role as GymRole;
            switch (gymRole) {
                case GymRole.ADMIN:
                    hierarchy.push(GymRole.ADMIN, GymRole.STAFF, GymRole.MEMBER);
                    break;
                case GymRole.STAFF:
                    hierarchy.push(GymRole.STAFF, GymRole.MEMBER);
                    break;
                case GymRole.MEMBER:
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
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: "User not found"
                });
            }

            // Check if user has platform-level override
            const permission = `${resourceType}.${action}`;
            const hasPlatformOverride = await this.checkPlatformOverride(user.platformRoles, permission);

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
                    platformRole: user.platformRoles,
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

                    if (result.status === 'fulfilled') {
                        results.set(resourceId, result.value.hasPermission);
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
                platformRole: user.platformRoles,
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
            console.error('Failed to get bulk user permission summaries:', error);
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
            const routine = await prisma.workoutRoutine.findUnique({
                where: {
                    memberProfileId_routineId: {
                        memberProfileId: userId,
                        routineId: routineId
                    }
                },
                include: {
                    memberProfile: {
                        select: { userId: true }
                    },
                    gym: {
                        select: { id: true, status: true }
                    }
                }
            });

            if (!routine) {
                return false;
            }

            // Owner can perform all actions
            if (routine.memberProfile.userId === userId) {
                return true;
            }

            // For non-owners, check gym-level permissions
            if (routine.gymId) {
                const permission = `workout.${action}`;
                return await this.hasGymPermission(userId, routine.gymId, permission);
            }

            return false;
        } catch (error) {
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
                where: { userId: memberProfile.userId },
                select: { gymId: true }
            });

            // Find shared gyms
            const sharedGymIds = userGyms
                .filter(userGym =>
                    memberGyms.some(memberGym => memberGym.gymId === userGym.gymId) &&
                    (userGym.role === GymRole.ADMIN || userGym.role === GymRole.STAFF)
                )
                .map(userGym => userGym.gymId);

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
            const classInfo = await prisma.class.findUnique({
                where: { id: classId },
                select: {
                    gymId: true,
                    staffProfileId: true,
                    staffProfile: {
                        select: { userId: true }
                    }
                }
            });

            if (!classInfo) {
                return false;
            }

            // Class instructor can manage their own classes
            if (classInfo.staffProfile?.userId === userId) {
                return ['read', 'update', 'manage'].includes(action.toLowerCase());
            }

            // Check gym-level permissions
            const permission = `class.${action}`;
            return await this.hasGymPermission(userId, classInfo.gymId, permission);
        } catch (error) {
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
                    staffProfile: {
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
            if (attendance.staffProfile?.userId === userId) {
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
        return await this.checkPlatformOverride(user.platformRoles, permission);
    }

    /**
     * Gets platform-level permissions for a role
     */
    private async getPlatformPermissions(role: PlatformRole): Promise<Permission[]> {
        const permissions: Permission[] = [];
        const basePermissions = [
            { name: 'view_profile', resource: 'platform', action: 'read' },
            { name: 'update_profile', resource: 'platform', action: 'update' },
        ];

        const adminPermissions = [
            { name: 'manage_gyms', resource: 'platform', action: 'manage' },
            { name: 'manage_users', resource: 'platform', action: 'manage' },
            { name: 'view_analytics', resource: 'platform', action: 'read' },
        ];

        const superAdminPermissions = [
            { name: 'manage_platform', resource: 'platform', action: 'manage' },
            { name: 'system_admin', resource: 'platform', action: 'admin' },
        ];

        // Add permissions based on role hierarchy
        switch (role) {
            case PlatformRole.SUPERADMIN:
                permissions.push(...superAdminPermissions);
            // Fall through to include admin permissions
            case PlatformRole.ADMIN:
                permissions.push(...adminPermissions);
            // Fall through to include user permissions
            case PlatformRole.USER:
                permissions.push(...basePermissions);
                break;
        }

        return permissions.map((perm, index) => ({
            id: `platform_${role}_${index}`,
            name: perm.name,
            resource: perm.resource,
            action: perm.action,
            scope: 'PLATFORM' as const
        }));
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
            const memberPermissions = [
                { name: 'view_gym', resource: 'gym', action: 'read' },
                { name: 'book_classes', resource: 'gym', action: 'book' },
                { name: 'view_own_profile', resource: 'member', action: 'read' },
                { name: 'update_own_profile', resource: 'member', action: 'update' },
            ];

            const staffPermissions = [
                { name: 'manage_classes', resource: 'gym', action: 'manage' },
                { name: 'manage_attendance', resource: 'gym', action: 'manage' },
                { name: 'view_members', resource: 'member', action: 'read' },
            ];

            const adminPermissions = [
                { name: 'manage_gym', resource: 'gym', action: 'manage' },
                { name: 'manage_staff', resource: 'staff', action: 'manage' },
                { name: 'manage_members', resource: 'member', action: 'manage' },
                { name: 'view_analytics', resource: 'gym', action: 'analytics' },
            ];

            // Add permissions based on role hierarchy
            switch (userRole.role) {
                case GymRole.ADMIN:
                    permissions.push(...adminPermissions);
                // Fall through to include staff permissions
                case GymRole.STAFF:
                    permissions.push(...staffPermissions);
                // Fall through to include member permissions
                case GymRole.MEMBER:
                    permissions.push(...memberPermissions);
                    break;
            }

            return permissions.map((perm, index) => ({
                id: `gym_${gymId}_${userRole.role}_${index}`,
                name: perm.name,
                resource: perm.resource,
                action: perm.action,
                scope: 'GYM' as const
            }));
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
     * Checks platform role hierarchy
     */
    private checkPlatformRoleHierarchy(userRole: PlatformRole, requiredRole: PlatformRole): boolean {
        const roleHierarchy: Record<PlatformRole, number> = {
            [PlatformRole.USER]: 1,
            [PlatformRole.ADMIN]: 2,
            [PlatformRole.SUPERADMIN]: 3,
        };

        return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
    }

    /**
     * Checks gym role hierarchy
     */
    private checkGymRoleHierarchy(userRole: GymRole, requiredRole: GymRole): boolean {
        const roleHierarchy: Record<GymRole, number> = {
            [GymRole.MEMBER]: 1,
            [GymRole.STAFF]: 2,
            [GymRole.ADMIN]: 3,
        };

        return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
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
    }): Promise<void> {
        try {
            // In a real implementation, this would write to a security audit log table
            // For now, we'll use console logging in development
            if (process.env.NODE_ENV === 'development') {
                console.log(`[SECURITY] ${event.result}: User ${event.userId} ${event.action} on ${event.resource}${event.gymId ? ` (gym: ${event.gymId})` : ''}`);
            }

            // TODO: Implement proper audit logging in task 3.1
        } catch (error) {
            // Don't throw on logging errors to avoid breaking the main flow
            console.error('Failed to log permission check:', error);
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
    }): Promise<void> {
        try {
            // In a real implementation, this would write to a security audit log table
            // For now, we'll use console logging
            console.warn(`[SECURITY VIOLATION] User ${event.userId} failed ${event.action} on ${event.resource}${event.gymId ? ` (gym: ${event.gymId})` : ''}: ${event.error}`);

            // TODO: Implement proper security violation logging in task 3.1
        } catch (error) {
            // Don't throw on logging errors
            console.error('Failed to log security violation:', error);
        }
    }
}

/**
 * Custom SecurityError class for structured error handling
 */
class SecurityError extends Error {
    public readonly code: SecurityErrorCode;
    public readonly requiredRole?: string;
    public readonly requiredPermissions?: string[];
    public readonly currentRole?: string;
    public readonly currentPermissions?: string[];
    public readonly gymId?: string;
    public readonly resourceId?: string;

    constructor(errorInfo: {
        code: SecurityErrorCode;
        message: string;
        requiredRole?: string;
        requiredPermissions?: string[];
        currentRole?: string;
        currentPermissions?: string[];
        gymId?: string;
        resourceId?: string;
    }) {
        super(errorInfo.message);
        this.name = 'SecurityError';
        this.code = errorInfo.code;
        this.requiredRole = errorInfo.requiredRole;
        this.requiredPermissions = errorInfo.requiredPermissions;
        this.currentRole = errorInfo.currentRole;
        this.currentPermissions = errorInfo.currentPermissions;
        this.gymId = errorInfo.gymId;
        this.resourceId = errorInfo.resourceId;
    }
}

// Export singleton instance
export const permissionService = new PermissionService();