import { Permission } from '@/types/permissions';
import { GymRole, PlatformRole } from '@/types/types';
import { getPermissionCache } from '../cache/permissionCache';
import { PermissionService } from './permissionService';

/**
 * Cache-aware wrapper for PermissionService
 * Provides transparent caching layer for all permission operations
 */
export class CachedPermissionService extends PermissionService {
    private cache = getPermissionCache();

    /**
     * Initialize the cache connection
     */
    async initializeCache(): Promise<void> {
        await this.cache.connect();
    }

    // =====================================
    // Platform Permission Methods with Caching
    // =====================================

    /**
     * Check platform permission with caching
     */
    async hasPlatformPermission(userId: string, permission: string): Promise<boolean> {
        // Try cache first
        const cached = await this.cache.getCachedPlatformPermission(userId, permission);
        if (cached !== null) {
            return cached;
        }

        // Cache miss - fetch from database
        const result = await super.hasPlatformPermission(userId, permission);

        // Cache the result
        await this.cache.cachePlatformPermission(userId, permission, result);

        return result;
    }

    /**
     * Validate platform role with caching
     */
    async validatePlatformRole(userId: string, requiredRole: PlatformRole): Promise<boolean> {
        // Try cache first
        const cached = await this.cache.getCachedPlatformRole(userId, requiredRole);
        if (cached !== null) {
            return cached;
        }

        // Cache miss - fetch from database
        const result = await super.validatePlatformRole(userId, requiredRole);

        // Cache the result
        await this.cache.cachePlatformRole(userId, requiredRole, result);

        return result;
    }

    // =====================================
    // Gym Permission Methods with Caching
    // =====================================

    /**
     * Check gym permission with caching
     */
    async hasGymPermission(userId: string, gymId: string, permission: string): Promise<boolean> {
        // Try cache first
        const cached = await this.cache.getCachedGymPermission(userId, gymId, permission);
        if (cached !== null) {
            return cached;
        }

        // Cache miss - fetch from database
        const result = await super.hasGymPermission(userId, gymId, permission);

        // Cache the result
        await this.cache.cacheGymPermission(userId, gymId, permission, result);

        return result;
    }

    /**
     * Validate gym role with caching
     */
    async validateGymRole(userId: string, gymId: string, requiredRole: GymRole): Promise<boolean> {
        // Try cache first
        const cached = await this.cache.getCachedGymRole(userId, gymId, requiredRole);
        if (cached !== null) {
            return cached;
        }

        // Cache miss - fetch from database
        const result = await super.validateGymRole(userId, gymId, requiredRole);

        // Cache the result
        await this.cache.cacheGymRole(userId, gymId, requiredRole, result);

        return result;
    }

    // =====================================
    // Resource Permission Methods with Caching
    // =====================================

    /**
     * Check resource permission with caching
     */
    async hasResourcePermission(
        userId: string,
        resourceType: string,
        resourceId: string,
        action: string
    ): Promise<boolean> {
        // Try cache first
        const cached = await this.cache.getCachedResourcePermission(userId, resourceType, resourceId, action);
        if (cached !== null) {
            return cached;
        }

        // Cache miss - fetch from database
        const result = await super.hasResourcePermission(userId, resourceType, resourceId, action);

        // Cache the result
        await this.cache.cacheResourcePermission(userId, resourceType, resourceId, action, result);

        return result;
    }

    // =====================================
    // User Permissions with Caching
    // =====================================

    /**
     * Get user permissions with caching
     */
    async getUserPermissions(userId: string, gymId?: string): Promise<Permission[]> {
        // Try cache first
        const cached = await this.cache.getCachedUserPermissions(userId, gymId);
        if (cached !== null) {
            return cached;
        }

        // Cache miss - fetch from database
        const result = await super.getUserPermissions(userId, gymId);

        // Cache the result
        await this.cache.cacheUserPermissions(userId, gymId, result);

        return result;
    }

    // =====================================
    // Cache Management Methods
    // =====================================

    /**
     * Invalidate user's cached permissions when roles change
     */
    async invalidateUserCache(userId: string, gymId?: string): Promise<void> {
        await this.cache.invalidateOnRoleChange(userId, gymId);
    }

    /**
     * Invalidate gym-specific cached permissions
     */
    async invalidateGymCache(gymId: string): Promise<void> {
        await this.cache.invalidateGymPermissions(gymId);
    }

    /**
     * Warm cache for frequently accessed permissions
     */
    async warmUserCache(userId: string, gymIds: string[]): Promise<void> {
        await this.cache.warmFrequentPermissions(userId, gymIds);
    }

    /**
     * Get cache statistics for monitoring
     */
    async getCacheStats(): Promise<{
        totalKeys: number;
        memoryUsage: string;
        hitRate: number;
        keysByType: Record<string, number>;
    }> {
        return await this.cache.getCacheStats();
    }

    /**
     * Get cache health status
     */
    async getCacheHealth(): Promise<{
        connected: boolean;
        latency: number;
        memoryUsage: number;
        keyCount: number;
    }> {
        return await this.cache.getHealthStatus();
    }

    // =====================================
    // Batch Operations with Caching
    // =====================================

    /**
     * Batch validate multiple permissions with caching
     */
    async batchValidatePermissions(
        userId: string,
        permissions: Array<{
            type: 'platform' | 'gym' | 'resource';
            permission?: string;
            role?: PlatformRole | GymRole;
            gymId?: string;
            resourceType?: string;
            resourceId?: string;
            action?: string;
        }>
    ): Promise<Record<string, boolean>> {
        const results: Record<string, boolean> = {};
        const uncachedChecks: Array<{ key: string; check: () => Promise<boolean> }> = [];

        // Check cache for all permissions first
        for (const perm of permissions) {
            let key: string;
            let cached: boolean | null = null;

            if (perm.type === 'platform' && perm.permission) {
                key = `platform:${perm.permission}`;
                cached = await this.cache.getCachedPlatformPermission(userId, perm.permission);
            } else if (perm.type === 'platform' && perm.role) {
                key = `platform:role:${perm.role}`;
                cached = await this.cache.getCachedPlatformRole(userId, perm.role as PlatformRole);
            } else if (perm.type === 'gym' && perm.gymId && perm.permission) {
                key = `gym:${perm.gymId}:${perm.permission}`;
                cached = await this.cache.getCachedGymPermission(userId, perm.gymId, perm.permission);
            } else if (perm.type === 'gym' && perm.gymId && perm.role) {
                key = `gym:${perm.gymId}:role:${perm.role}`;
                cached = await this.cache.getCachedGymRole(userId, perm.gymId, perm.role as GymRole);
            } else if (perm.type === 'resource' && perm.resourceType && perm.resourceId && perm.action) {
                key = `resource:${perm.resourceType}:${perm.resourceId}:${perm.action}`;
                cached = await this.cache.getCachedResourcePermission(userId, perm.resourceType, perm.resourceId, perm.action);
            } else {
                continue; // Skip invalid permission configurations
            }

            if (cached !== null) {
                results[key] = cached;
            } else {
                // Add to uncached checks
                if (perm.type === 'platform' && perm.permission) {
                    uncachedChecks.push({
                        key,
                        check: () => this.hasPlatformPermission(userId, perm.permission!)
                    });
                } else if (perm.type === 'platform' && perm.role) {
                    uncachedChecks.push({
                        key,
                        check: () => this.validatePlatformRole(userId, perm.role as PlatformRole)
                    });
                } else if (perm.type === 'gym' && perm.gymId && perm.permission) {
                    uncachedChecks.push({
                        key,
                        check: () => this.hasGymPermission(userId, perm.gymId!, perm.permission!)
                    });
                } else if (perm.type === 'gym' && perm.gymId && perm.role) {
                    uncachedChecks.push({
                        key,
                        check: () => this.validateGymRole(userId, perm.gymId!, perm.role as GymRole)
                    });
                } else if (perm.type === 'resource' && perm.resourceType && perm.resourceId && perm.action) {
                    uncachedChecks.push({
                        key,
                        check: () => this.hasResourcePermission(userId, perm.resourceType!, perm.resourceId!, perm.action!)
                    });
                }
            }
        }

        // Execute uncached checks in parallel
        const uncachedResults = await Promise.allSettled(
            uncachedChecks.map(async ({ key, check }) => ({
                key,
                result: await check()
            }))
        );

        // Process uncached results
        for (const result of uncachedResults) {
            if (result.status === 'fulfilled') {
                results[result.value.key] = result.value.result;
            } else {
                // Log error but don't fail the entire batch
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Batch permission check failed for key ${result.reason}`);
            }
        }

        return results;
    }

    // =====================================
    // Cache Warming Strategies
    // =====================================

    /**
     * Warm cache for a new user session
     */
    async warmUserSessionCache(userId: string): Promise<void> {
        try {
            // Get user's gym memberships
            const memberships = await super.getUserGymMemberships(userId);
            const gymIds = memberships.map(m => m.gymId);

            // Warm frequently accessed permissions
            await this.warmUserCache(userId, gymIds);

            // Pre-load user permissions for each gym
            for (const gymId of gymIds) {
                await this.getUserPermissions(userId, gymId);
            }

            // Pre-load platform permissions
            await this.getUserPermissions(userId);
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error warming user session cache:', error);
            // Don't throw - cache warming is optional
        }
    }

    /**
     * Warm cache for gym-specific operations
     */
    async warmGymCache(gymId: string, userIds: string[]): Promise<void> {
        try {
            const commonPermissions = [
                'workout.read',
                'workout.write',
                'member.read',
                'class.read',
                'attendance.read'
            ];

            // Warm permissions for all users in the gym
            for (const userId of userIds) {
                for (const permission of commonPermissions) {
                    // This will cache the result
                    await this.hasGymPermission(userId, gymId, permission);
                }
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error warming gym cache:', error);
            // Don't throw - cache warming is optional
        }
    }

    // =====================================
    // Cache Monitoring and Maintenance
    // =====================================

    /**
     * Monitor cache performance and log metrics
     */
    async monitorCachePerformance(): Promise<void> {
        try {
            const stats = await this.getCacheStats();
            const health = await this.getCacheHealth();

            console.log('Permission cache performance:', {
                hitRate: `${stats.hitRate.toFixed(2)}%`,
                totalKeys: stats.totalKeys,
                memoryUsage: stats.memoryUsage,
                latency: `${health.latency}ms`,
                connected: health.connected,
                keyDistribution: stats.keysByType
            });

            // Alert if performance is degraded
            if (stats.hitRate < 0.8) {
                console.warn('Permission cache hit rate is low:', stats.hitRate);
            }

            if (health.latency > 100) {
                console.warn('Permission cache latency is high:', health.latency + 'ms');
            }

            if (!health.connected) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Permission cache is disconnected');
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error monitoring cache performance:', error);
        }
    }
}

// =====================================
// Factory and Singleton
// =====================================

let cachedPermissionServiceInstance: CachedPermissionService | null = null;

/**
 * Get singleton instance of cached permission service
 */
export function getCachedPermissionService(): CachedPermissionService {
    if (!cachedPermissionServiceInstance) {
        cachedPermissionServiceInstance = new CachedPermissionService();
    }
    return cachedPermissionServiceInstance;
}

/**
 * Initialize cached permission service
 */
export async function initializeCachedPermissionService(): Promise<void> {
    const service = getCachedPermissionService();
    // Initialize cache connection if needed
    await service.initializeCache();
}
