import { PlatformRole } from '@/types/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SecurityError } from '../../security/securityError';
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

describe('PermissionService - Comprehensive Role Testing', () => {
    let permissionService: PermissionService;

    beforeEach(() => {
        permissionService = new PermissionService();
        vi.clearAllMocks();
        mockPrisma.securityAuditLog.create.mockResolvedValue({});
    });

    describe('Platform Role Hierarchy - All Combinations', () => {
        const testCases = [
            // SUPERADMIN can access everything
            { userRole: PlatformRole.SUPERADMIN, requiredRole: PlatformRole.SUPERADMIN, expected: true },
            { userRole: PlatformRole.SUPERADMIN, requiredRole: PlatformRole.ADMIN, expected: true },
            { userRole: PlatformRole.SUPERADMIN, requiredRole: PlatformRole.USER, expected: true },

            // ADMIN can access ADMIN and USER
            { userRole: PlatformRole.ADMIN, requiredRole: PlatformRole.SUPERADMIN, expected: false },
            { userRole: PlatformRole.ADMIN, requiredRole: PlatformRole.ADMIN, expected: true },
            { userRole: PlatformRole.ADMIN, requiredRole: PlatformRole.USER, expected: true },

            // USER can only access USER
            { userRole: PlatformRole.USER, requiredRole: PlatformRole.SUPERADMIN, expected: false },
            { userRole: PlatformRole.USER, requiredRole: PlatformRole.ADMIN, expected: false },
            { userRole: PlatformRole.USER, requiredRole: PlatformRole.USER, expected: true },
        ];

        testCases.forEach(({ userRole, requiredRole, expected }) => {
            it(`should ${expected ? 'allow' : 'deny'} ${userRole} access to ${requiredRole} role`, async () => {
                mockPrisma.user.findUnique.mockResolvedValue({
                    id: 'user1',
                    platformRoles: userRole,
                });

                if (expected) {
                    const result = await permissionService.validatePlatformRole('user1', requiredRole);
                    expect(result).toBe(true);
                } else {
                    await expect(
                        permissionService.validatePlatformRole('user1', requiredRole)
                    ).rejects.toThrow(SecurityError);
                }
            });
        });
    }); de
    scribe('Gym Role Hierarchy - All Combinations', () => {
        const gymRoleTestCases = [
            // GYM_ADMIN can access all gym roles
            { userRole: GymRole.ADMIN, requiredRole: GymRole.ADMIN, expected: true },
            { userRole: GymRole.ADMIN, requiredRole: GymRole.STAFF, expected: true },
            { userRole: GymRole.ADMIN, requiredRole: GymRole.MEMBER, expected: true },

            // GYM_STAFF can access STAFF and MEMBER
            { userRole: GymRole.STAFF, requiredRole: GymRole.ADMIN, expected: false },
            { userRole: GymRole.STAFF, requiredRole: GymRole.STAFF, expected: true },
            { userRole: GymRole.STAFF, requiredRole: GymRole.MEMBER, expected: true },

            // GYM_MEMBER can only access MEMBER
            { userRole: GymRole.MEMBER, requiredRole: GymRole.ADMIN, expected: false },
            { userRole: GymRole.MEMBER, requiredRole: GymRole.STAFF, expected: false },
            { userRole: GymRole.MEMBER, requiredRole: GymRole.MEMBER, expected: true },
        ];

        gymRoleTestCases.forEach(({ userRole, requiredRole, expected }) => {
            it(`should ${expected ? 'allow' : 'deny'} ${userRole} access to ${requiredRole} gym role`, async () => {
                mockPrisma.gym.findUnique.mockResolvedValue({
                    id: 'gym1',
                    status: 'ACTIVE',
                });
                mockPrisma.userRole.findUnique.mockResolvedValue({
                    userId: 'user1',
                    gymId: 'gym1',
                    role: userRole,
                    user: {
                        platformRoles: PlatformRole.USER,
                    },
                });

                if (expected) {
                    const result = await permissionService.validateGymRole('user1', 'gym1', requiredRole);
                    expect(result).toBe(true);
                } else {
                    await expect(
                        permissionService.validateGymRole('user1', 'gym1', requiredRole)
                    ).rejects.toThrow(SecurityError);
                }
            });
        });
    });

    describe('Platform Override Scenarios', () => {
        it('should allow SUPERADMIN to override any gym role requirement', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue(null); // No gym membership
            mockPrisma.user.findUnique.mockResolvedValue({
                platformRoles: PlatformRole.SUPERADMIN,
            });

            const result = await permissionService.validateGymRole('user1', 'gym1', GymRole.ADMIN);
            expect(result).toBe(true);
        });

        it('should allow ADMIN to override any gym role requirement', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue(null); // No gym membership
            mockPrisma.user.findUnique.mockResolvedValue({
                platformRoles: PlatformRole.ADMIN,
            });

            const result = await permissionService.validateGymRole('user1', 'gym1', GymRole.ADMIN);
            expect(result).toBe(true);
        });

        it('should NOT allow USER to override gym role requirements', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue(null); // No gym membership
            mockPrisma.user.findUnique.mockResolvedValue({
                platformRoles: PlatformRole.USER,
            });

            await expect(
                permissionService.validateGymRole('user1', 'gym1', GymRole.MEMBER)
            ).rejects.toThrow(SecurityError);
        });
    });
    describe('Permission System - All Role Combinations', () => {
        const platformPermissions = [
            'platform.manage_gyms',
            'platform.manage_users',
            'platform.view_analytics',
            'gym.manage',
            'gym.create',
            'user.read_profile',
            'user.update_profile',
        ];

        const gymPermissions = [
            'gym.manage_members',
            'gym.manage_staff',
            'gym.view_reports',
            'gym.manage_classes',
            'member.read',
            'member.update',
        ];

        describe('Platform Permission Tests', () => {
            platformPermissions.forEach(permission => {
                it(`should allow SUPERADMIN ${permission} permission`, async () => {
                    mockPrisma.user.findUnique.mockResolvedValue({
                        id: 'user1',
                        platformRoles: PlatformRole.SUPERADMIN,
                    });

                    const result = await permissionService.hasPlatformPermission('user1', permission);
                    expect(result).toBe(true);
                });

                it(`should handle ADMIN ${permission} permission based on permission type`, async () => {
                    mockPrisma.user.findUnique.mockResolvedValue({
                        id: 'user1',
                        platformRoles: PlatformRole.ADMIN,
                    });

                    const result = await permissionService.hasPlatformPermission('user1', permission);

                    // ADMIN should have most permissions except some platform-specific ones
                    if (permission.startsWith('platform.')) {
                        expect(result).toBe(true); // ADMIN has platform permissions
                    } else {
                        expect(result).toBe(true); // ADMIN has gym and user permissions
                    }
                });

                it(`should handle USER ${permission} permission based on permission type`, async () => {
                    mockPrisma.user.findUnique.mockResolvedValue({
                        id: 'user1',
                        platformRoles: PlatformRole.USER,
                    });

                    const result = await permissionService.hasPlatformPermission('user1', permission);

                    // USER should only have basic user permissions
                    if (permission.startsWith('user.')) {
                        expect(result).toBe(true);
                    } else {
                        expect(result).toBe(false);
                    }
                });
            });
        });

        describe('Gym Permission Tests', () => {
            gymPermissions.forEach(permission => {
                it(`should allow GYM_ADMIN ${permission} in their gym`, async () => {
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

                    const result = await permissionService.hasGymPermission('user1', 'gym1', permission);
                    expect(result).toBe(true);
                });

                it(`should handle GYM_STAFF ${permission} based on permission type`, async () => {
                    mockPrisma.gym.findUnique.mockResolvedValue({
                        id: 'gym1',
                        name: 'Test Gym',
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

                    const result = await permissionService.hasGymPermission('user1', 'gym1', permission);

                    // STAFF should have member-related permissions but not management permissions
                    if (permission.includes('manage_members') || permission.includes('manage_staff')) {
                        expect(result).toBe(false);
                    } else {
                        expect(result).toBe(true);
                    }
                });

                it(`should handle GYM_MEMBER ${permission} based on permission type`, async () => {
                    mockPrisma.gym.findUnique.mockResolvedValue({
                        id: 'gym1',
                        name: 'Test Gym',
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

                    const result = await permissionService.hasGymPermission('user1', 'gym1', permission);

                    // MEMBER should only have basic read permissions
                    if (permission.includes('manage') || permission.includes('update')) {
                        expect(result).toBe(false);
                    } else if (permission.includes('read') || permission.includes('view')) {
                        expect(result).toBe(true);
                    } else {
                        expect(result).toBe(false);
                    }
                });
            });
        });
    }); descr
    ibe('Error Handling - All Error Codes', () => {
        it('should throw AUTHENTICATION_REQUIRED for non-existent user', async () => {
            mockPrisma.user.findUnique.mockResolvedValue(null);

            try {
                await permissionService.validatePlatformRole('nonexistent', PlatformRole.USER);
                expect.fail('Should have thrown SecurityError');
            } catch (error) {
                expect(error).toBeInstanceOf(SecurityError);
                expect((error as SecurityError).code).toBe(SecurityErrorCode.AUTHENTICATION_REQUIRED);
            }
        });

        it('should throw INSUFFICIENT_PERMISSIONS for role mismatch', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });

            try {
                await permissionService.validatePlatformRole('user1', PlatformRole.ADMIN);
                expect.fail('Should have thrown SecurityError');
            } catch (error) {
                expect(error).toBeInstanceOf(SecurityError);
                expect((error as SecurityError).code).toBe(SecurityErrorCode.INSUFFICIENT_PERMISSIONS);
            }
        });

        it('should throw GYM_ACCESS_DENIED for non-existent gym', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue(null);

            try {
                await permissionService.validateGymRole('user1', 'nonexistent', GymRole.MEMBER);
                expect.fail('Should have thrown SecurityError');
            } catch (error) {
                expect(error).toBeInstanceOf(SecurityError);
                expect((error as SecurityError).code).toBe(SecurityErrorCode.GYM_ACCESS_DENIED);
            }
        });

        it('should throw GYM_ACCESS_DENIED for inactive gym', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'SUSPENDED',
            });

            try {
                await permissionService.validateGymRole('user1', 'gym1', GymRole.MEMBER);
                expect.fail('Should have thrown SecurityError');
            } catch (error) {
                expect(error).toBeInstanceOf(SecurityError);
                expect((error as SecurityError).code).toBe(SecurityErrorCode.GYM_ACCESS_DENIED);
            }
        });

        it('should throw RESOURCE_ACCESS_DENIED for non-existent resource', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.workoutRoutine.findUnique.mockResolvedValue(null);

            try {
                await permissionService.hasResourcePermission('user1', 'workout', 'nonexistent', 'read');
                expect.fail('Should have thrown SecurityError');
            } catch (error) {
                expect(error).toBeInstanceOf(SecurityError);
                expect((error as SecurityError).code).toBe(SecurityErrorCode.RESOURCE_ACCESS_DENIED);
            }
        });

        it('should convert generic errors to SecurityError', async () => {
            mockPrisma.user.findUnique.mockRejectedValue(new Error('Database connection failed'));

            try {
                await permissionService.validatePlatformRole('user1', PlatformRole.USER);
                expect.fail('Should have thrown SecurityError');
            } catch (error) {
                expect(error).toBeInstanceOf(SecurityError);
                expect((error as SecurityError).code).toBe(SecurityErrorCode.INVALID_ROLE);
            }
        });
    });

    describe('Edge Cases and Boundary Conditions', () => {
        it('should handle empty string inputs gracefully', async () => {
            try {
                await permissionService.validatePlatformRole('', PlatformRole.USER);
                expect.fail('Should have thrown SecurityError');
            } catch (error) {
                expect(error).toBeInstanceOf(SecurityError);
            }
        });

        it('should handle null role values', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: null as any,
            });

            try {
                await permissionService.validatePlatformRole('user1', PlatformRole.USER);
                expect.fail('Should have thrown SecurityError');
            } catch (error) {
                expect(error).toBeInstanceOf(SecurityError);
            }
        });

        it('should handle concurrent permission checks', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.ADMIN,
            });

            const promises = Array.from({ length: 10 }, (_, i) =>
                permissionService.hasPlatformPermission('user1', `permission${i}`)
            );

            const results = await Promise.allSettled(promises);
            expect(results.every(r => r.status === 'fulfilled')).toBe(true);
        });

        it('should handle very long permission strings', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.SUPERADMIN,
            });

            const longPermission = 'a'.repeat(1000);
            const result = await permissionService.hasPlatformPermission('user1', longPermission);
            expect(result).toBe(true);
        });

        it('should handle special characters in permission strings', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.SUPERADMIN,
            });

            const specialPermission = 'permission.with-special_chars@123!';
            const result = await permissionService.hasPlatformPermission('user1', specialPermission);
            expect(result).toBe(true);
        });
    });
});