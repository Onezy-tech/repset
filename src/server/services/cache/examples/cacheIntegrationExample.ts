/**
 * Example integration of the permission caching system
 * This file demonstrates how to integrate caching into your application
 */

import { GymRole, PlatformRole } from '@/types/types';
import { getCachedPermissionService } from '../../permission/cachedPermissionService';
import { checkCacheHealth, initializeCacheSystem } from '../cacheInitializer';
import { cacheHooks } from '../cacheInvalidationHooks';
import { getCacheWarmingService } from '../cacheWarmingService';

// =====================================
// Application Startup Integration
// =====================================

/**
 * Example: Initialize caching during application startup
 */
export async function initializeApp() {
    try {
        // Initialize cache system
        await initializeCacheSystem();

        // Set up health monitoring
        setInterval(async () => {
            const health = await checkCacheHealth();
            if (!health.healthy) {
                }
        }, 60000); // Check every minute

        } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Application initialization failed:', error);
    }
}

// =====================================
// User Authentication Integration
// =====================================

/**
 * Example: Warm cache when user logs in
 */
export async function onUserLogin(userId: string) {
    try {
        const permissionService = getCachedPermissionService();
        const warmingService = getCacheWarmingService();

        // Warm user session cache in background
        warmingService.warmUserSessionCache(userId).catch(error => {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Failed to warm cache for user ${userId}:`, error);
        });

        } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error during user login cache warming:', error);
    }
}

/**
 * Example: Clear cache when user logs out
 */
export async function onUserLogout(userId: string) {
    try {
        const permissionService = getCachedPermissionService();

        // Optionally clear user's cached permissions
        await permissionService.invalidateUserCache(userId);

        } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error during user logout cache cleanup:', error);
    }
}

// =====================================
// Role Management Integration
// =====================================

/**
 * Example: Update user's platform role with cache invalidation
 */
export async function updateUserPlatformRole(
    userId: string,
    newRole: PlatformRole,
    oldRole?: PlatformRole
) {
    try {
        // Update role in database (your existing logic)
        // await updateUserRoleInDatabase(userId, newRole);

        // Invalidate cached permissions
        await cacheHooks.onPlatformRoleChange(userId, oldRole, newRole);

        } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error updating platform role:', error);
        throw error;
    }
}

/**
 * Example: Update user's gym role with cache invalidation
 */
export async function updateUserGymRole(
    userId: string,
    gymId: string,
    newRole: GymRole,
    oldRole?: GymRole
) {
    try {
        // Update role in database (your existing logic)
        // await updateGymRoleInDatabase(userId, gymId, newRole);

        // Invalidate cached permissions
        await cacheHooks.onGymRoleChange(userId, gymId, oldRole, newRole);

        } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error updating gym role:', error);
        throw error;
    }
}

/**
 * Example: Add user to gym with cache warming
 */
export async function addUserToGym(userId: string, gymId: string, role: GymRole) {
    try {
        // Add user to gym in database (your existing logic)
        // await addUserToGymInDatabase(userId, gymId, role);

        // Warm cache for new gym member
        await cacheHooks.onUserAddedToGym(userId, gymId, role);

        } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error adding user to gym:', error);
        throw error;
    }
}

/**
 * Example: Remove user from gym with cache invalidation
 */
export async function removeUserFromGym(userId: string, gymId: string) {
    try {
        // Remove user from gym in database (your existing logic)
        // await removeUserFromGymInDatabase(userId, gymId);

        // Invalidate cached permissions
        await cacheHooks.onUserRemovedFromGym(userId, gymId);

        } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error removing user from gym:', error);
        throw error;
    }
}

// =====================================
// Resource Management Integration
// =====================================

/**
 * Example: Update resource ownership with cache invalidation
 */
export async function updateResourceOwnership(
    resourceType: string,
    resourceId: string,
    newOwnerId: string,
    oldOwnerId?: string
) {
    try {
        // Update resource ownership in database (your existing logic)
        // await updateResourceOwnerInDatabase(resourceType, resourceId, newOwnerId);

        // Invalidate cached permissions for this resource
        await cacheHooks.onResourceUpdated(resourceType, resourceId, {
            ownerChanged: true,
            newOwnerId,
            oldOwnerId
        });

        } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error updating resource ownership:', error);
        throw error;
    }
}

/**
 * Example: Delete resource with cache invalidation
 */
export async function deleteResource(resourceType: string, resourceId: string) {
    try {
        // Delete resource from database (your existing logic)
        // await deleteResourceFromDatabase(resourceType, resourceId);

        // Invalidate cached permissions
        await cacheHooks.onResourceUpdated(resourceType, resourceId, { permissionsChanged: true });

        } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error deleting resource:', error);
        throw error;
    }
}

// =====================================
// Gym Management Integration
// =====================================

/**
 * Example: Update gym status with cache invalidation
 */
export async function updateGymStatus(gymId: string, newStatus: string, oldStatus: string) {
    try {
        // Update gym status in database (your existing logic)
        // await updateGymStatusInDatabase(gymId, newStatus);

        // Invalidate cached permissions if gym becomes inactive
        await cacheHooks.onGymStatusChange(gymId, oldStatus, newStatus);

        } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error updating gym status:', error);
        throw error;
    }
}

// =====================================
// Permission Checking Examples
// =====================================

/**
 * Example: Check user permissions with caching
 */
export async function checkUserPermissions(userId: string, gymId?: string) {
    try {
        const permissionService = getCachedPermissionService();

        // Check platform permissions (will use cache if available)
        const canManageUsers = await permissionService.hasPlatformPermission(userId, 'user.manage');
        const isAdmin = await permissionService.validatePlatformRole(userId, PlatformRole.ADMIN);

        if (gymId) {
            // Check gym-specific permissions (will use cache if available)
            const canManageWorkouts = await permissionService.hasGymPermission(userId, gymId, 'workout.manage');
            const isGymAdmin = await permissionService.validateGymRole(userId, gymId, GymRole.ADMIN);

            return {
                platform: { canManageUsers, isAdmin },
                gym: { canManageWorkouts, isGymAdmin }
            };
        }

        return {
            platform: { canManageUsers, isAdmin }
        };
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error checking user permissions:', error);
        return null;
    }
}

/**
 * Example: Batch permission checking
 */
export async function batchCheckPermissions(userId: string, gymId: string) {
    try {
        const permissionService = getCachedPermissionService();

        const permissions = [
            { type: 'platform' as const, permission: 'user.read' },
            { type: 'platform' as const, role: PlatformRole.ADMIN },
            { type: 'gym' as const, gymId, permission: 'workout.read' },
            { type: 'gym' as const, gymId, permission: 'workout.write' },
            { type: 'gym' as const, gymId, role: GymRole.STAFF },
            { type: 'resource' as const, resourceType: 'workout', resourceId: 'workout123', action: 'read' }
        ];

        const results = await permissionService.batchValidatePermissions(userId, permissions);

        return results;
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error in batch permission check:', error);
        return {};
    }
}

// =====================================
// Cache Monitoring Examples
// =====================================

/**
 * Example: Monitor cache performance
 */
export async function monitorCachePerformance() {
    try {
        const permissionService = getCachedPermissionService();

        // Get cache statistics
        const stats = await permissionService.getCacheStats();
        const health = await permissionService.getCacheHealth();

        .toFixed(2)}%`,
            totalKeys: stats.totalKeys,
            memoryUsage: stats.memoryUsage,
            latency: `${health.latency}ms`,
            connected: health.connected,
            keyDistribution: stats.keysByType
        });

        // Alert on performance issues
        if (stats.hitRate < 0.8) {
            }

        if (health.latency > 50) {
            }

        if (!health.connected) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('❌ Cache is disconnected');
        }

        return { stats, health };
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error monitoring cache performance:', error);
        return null;
    }
}

/**
 * Example: Set up periodic cache monitoring
 */
export function setupCacheMonitoring() {
    // Monitor cache performance every 5 minutes
    setInterval(async () => {
        await monitorCachePerformance();
    }, 5 * 60 * 1000);

    // Perform cache health check every minute
    setInterval(async () => {
        const health = await checkCacheHealth();
        if (!health.healthy) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Cache health check failed:', health.errors);
        }
    }, 60 * 1000);

    }

// =====================================
// Emergency Cache Management
// =====================================

/**
 * Example: Emergency cache invalidation
 */
export async function emergencyCacheInvalidation(type: 'user' | 'gym', id: string) {
    try {
        if (type === 'user') {
            await cacheHooks.invalidateUser(id);
            } else if (type === 'gym') {
            await cacheHooks.invalidateGym(id);
            }
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error during emergency cache invalidation:', error);
    }
}

/**
 * Example: Manual cache warming for high-traffic periods
 */
export async function manualCacheWarming() {
    try {
        const warmingService = getCacheWarmingService();

        // Warm cache for upcoming high-traffic period
        await warmingService.scheduledCacheWarming();

        } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error during manual cache warming:', error);
    }
}

// =====================================
// Usage Examples in Route Handlers
// =====================================

/**
 * Example: tRPC procedure with caching
 */
export const exampleTRPCProcedure = {
    // This would be inside your tRPC router
    getUserPermissions: async ({ input, ctx }: { input: { gymId?: string }, ctx: { userId: string } }) => {
        try {
            const permissionService = getCachedPermissionService();

            // This will use cache if available, otherwise fetch from database
            const permissions = await permissionService.getUserPermissions(ctx.userId, input.gymId);

            return {
                success: true,
                permissions
            };
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error getting user permissions:', error);
            throw new Error('Failed to get user permissions');
        }
    },

    // Example of checking permissions before allowing action
    updateWorkout: async ({ input, ctx }: { input: { workoutId: string, data: any }, ctx: { userId: string, gymId: string } }) => {
        try {
            const permissionService = getCachedPermissionService();

            // Check permission (will use cache if available)
            const hasPermission = await permissionService.hasGymPermission(
                ctx.userId,
                ctx.gymId,
                'workout.write'
            );

            if (!hasPermission) {
                throw new Error('Insufficient permissions to update workout');
            }

            // Proceed with workout update
            // ... your workout update logic

            return { success: true };
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error updating workout:', error);
            throw error;
        }
    }
};

// =====================================
// Testing Helpers
// =====================================

/**
 * Example: Test cache functionality
 */
export async function testCacheIntegration() {
    try {
        const permissionService = getCachedPermissionService();
        const userId = 'test-user-123';
        const gymId = 'test-gym-456';

        // Test 1: Check permission (should hit database)
        console.time('First permission check (database)');
        const result1 = await permissionService.hasGymPermission(userId, gymId, 'workout.read');
        console.timeEnd('First permission check (database)');

        // Test 2: Check same permission (should hit cache)
        console.time('Second permission check (cache)');
        const result2 = await permissionService.hasGymPermission(userId, gymId, 'workout.read');
        console.timeEnd('Second permission check (cache)');

        // Test 3: Invalidate and check again
        await permissionService.invalidateUserCache(userId, gymId);

        console.time('Third permission check (after invalidation)');
        const result3 = await permissionService.hasGymPermission(userId, gymId, 'workout.read');
        console.timeEnd('Third permission check (after invalidation)');

        return true;
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Cache integration test failed:', error);
        return false;
    }
}