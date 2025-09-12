import { Permission } from '@/server/types/permission';
import { GymRole, PlatformRole } from '@/types/types';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { PermissionCache } from '../../cache/permissionCache';
import { CachedPermissionService } from '../cachedPermissionService';
import { PermissionService } from '../permissionService';

// Mock the base PermissionService
vi.mock('../permissionService');
vi.mock('../../cache/permissionCache');

describe('CachedPermissionService', () => {
    let cachedPermissionService: CachedPermissionService;
    let mockPermissionService: PermissionService;
    let mockCache: PermissionCache;

    const mockPermissions: Permission[] = [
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
            scope: 'PLATFORM'
        }
    ];

    beforeEach(() => {
        vi.clearAllMocks();

        // Create mock cache
        mockCache = {
            getCachedPlatformPermission: vi.fn(),
            cachePlatformPermission: vi.fn(),
            getCachedPlatformRole: vi.fn(),
            cachePlatformRole: vi.fn(),
            getCachedGymPermission: vi.fn(),
            cacheGymPermission: vi.fn(),
            getCachedGymRole: vi.fn(),
            cacheGymRole: vi.fn(),
            getCachedResourcePermission: vi.fn(),
            cacheResourcePermission: vi.fn(),
            getCachedUserPermissions: vi.fn(),
            cacheUserPermissions: vi.fn(),
            invalidateOnRoleChange: vi.fn(),
            invalidateGymPermissions: vi.fn(),
            warmFrequentPermissions: vi.fn(),
            getCacheStats: vi.fn(),
            getHealthStatus: vi.fn(),
            connect: vi.fn(),
        } as any;

        // Create cached permission service
        cachedPermissionService = new CachedPermissionService();
        (cachedPermissionService as any).cache = mockCache;

        // Mock the parent class methods
        mockPermissionService = cachedPermissionService as any;
        vi.spyOn(PermissionService.prototype, 'hasPlatformPermission').mockImplementation(vi.fn());
        vi.spyOn(PermissionService.prototype, 'validatePlatformRole').mockImplementation(vi.fn());
        vi.spyOn(PermissionService.prototype, 'hasGymPermission').mockImplementation(vi.fn());
        vi.spyOn(PermissionService.prototype, 'validateGymRole').mockImplementation(vi.fn());
        vi.spyOn(PermissionService.prototype, 'hasResourcePermission').mockImplementation(vi.fn());
        vi.spyOn(PermissionService.prototype, 'getUserPermissions').mockImplementation(vi.fn());
        vi.spyOn(PermissionService.prototype, 'getUserGymMemberships').mockImplementation(vi.fn());
    });

    describe('Platform Permission Caching', () => {
        const userId = 'user123';
        const permission = 'workout.read';

        it('should return cached result when available', async () => {
            (mockCache.getCachedPlatformPermission as Mock).mockResolvedValue(true);

            const result = await cachedPermissionService.hasPlatformPermission(userId, permission);

            expect(result).toBe(true);
            expect(mockCache.getCachedPlatformPermission).toHaveBeenCalledWith(userId, permission);
            expect(PermissionService.prototype.hasPlatformPermission).not.toHaveBeenCalled();
        });

        it('should fetch from database and cache on cache miss', async () => {
            (mockCache.getCachedPlatformPermission as Mock).mockResolvedValue(null);
            (PermissionService.prototype.hasPlatformPermission as Mock).mockResolvedValue(true);

            const result = await cachedPermissionService.hasPlatformPermission(userId, permission);

            expect(result).toBe(true);
            expect(mockCache.getCachedPlatformPermission).toHaveBeenCalledWith(userId, permission);
            expect(PermissionService.prototype.hasPlatformPermission).toHaveBeenCalledWith(userId, permission);
            expect(mockCache.cachePlatformPermission).toHaveBeenCalledWith(userId, permission, true);
        });

        it('should handle cache errors gracefully', async () => {
            (mockCache.getCachedPlatformPermission as Mock).mockRejectedValue(new Error('Cache error'));
            (PermissionService.prototype.hasPlatformPermission as Mock).mockResolvedValue(false);

            const result = await cachedPermissionService.hasPlatformPermission(userId, permission);

            expect(result).toBe(false);
            expect(PermissionService.prototype.hasPlatformPermission).toHaveBeenCalledWith(userId, permission);
        });
    });

    describe('Platform Role Caching', () => {
        const userId = 'user123';
        const role = PlatformRole.ADMIN;

        it('should return cached role validation when available', async () => {
            (mockCache.getCachedPlatformRole as Mock).mockResolvedValue(true);

            const result = await cachedPermissionService.validatePlatformRole(userId, role);

            expect(result).toBe(true);
            expect(mockCache.getCachedPlatformRole).toHaveBeenCalledWith(userId, role);
            expect(PermissionService.prototype.validatePlatformRole).not.toHaveBeenCalled();
        });

        it('should fetch and cache role validation on cache miss', async () => {
            (mockCache.getCachedPlatformRole as Mock).mockResolvedValue(null);
            (PermissionService.prototype.validatePlatformRole as Mock).mockResolvedValue(false);

            const result = await cachedPermissionService.validatePlatformRole(userId, role);

            expect(result).toBe(false);
            expect(PermissionService.prototype.validatePlatformRole).toHaveBeenCalledWith(userId, role);
            expect(mockCache.cachePlatformRole).toHaveBeenCalledWith(userId, role, false);
        });
    });

    describe('Gym Permission Caching', () => {
        const userId = 'user123';
        const gymId = 'gym456';
        const permission = 'workout.write';

        it('should return cached gym permission when available', async () => {
            (mockCache.getCachedGymPermission as Mock).mockResolvedValue(true);

            const result = await cachedPermissionService.hasGymPermission(userId, gymId, permission);

            expect(result).toBe(true);
            expect(mockCache.getCachedGymPermission).toHaveBeenCalledWith(userId, gymId, permission);
            expect(PermissionService.prototype.hasGymPermission).not.toHaveBeenCalled();
        });

        it('should fetch and cache gym permission on cache miss', async () => {
            (mockCache.getCachedGymPermission as Mock).mockResolvedValue(null);
            (PermissionService.prototype.hasGymPermission as Mock).mockResolvedValue(true);

            const result = await cachedPermissionService.hasGymPermission(userId, gymId, permission);

            expect(result).toBe(true);
            expect(PermissionService.prototype.hasGymPermission).toHaveBeenCalledWith(userId, gymId, permission);
            expect(mockCache.cacheGymPermission).toHaveBeenCalledWith(userId, gymId, permission, true);
        });
    });

    describe('Gym Role Caching', () => {
        const userId = 'user123';
        const gymId = 'gym456';
        const role = GymRole.STAFF;

        it('should return cached gym role validation when available', async () => {
            (mockCache.getCachedGymRole as Mock).mockResolvedValue(false);

            const result = await cachedPermissionService.validateGymRole(userId, gymId, role);

            expect(result).toBe(false);
            expect(mockCache.getCachedGymRole).toHaveBeenCalledWith(userId, gymId, role);
            expect(PermissionService.prototype.validateGymRole).not.toHaveBeenCalled();
        });

        it('should fetch and cache gym role validation on cache miss', async () => {
            (mockCache.getCachedGymRole as Mock).mockResolvedValue(null);
            (PermissionService.prototype.validateGymRole as Mock).mockResolvedValue(true);

            const result = await cachedPermissionService.validateGymRole(userId, gymId, role);

            expect(result).toBe(true);
            expect(PermissionService.prototype.validateGymRole).toHaveBeenCalledWith(userId, gymId, role);
            expect(mockCache.cacheGymRole).toHaveBeenCalledWith(userId, gymId, role, true);
        });
    });

    describe('Resource Permission Caching', () => {
        const userId = 'user123';
        const resourceType = 'workout';
        const resourceId = 'workout789';
        const action = 'read';

        it('should return cached resource permission when available', async () => {
            (mockCache.getCachedResourcePermission as Mock).mockResolvedValue(true);

            const result = await cachedPermissionService.hasResourcePermission(userId, resourceType, resourceId, action);

            expect(result).toBe(true);
            expect(mockCache.getCachedResourcePermission).toHaveBeenCalledWith(userId, resourceType, resourceId, action);
            expect(PermissionService.prototype.hasResourcePermission).not.toHaveBeenCalled();
        });

        it('should fetch and cache resource permission on cache miss', async () => {
            (mockCache.getCachedResourcePermission as Mock).mockResolvedValue(null);
            (PermissionService.prototype.hasResourcePermission as Mock).mockResolvedValue(false);

            const result = await cachedPermissionService.hasResourcePermission(userId, resourceType, resourceId, action);

            expect(result).toBe(false);
            expect(PermissionService.prototype.hasResourcePermission).toHaveBeenCalledWith(userId, resourceType, resourceId, action);
            expect(mockCache.cacheResourcePermission).toHaveBeenCalledWith(userId, resourceType, resourceId, action, false);
        });
    });

    describe('User Permissions Caching', () => {
        const userId = 'user123';
        const gymId = 'gym456';

        it('should return cached user permissions when available', async () => {
            (mockCache.getCachedUserPermissions as Mock).mockResolvedValue(mockPermissions);

            const result = await cachedPermissionService.getUserPermissions(userId, gymId);

            expect(result).toEqual(mockPermissions);
            expect(mockCache.getCachedUserPermissions).toHaveBeenCalledWith(userId, gymId);
            expect(PermissionService.prototype.getUserPermissions).not.toHaveBeenCalled();
        });

        it('should fetch and cache user permissions on cache miss', async () => {
            (mockCache.getCachedUserPermissions as Mock).mockResolvedValue(null);
            (PermissionService.prototype.getUserPermissions as Mock).mockResolvedValue(mockPermissions);

            const result = await cachedPermissionService.getUserPermissions(userId, gymId);

            expect(result).toEqual(mockPermissions);
            expect(PermissionService.prototype.getUserPermissions).toHaveBeenCalledWith(userId, gymId);
            expect(mockCache.cacheUserPermissions).toHaveBeenCalledWith(userId, gymId, mockPermissions);
        });

        it('should handle platform-level permissions', async () => {
            (mockCache.getCachedUserPermissions as Mock).mockResolvedValue(null);
            (PermissionService.prototype.getUserPermissions as Mock).mockResolvedValue(mockPermissions);

            const result = await cachedPermissionService.getUserPermissions(userId);

            expect(result).toEqual(mockPermissions);
            expect(PermissionService.prototype.getUserPermissions).toHaveBeenCalledWith(userId, undefined);
            expect(mockCache.cacheUserPermissions).toHaveBeenCalledWith(userId, undefined, mockPermissions);
        });
    });

    describe('Cache Management', () => {
        const userId = 'user123';
        const gymId = 'gym456';

        it('should invalidate user cache', async () => {
            await cachedPermissionService.invalidateUserCache(userId, gymId);

            expect(mockCache.invalidateOnRoleChange).toHaveBeenCalledWith(userId, gymId);
        });

        it('should invalidate gym cache', async () => {
            await cachedPermissionService.invalidateGymCache(gymId);

            expect(mockCache.invalidateGymPermissions).toHaveBeenCalledWith(gymId);
        });

        it('should warm user cache', async () => {
            const gymIds = ['gym1', 'gym2'];

            await cachedPermissionService.warmUserCache(userId, gymIds);

            expect(mockCache.warmFrequentPermissions).toHaveBeenCalledWith(userId, gymIds);
        });

        it('should get cache statistics', async () => {
            const mockStats = {
                totalKeys: 100,
                memoryUsage: '10MB',
                hitRate: 0.85,
                keysByType: { platform_permissions: 50, gym_permissions: 50 }
            };

            (mockCache.getCacheStats as Mock).mockResolvedValue(mockStats);

            const result = await cachedPermissionService.getCacheStats();

            expect(result).toEqual(mockStats);
            expect(mockCache.getCacheStats).toHaveBeenCalled();
        });

        it('should get cache health status', async () => {
            const mockHealth = {
                connected: true,
                latency: 5,
                memoryUsage: 1048576,
                keyCount: 100
            };

            (mockCache.getHealthStatus as Mock).mockResolvedValue(mockHealth);

            const result = await cachedPermissionService.getCacheHealth();

            expect(result).toEqual(mockHealth);
            expect(mockCache.getHealthStatus).toHaveBeenCalled();
        });
    });

    describe('Batch Operations', () => {
        const userId = 'user123';
        const gymId = 'gym456';

        it('should batch validate multiple permissions with mixed cache hits and misses', async () => {
            const permissions = [
                { type: 'platform' as const, permission: 'workout.read' },
                { type: 'gym' as const, gymId, permission: 'member.write' },
                { type: 'platform' as const, role: PlatformRole.ADMIN }
            ];

            // Mock cache responses - first is cached, others are not
            (mockCache.getCachedPlatformPermission as Mock)
                .mockResolvedValueOnce(true) // First permission cached
                .mockResolvedValueOnce(null); // Third permission not cached

            (mockCache.getCachedGymPermission as Mock).mockResolvedValue(null); // Second permission not cached
            (mockCache.getCachedPlatformRole as Mock).mockResolvedValue(null); // Role not cached

            // Mock database calls for cache misses
            (PermissionService.prototype.hasGymPermission as Mock).mockResolvedValue(false);
            (PermissionService.prototype.validatePlatformRole as Mock).mockResolvedValue(true);

            const result = await cachedPermissionService.batchValidatePermissions(userId, permissions);

            expect(result).toEqual({
                'platform:workout.read': true, // From cache
                'gym:gym456:member.write': false, // From database
                'platform:role:ADMIN': true // From database
            });

            // Verify cache was checked for all permissions
            expect(mockCache.getCachedPlatformPermission).toHaveBeenCalledWith(userId, 'workout.read');
            expect(mockCache.getCachedGymPermission).toHaveBeenCalledWith(userId, gymId, 'member.write');
            expect(mockCache.getCachedPlatformRole).toHaveBeenCalledWith(userId, PlatformRole.ADMIN);

            // Verify database was called only for cache misses
            expect(PermissionService.prototype.hasGymPermission).toHaveBeenCalledWith(userId, gymId, 'member.write');
            expect(PermissionService.prototype.validatePlatformRole).toHaveBeenCalledWith(userId, PlatformRole.ADMIN);
        });

        it('should handle resource permissions in batch validation', async () => {
            const permissions = [
                {
                    type: 'resource' as const,
                    resourceType: 'workout',
                    resourceId: 'workout123',
                    action: 'read'
                }
            ];

            (mockCache.getCachedResourcePermission as Mock).mockResolvedValue(null);
            (PermissionService.prototype.hasResourcePermission as Mock).mockResolvedValue(true);

            const result = await cachedPermissionService.batchValidatePermissions(userId, permissions);

            expect(result).toEqual({
                'resource:workout:workout123:read': true
            });

            expect(mockCache.getCachedResourcePermission).toHaveBeenCalledWith(userId, 'workout', 'workout123', 'read');
            expect(PermissionService.prototype.hasResourcePermission).toHaveBeenCalledWith(userId, 'workout', 'workout123', 'read');
        });

        it('should handle errors in batch validation gracefully', async () => {
            const permissions = [
                { type: 'platform' as const, permission: 'workout.read' },
                { type: 'platform' as const, permission: 'member.read' }
            ];

            (mockCache.getCachedPlatformPermission as Mock).mockResolvedValue(null);
            (PermissionService.prototype.hasPlatformPermission as Mock)
                .mockResolvedValueOnce(true)
                .mockRejectedValueOnce(new Error('Database error'));

            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            const result = await cachedPermissionService.batchValidatePermissions(userId, permissions);

            expect(result).toEqual({
                'platform:workout.read': true
                // Second permission should be missing due to error
            });

            expect(consoleSpy).toHaveBeenCalled();
            consoleSpy.mockRestore();
        });

        it('should skip invalid permission configurations', async () => {
            const permissions = [
                { type: 'platform' as const }, // Missing permission and role
                { type: 'gym' as const, permission: 'workout.read' }, // Missing gymId
                { type: 'resource' as const, resourceType: 'workout' } // Missing resourceId and action
            ];

            const result = await cachedPermissionService.batchValidatePermissions(userId, permissions);

            expect(result).toEqual({});
            expect(mockCache.getCachedPlatformPermission).not.toHaveBeenCalled();
        });
    });

    describe('Cache Warming Strategies', () => {
        const userId = 'user123';

        it('should warm user session cache', async () => {
            const mockMemberships = [
                { gymId: 'gym1', gymName: 'Gym 1', role: GymRole.MEMBER, isActive: true },
                { gymId: 'gym2', gymName: 'Gym 2', role: GymRole.STAFF, isActive: true }
            ];

            (PermissionService.prototype.getUserGymMemberships as Mock).mockResolvedValue(mockMemberships);
            (PermissionService.prototype.getUserPermissions as Mock).mockResolvedValue(mockPermissions);

            await cachedPermissionService.warmUserSessionCache(userId);

            expect(mockCache.warmFrequentPermissions).toHaveBeenCalledWith(userId, ['gym1', 'gym2']);
            expect(PermissionService.prototype.getUserPermissions).toHaveBeenCalledWith(userId, 'gym1');
            expect(PermissionService.prototype.getUserPermissions).toHaveBeenCalledWith(userId, 'gym2');
            expect(PermissionService.prototype.getUserPermissions).toHaveBeenCalledWith(userId);
        });

        it('should handle errors in session cache warming gracefully', async () => {
            (PermissionService.prototype.getUserGymMemberships as Mock).mockRejectedValue(new Error('Database error'));

            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            // Should not throw
            await expect(cachedPermissionService.warmUserSessionCache(userId)).resolves.toBeUndefined();

            expect(consoleSpy).toHaveBeenCalled();
            consoleSpy.mockRestore();
        });

        it('should warm gym cache for multiple users', async () => {
            const gymId = 'gym123';
            const userIds = ['user1', 'user2', 'user3'];

            // Mock successful permission checks
            (PermissionService.prototype.hasGymPermission as Mock).mockResolvedValue(true);

            await cachedPermissionService.warmGymCache(gymId, userIds);

            // Should have called hasGymPermission for each user and common permission
            expect(PermissionService.prototype.hasGymPermission).toHaveBeenCalledTimes(
                userIds.length * 5 // 5 common permissions per user
            );
        });

        it('should handle errors in gym cache warming gracefully', async () => {
            const gymId = 'gym123';
            const userIds = ['user1'];

            (PermissionService.prototype.hasGymPermission as Mock).mockRejectedValue(new Error('Permission error'));

            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            // Should not throw
            await expect(cachedPermissionService.warmGymCache(gymId, userIds)).resolves.toBeUndefined();

            expect(consoleSpy).toHaveBeenCalled();
            consoleSpy.mockRestore();
        });
    });

    describe('Cache Monitoring', () => {
        it('should monitor cache performance and log metrics', async () => {
            const mockStats = {
                totalKeys: 1000,
                memoryUsage: '50MB',
                hitRate: 0.95,
                keysByType: { platform_permissions: 500, gym_permissions: 500 }
            };

            const mockHealth = {
                connected: true,
                latency: 10,
                memoryUsage: 52428800,
                keyCount: 1000
            };

            (mockCache.getCacheStats as Mock).mockResolvedValue(mockStats);
            (mockCache.getHealthStatus as Mock).mockResolvedValue(mockHealth);

            const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => { });

            await cachedPermissionService.monitorCachePerformance();

            expect(consoleSpy).toHaveBeenCalledWith('Permission Cache Performance:', {
                hitRate: '95.00%',
                totalKeys: 1000,
                memoryUsage: '50MB',
                latency: '10ms',
                connected: true,
                keyDistribution: mockStats.keysByType
            });

            consoleSpy.mockRestore();
        });

        it('should warn about poor cache performance', async () => {
            const mockStats = {
                totalKeys: 100,
                memoryUsage: '5MB',
                hitRate: 0.7, // Below 80% threshold
                keysByType: {}
            };

            const mockHealth = {
                connected: true,
                latency: 150, // Above 100ms threshold
                memoryUsage: 5242880,
                keyCount: 100
            };

            (mockCache.getCacheStats as Mock).mockResolvedValue(mockStats);
            (mockCache.getHealthStatus as Mock).mockResolvedValue(mockHealth);

            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => { });

            await cachedPermissionService.monitorCachePerformance();

            expect(consoleSpy).toHaveBeenCalledWith('Permission cache hit rate is below 80%');
            expect(consoleSpy).toHaveBeenCalledWith('Permission cache latency is above 100ms');

            consoleSpy.mockRestore();
        });

        it('should error when cache is disconnected', async () => {
            const mockHealth = {
                connected: false,
                latency: 0,
                memoryUsage: 0,
                keyCount: 0
            };

            (mockCache.getCacheStats as Mock).mockResolvedValue({
                totalKeys: 0,
                memoryUsage: '0MB',
                hitRate: 0,
                keysByType: {}
            });
            (mockCache.getHealthStatus as Mock).mockResolvedValue(mockHealth);

            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            await cachedPermissionService.monitorCachePerformance();

            expect(consoleSpy).toHaveBeenCalledWith('Permission cache is disconnected');

            consoleSpy.mockRestore();
        });

        it('should handle monitoring errors gracefully', async () => {
            (mockCache.getCacheStats as Mock).mockRejectedValue(new Error('Monitoring error'));

            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            // Should not throw
            await expect(cachedPermissionService.monitorCachePerformance()).resolves.toBeUndefined();

            expect(consoleSpy).toHaveBeenCalledWith('Error monitoring cache performance:', expect.any(Error));

            consoleSpy.mockRestore();
        });
    });
});