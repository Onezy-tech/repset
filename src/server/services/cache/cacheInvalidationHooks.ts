import { GymRole, PlatformRole } from '@/types/types';
import { getPermissionCache } from './permissionCache';

/**
 * Cache invalidation hooks for permission system
 * Automatically invalidates cached permissions when roles or memberships change
 */
export class CacheInvalidationHooks {
    private cache = getPermissionCache();

    // =====================================
    // User Role Change Hooks
    // =====================================

    /**
     * Hook called when user's platform role changes
     */
    async onPlatformRoleChange(userId: string, oldRole?: PlatformRole, newRole?: PlatformRole): Promise<void> {
        try {
            // Invalidate all platform permissions for the user
            await this.cache.invalidatePlatformPermissions(userId);

            // If role was elevated to admin/superadmin, invalidate gym permissions too
            // as platform roles can override gym permissions
            if (newRole === PlatformRole.ADMIN || newRole === PlatformRole.SUPERADMIN) {
                await this.cache.invalidateUserPermissions(userId);
            }

            } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error invalidating platform permissions for user ${userId}:`, error);
        }
    }

    /**
     * Hook called when user's gym role changes
     */
    async onGymRoleChange(
        userId: string,
        gymId: string,
        oldRole?: GymRole,
        newRole?: GymRole
    ): Promise<void> {
        try {
            // Invalidate gym-specific permissions for the user
            await this.cache.invalidateUserGymPermissions(userId, gymId);

            } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error invalidating gym permissions for user ${userId} in gym ${gymId}:`, error);
        }
    }

    /**
     * Hook called when user is added to a gym
     */
    async onUserAddedToGym(userId: string, gymId: string, role: GymRole): Promise<void> {
        try {
            // No need to invalidate since there shouldn't be cached permissions yet
            // But we can warm the cache for common permissions
            await this.warmNewMemberCache(userId, gymId, role);

            } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error warming cache for new gym member ${userId} in gym ${gymId}:`, error);
        }
    }

    /**
     * Hook called when user is removed from a gym
     */
    async onUserRemovedFromGym(userId: string, gymId: string): Promise<void> {
        try {
            // Invalidate all gym-specific permissions for the user
            await this.cache.invalidateUserGymPermissions(userId, gymId);

            } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error invalidating permissions for removed user ${userId} from gym ${gymId}:`, error);
        }
    }

    // =====================================
    // Resource Change Hooks
    // =====================================

    /**
     * Hook called when a resource is created
     */
    async onResourceCreated(resourceType: string, resourceId: string, ownerId?: string): Promise<void> {
        try {
            // No cached permissions should exist for new resources
            // But we can pre-warm owner permissions if specified
            if (ownerId) {
                await this.warmResourceOwnerCache(ownerId, resourceType, resourceId);
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error handling resource creation for ${resourceType}:${resourceId}:`, error);
        }
    }

    /**
     * Hook called when a resource is updated (ownership or permissions change)
     */
    async onResourceUpdated(resourceType: string, resourceId: string, changes: {
        ownerChanged?: boolean;
        permissionsChanged?: boolean;
        newOwnerId?: string;
        oldOwnerId?: string;
    }): Promise<void> {
        try {
            // Invalidate all cached permissions for this resource
            await this.cache.invalidateResourcePermissions(resourceType, resourceId);

            // If ownership changed, warm cache for new owner
            if (changes.ownerChanged && changes.newOwnerId) {
                await this.warmResourceOwnerCache(changes.newOwnerId, resourceType, resourceId);
            }

            } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error handling resource update for ${resourceType}:${resourceId}:`, error);
        }
    }

    /**
     * Hook called when a resource is deleted
     */
    async onResourceDeleted(resourceType: string, resourceId: string): Promise<void> {
        try {
            // Invalidate all cached permissions for this resource
            await this.cache.invalidateResourcePermissions(resourceType, resourceId);

            } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error handling resource deletion for ${resourceType}:${resourceId}:`, error);
        }
    }

    // =====================================
    // Gym Status Change Hooks
    // =====================================

    /**
     * Hook called when gym status changes (active/inactive)
     */
    async onGymStatusChange(gymId: string, oldStatus: string, newStatus: string): Promise<void> {
        try {
            // If gym becomes inactive, invalidate all permissions for that gym
            if (newStatus !== 'ACTIVE') {
                await this.cache.invalidateGymPermissions(gymId);
                }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error handling gym status change for gym ${gymId}:`, error);
        }
    }

    // =====================================
    // Bulk Operations
    // =====================================

    /**
     * Hook called when bulk role changes occur (e.g., gym admin promoting multiple users)
     */
    async onBulkRoleChange(changes: Array<{
        userId: string;
        gymId?: string;
        oldRole?: PlatformRole | GymRole;
        newRole?: PlatformRole | GymRole;
        type: 'platform' | 'gym';
    }>): Promise<void> {
        try {
            // Group changes by type for efficient invalidation
            const platformChanges = changes.filter(c => c.type === 'platform');
            const gymChanges = changes.filter(c => c.type === 'gym');

            // Process platform changes
            for (const change of platformChanges) {
                await this.onPlatformRoleChange(
                    change.userId,
                    change.oldRole as PlatformRole,
                    change.newRole as PlatformRole
                );
            }

            // Process gym changes
            for (const change of gymChanges) {
                if (change.gymId) {
                    await this.onGymRoleChange(
                        change.userId,
                        change.gymId,
                        change.oldRole as GymRole,
                        change.newRole as GymRole
                    );
                }
            }

            } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error handling bulk role changes:', error);
        }
    }

    /**
     * Hook called when multiple users are added/removed from a gym
     */
    async onBulkGymMembershipChange(gymId: string, changes: Array<{
        userId: string;
        action: 'added' | 'removed';
        role?: GymRole;
    }>): Promise<void> {
        try {
            for (const change of changes) {
                if (change.action === 'added' && change.role) {
                    await this.onUserAddedToGym(change.userId, gymId, change.role);
                } else if (change.action === 'removed') {
                    await this.onUserRemovedFromGym(change.userId, gymId);
                }
            }

            } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error handling bulk membership changes for gym ${gymId}:`, error);
        }
    }

    // =====================================
    // Cache Warming Helpers
    // =====================================

    /**
     * Warm cache for new gym member
     */
    private async warmNewMemberCache(userId: string, gymId: string, role: GymRole): Promise<void> {
        const commonPermissions = this.getCommonPermissionsForRole(role);

        for (const permission of commonPermissions) {
            const key = `user:${userId}:gym:${gymId}:permission:${permission}`;
            // Pre-cache permission with null value to indicate it should be checked
            await this.cache.cacheGymPermission(userId, gymId, permission, false, 7200);
        }
    }

    /**
     * Warm cache for resource owner
     */
    private async warmResourceOwnerCache(userId: string, resourceType: string, resourceId: string): Promise<void> {
        const ownerActions = ['read', 'write', 'delete', 'share'];

        for (const action of ownerActions) {
            const key = `user:${userId}:resource:${resourceType}:${resourceId}:${action}`;
            // Pre-cache resource permission for owner (owners typically have full access)
            await this.cache.cacheResourcePermission(userId, resourceType, resourceId, action, true, 3600);
        }
    }

    /**
     * Get common permissions based on role
     */
    private getCommonPermissionsForRole(role: GymRole): string[] {
        const basePermissions = ['workout.read', 'member.read', 'class.read'];

        switch (role) {
            case GymRole.ADMIN:
                return [
                    ...basePermissions,
                    'workout.write',
                    'workout.delete',
                    'member.write',
                    'member.delete',
                    'class.write',
                    'class.delete',
                    'attendance.read',
                    'attendance.write',
                    'gym.manage'
                ];
            case GymRole.STAFF:
                return [
                    ...basePermissions,
                    'workout.write',
                    'member.write',
                    'class.write',
                    'attendance.read',
                    'attendance.write'
                ];
            case GymRole.MEMBER:
            default:
                return basePermissions;
        }
    }

    // =====================================
    // Manual Cache Management
    // =====================================

    /**
     * Manually invalidate all permissions for a user (emergency use)
     */
    async invalidateAllUserPermissions(userId: string): Promise<void> {
        try {
            await this.cache.invalidateUserPermissions(userId);
            } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error manually invalidating permissions for user ${userId}:`, error);
        }
    }

    /**
     * Manually invalidate all permissions for a gym (emergency use)
     */
    async invalidateAllGymPermissions(gymId: string): Promise<void> {
        try {
            await this.cache.invalidateGymPermissions(gymId);
            } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error manually invalidating permissions for gym ${gymId}:`, error);
        }
    }
}

// =====================================
// Singleton and Factory
// =====================================

let cacheInvalidationHooksInstance: CacheInvalidationHooks | null = null;

/**
 * Get singleton instance of cache invalidation hooks
 */
export function getCacheInvalidationHooks(): CacheInvalidationHooks {
    if (!cacheInvalidationHooksInstance) {
        cacheInvalidationHooksInstance = new CacheInvalidationHooks();
    }
    return cacheInvalidationHooksInstance;
}

/**
 * Convenience functions for common invalidation scenarios
 */
export const cacheHooks = {
    onPlatformRoleChange: (userId: string, oldRole?: PlatformRole, newRole?: PlatformRole) =>
        getCacheInvalidationHooks().onPlatformRoleChange(userId, oldRole, newRole),

    onGymRoleChange: (userId: string, gymId: string, oldRole?: GymRole, newRole?: GymRole) =>
        getCacheInvalidationHooks().onGymRoleChange(userId, gymId, oldRole, newRole),

    onUserAddedToGym: (userId: string, gymId: string, role: GymRole) =>
        getCacheInvalidationHooks().onUserAddedToGym(userId, gymId, role),

    onUserRemovedFromGym: (userId: string, gymId: string) =>
        getCacheInvalidationHooks().onUserRemovedFromGym(userId, gymId),

    onResourceUpdated: (resourceType: string, resourceId: string, changes: any) =>
        getCacheInvalidationHooks().onResourceUpdated(resourceType, resourceId, changes),

    onGymStatusChange: (gymId: string, oldStatus: string, newStatus: string) =>
        getCacheInvalidationHooks().onGymStatusChange(gymId, oldStatus, newStatus),

    invalidateUser: (userId: string) =>
        getCacheInvalidationHooks().invalidateAllUserPermissions(userId),

    invalidateGym: (gymId: string) =>
        getCacheInvalidationHooks().invalidateAllGymPermissions(gymId)
};