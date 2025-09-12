import { GymRole, PlatformRole } from '@/types/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SecurityError, SecurityErrorCode } from '../../security/securityError';
import { PermissionService } from '../permissionService';

// Mock Prisma
const mockPrisma = {
    user: {
        findUnique: vi.fn(),
    },
    userRole: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
    },
    gym: {
        findUnique: vi.fn(),
    },
    workoutRoutine: {
        findUnique: vi.fn(),
    },
    memberProfile: {
        findUnique: vi.fn(),
    },
    class: {
        findUnique: vi.fn(),
    },
    attendance: {
        findUnique: vi.fn(),
    },
    securityAuditLog: {
        create: vi.fn(),
    },
};

vi.mock('@/db', () => ({
    prisma: mockPrisma,
}));

describe('PermissionService', () => {
    let permissionService: PermissionService;

    beforeEach(() => {
        permissionService = new PermissionService();
        vi.clearAllMocks();
    });

    describe('validatePlatformRole', () => {
        it('should allow SUPERADMIN to access ADMIN role', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.SUPERADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.validatePlatformRole('user1', PlatformRole.ADMIN);
            expect(result).toBe(true);
            expect(mockPrisma.securityAuditLog.create).toHaveBeenCalled();
        });

        it('should allow ADMIN to access ADMIN role', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.validatePlatformRole('user1', PlatformRole.ADMIN);
            expect(result).toBe(true);
        });

        it('should allow ADMIN to access USER role', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.validatePlatformRole('user1', PlatformRole.USER);
            expect(result).toBe(true);
        });

        it('should deny USER access to ADMIN role', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validatePlatformRole('user1', PlatformRole.ADMIN)
            ).rejects.toThrow(SecurityError);
        });

        it('should throw AUTHENTICATION_REQUIRED for non-existent user', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validatePlatformRole('user1', PlatformRole.USER)
            ).rejects.toThrow(SecurityError);
        });

        it('should handle database errors gracefully', async () => {
            mockPrisma.user.findUnique.mockRejectedValue(new Error('Database error'));
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validatePlatformRole('user1', PlatformRole.USER)
            ).rejects.toThrow(SecurityError);
        });
    });

    describe('validateGymRole', () => {
        it('should allow GYM_ADMIN to access STAFF role', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId: 'user1',
                gymId: 'gym1',
                role: GymRole.ADMIN,
                user: {
                    platformRoles: PlatformRole.USER,
                },
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.validateGymRole('user1', 'gym1', GymRole.STAFF);
            expect(result).toBe(true);
        });

        it('should allow GYM_ADMIN to access MEMBER role', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId: 'user1',
                gymId: 'gym1',
                role: GymRole.ADMIN,
                user: {
                    platformRoles: PlatformRole.USER,
                },
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.validateGymRole('user1', 'gym1', GymRole.MEMBER);
            expect(result).toBe(true);
        });

        it('should allow GYM_STAFF to access MEMBER role', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId: 'user1',
                gymId: 'gym1',
                role: GymRole.STAFF,
                user: {
                    platformRoles: PlatformRole.USER,
                },
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.validateGymRole('user1', 'gym1', GymRole.MEMBER);
            expect(result).toBe(true);
        });

        it('should deny MEMBER access to ADMIN role', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId: 'user1',
                gymId: 'gym1',
                role: GymRole.MEMBER,
                user: {
                    platformRoles: PlatformRole.USER,
                },
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validateGymRole('user1', 'gym1', GymRole.ADMIN)
            ).rejects.toThrow(SecurityError);
        });

        it('should deny MEMBER access to STAFF role', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId: 'user1',
                gymId: 'gym1',
                role: GymRole.MEMBER,
                user: {
                    platformRoles: PlatformRole.USER,
                },
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validateGymRole('user1', 'gym1', GymRole.STAFF)
            ).rejects.toThrow(SecurityError);
        });

        it('should allow platform ADMIN to override gym roles', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue(null);
            mockPrisma.user.findUnique.mockResolvedValue({
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.validateGymRole('user1', 'gym1', GymRole.ADMIN);
            expect(result).toBe(true);
        });

        it('should allow platform SUPERADMIN to override gym roles', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue(null);
            mockPrisma.user.findUnique.mockResolvedValue({
                platformRoles: PlatformRole.SUPERADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.validateGymRole('user1', 'gym1', GymRole.ADMIN);
            expect(result).toBe(true);
        });

        it('should deny access to non-existent gym', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue(null);
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validateGymRole('user1', 'gym1', GymRole.MEMBER)
            ).rejects.toThrow(SecurityError);
        });

        it('should deny access to inactive gym', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'INACTIVE',
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validateGymRole('user1', 'gym1', GymRole.MEMBER)
            ).rejects.toThrow(SecurityError);
        });

        it('should deny access when user has no role in gym and no platform override', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue(null);
            mockPrisma.user.findUnique.mockResolvedValue({
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validateGymRole('user1', 'gym1', GymRole.MEMBER)
            ).rejects.toThrow(SecurityError);
        });
    });

    describe('hasPlatformPermission', () => {
        it('should allow SUPERADMIN all permissions', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.SUPERADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.hasPlatformPermission('user1', 'any.permission');
            expect(result).toBe(true);
        });

        it('should allow ADMIN gym permissions', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.hasPlatformPermission('user1', 'gym.manage');
            expect(result).toBe(true);
        });

        it('should allow ADMIN platform permissions', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.hasPlatformPermission('user1', 'platform.manage_users');
            expect(result).toBe(true);
        });

        it('should deny USER admin permissions', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.hasPlatformPermission('user1', 'platform.manage_gyms');
            expect(result).toBe(false);
        });

        it('should allow USER basic permissions', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.hasPlatformPermission('user1', 'user.read_profile');
            expect(result).toBe(true);
        });

        it('should throw error for non-existent user', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.hasPlatformPermission('user1', 'any.permission')
            ).rejects.toThrow(SecurityError);
        });
    });

    describe('getRoleHierarchy', () => {
        it('should return correct hierarchy for SUPERADMIN', async () => {
            const hierarchy = await permissionService.getRoleHierarchy(PlatformRole.SUPERADMIN);
            expect(hierarchy).toEqual([
                PlatformRole.SUPERADMIN,
                PlatformRole.ADMIN,
                PlatformRole.USER,
            ]);
        });

        it('should return correct hierarchy for GYM_ADMIN', async () => {
            const hierarchy = await permissionService.getRoleHierarchy(GymRole.ADMIN);
            expect(hierarchy).toEqual([
                GymRole.ADMIN,
                GymRole.STAFF,
                GymRole.MEMBER,
            ]);
        });

        it('should return single role for MEMBER', async () => {
            const hierarchy = await permissionService.getRoleHierarchy(GymRole.MEMBER);
            expect(hierarchy).toEqual([GymRole.MEMBER]);
        });
    });

    describe('hasGymPermission', () => {
        it('should allow GYM_ADMIN all gym permissions', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                name: 'Test Gym',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId: 'user1',
                gymId: 'gym1',
                role: GymRole.ADMIN,
                user: {
                    platformRoles: PlatformRole.USER,
                },
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.hasGymPermission('user1', 'gym1', 'gym.manage_members');
            expect(result).toBe(true);
        });

        it('should allow platform ADMIN to override gym permissions', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                name: 'Test Gym',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue(null);
            mockPrisma.user.findUnique.mockResolvedValue({
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.hasGymPermission('user1', 'gym1', 'gym.manage_members');
            expect(result).toBe(true);
        });

        it('should deny access to non-existent gym', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue(null);
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.hasGymPermission('user1', 'gym1', 'gym.read')
            ).rejects.toThrow(SecurityError);
        });

        it('should deny access to inactive gym', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                name: 'Test Gym',
                status: 'INACTIVE',
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.hasGymPermission('user1', 'gym1', 'gym.read')
            ).rejects.toThrow(SecurityError);
        });

        it('should deny access when user has no gym membership', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                name: 'Test Gym',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue(null);
            mockPrisma.user.findUnique.mockResolvedValue({
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.hasGymPermission('user1', 'gym1', 'gym.read')
            ).rejects.toThrow(SecurityError);
        });
    });

    describe('hasResourcePermission', () => {
        it('should allow platform ADMIN access to any resource', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.hasResourcePermission('user1', 'workout', 'workout1', 'read');
            expect(result).toBe(true);
        });

        it('should allow resource owner access', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.workoutRoutine.findUnique.mockResolvedValue({
                memberProfile: {
                    userId: 'user1',
                },
                gym: {
                    id: 'gym1',
                    status: 'ACTIVE',
                },
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.hasResourcePermission('user1', 'workout', 'workout1', 'read');
            expect(result).toBe(true);
        });

        it('should deny access to non-existent resource', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.workoutRoutine.findUnique.mockResolvedValue(null);
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.hasResourcePermission('user1', 'workout', 'workout1', 'read')
            ).rejects.toThrow(SecurityError);
        });

        it('should throw error for non-existent user', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.hasResourcePermission('user1', 'workout', 'workout1', 'read')
            ).rejects.toThrow(SecurityError);
        });
    });

    describe('validateCrossGymPermission', () => {
        it('should allow platform ADMIN cross-gym access', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.validateCrossGymPermission('user1', ['gym1', 'gym2'], 'gym.read');
            expect(result).toBe(true);
        });

        it('should require permission in all gyms for non-platform users', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });

            // Mock hasGymPermission to be called for each gym
            const hasGymPermissionSpy = vi.spyOn(permissionService, 'hasGymPermission');
            hasGymPermissionSpy.mockResolvedValueOnce(true);  // gym1 - allowed
            hasGymPermissionSpy.mockResolvedValueOnce(false); // gym2 - denied

            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validateCrossGymPermission('user1', ['gym1', 'gym2'], 'gym.read')
            ).rejects.toThrow(SecurityError);

            hasGymPermissionSpy.mockRestore();
        });
    });

    describe('getUserPermissions', () => {
        it('should return platform and gym permissions for user', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.userRole.findMany.mockResolvedValue([
                {
                    gymId: 'gym1',
                    role: GymRole.MEMBER,
                    gym: {
                        id: 'gym1',
                        status: 'ACTIVE',
                    },
                },
            ]);

            const permissions = await permissionService.getUserPermissions('user1');
            expect(Array.isArray(permissions)).toBe(true);
        });

        it('should return gym-specific permissions when gymId provided', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });

            const permissions = await permissionService.getUserPermissions('user1', 'gym1');
            expect(Array.isArray(permissions)).toBe(true);
        });

        it('should throw error for non-existent user', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);

            await expect(
                permissionService.getUserPermissions('user1')
            ).rejects.toThrow(SecurityError);
        });
    });

    describe('getUserGymMemberships', () => {
        it('should return user gym memberships', async () => {
            mockPrisma.userRole.findMany.mockResolvedValue([
                {
                    gymId: 'gym1',
                    role: GymRole.ADMIN,
                    gym: {
                        id: 'gym1',
                        name: 'Test Gym 1',
                        status: 'ACTIVE',
                    },
                },
                {
                    gymId: 'gym2',
                    role: GymRole.MEMBER,
                    gym: {
                        id: 'gym2',
                        name: 'Test Gym 2',
                        status: 'ACTIVE',
                    },
                },
            ]);

            const memberships = await permissionService.getUserGymMemberships('user1');
            expect(memberships).toHaveLength(2);
            expect(memberships[0]).toEqual({
                gymId: 'gym1',
                gymName: 'Test Gym 1',
                role: GymRole.ADMIN,
                isActive: true,
            });
        });

        it('should handle empty memberships', async () => {
            mockPrisma.userRole.findMany.mockResolvedValue([]);

            const memberships = await permissionService.getUserGymMemberships('user1');
            expect(memberships).toHaveLength(0);
        });

        it('should handle database errors', async () => {
            mockPrisma.userRole.findMany.mockRejectedValue(new Error('Database error'));

            await expect(
                permissionService.getUserGymMemberships('user1')
            ).rejects.toThrow(SecurityError);
        });
    });

    describe('Error Handling', () => {
        it('should handle SecurityError instances properly', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            try {
                await permissionService.validatePlatformRole('user1', PlatformRole.USER);
            } catch (error) {
                expect(error).toBeInstanceOf(SecurityError);
                expect((error as SecurityError).code).toBe(SecurityErrorCode.AUTHENTICATION_REQUIRED);
            }
        });

        it('should convert generic errors to SecurityError', async () => {
            mockPrisma.user.findUnique.mockRejectedValue(new Error('Database connection failed'));
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            try {
                await permissionService.validatePlatformRole('user1', PlatformRole.USER);
            } catch (error) {
                expect(error).toBeInstanceOf(SecurityError);
            }
        });
    });

    describe('Edge Cases', () => {
        it('should handle null/undefined inputs gracefully', async () => {
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validatePlatformRole('', PlatformRole.USER)
            ).rejects.toThrow(SecurityError);

            await expect(
                permissionService.validateGymRole('user1', '', GymRole.MEMBER)
            ).rejects.toThrow(SecurityError);
        });

        it('should handle concurrent permission checks', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const promises = [
                permissionService.hasPlatformPermission('user1', 'perm1'),
                permissionService.hasPlatformPermission('user1', 'perm2'),
                permissionService.hasPlatformPermission('user1', 'perm3'),
            ];

            const results = await Promise.all(promises);
            expect(results).toEqual([true, true, true]);
        });
    });
});