/**
 * Tests for Bulk Permission Service
 * 
 * These tests verify the performance optimizations and bulk operations
 * for permission validation.
 */

import { GymRole, PlatformRole } from '@/types/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BulkPermissionService } from '../bulkPermissionService';

// Mock Prisma
const mockPrisma = {
    $queryRaw: vi.fn(),
    $executeRaw: vi.fn(),
    user: {
        findUnique: vi.fn(),
    },
};

// Mock the prisma import
vi.mock('@/db', () => ({
    prisma: mockPrisma,
}));

describe('BulkPermissionService', () => {
    let bulkPermissionService: BulkPermissionService;

    beforeEach(() => {
        bulkPermissionService = new BulkPermissionService();
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

    describe('validateBulkUserPermissions', () => {
        it('should validate permissions for multiple users against a single resource', async () => {
            const userIds = ['user1', 'user2', 'user3'];
            const resourceType = 'workout';
            const resourceId = 'workout123';
            const action = 'read';
            const gymId = 'gym123';

            // Mock database response
            mockPrisma.$queryRaw.mockResolvedValue([
                { user_id: 'user1', has_permission: true, reason: 'Access granted' },
                { user_id: 'user2', has_permission: false, reason: 'Insufficient permissions' },
                { user_id: 'user3', has_permission: true, reason: 'Access granted' },
            ]);

            const results = await bulkPermissionService.validateBulkUserPermissions(
                userIds,
                resourceType,
                resourceId,
                action,
                gymId
            );

            expect(results).toHaveLength(3);
            expect(results[0]).toEqual({
                userId: 'user1',
                resourceId: 'workout123',
                hasPermission: true,
                reason: 'Access granted'
            });
            expect(results[1]).toEqual({
                userId: 'user2',
                resourceId: 'workout123',
                hasPermission: false,
                reason: 'Insufficient permissions'
            });
            expect(results[2]).toEqual({
                userId: 'user3',
                resourceId: 'workout123',
                hasPermission: true,
                reason: 'Access granted'
            });

            expect(mockPrisma.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('validate_resource_ownership_with_gym_context')
                ])
            );
        });

        it('should return empty array for empty user list', async () => {
            const results = await bulkPermissionService.validateBulkUserPermissions(
                [],
                'workout',
                'workout123',
                'read'
            );

            expect(results).toHaveLength(0);
            expect(mockPrisma.$queryRaw).not.toHaveBeenCalled();
        });

        it('should handle database errors gracefully', async () => {
            const userIds = ['user1', 'user2'];

            mockPrisma.$queryRaw.mockRejectedValue(new Error('Database error'));

            const results = await bulkPermissionService.validateBulkUserPermissions(
                userIds,
                'workout',
                'workout123',
                'read'
            );

            expect(results).toHaveLength(2);
            expect(results.every(r => !r.hasPermission)).toBe(true);
            expect(results.every(r => r.reason === 'Validation error occurred')).toBe(true);
        });
    });

    describe('validateBulkResourcePermissions', () => {
        it('should validate permissions for a user against multiple resources', async () => {
            const userId = 'user123';
            const resourceType = 'workout';
            const resourceIds = ['workout1', 'workout2', 'workout3'];
            const action = 'read';

            // Mock user lookup
            mockPrisma.user.findUnique.mockResolvedValue({
                platformRoles: PlatformRole.USER
            });

            // Mock individual resource validations
            const mockValidateSingleResource = vi.spyOn(
                bulkPermissionService as any,
                'validateSingleResourcePermission'
            );
            mockValidateSingleResource
                .mockResolvedValueOnce(true)
                .mockResolvedValueOnce(false)
                .mockResolvedValueOnce(true);

            const results = await bulkPermissionService.validateBulkResourcePermissions(
                userId,
                resourceType,
                resourceIds,
                action
            );

            expect(results).toHaveLength(3);
            expect(results[0]?.hasPermission).toBe(true);
            expect(results[1]?.hasPermission).toBe(false);
            expect(results[2]?.hasPermission).toBe(true);
        });

        it('should grant access to all resources for platform admins', async () => {
            const userId = 'admin123';
            const resourceIds = ['workout1', 'workout2', 'workout3'];

            // Mock user lookup - platform admin
            mockPrisma.user.findUnique.mockResolvedValue({
                platformRoles: PlatformRole.SUPERADMIN
            });

            // Mock platform override check
            const mockCheckPlatformOverride = vi.spyOn(
                bulkPermissionService as any,
                'checkPlatformOverride'
            );
            mockCheckPlatformOverride.mockReturnValue(true);

            const results = await bulkPermissionService.validateBulkResourcePermissions(
                userId,
                'workout',
                resourceIds,
                'read'
            );

            expect(results).toHaveLength(3);
            expect(results.every(r => r.hasPermission)).toBe(true);
            expect(results.every(r => r.reason === 'Platform admin override')).toBe(true);
        });

        it('should handle user not found error', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);

            await expect(
                bulkPermissionService.validateBulkResourcePermissions(
                    'nonexistent',
                    'workout',
                    ['workout1'],
                    'read'
                )
            ).rejects.toThrow('User not found');
        });
    });

    describe('validateBulkGymPermissions', () => {
        it('should validate gym permissions for multiple gyms', async () => {
            const userId = 'user123';
            const gymIds = ['gym1', 'gym2', 'gym3'];
            const requiredRole = GymRole.MEMBER;

            // Mock database response
            mockPrisma.$queryRaw.mockResolvedValue([
                { gym_id: 'gym1', has_permission: true, user_role: 'MEMBER' },
                { gym_id: 'gym2', has_permission: false, user_role: null },
                { gym_id: 'gym3', has_permission: true, user_role: 'ADMIN' },
            ]);

            const results = await bulkPermissionService.validateBulkGymPermissions(
                userId,
                gymIds,
                requiredRole
            );

            expect(results).toHaveLength(3);
            expect(results[0]).toEqual({
                gymId: 'gym1',
                hasPermission: true,
                userRole: 'MEMBER',
                reason: 'Has MEMBER role'
            });
            expect(results[1]).toEqual({
                gymId: 'gym2',
                hasPermission: false,
                userRole: null,
                reason: 'Insufficient role (required: MEMBER)'
            });
            expect(results[2]).toEqual({
                gymId: 'gym3',
                hasPermission: true,
                userRole: 'ADMIN',
                reason: 'Has ADMIN role'
            });
        });

        it('should return empty array for empty gym list', async () => {
            const results = await bulkPermissionService.validateBulkGymPermissions(
                'user123',
                [],
                GymRole.MEMBER
            );

            expect(results).toHaveLength(0);
            expect(mockPrisma.$queryRaw).not.toHaveBeenCalled();
        });
    });

    describe('getBulkUserPermissionSummaries', () => {
        it('should get permission summaries for multiple users', async () => {
            const userIds = ['user1', 'user2'];
            const gymId = 'gym123';

            // Mock database response
            mockPrisma.$queryRaw.mockResolvedValue([
                {
                    user_id: 'user1',
                    platform_role: 'USER',
                    gym_ids: ['gym123'],
                    gym_roles: ['MEMBER'],
                    gym_count: 1
                },
                {
                    user_id: 'user2',
                    platform_role: 'ADMIN',
                    gym_ids: ['gym123', 'gym456'],
                    gym_roles: ['ADMIN', 'MEMBER'],
                    gym_count: 2
                }
            ]);

            // Mock effective permissions calculation
            const mockCalculateEffectivePermissions = vi.spyOn(
                bulkPermissionService as any,
                'calculateEffectivePermissions'
            );
            mockCalculateEffectivePermissions.mockResolvedValue([
                { id: 'workout.read', name: 'Read Workouts', resource: 'workout', action: 'read', scope: 'GYM' }
            ]);

            const results = await bulkPermissionService.getBulkUserPermissionSummaries(
                userIds,
                gymId
            );

            expect(results).toHaveLength(2);
            expect(results[0]?.userId).toBe('user1');
            expect(results[0]?.platformRole).toBe('USER');
            expect(results[1]?.userId).toBe('user2');
            expect(results[1]?.platformRole).toBe('ADMIN');
        });

        it('should return empty array for empty user list', async () => {
            const results = await bulkPermissionService.getBulkUserPermissionSummaries([]);

            expect(results).toHaveLength(0);
            expect(mockPrisma.$queryRaw).not.toHaveBeenCalled();
        });
    });

    describe('validateBulkCrossGymPermissions', () => {
        it('should validate cross-gym permissions for bulk operations', async () => {
            const userId = 'user123';
            const sourceGymIds = ['gym1', 'gym2'];
            const targetGymIds = ['gym3', 'gym4'];
            const operationType = 'transfer_member';

            // Mock user lookup - not platform admin
            mockPrisma.user.findUnique.mockResolvedValue({
                platformRoles: PlatformRole.USER
            });

            // Mock platform override check
            const mockCheckPlatformOverride = vi.spyOn(
                bulkPermissionService as any,
                'checkPlatformOverride'
            );
            mockCheckPlatformOverride.mockReturnValue(false);

            // Mock bulk gym permissions validation
            const mockValidateBulkGymPermissions = vi.spyOn(
                bulkPermissionService,
                'validateBulkGymPermissions'
            );
            mockValidateBulkGymPermissions.mockResolvedValue([
                { gymId: 'gym1', hasPermission: true },
                { gymId: 'gym2', hasPermission: true },
                { gymId: 'gym3', hasPermission: true },
                { gymId: 'gym4', hasPermission: false }
            ]);

            const result = await bulkPermissionService.validateBulkCrossGymPermissions(
                userId,
                sourceGymIds,
                targetGymIds,
                operationType
            );

            expect(result).toBe(false); // One gym denied access
            expect(mockValidateBulkGymPermissions).toHaveBeenCalledWith(
                userId,
                ['gym1', 'gym2', 'gym3', 'gym4'],
                GymRole.ADMIN
            );
        });

        it('should allow all operations for platform admins', async () => {
            const userId = 'admin123';

            // Mock user lookup - platform admin
            mockPrisma.user.findUnique.mockResolvedValue({
                platformRoles: PlatformRole.SUPERADMIN
            });

            // Mock platform override check
            const mockCheckPlatformOverride = vi.spyOn(
                bulkPermissionService as any,
                'checkPlatformOverride'
            );
            mockCheckPlatformOverride.mockReturnValue(true);

            const result = await bulkPermissionService.validateBulkCrossGymPermissions(
                userId,
                ['gym1'],
                ['gym2'],
                'transfer_member'
            );

            expect(result).toBe(true);
        });
    });

    describe('refreshPermissionCache', () => {
        it('should refresh the materialized view', async () => {
            mockPrisma.$executeRaw.mockResolvedValue(undefined);

            await bulkPermissionService.refreshPermissionCache();

            expect(mockPrisma.$executeRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('refresh_user_permission_summary')
                ])
            );
        });

        it('should handle refresh errors gracefully', async () => {
            mockPrisma.$executeRaw.mockRejectedValue(new Error('Refresh failed'));

            // Should not throw
            await expect(
                bulkPermissionService.refreshPermissionCache()
            ).resolves.toBeUndefined();
        });
    });

    describe('getUsersWithPermission', () => {
        it('should get users with specific permission in a gym', async () => {
            const gymId = 'gym123';
            const requiredPermission = 'admin.manage';
            const limit = 50;

            // Mock database response
            mockPrisma.$queryRaw.mockResolvedValue([
                { user_id: 'user1' },
                { user_id: 'user2' },
                { user_id: 'user3' }
            ]);

            const results = await bulkPermissionService.getUsersWithPermission(
                gymId,
                requiredPermission,
                limit
            );

            expect(results).toEqual(['user1', 'user2', 'user3']);
            expect(mockPrisma.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('admin.manage')
                ])
            );
        });

        it('should handle database errors gracefully', async () => {
            mockPrisma.$queryRaw.mockRejectedValue(new Error('Database error'));

            const results = await bulkPermissionService.getUsersWithPermission(
                'gym123',
                'admin.manage'
            );

            expect(results).toEqual([]);
        });
    });
});