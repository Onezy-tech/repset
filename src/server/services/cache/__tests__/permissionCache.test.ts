import { Permission } from '@/server/types/permission';
import { GymRole, PlatformRole } from '@/types/types';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PermissionCache } from '../permissionCache';

// Mock Redis client
const mockRedisClient = {
    connect: vi.fn(),
    disconnect: vi.fn(),
    get: vi.fn(),
    setEx: vi.fn(),
    del: vi.fn(),
    keys: vi.fn(),
    exists: vi.fn(),
    ping: vi.fn(),
    info: vi.fn(),
    dbSize: vi.fn(),
    on: vi.fn(),
};

vi.mock('redis', () => ({
    createClient: vi.fn(() => mockRedisClient),
}));

describe('PermissionCache', () => {
    let permissionCache: PermissionCache;

    beforeAll(() => {
        // Mock environment variable
        Object.assign(process.env, { REDIS_URL: 'redis://localhost:6379' });
    });

    beforeEach(async () => {
        vi.clearAllMocks();
        permissionCache = new PermissionCache();

        // Mock successful connection
        mockRedisClient.connect.mockResolvedValue(undefined);
        await permissionCache.connect();

        // Manually set isConnected to true for testing
        (permissionCache as any).isConnected = true;
    });

    afterEach(async () => {
        mockRedisClient.disconnect.mockResolvedValue(undefined);
        await permissionCache.disconnect();
    });

    afterAll(() => {
        delete process.env.REDIS_URL;
    });

    describe('Connection Management', () => {
        it('should connect to Redis successfully', async () => {
            expect(mockRedisClient.connect).toHaveBeenCalled();
        });

        it('should disconnect from Redis successfully', async () => {
            await permissionCache.disconnect();
            expect(mockRedisClient.disconnect).toHaveBeenCalled();
        });

        it('should handle connection errors gracefully', async () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            // Simulate connection error
            const errorCallback = mockRedisClient.on.mock.calls.find(call => call[0] === 'error')?.[1];
            if (errorCallback) {
                errorCallback(new Error('Connection failed'));
            }

            expect(consoleSpy).toHaveBeenCalledWith('Redis Client Error:', expect.any(Error));
            consoleSpy.mockRestore();
        });
    });

    describe('Platform Permission Caching', () => {
        const userId = 'user123';
        const permission = 'workout.read';

        it('should cache platform permission result', async () => {
            mockRedisClient.setEx.mockResolvedValue('OK');

            await permissionCache.cachePlatformPermission(userId, permission, true);

            expect(mockRedisClient.setEx).toHaveBeenCalledWith(
                'perm:user:user123:platform:permission:workout.read',
                3600,
                'true'
            );
        });

        it('should retrieve cached platform permission result', async () => {
            mockRedisClient.get.mockResolvedValue('true');

            const result = await permissionCache.getCachedPlatformPermission(userId, permission);

            expect(result).toBe(true);
            expect(mockRedisClient.get).toHaveBeenCalledWith(
                'perm:user:user123:platform:permission:workout.read'
            );
        });

        it('should return null for cache miss', async () => {
            mockRedisClient.get.mockResolvedValue(null);

            const result = await permissionCache.getCachedPlatformPermission(userId, permission);

            expect(result).toBeNull();
        });

        it('should handle boolean values correctly', async () => {
            // Test true value
            mockRedisClient.get.mockResolvedValue('true');
            let result = await permissionCache.getCachedPlatformPermission(userId, permission);
            expect(result).toBe(true);

            // Test false value
            mockRedisClient.get.mockResolvedValue('false');
            result = await permissionCache.getCachedPlatformPermission(userId, permission);
            expect(result).toBe(false);
        });
    });

    describe('Platform Role Caching', () => {
        const userId = 'user123';
        const role = PlatformRole.ADMIN;

        it('should cache platform role validation result', async () => {
            mockRedisClient.setEx.mockResolvedValue('OK');

            await permissionCache.cachePlatformRole(userId, role, true);

            expect(mockRedisClient.setEx).toHaveBeenCalledWith(
                'perm:user:user123:platform:role:ADMIN',
                3600,
                'true'
            );
        });

        it('should retrieve cached platform role validation result', async () => {
            mockRedisClient.get.mockResolvedValue('true');

            const result = await permissionCache.getCachedPlatformRole(userId, role);

            expect(result).toBe(true);
            expect(mockRedisClient.get).toHaveBeenCalledWith(
                'perm:user:user123:platform:role:ADMIN'
            );
        });
    });

    describe('Gym Permission Caching', () => {
        const userId = 'user123';
        const gymId = 'gym456';
        const permission = 'workout.write';

        it('should cache gym permission result', async () => {
            mockRedisClient.setEx.mockResolvedValue('OK');

            await permissionCache.cacheGymPermission(userId, gymId, permission, true);

            expect(mockRedisClient.setEx).toHaveBeenCalledWith(
                'perm:user:user123:gym:gym456:permission:workout.write',
                3600,
                'true'
            );
        });

        it('should retrieve cached gym permission result', async () => {
            mockRedisClient.get.mockResolvedValue('false');

            const result = await permissionCache.getCachedGymPermission(userId, gymId, permission);

            expect(result).toBe(false);
            expect(mockRedisClient.get).toHaveBeenCalledWith(
                'perm:user:user123:gym:gym456:permission:workout.write'
            );
        });
    });

    describe('Gym Role Caching', () => {
        const userId = 'user123';
        const gymId = 'gym456';
        const role = GymRole.STAFF;

        it('should cache gym role validation result', async () => {
            mockRedisClient.setEx.mockResolvedValue('OK');

            await permissionCache.cacheGymRole(userId, gymId, role, true);

            expect(mockRedisClient.setEx).toHaveBeenCalledWith(
                'perm:user:user123:gym:gym456:role:STAFF',
                3600,
                'true'
            );
        });

        it('should retrieve cached gym role validation result', async () => {
            mockRedisClient.get.mockResolvedValue('true');

            const result = await permissionCache.getCachedGymRole(userId, gymId, role);

            expect(result).toBe(true);
        });
    });

    describe('Resource Permission Caching', () => {
        const userId = 'user123';
        const resourceType = 'workout';
        const resourceId = 'workout789';
        const action = 'read';

        it('should cache resource permission result', async () => {
            mockRedisClient.setEx.mockResolvedValue('OK');

            await permissionCache.cacheResourcePermission(userId, resourceType, resourceId, action, true);

            expect(mockRedisClient.setEx).toHaveBeenCalledWith(
                'perm:user:user123:resource:workout:workout789:read',
                3600,
                'true'
            );
        });

        it('should retrieve cached resource permission result', async () => {
            mockRedisClient.get.mockResolvedValue('true');

            const result = await permissionCache.getCachedResourcePermission(userId, resourceType, resourceId, action);

            expect(result).toBe(true);
        });
    });

    describe('User Permissions Caching', () => {
        const userId = 'user123';
        const gymId = 'gym456';
        const permissions: Permission[] = [
            {
                id: 'perm1',
                name: 'workout.read',
                resource: 'workout',
                action: 'read',
                scope: 'GYM'
            },
            {
                id: 'perm2',
                name: 'member.read',
                resource: 'member',
                action: 'read',
                scope: 'GYM'
            }
        ];

        it('should cache user permissions', async () => {
            mockRedisClient.setEx.mockResolvedValue('OK');

            await permissionCache.cacheUserPermissions(userId, gymId, permissions);

            expect(mockRedisClient.setEx).toHaveBeenCalledWith(
                'perm:user:user123:permissions:gym:gym456',
                3600,
                JSON.stringify(permissions)
            );
        });

        it('should retrieve cached user permissions', async () => {
            mockRedisClient.get.mockResolvedValue(JSON.stringify(permissions));

            const result = await permissionCache.getCachedUserPermissions(userId, gymId);

            expect(result).toEqual(permissions);
        });

        it('should cache platform-level user permissions', async () => {
            mockRedisClient.setEx.mockResolvedValue('OK');

            await permissionCache.cacheUserPermissions(userId, undefined, permissions);

            expect(mockRedisClient.setEx).toHaveBeenCalledWith(
                'perm:user:user123:permissions:platform',
                3600,
                JSON.stringify(permissions)
            );
        });
    });

    describe('Cache Invalidation', () => {
        const userId = 'user123';
        const gymId = 'gym456';

        beforeEach(() => {
            mockRedisClient.keys.mockResolvedValue(['key1', 'key2', 'key3']);
            mockRedisClient.del.mockResolvedValue(3);
        });

        it('should invalidate all user permissions', async () => {
            await permissionCache.invalidateUserPermissions(userId);

            expect(mockRedisClient.keys).toHaveBeenCalledWith('perm:user:user123:*');
            expect(mockRedisClient.del).toHaveBeenCalledWith(['key1', 'key2', 'key3']);
        });

        it('should invalidate gym permissions', async () => {
            await permissionCache.invalidateGymPermissions(gymId);

            expect(mockRedisClient.keys).toHaveBeenCalledWith('perm:*:gym:gym456:*');
            expect(mockRedisClient.del).toHaveBeenCalledWith(['key1', 'key2', 'key3']);
        });

        it('should invalidate platform permissions for user', async () => {
            await permissionCache.invalidatePlatformPermissions(userId);

            expect(mockRedisClient.keys).toHaveBeenCalledWith('perm:user:user123:platform:*');
            expect(mockRedisClient.del).toHaveBeenCalledWith(['key1', 'key2', 'key3']);
        });

        it('should invalidate user gym permissions', async () => {
            await permissionCache.invalidateUserGymPermissions(userId, gymId);

            expect(mockRedisClient.keys).toHaveBeenCalledWith('perm:user:user123:gym:gym456:*');
            expect(mockRedisClient.del).toHaveBeenCalledWith(['key1', 'key2', 'key3']);
        });

        it('should invalidate resource permissions', async () => {
            await permissionCache.invalidateResourcePermissions('workout', 'workout123');

            expect(mockRedisClient.keys).toHaveBeenCalledWith('perm:*:resource:workout:workout123:*');
            expect(mockRedisClient.del).toHaveBeenCalledWith(['key1', 'key2', 'key3']);
        });

        it('should handle role changes correctly', async () => {
            // Test gym role change
            await permissionCache.invalidateOnRoleChange(userId, gymId);
            expect(mockRedisClient.keys).toHaveBeenCalledWith('perm:user:user123:gym:gym456:*');

            // Test platform role change
            await permissionCache.invalidateOnRoleChange(userId);
            expect(mockRedisClient.keys).toHaveBeenCalledWith('perm:user:user123:*');
        });

        it('should handle empty key arrays gracefully', async () => {
            mockRedisClient.keys.mockResolvedValue([]);

            await permissionCache.invalidateUserPermissions(userId);

            expect(mockRedisClient.keys).toHaveBeenCalled();
            expect(mockRedisClient.del).not.toHaveBeenCalled();
        });
    });

    describe('Cache Warming', () => {
        const userId = 'user123';
        const gymIds = ['gym456', 'gym789'];

        it('should warm frequent permissions', async () => {
            mockRedisClient.setEx.mockResolvedValue('OK');

            await permissionCache.warmFrequentPermissions(userId, gymIds);

            // Should set warmed markers for common permissions
            expect(mockRedisClient.setEx).toHaveBeenCalled();
        });

        it('should check if cache entry is warmed', async () => {
            mockRedisClient.exists.mockResolvedValue(1);

            const isWarmed = await permissionCache.isWarmed('some:cache:key');

            expect(isWarmed).toBe(true);
            expect(mockRedisClient.exists).toHaveBeenCalledWith('some:cache:key:warmed');
        });

        it('should return false for non-warmed entries', async () => {
            mockRedisClient.exists.mockResolvedValue(0);

            const isWarmed = await permissionCache.isWarmed('some:cache:key');

            expect(isWarmed).toBe(false);
        });
    });

    describe('Cache Statistics', () => {
        beforeEach(() => {
            mockRedisClient.info.mockResolvedValue('used_memory_human:1.5M\r\nused_memory:1572864\r\nkeyspace_hits:100\r\nkeyspace_misses:20');
            mockRedisClient.keys.mockResolvedValue([
                'perm:user:123:platform:permission:read',
                'perm:user:123:gym:456:role:MEMBER',
                'perm:user:123:resource:workout:789:read'
            ]);
            mockRedisClient.dbSize.mockResolvedValue(150);
            mockRedisClient.ping.mockResolvedValue('PONG');
        });

        it('should get cache statistics', async () => {
            const stats = await permissionCache.getCacheStats();

            expect(stats).toEqual({
                totalKeys: 3,
                memoryUsage: '1.5M',
                hitRate: expect.any(Number),
                keysByType: {
                    platform_permissions: 1,
                    platform_roles: 0,
                    gym_permissions: 0,
                    gym_roles: 1,
                    resource_permissions: 1,
                    user_permissions: 0,
                    other: 0
                }
            });
        });

        it('should get health status', async () => {
            const health = await permissionCache.getHealthStatus();

            expect(health).toEqual({
                connected: expect.any(Boolean),
                latency: expect.any(Number),
                memoryUsage: 1572864,
                keyCount: 150
            });

            expect(mockRedisClient.ping).toHaveBeenCalled();
            expect(mockRedisClient.dbSize).toHaveBeenCalled();
        });

        it('should calculate hit rate correctly', async () => {
            const stats = await permissionCache.getCacheStats();

            // With 100 hits and 20 misses, hit rate should be 100/120 = 0.833...
            expect(stats.hitRate).toBeCloseTo(0.833, 2);
        });
    });

    describe('Error Handling', () => {
        it('should handle Redis errors gracefully in get operations', async () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
            mockRedisClient.get.mockRejectedValue(new Error('Redis error'));

            const result = await permissionCache.getCachedPlatformPermission('user123', 'permission');

            expect(result).toBeNull();
            expect(consoleSpy).toHaveBeenCalled();
            consoleSpy.mockRestore();
        });

        it('should handle Redis errors gracefully in set operations', async () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
            mockRedisClient.setEx.mockRejectedValue(new Error('Redis error'));

            // Should not throw
            await expect(
                permissionCache.cachePlatformPermission('user123', 'permission', true)
            ).resolves.toBeUndefined();

            expect(consoleSpy).toHaveBeenCalled();
            consoleSpy.mockRestore();
        });

        it('should handle Redis errors gracefully in delete operations', async () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
            mockRedisClient.keys.mockRejectedValue(new Error('Redis error'));

            // Should not throw
            await expect(
                permissionCache.invalidateUserPermissions('user123')
            ).resolves.toBeUndefined();

            expect(consoleSpy).toHaveBeenCalled();
            consoleSpy.mockRestore();
        });
    });

    describe('JSON Serialization', () => {
        it('should handle complex objects correctly', async () => {
            const complexObject = {
                permissions: ['read', 'write'],
                metadata: { created: '2023-01-01', active: true }
            };

            mockRedisClient.setEx.mockResolvedValue('OK');
            mockRedisClient.get.mockResolvedValue(JSON.stringify(complexObject));

            await permissionCache.cacheUserPermissions('user123', 'gym456', complexObject as any);
            const result = await permissionCache.getCachedUserPermissions('user123', 'gym456');

            expect(mockRedisClient.setEx).toHaveBeenCalledWith(
                expect.any(String),
                expect.any(Number),
                JSON.stringify(complexObject)
            );
            expect(result).toEqual(complexObject);
        });

        it('should handle malformed JSON gracefully', async () => {
            mockRedisClient.get.mockResolvedValue('invalid json {');

            const result = await permissionCache.getCachedUserPermissions('user123', 'gym456');

            // Should return the raw string if JSON parsing fails
            expect(result).toBe('invalid json {');
        });
    });

    describe('TTL Handling', () => {
        it('should use custom TTL when provided', async () => {
            mockRedisClient.setEx.mockResolvedValue('OK');

            await permissionCache.cachePlatformPermission('user123', 'permission', true, 7200);

            expect(mockRedisClient.setEx).toHaveBeenCalledWith(
                expect.any(String),
                7200, // Custom TTL
                'true'
            );
        });

        it('should use default TTL when not provided', async () => {
            mockRedisClient.setEx.mockResolvedValue('OK');

            await permissionCache.cachePlatformPermission('user123', 'permission', true);

            expect(mockRedisClient.setEx).toHaveBeenCalledWith(
                expect.any(String),
                3600, // Default TTL
                'true'
            );
        });
    });
});