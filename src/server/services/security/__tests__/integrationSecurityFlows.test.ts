import { GymRole, PlatformRole } from '@/types/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PermissionService } from '../../permission/permissionService';
import { SecurityAuditor } from '../securityAuditor';
import { SecurityError } from '../securityError';

// Mock Prisma with more comprehensive data
const mockPrisma = {
    user: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
    },
    userRole: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
    },
    gym: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
    },
    workoutRoutine: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
    },
    memberProfile: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
    },
    class: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
    },
    attendance: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
    },
    securityAuditLog: {
        create: vi.fn(),
        findMany: vi.fn(),
    },
};

vi.mock('@/db', () => ({
    prisma: mockPrisma,
}));

describe('Security Integration Tests - Complete Request Flows', () => {
    let permissionService: PermissionService;
    let securityAuditor: SecurityAuditor;

    // Test data setup
    const testUsers = {
        superAdmin: {
            id: 'superadmin-1',
            platformRoles: PlatformRole.SUPERADMIN,
        },
        platformAdmin: {
            id: 'admin-1',
            platformRoles: PlatformRole.ADMIN,
        },
        regularUser: {
            id: 'user-1',
            platformRoles: PlatformRole.USER,
        },
        gymAdmin: {
            id: 'gymadmin-1',
            platformRoles: PlatformRole.USER,
        },
        gymStaff: {
            id: 'gymstaff-1',
            platformRoles: PlatformRole.USER,
        },
        gymMember: {
            id: 'gymmember-1',
            platformRoles: PlatformRole.USER,
        },
    };

    const testGyms = {
        activeGym: {
            id: 'gym-1',
            name: 'Active Gym',
            status: 'ACTIVE',
        },
        suspendedGym: {
            id: 'gym-2',
            name: 'Suspended Gym',
            status: 'SUSPENDED',
        },
    };

    beforeEach(() => {
        permissionService = new PermissionService();
        securityAuditor = new SecurityAuditor();
        vi.clearAllMocks();
        mockPrisma.securityAuditLog.create.mockResolvedValue({});
    });

    describe('Complete User Role Transition Flows', () => {
        it('should handle user promotion from MEMBER to STAFF to ADMIN', async () => {
            const userId = testUsers.gymMember.id;
            const gymId = testGyms.activeGym.id;

            // Setup initial state - user is a gym member
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymMember);
            mockPrisma.gym.findUnique.mockResolvedValue(testGyms.activeGym);
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId,
                gymId,
                role: GymRole.MEMBER,
                user: testUsers.gymMember,
            });

            // Test 1: Member can access member-level resources
            const memberAccess = await permissionService.validateGymRole(userId, gymId, GymRole.MEMBER);
            expect(memberAccess).toBe(true);

            // Test 2: Member cannot access staff-level resources
            await expect(
                permissionService.validateGymRole(userId, gymId, GymRole.STAFF)
            ).rejects.toThrow(SecurityError);

            // Simulate promotion to STAFF
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId,
                gymId,
                role: GymRole.STAFF,
                user: testUsers.gymMember,
            });

            // Test 3: Staff can access staff and member resources
            const staffAccess = await permissionService.validateGymRole(userId, gymId, GymRole.STAFF);
            expect(staffAccess).toBe(true);

            const staffMemberAccess = await permissionService.validateGymRole(userId, gymId, GymRole.MEMBER);
            expect(staffMemberAccess).toBe(true);

            // Test 4: Staff cannot access admin resources
            await expect(
                permissionService.validateGymRole(userId, gymId, GymRole.ADMIN)
            ).rejects.toThrow(SecurityError);

            // Simulate promotion to ADMIN
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId,
                gymId,
                role: GymRole.ADMIN,
                user: testUsers.gymMember,
            });

            // Test 5: Admin can access all gym resources
            const adminAccess = await permissionService.validateGymRole(userId, gymId, GymRole.ADMIN);
            expect(adminAccess).toBe(true);

            const adminStaffAccess = await permissionService.validateGymRole(userId, gymId, GymRole.STAFF);
            expect(adminStaffAccess).toBe(true);

            const adminMemberAccess = await permissionService.validateGymRole(userId, gymId, GymRole.MEMBER);
            expect(adminMemberAccess).toBe(true);
        });

        it('should handle platform role changes affecting gym access', async () => {
            const userId = testUsers.regularUser.id;
            const gymId = testGyms.activeGym.id;

            // Setup: Regular user with no gym membership
            mockPrisma.gym.findUnique.mockResolvedValue(testGyms.activeGym);
            mockPrisma.userRole.findUnique.mockResolvedValue(null);

            // Test 1: Regular user cannot access gym without membership
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.regularUser);
            await expect(
                permissionService.validateGymRole(userId, gymId, GymRole.MEMBER)
            ).rejects.toThrow(SecurityError);

            // Simulate platform promotion to ADMIN
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.platformAdmin);

            // Test 2: Platform admin can override gym membership requirements
            const adminOverride = await permissionService.validateGymRole(userId, gymId, GymRole.ADMIN);
            expect(adminOverride).toBe(true);

            // Simulate platform promotion to SUPERADMIN
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.superAdmin);

            // Test 3: Superadmin can override any gym requirement
            const superAdminOverride = await permissionService.validateGymRole(userId, gymId, GymRole.ADMIN);
            expect(superAdminOverride).toBe(true);
        });
    });
    describe('Cross-Gym Permission Scenarios', () => {
        it('should handle user with multiple gym memberships', async () => {
            const userId = testUsers.gymMember.id;
            const gym1Id = testGyms.activeGym.id;
            const gym2Id = 'gym-3';

            // Setup user with different roles in different gyms
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymMember);
            mockPrisma.gym.findUnique.mockImplementation((params) => {
                if (params.where.id === gym1Id) {
                    return Promise.resolve(testGyms.activeGym);
                }
                if (params.where.id === gym2Id) {
                    return Promise.resolve({ id: gym2Id, status: 'ACTIVE' });
                }
                return Promise.resolve(null);
            });

            // User is ADMIN in gym1, MEMBER in gym2
            mockPrisma.userRole.findUnique.mockImplementation((params) => {
                if (params.where.userId_gymId.gymId === gym1Id) {
                    return Promise.resolve({
                        userId,
                        gymId: gym1Id,
                        role: GymRole.ADMIN,
                        user: testUsers.gymMember,
                    });
                }
                if (params.where.userId_gymId.gymId === gym2Id) {
                    return Promise.resolve({
                        userId,
                        gymId: gym2Id,
                        role: GymRole.MEMBER,
                        user: testUsers.gymMember,
                    });
                }
                return Promise.resolve(null);
            });

            // Test 1: User has admin access in gym1
            const gym1AdminAccess = await permissionService.validateGymRole(userId, gym1Id, GymRole.ADMIN);
            expect(gym1AdminAccess).toBe(true);

            // Test 2: User has only member access in gym2
            const gym2MemberAccess = await permissionService.validateGymRole(userId, gym2Id, GymRole.MEMBER);
            expect(gym2MemberAccess).toBe(true);

            await expect(
                permissionService.validateGymRole(userId, gym2Id, GymRole.ADMIN)
            ).rejects.toThrow(SecurityError);

            // Test 3: Cross-gym permission validation
            const crossGymPermission = 'gym.read';

            // Mock hasGymPermission for cross-gym validation
            const hasGymPermissionSpy = vi.spyOn(permissionService, 'hasGymPermission');
            hasGymPermissionSpy.mockImplementation((uid, gid, permission) => {
                if (gid === gym1Id) return Promise.resolve(true);  // Admin can read
                if (gid === gym2Id) return Promise.resolve(true);  // Member can read
                return Promise.resolve(false);
            });

            const crossGymAccess = await permissionService.validateCrossGymPermission(
                userId,
                [gym1Id, gym2Id],
                crossGymPermission
            );
            expect(crossGymAccess).toBe(true);

            hasGymPermissionSpy.mockRestore();
        });

        it('should handle cross-gym permission failures', async () => {
            const userId = testUsers.gymMember.id;
            const gym1Id = testGyms.activeGym.id;
            const gym2Id = 'gym-unauthorized';

            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymMember);

            // Mock hasGymPermission to fail for one gym
            const hasGymPermissionSpy = vi.spyOn(permissionService, 'hasGymPermission');
            hasGymPermissionSpy.mockImplementation((uid, gid, permission) => {
                if (gid === gym1Id) return Promise.resolve(true);   // Has access to gym1
                if (gid === gym2Id) return Promise.resolve(false);  // No access to gym2
                return Promise.resolve(false);
            });

            await expect(
                permissionService.validateCrossGymPermission(userId, [gym1Id, gym2Id], 'gym.read')
            ).rejects.toThrow(SecurityError);

            hasGymPermissionSpy.mockRestore();
        });
    });

    describe('Resource Access Integration Flows', () => {
        it('should handle complete workout resource access flow', async () => {
            const userId = testUsers.gymMember.id;
            const gymId = testGyms.activeGym.id;
            const workoutId = 'workout-123';

            // Setup user and gym
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymMember);
            mockPrisma.gym.findUnique.mockResolvedValue(testGyms.activeGym);
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId,
                gymId,
                role: GymRole.MEMBER,
                user: testUsers.gymMember,
            });

            // Test 1: User can access their own workout
            mockPrisma.workoutRoutine.findUnique.mockResolvedValue({
                memberProfile: { userId },
                gym: testGyms.activeGym,
            });

            const ownWorkoutAccess = await permissionService.hasResourcePermission(
                userId,
                'workout',
                workoutId,
                'read'
            );
            expect(ownWorkoutAccess).toBe(true);

            // Test 2: User cannot access another user's workout
            mockPrisma.workoutRoutine.findUnique.mockResolvedValue({
                memberProfile: { userId: 'other-user' },
                gym: testGyms.activeGym,
            });

            await expect(
                permissionService.hasResourcePermission(userId, 'workout', workoutId, 'read')
            ).rejects.toThrow(SecurityError);

            // Test 3: Gym staff can access member workouts in their gym
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymStaff);
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId: testUsers.gymStaff.id,
                gymId,
                role: GymRole.STAFF,
                user: testUsers.gymStaff,
            });

            const staffWorkoutAccess = await permissionService.hasResourcePermission(
                testUsers.gymStaff.id,
                'workout',
                workoutId,
                'read'
            );
            expect(staffWorkoutAccess).toBe(true);

            // Test 4: Platform admin can access any workout
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.platformAdmin);

            const adminWorkoutAccess = await permissionService.hasResourcePermission(
                testUsers.platformAdmin.id,
                'workout',
                workoutId,
                'read'
            );
            expect(adminWorkoutAccess).toBe(true);
        });

        it('should handle member profile access with different roles', async () => {
            const targetMemberId = testUsers.gymMember.id;
            const gymId = testGyms.activeGym.id;
            const profileId = 'profile-123';

            // Setup target member profile
            mockPrisma.memberProfile.findUnique.mockResolvedValue({
                userId: targetMemberId,
                gym: testGyms.activeGym,
            });

            // Test 1: Member can access their own profile
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymMember);

            const ownProfileAccess = await permissionService.hasResourcePermission(
                targetMemberId,
                'member',
                profileId,
                'read'
            );
            expect(ownProfileAccess).toBe(true);

            // Test 2: Other member cannot access profile
            const otherMemberId = 'other-member';
            mockPrisma.user.findUnique.mockResolvedValue({
                id: otherMemberId,
                platformRoles: PlatformRole.USER,
            });

            await expect(
                permissionService.hasResourcePermission(otherMemberId, 'member', profileId, 'read')
            ).rejects.toThrow(SecurityError);

            // Test 3: Gym staff can access member profiles in their gym
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymStaff);
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId: testUsers.gymStaff.id,
                gymId,
                role: GymRole.STAFF,
                user: testUsers.gymStaff,
            });

            const staffProfileAccess = await permissionService.hasResourcePermission(
                testUsers.gymStaff.id,
                'member',
                profileId,
                'read'
            );
            expect(staffProfileAccess).toBe(true);
        });
    }); d
    escribe('Gym Status Change Impact Flows', () => {
        it('should handle gym suspension affecting user access', async () => {
            const userId = testUsers.gymMember.id;
            const gymId = testGyms.activeGym.id;

            // Setup user with gym membership
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymMember);
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId,
                gymId,
                role: GymRole.MEMBER,
                user: testUsers.gymMember,
            });

            // Test 1: User has access when gym is active
            mockPrisma.gym.findUnique.mockResolvedValue(testGyms.activeGym);

            const activeGymAccess = await permissionService.validateGymRole(userId, gymId, GymRole.MEMBER);
            expect(activeGymAccess).toBe(true);

            // Test 2: User loses access when gym is suspended
            mockPrisma.gym.findUnique.mockResolvedValue(testGyms.suspendedGym);

            await expect(
                permissionService.validateGymRole(userId, gymId, GymRole.MEMBER)
            ).rejects.toThrow(SecurityError);

            // Test 3: Platform admin can still access suspended gym
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.platformAdmin);
            mockPrisma.userRole.findUnique.mockResolvedValue(null); // No gym membership

            const adminSuspendedAccess = await permissionService.validateGymRole(
                testUsers.platformAdmin.id,
                gymId,
                GymRole.ADMIN
            );
            expect(adminSuspendedAccess).toBe(true);
        });

        it('should handle gym deletion and orphaned roles', async () => {
            const userId = testUsers.gymMember.id;
            const deletedGymId = 'deleted-gym';

            // Setup user with role in deleted gym
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymMember);
            mockPrisma.gym.findUnique.mockResolvedValue(null); // Gym deleted
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId,
                gymId: deletedGymId,
                role: GymRole.ADMIN,
                user: testUsers.gymMember,
            });

            // Test: User cannot access deleted gym even with existing role
            await expect(
                permissionService.validateGymRole(userId, deletedGymId, GymRole.MEMBER)
            ).rejects.toThrow(SecurityError);
        });
    });

    describe('Permission Caching and Consistency Flows', () => {
        it('should handle rapid permission checks with role changes', async () => {
            const userId = testUsers.gymMember.id;
            const gymId = testGyms.activeGym.id;

            // Setup initial state
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymMember);
            mockPrisma.gym.findUnique.mockResolvedValue(testGyms.activeGym);

            // Simulate role change during concurrent requests
            let callCount = 0;
            mockPrisma.userRole.findUnique.mockImplementation(() => {
                callCount++;
                if (callCount <= 2) {
                    // First two calls: user is MEMBER
                    return Promise.resolve({
                        userId,
                        gymId,
                        role: GymRole.MEMBER,
                        user: testUsers.gymMember,
                    });
                } else {
                    // Later calls: user is promoted to STAFF
                    return Promise.resolve({
                        userId,
                        gymId,
                        role: GymRole.STAFF,
                        user: testUsers.gymMember,
                    });
                }
            });

            // Test concurrent permission checks
            const promises = [
                permissionService.validateGymRole(userId, gymId, GymRole.MEMBER),
                permissionService.validateGymRole(userId, gymId, GymRole.MEMBER),
                permissionService.validateGymRole(userId, gymId, GymRole.MEMBER),
                permissionService.validateGymRole(userId, gymId, GymRole.MEMBER),
            ];

            const results = await Promise.allSettled(promises);

            // All should succeed as they all check for MEMBER role
            expect(results.every(r => r.status === 'fulfilled')).toBe(true);
        });

        it('should handle permission inheritance correctly', async () => {
            const userId = testUsers.gymAdmin.id;
            const gymId = testGyms.activeGym.id;

            // Setup gym admin
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymAdmin);
            mockPrisma.gym.findUnique.mockResolvedValue(testGyms.activeGym);
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId,
                gymId,
                role: GymRole.ADMIN,
                user: testUsers.gymAdmin,
            });

            // Test role hierarchy - admin should have all lower role permissions
            const adminAccess = await permissionService.validateGymRole(userId, gymId, GymRole.ADMIN);
            expect(adminAccess).toBe(true);

            const staffAccess = await permissionService.validateGymRole(userId, gymId, GymRole.STAFF);
            expect(staffAccess).toBe(true);

            const memberAccess = await permissionService.validateGymRole(userId, gymId, GymRole.MEMBER);
            expect(memberAccess).toBe(true);

            // Test permission inheritance for gym permissions
            const adminPermissions = [
                'gym.manage_members',
                'gym.manage_staff',
                'gym.view_reports',
                'gym.manage_classes',
                'member.read',
                'member.update',
            ];

            for (const permission of adminPermissions) {
                const hasPermission = await permissionService.hasGymPermission(userId, gymId, permission);
                expect(hasPermission).toBe(true);
            }
        });
    });

    describe('Audit Trail Integration', () => {
        it('should create comprehensive audit trail for security events', async () => {
            const userId = testUsers.gymMember.id;
            const gymId = testGyms.activeGym.id;

            // Setup
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymMember);
            mockPrisma.gym.findUnique.mockResolvedValue(testGyms.activeGym);
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId,
                gymId,
                role: GymRole.MEMBER,
                user: testUsers.gymMember,
            });

            // Test successful access - should log access event
            await permissionService.validateGymRole(userId, gymId, GymRole.MEMBER);
            expect(mockPrisma.securityAuditLog.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        userId,
                        action: 'gym_role_validation',
                        resource: 'gym',
                        result: 'ALLOWED',
                    })
                })
            );

            // Test failed access - should log security violation
            try {
                await permissionService.validateGymRole(userId, gymId, GymRole.ADMIN);
            } catch (error) {
                // Expected to fail
            }

            expect(mockPrisma.securityAuditLog.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        userId,
                        action: 'gym_role_validation',
                        resource: 'gym',
                        result: 'DENIED',
                    })
                })
            );
        });

        it('should handle audit logging failures gracefully', async () => {
            const userId = testUsers.gymMember.id;
            const gymId = testGyms.activeGym.id;

            // Setup
            mockPrisma.user.findUnique.mockResolvedValue(testUsers.gymMember);
            mockPrisma.gym.findUnique.mockResolvedValue(testGyms.activeGym);
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId,
                gymId,
                role: GymRole.MEMBER,
                user: testUsers.gymMember,
            });

            // Make audit logging fail
            mockPrisma.securityAuditLog.create.mockRejectedValue(new Error('Audit log database full'));

            // Permission check should still succeed even if audit logging fails
            const result = await permissionService.validateGymRole(userId, gymId, GymRole.MEMBER);
            expect(result).toBe(true);
        });
    });
});