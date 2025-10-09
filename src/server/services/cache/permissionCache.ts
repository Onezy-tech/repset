import { Permission } from '@/server/types/permission';
import { GymRole, PlatformRole } from '@/types/types';
import { RedisClientType, createClient } from 'redis';

// Import Upstash Redis with type assertion to avoid module resolution issues
let Redis: any = null;
let upstashAvailable = false;

try {
    Redis = require('@upstash/redis').Redis;
    upstashAvailable = true;
} catch (error) {
    // Upstash Redis not available, will use fallback mode
    upstashAvailable = false;
}

/**
 * Redis-based permission caching system for performance optimization
 * Implements efficient caching, cache warming, and invalidation for permission validation
 */
export class PermissionCache {
    private client: RedisClientType | any;
    private isUpstash: boolean;
    private isConnected = false;
    private readonly keyPrefix = 'perm:';
    private readonly defaultTTL = 3600; // 1 hour in seconds
    private readonly warmupTTL = 7200; // 2 hours for warmed cache

    constructor() {
        // Check if we should use Upstash Redis
        if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN && upstashAvailable && Redis) {
            this.isUpstash = true;
            this.client = new Redis({
                url: process.env.UPSTASH_REDIS_REST_URL,
                token: process.env.UPSTASH_REDIS_REST_TOKEN,
            });
            this.isConnected = true; // Upstash is always "connected" via REST
            } else if (process.env.REDIS_URL) {
            // Use standard Redis only if REDIS_URL is explicitly set
            this.isUpstash = false;
            this.client = createClient({
                url: process.env.REDIS_URL,
                socket: {
                    reconnectStrategy: (retries) => Math.min(retries * 50, 500)
                }
            });

            this.client.on('error', (err: Error) => {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Redis Client Error:', err);
            });

            this.client.on('connect', () => {
                this.isConnected = true;
            });

            this.client.on('disconnect', () => {
                this.isConnected = false;
            });
        } else {
            // No Redis configuration available - use fallback mode
            this.isUpstash = false;
            this.client = null;
            this.isConnected = false;
        }
    }

    /**
     * Initialize Redis connection
     */
    async connect(): Promise<void> {
        if (this.isUpstash) {
            // Upstash doesn't need explicit connection
            this.isConnected = true;
            return;
        }

        if (!this.client) {
            // No client available - running in fallback mode
            this.isConnected = false;
            return;
        }

        if (!this.isConnected) {
            try {
                await (this.client as RedisClientType).connect();
                this.isConnected = true;
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to connect to Redis:', error);
                this.isConnected = false;
                throw error;
            }
        }
    }

    /**
     * Check connection and reconnect if needed
     */
    async ensureConnection(): Promise<boolean> {
        if (!this.client) {
            // No client available - running in fallback mode
            return false;
        }

        if (this.isUpstash) {
            // For Upstash, test with a simple ping
            try {
                await this.client.ping();
                this.isConnected = true;
                return true;
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Upstash Redis ping failed:', error);
                this.isConnected = false;
                return false;
            }
        }

        if (this.isConnected) {
            try {
                await (this.client as RedisClientType).ping();
                return true;
            } catch (error) {
                this.isConnected = false;
            }
        }

        try {
            await this.connect();
            return true;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to reconnect to Redis:', error);
            return false;
        }
    }

    /**
     * Disconnect from Redis
     */
    async disconnect(): Promise<void> {
        if (this.isUpstash || !this.client) {
            // Upstash doesn't need explicit disconnection, or no client available
            this.isConnected = false;
            return;
        }

        if (this.isConnected) {
            await (this.client as RedisClientType).disconnect();
        }
    }

    // =====================================
    // Platform Permission Caching
    // =====================================

    /**
     * Cache platform permission result
     */
    async cachePlatformPermission(
        userId: string,
        permission: string,
        hasPermission: boolean,
        ttl?: number
    ): Promise<void> {
        const key = this.buildPlatformPermissionKey(userId, permission);
        await this.setWithTTL(key, hasPermission, ttl);
    }

    /**
     * Get cached platform permission result
     */
    async getCachedPlatformPermission(userId: string, permission: string): Promise<boolean | null> {
        const key = this.buildPlatformPermissionKey(userId, permission);
        return await this.get<boolean>(key);
    }

    /**
     * Cache platform role validation result
     */
    async cachePlatformRole(
        userId: string,
        role: PlatformRole,
        hasRole: boolean,
        ttl?: number
    ): Promise<void> {
        const key = this.buildPlatformRoleKey(userId, role);
        await this.setWithTTL(key, hasRole, ttl);
    }

    /**
     * Get cached platform role validation result
     */
    async getCachedPlatformRole(userId: string, role: PlatformRole): Promise<boolean | null> {
        const key = this.buildPlatformRoleKey(userId, role);
        return await this.get<boolean>(key);
    }

    // =====================================
    // Gym Permission Caching
    // =====================================

    /**
     * Cache gym permission result
     */
    async cacheGymPermission(
        userId: string,
        gymId: string,
        permission: string,
        hasPermission: boolean,
        ttl?: number
    ): Promise<void> {
        const key = this.buildGymPermissionKey(userId, gymId, permission);
        await this.setWithTTL(key, hasPermission, ttl);
    }

    /**
     * Get cached gym permission result
     */
    async getCachedGymPermission(userId: string, gymId: string, permission: string): Promise<boolean | null> {
        const key = this.buildGymPermissionKey(userId, gymId, permission);
        return await this.get<boolean>(key);
    }

    /**
     * Cache gym role validation result
     */
    async cacheGymRole(
        userId: string,
        gymId: string,
        role: GymRole,
        hasRole: boolean,
        ttl?: number
    ): Promise<void> {
        const key = this.buildGymRoleKey(userId, gymId, role);
        await this.setWithTTL(key, hasRole, ttl);
    }

    /**
     * Get cached gym role validation result
     */
    async getCachedGymRole(userId: string, gymId: string, role: GymRole): Promise<boolean | null> {
        const key = this.buildGymRoleKey(userId, gymId, role);
        return await this.get<boolean>(key);
    }

    // =====================================
    // Resource Permission Caching
    // =====================================

    /**
     * Cache resource permission result
     */
    async cacheResourcePermission(
        userId: string,
        resourceType: string,
        resourceId: string,
        action: string,
        hasPermission: boolean,
        ttl?: number
    ): Promise<void> {
        const key = this.buildResourcePermissionKey(userId, resourceType, resourceId, action);
        await this.setWithTTL(key, hasPermission, ttl);
    }

    /**
     * Get cached resource permission result
     */
    async getCachedResourcePermission(
        userId: string,
        resourceType: string,
        resourceId: string,
        action: string
    ): Promise<boolean | null> {
        const key = this.buildResourcePermissionKey(userId, resourceType, resourceId, action);
        return await this.get<boolean>(key);
    }

    // =====================================
    // User Permissions Caching
    // =====================================

    /**
     * Cache user's complete permission set
     */
    async cacheUserPermissions(
        userId: string,
        gymId: string | undefined,
        permissions: Permission[],
        ttl?: number
    ): Promise<void> {
        const key = this.buildUserPermissionsKey(userId, gymId);
        await this.setWithTTL(key, permissions, ttl);
    }

    /**
     * Get cached user permissions
     */
    async getCachedUserPermissions(userId: string, gymId?: string): Promise<Permission[] | null> {
        const key = this.buildUserPermissionsKey(userId, gymId);
        return await this.get<Permission[]>(key);
    }

    // =====================================
    // Cache Invalidation
    // =====================================

    /**
     * Invalidate all cached permissions for a user
     */
    async invalidateUserPermissions(userId: string): Promise<void> {
        const pattern = `${this.keyPrefix}user:${userId}:*`;
        await this.deleteByPattern(pattern);
    }

    /**
     * Invalidate all cached permissions for a specific gym
     */
    async invalidateGymPermissions(gymId: string): Promise<void> {
        const pattern = `${this.keyPrefix}*:gym:${gymId}:*`;
        await this.deleteByPattern(pattern);
    }

    /**
     * Invalidate platform permissions for a user
     */
    async invalidatePlatformPermissions(userId: string): Promise<void> {
        const pattern = `${this.keyPrefix}user:${userId}:platform:*`;
        await this.deleteByPattern(pattern);
    }

    /**
     * Invalidate gym-specific permissions for a user
     */
    async invalidateUserGymPermissions(userId: string, gymId: string): Promise<void> {
        const pattern = `${this.keyPrefix}user:${userId}:gym:${gymId}:*`;
        await this.deleteByPattern(pattern);
    }

    /**
     * Invalidate resource permissions for a specific resource
     */
    async invalidateResourcePermissions(resourceType: string, resourceId: string): Promise<void> {
        const pattern = `${this.keyPrefix}*:resource:${resourceType}:${resourceId}:*`;
        await this.deleteByPattern(pattern);
    }

    /**
     * Invalidate all permissions when roles change
     */
    async invalidateOnRoleChange(userId: string, gymId?: string): Promise<void> {
        if (gymId) {
            // Invalidate gym-specific permissions
            await this.invalidateUserGymPermissions(userId, gymId);
        } else {
            // Invalidate all user permissions (platform role change)
            await this.invalidateUserPermissions(userId);
        }
    }

    // =====================================
    // Cache Warming
    // =====================================

    /**
     * Warm cache for frequently accessed permissions
     */
    async warmFrequentPermissions(userId: string, gymIds: string[]): Promise<void> {
        const commonPermissions = [
            'workout.read',
            'workout.write',
            'member.read',
            'class.read',
            'attendance.read'
        ];

        const commonRoles = [GymRole.MEMBER, GymRole.STAFF, GymRole.ADMIN];
        const platformRoles = [PlatformRole.USER, PlatformRole.ADMIN];

        // Warm platform permissions
        for (const permission of commonPermissions) {
            const key = this.buildPlatformPermissionKey(userId, permission);
            await this.setWithTTL(key, null, this.warmupTTL, true); // Mark as warmed
        }

        // Warm platform roles
        for (const role of platformRoles) {
            const key = this.buildPlatformRoleKey(userId, role);
            await this.setWithTTL(key, null, this.warmupTTL, true); // Mark as warmed
        }

        // Warm gym permissions and roles
        for (const gymId of gymIds) {
            for (const permission of commonPermissions) {
                const key = this.buildGymPermissionKey(userId, gymId, permission);
                await this.setWithTTL(key, null, this.warmupTTL, true); // Mark as warmed
            }

            for (const role of commonRoles) {
                const key = this.buildGymRoleKey(userId, gymId, role);
                await this.setWithTTL(key, null, this.warmupTTL, true); // Mark as warmed
            }
        }
    }

    /**
     * Check if cache entry is warmed (pre-loaded)
     */
    async isWarmed(key: string): Promise<boolean> {
        const warmKey = `${key}:warmed`;
        const warmed = await this.client.exists(warmKey);
        return warmed === 1;
    }

    // =====================================
    // Cache Statistics and Monitoring
    // =====================================

    /**
     * Get cache statistics
     */
    async getCacheStats(): Promise<{
        totalKeys: number;
        memoryUsage: string;
        hitRate: number;
        keysByType: Record<string, number>;
    }> {
        const info = await this.client.info('memory');
        const memoryUsage = this.parseMemoryInfo(info);

        const allKeys = await this.client.keys(`${this.keyPrefix}*`);
        const keysByType = this.categorizeKeys(allKeys);

        return {
            totalKeys: allKeys.length,
            memoryUsage,
            hitRate: await this.calculateHitRate(),
            keysByType
        };
    }

    /**
     * Get cache health status
     */
    async getHealthStatus(): Promise<{
        connected: boolean;
        latency: number;
        memoryUsage: number;
        keyCount: number;
    }> {
        const start = Date.now();
        await this.client.ping();
        const latency = Date.now() - start;

        const info = await this.client.info('memory');
        const memoryUsage = this.parseMemoryUsageBytes(info);

        const keyCount = await this.client.dbSize();

        return {
            connected: this.isConnected,
            latency,
            memoryUsage,
            keyCount
        };
    }

    // =====================================
    // Private Helper Methods
    // =====================================

    /**
     * Build cache key for platform permission
     */
    private buildPlatformPermissionKey(userId: string, permission: string): string {
        return `${this.keyPrefix}user:${userId}:platform:permission:${permission}`;
    }

    /**
     * Build cache key for platform role
     */
    private buildPlatformRoleKey(userId: string, role: PlatformRole): string {
        return `${this.keyPrefix}user:${userId}:platform:role:${role}`;
    }

    /**
     * Build cache key for gym permission
     */
    private buildGymPermissionKey(userId: string, gymId: string, permission: string): string {
        return `${this.keyPrefix}user:${userId}:gym:${gymId}:permission:${permission}`;
    }

    /**
     * Build cache key for gym role
     */
    private buildGymRoleKey(userId: string, gymId: string, role: GymRole): string {
        return `${this.keyPrefix}user:${userId}:gym:${gymId}:role:${role}`;
    }

    /**
     * Build cache key for resource permission
     */
    private buildResourcePermissionKey(
        userId: string,
        resourceType: string,
        resourceId: string,
        action: string
    ): string {
        return `${this.keyPrefix}user:${userId}:resource:${resourceType}:${resourceId}:${action}`;
    }

    /**
     * Build cache key for user permissions
     */
    private buildUserPermissionsKey(userId: string, gymId?: string): string {
        const scope = gymId ? `gym:${gymId}` : 'platform';
        return `${this.keyPrefix}user:${userId}:permissions:${scope}`;
    }

    /**
     * Generic get method with JSON parsing
     */
    private async get<T>(key: string): Promise<T | null> {
        try {
            // Ensure connection before attempting operation
            const connected = await this.ensureConnection();
            if (!connected) {
                return null;
            }

            const value = await this.client.get(key);
            if (value === null) return null;

            // Handle boolean values
            if (value === 'true') return true as T;
            if (value === 'false') return false as T;

            // Try to parse as JSON for complex objects
            try {
                return JSON.parse(value) as T;
            } catch {
                return value as T;
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error getting cache key ${key}:`, error);
            // Mark as disconnected if we get a client closed error
            if (error instanceof Error && error.message.includes('client is closed')) {
                this.isConnected = false;
            }
            return null;
        }
    }

    /**
     * Generic set method with JSON serialization and TTL
     */
    private async setWithTTL<T>(key: string, value: T, ttl?: number, isWarmup = false): Promise<void> {
        try {
            // Ensure connection before attempting operation
            const connected = await this.ensureConnection();
            if (!connected) {
                return;
            }

            const effectiveTTL = ttl ?? this.defaultTTL;

            let serializedValue: string;
            if (typeof value === 'boolean') {
                serializedValue = value.toString();
            } else if (typeof value === 'string') {
                serializedValue = value;
            } else {
                serializedValue = JSON.stringify(value);
            }

            if (this.isUpstash) {
                await this.client.setex(key, effectiveTTL, serializedValue);
            } else {
                await (this.client as RedisClientType).setEx(key, effectiveTTL, serializedValue);
            }

            // Mark as warmed if this is a warmup operation
            if (isWarmup) {
                const warmKey = `${key}:warmed`;
                if (this.isUpstash) {
                    await this.client.setex(warmKey, effectiveTTL, 'true');
                } else {
                    await (this.client as RedisClientType).setEx(warmKey, effectiveTTL, 'true');
                }
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error setting cache key ${key}:`, error);
            // Mark as disconnected if we get a client closed error
            if (error instanceof Error && error.message.includes('client is closed')) {
                this.isConnected = false;
            }
        }
    }

    /**
     * Delete keys matching pattern
     */
    private async deleteByPattern(pattern: string): Promise<void> {
        try {
            const keys = await this.client.keys(pattern);
            if (keys.length > 0) {
                await this.client.del(keys);
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error deleting keys with pattern ${pattern}:`, error);
        }
    }

    /**
     * Parse memory usage from Redis INFO command
     */
    private parseMemoryInfo(info: string): string {
        if (!info) return 'Unknown';

        const lines = info.split('\r\n');
        const memoryLine = lines.find(line => line.startsWith('used_memory_human:'));

        if (!memoryLine) return 'Unknown';

        const parts = memoryLine.split(':');
        return parts[1]?.trim() || 'Unknown';
    }

    /**
     * Parse memory usage in bytes from Redis INFO command
     */
    private parseMemoryUsageBytes(info: string): number {
        if (!info) return 0;

        const lines = info.split('\r\n');
        const memoryLine = lines.find(line => line.startsWith('used_memory:'));

        if (!memoryLine) return 0;

        const parts = memoryLine.split(':');
        const memoryValue = parts[1];

        return memoryValue ? parseInt(memoryValue, 10) || 0 : 0;
    }

    /**
     * Categorize cache keys by type
     */
    private categorizeKeys(keys: string[]): Record<string, number> {
        const categories: Record<string, number> = {
            platform_permissions: 0,
            platform_roles: 0,
            gym_permissions: 0,
            gym_roles: 0,
            resource_permissions: 0,
            user_permissions: 0,
            other: 0
        };

        for (const key of keys) {
            if (key.includes(':platform:permission:')) {
                categories.platform_permissions = (categories.platform_permissions ?? 0) + 1;
            } else if (key.includes(':platform:role:')) {
                categories.platform_roles = (categories.platform_roles ?? 0) + 1;
            } else if (key.includes(':gym:') && key.includes(':permission:')) {
                categories.gym_permissions = (categories.gym_permissions ?? 0) + 1;
            } else if (key.includes(':gym:') && key.includes(':role:')) {
                categories.gym_roles = (categories.gym_roles ?? 0) + 1;
            } else if (key.includes(':resource:')) {
                categories.resource_permissions = (categories.resource_permissions ?? 0) + 1;
            } else if (key.includes(':permissions:')) {
                categories.user_permissions = (categories.user_permissions ?? 0) + 1;
            } else {
                categories.other = (categories.other ?? 0) + 1;
            }
        }

        return categories;
    }

    /**
     * Calculate cache hit rate (simplified implementation)
     */
    private async calculateHitRate(): Promise<number> {
        try {
            const info = await this.client.info('stats');
            if (!info) return 0;

            const lines = info.split('\r\n');

            const hitsLine = lines.find((line: string) => line.startsWith('keyspace_hits:'));
            const missesLine = lines.find((line: string) => line.startsWith('keyspace_misses:'));

            if (hitsLine && missesLine) {
                const hitsParts = hitsLine.split(':');
                const missesParts = missesLine.split(':');

                const hitsValue = hitsParts[1];
                const missesValue = missesParts[1];

                if (!hitsValue || !missesValue) return 0;

                const hits = parseInt(hitsValue, 10) || 0;
                const misses = parseInt(missesValue, 10) || 0;
                const total = hits + misses;

                return total > 0 ? hits / total : 0;
            }

            return 0;
        } catch {
            return 0;
        }
    }
}

// =====================================
// Cache Service Factory
// =====================================

let permissionCacheInstance: PermissionCache | null = null;

/**
 * Get singleton instance of permission cache
 */
export function getPermissionCache(): PermissionCache {
    if (!permissionCacheInstance) {
        permissionCacheInstance = new PermissionCache();
    }
    return permissionCacheInstance;
}

/**
 * Initialize permission cache connection
 */
export async function initializePermissionCache(): Promise<void> {
    const cache = getPermissionCache();
    await cache.connect();
}

/**
 * Cleanup permission cache connection
 */
export async function cleanupPermissionCache(): Promise<void> {
    if (permissionCacheInstance) {
        await permissionCacheInstance.disconnect();
        permissionCacheInstance = null;
    }
}