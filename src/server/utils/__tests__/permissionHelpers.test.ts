import { PermissionService } from '@/server/services/permission/permissionService';
import { GymRole, PlatformRole } from '@/types/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    GYM_ROLE_HIERARCHY,
    PERMISSION_PATTERNS,
    PLATFORM_ROLE_HIERARCHY,
    PermissionComposer,
    PermissionHelpers,
    RoleHierarchyUtils,
    createPermissionHelpers
} from '../permissionHelpers';

// Mock the permission service
const mockPermissionService = {
    validatePlatformRole: vi.fn(),
    validateGymRole: vi.fn(),
    hasPlatformPermission: vi.fn(),
    hasGymPermission: vi.fn(),
    hasResourcePermission: vi.fn(),
} as unknown as PermissionService;

describe('PermissionHelpers', () => {
    let permissionHelpers: PermissionHelpers;

    beforeEach(() => {
        vi.clearAllMocks();
        permissionHelpers = new PermissionHelpers(mockPermissionService);
    });

    describe('Role Hierarchy Constants', () => {
        it('should define correct platform role hierarchy', () => {
            expect(PLATFORM_ROLE_HIERARCHY[PlatformRole.SUPERADMIN]).toEqual([
                PlatformRole.SUPERADMIN,
                PlatformRole.ADMIN,
                PlatformRole.USER
            ]);
            expect(PLATFORM_ROLE_HIERARCHY[PlatformRole.ADMIN]).toEqual([
                PlatformRole.ADMIN,
                PlatformRole.USER
            ]);
            expect(PLATFORM_ROLE_HIERARCHY[PlatformRole.USER]).toEqual([
                PlatformRole.USER
            ]);
        });

        it('should define correct gym role hierarchy', () => {
            expect(GYM_ROLE_HIERARCHY[GymRole.ADMIN]).toEqual([
                GymRole.ADMIN,
                GymRole.STAFF,
                GymRole.MEMBER
            ]);
            expect(GYM_ROLE_HIERARCHY[GymRole.STAFF]).toEqual([
                GymRole.STAFF,
                GymRole.MEMBER
            ]);
            expect(GYM_ROLE_HIERARCHY[GymRole.MEMBER]).toEqual([
                GymRole.MEMBER
            ]);
        });
    });

    describe('Permission Patterns', () => {
        it('should define platform permission patterns', () => {
            expect(PERMISSION_PATTERNS.PLATFORM.MANAGE_USERS).toBe('platform.users.manage');
            expect(PERMISSION_PATTERNS.PLATFORM.MANAGE_GYMS).toBe('platform.gyms.manage');
            expect(PERMISSION_PATTERNS.PLATFORM.VIEW_ANALYTICS).toBe('platform.analytics.view');
            expect(PERMISSION_PATTERNS.PLATFORM.SYSTEM_CONFIG).toBe('platform.system.configure');
        });

        it('should define gym permission patterns', () => {
            expect(PERMISSION_PATTERNS.GYM.MANAGE_MEMBERS).toBe('gym.members.manage');
            expect(PERMISSION_PATTERNS.GYM.MANAGE_STAFF).toBe('gym.staff.manage');
            expect(PERMISSION_PATTERNS.GYM.VIEW_REPORTS).toBe('gym.reports.view');
        });

        it('should define resource permission patterns', () => {
            expect(PERMISSION_PATTERNS.WORKOUT.CREATE).toBe('workout.create');
            expect(PERMISSION_PATTERNS.WORKOUT.READ).toBe('workout.read');
            expect(PERMISSION_PATTERNS.MEMBER.VIEW_PROFILE).toBe('member.profile.view');
        });
    });

    describe('hasRoleHierarchy', () => {
        it('should validate platform role hierarchy correctly', () => {
            expect(PermissionHelpers.hasRoleHierarchy(
                PlatformRole.SUPERADMIN,
                PlatformRole.ADMIN,
                'platform'
            )).toBe(true);

            expect(PermissionHelpers.hasRoleHierarchy(
                PlatformRole.ADMIN,
                PlatformRole.SUPERADMIN,
                'platform'
            )).toBe(false);

            expect(PermissionHelpers.hasRoleHierarchy(
                PlatformRole.USER,
                PlatformRole.ADMIN,
                'platform'
            )).toBe(false);
        });

        it('should validate gym role hierarchy correctly', () => {
            expect(PermissionHelpers.hasRoleHierarchy(
                GymRole.ADMIN,
                GymRole.MEMBER,
                'gym'
            )).toBe(true);

            expect(PermissionHelpers.hasRoleHierarchy(
                GymRole.MEMBER,
                GymRole.ADMIN,
                'gym'
            )).toBe(false);

            expect(PermissionHelpers.hasRoleHierarchy(
                GymRole.STAFF,
                GymRole.MEMBER,
                'gym'
            )).toBe(true);
        });
    });

    describe('getRoleHierarchy', () => {
        it('should return correct platform role hierarchy', () => {
            expect(PermissionHelpers.getRoleHierarchy(PlatformRole.ADMIN, 'platform')).toEqual([
                PlatformRole.ADMIN,
                PlatformRole.USER
            ]);
        });

        it('should return correct gym role hierarchy', () => {
            expect(PermissionHelpers.getRoleHierarchy(GymRole.STAFF, 'gym')).toEqual([
                GymRole.STAFF,
                GymRole.MEMBER
            ]);
        });
    });

    describe('hasAnyRole', () => {
        it('should return true if user has any of the specified platform roles', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockResolvedValueOnce(false) // USER role fails
                .mockResolvedValueOnce(true); // ADMIN role succeeds

            const result = await permissionHelpers.hasAnyRole(
                'user1',
                [PlatformRole.USER, PlatformRole.ADMIN]
            );

            expect(result).toBe(true);
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith('user1', PlatformRole.USER);
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith('user1', PlatformRole.ADMIN);
        });

        it('should return true if user has any of the specified gym roles', async () => {
            vi.mocked(mockPermissionService.validateGymRole)
                .mockResolvedValueOnce(false) // MEMBER role fails
                .mockResolvedValueOnce(true); // STAFF role succeeds

            const result = await permissionHelpers.hasAnyRole(
                'user1',
                [GymRole.MEMBER, GymRole.STAFF],
                'gym1'
            );

            expect(result).toBe(true);
            expect(mockPermissionService.validateGymRole).toHaveBeenCalledWith('user1', 'gym1', GymRole.MEMBER);
            expect(mockPermissionService.validateGymRole).toHaveBeenCalledWith('user1', 'gym1', GymRole.STAFF);
        });

        it('should return false if user has none of the specified roles', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockRejectedValue(new Error('Insufficient permissions'));

            const result = await permissionHelpers.hasAnyRole(
                'user1',
                [PlatformRole.ADMIN]
            );

            expect(result).toBe(false);
        });
    });

    describe('hasAllRoles', () => {
        it('should return true if user has all specified roles', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockResolvedValue(true);
            vi.mocked(mockPermissionService.validateGymRole)
                .mockResolvedValue(true);

            const result = await permissionHelpers.hasAllRoles(
                'user1',
                [PlatformRole.USER, GymRole.MEMBER],
                'gym1'
            );

            expect(result).toBe(true);
        });

        it('should return false if user is missing any role', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockResolvedValue(true);
            vi.mocked(mockPermissionService.validateGymRole)
                .mockRejectedValue(new Error('Insufficient permissions'));

            const result = await permissionHelpers.hasAllRoles(
                'user1',
                [PlatformRole.USER, GymRole.ADMIN],
                'gym1'
            );

            expect(result).toBe(false);
        });

        it('should return false if gym role specified without gym ID', async () => {
            const result = await permissionHelpers.hasAllRoles(
                'user1',
                [GymRole.MEMBER]
            );

            expect(result).toBe(false);
        });
    });

    describe('hasAnyPermission', () => {
        it('should check platform permissions correctly', async () => {
            vi.mocked(mockPermissionService.hasPlatformPermission)
                .mockResolvedValue(true);

            const result = await permissionHelpers.hasAnyPermission(
                'user1',
                ['platform.users.manage']
            );

            expect(result).toBe(true);
            expect(mockPermissionService.hasPlatformPermission).toHaveBeenCalledWith('user1', 'platform.users.manage');
        });

        it('should check gym permissions correctly', async () => {
            vi.mocked(mockPermissionService.hasGymPermission)
                .mockResolvedValue(true);

            const result = await permissionHelpers.hasAnyPermission(
                'user1',
                ['gym.members.manage'],
                'gym1'
            );

            expect(result).toBe(true);
            expect(mockPermissionService.hasGymPermission).toHaveBeenCalledWith('user1', 'gym1', 'gym.members.manage');
        });

        it('should check resource permissions correctly', async () => {
            vi.mocked(mockPermissionService.hasResourcePermission)
                .mockResolvedValue(true);

            const result = await permissionHelpers.hasAnyPermission(
                'user1',
                ['workout.create'],
                'gym1'
            );

            expect(result).toBe(true);
            expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith('user1', 'workout', 'gym1', 'create');
        });
    });

    describe('validateComplexPermissions', () => {
        it('should validate AND requirements correctly', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockResolvedValue(true);
            vi.mocked(mockPermissionService.hasPlatformPermission)
                .mockResolvedValue(true);

            const result = await permissionHelpers.validateComplexPermissions(
                'user1',
                {
                    and: [
                        { role: PlatformRole.ADMIN },
                        { permission: 'platform.users.manage' }
                    ]
                }
            );

            expect(result.allowed).toBe(true);
            expect(result.reason).toBe('Permission granted');
        });

        it('should validate OR requirements correctly', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockRejectedValue(new Error('Insufficient role'));
            vi.mocked(mockPermissionService.hasPlatformPermission)
                .mockResolvedValue(true);

            const result = await permissionHelpers.validateComplexPermissions(
                'user1',
                {
                    or: [
                        { role: PlatformRole.SUPERADMIN },
                        { permission: 'platform.users.manage' }
                    ]
                }
            );

            expect(result.allowed).toBe(true);
        });

        it('should fail when requirements are not met', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockRejectedValue(new Error('Insufficient role'));

            const result = await permissionHelpers.validateComplexPermissions(
                'user1',
                { role: PlatformRole.ADMIN }
            );

            expect(result.allowed).toBe(false);
            expect(result.reason).toBe('Insufficient role');
        });
    });

    describe('getUserHighestRoles', () => {
        it('should return highest platform and gym roles', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockResolvedValueOnce(false) // SUPERADMIN fails
                .mockResolvedValueOnce(true); // ADMIN succeeds

            vi.mocked(mockPermissionService.validateGymRole)
                .mockResolvedValueOnce(true); // ADMIN succeeds

            const result = await permissionHelpers.getUserHighestRoles('user1', 'gym1');

            expect(result.platformRole).toBe(PlatformRole.ADMIN);
            expect(result.gymRole).toBe(GymRole.ADMIN);
        });

        it('should handle cases where user has no roles', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockRejectedValue(new Error('No role'));
            vi.mocked(mockPermissionService.validateGymRole)
                .mockRejectedValue(new Error('No role'));

            const result = await permissionHelpers.getUserHighestRoles('user1', 'gym1');

            expect(result.platformRole).toBeUndefined();
            expect(result.gymRole).toBeUndefined();
        });
    });

    describe('canPerformAction', () => {
        it('should allow action if user owns the resource', async () => {
            const result = await permissionHelpers.canPerformAction(
                'user1',
                'workout',
                'update',
                { ownerId: 'user1' }
            );

            expect(result).toBe(true);
        });

        it('should check resource permission when resourceId provided', async () => {
            vi.mocked(mockPermissionService.hasResourcePermission)
                .mockResolvedValue(true);

            const result = await permissionHelpers.canPerformAction(
                'user1',
                'workout',
                'update',
                { resourceId: 'workout1' }
            );

            expect(result).toBe(true);
            expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith('user1', 'workout', 'workout1', 'update');
        });

        it('should check gym permission when gymId provided', async () => {
            vi.mocked(mockPermissionService.hasGymPermission)
                .mockResolvedValue(true);

            const result = await permissionHelpers.canPerformAction(
                'user1',
                'workout',
                'create',
                { gymId: 'gym1' }
            );

            expect(result).toBe(true);
            expect(mockPermissionService.hasGymPermission).toHaveBeenCalledWith('user1', 'gym1', 'workout.create');
        });

        it('should check platform permission as fallback', async () => {
            vi.mocked(mockPermissionService.hasPlatformPermission)
                .mockResolvedValue(true);

            const result = await permissionHelpers.canPerformAction(
                'user1',
                'workout',
                'create'
            );

            expect(result).toBe(true);
            expect(mockPermissionService.hasPlatformPermission).toHaveBeenCalledWith('user1', 'workout.create');
        });
    });
});

describe('RoleHierarchyUtils', () => {
    describe('getSubordinateRoles', () => {
        it('should return subordinate platform roles', () => {
            const subordinates = RoleHierarchyUtils.getSubordinateRoles(PlatformRole.ADMIN, 'platform');
            expect(subordinates).toEqual([PlatformRole.USER]);
        });

        it('should return subordinate gym roles', () => {
            const subordinates = RoleHierarchyUtils.getSubordinateRoles(GymRole.ADMIN, 'gym');
            expect(subordinates).toEqual([GymRole.STAFF, GymRole.MEMBER]);
        });

        it('should return empty array for lowest role', () => {
            const subordinates = RoleHierarchyUtils.getSubordinateRoles(PlatformRole.USER, 'platform');
            expect(subordinates).toEqual([]);
        });
    });

    describe('getParentRole', () => {
        it('should return correct parent platform roles', () => {
            expect(RoleHierarchyUtils.getParentRole(PlatformRole.USER, 'platform')).toBe(PlatformRole.ADMIN);
            expect(RoleHierarchyUtils.getParentRole(PlatformRole.ADMIN, 'platform')).toBe(PlatformRole.SUPERADMIN);
            expect(RoleHierarchyUtils.getParentRole(PlatformRole.SUPERADMIN, 'platform')).toBeUndefined();
        });

        it('should return correct parent gym roles', () => {
            expect(RoleHierarchyUtils.getParentRole(GymRole.MEMBER, 'gym')).toBe(GymRole.STAFF);
            expect(RoleHierarchyUtils.getParentRole(GymRole.STAFF, 'gym')).toBe(GymRole.ADMIN);
            expect(RoleHierarchyUtils.getParentRole(GymRole.ADMIN, 'gym')).toBeUndefined();
        });
    });

    describe('canManageRole', () => {
        it('should allow higher roles to manage lower roles', () => {
            expect(RoleHierarchyUtils.canManageRole(
                PlatformRole.ADMIN,
                PlatformRole.USER,
                'platform'
            )).toBe(true);

            expect(RoleHierarchyUtils.canManageRole(
                GymRole.ADMIN,
                GymRole.MEMBER,
                'gym'
            )).toBe(true);
        });

        it('should not allow lower roles to manage higher roles', () => {
            expect(RoleHierarchyUtils.canManageRole(
                PlatformRole.USER,
                PlatformRole.ADMIN,
                'platform'
            )).toBe(false);

            expect(RoleHierarchyUtils.canManageRole(
                GymRole.MEMBER,
                GymRole.STAFF,
                'gym'
            )).toBe(false);
        });

        it('should allow same role to manage itself', () => {
            expect(RoleHierarchyUtils.canManageRole(
                PlatformRole.ADMIN,
                PlatformRole.ADMIN,
                'platform'
            )).toBe(true);
        });
    });
});

describe('PermissionComposer', () => {
    let permissionComposer: PermissionComposer;

    beforeEach(() => {
        vi.clearAllMocks();
        permissionComposer = new PermissionComposer(mockPermissionService);
    });

    describe('requireOwnershipOrAdmin', () => {
        it('should allow access for resource owner', async () => {
            const result = await permissionComposer.requireOwnershipOrAdmin('user1', 'user1');
            expect(result).toBe(true);
        });

        it('should allow access for platform admin', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockResolvedValue(true);

            const result = await permissionComposer.requireOwnershipOrAdmin('admin1', 'user1');
            expect(result).toBe(true);
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith('admin1', PlatformRole.ADMIN);
        });

        it('should allow access for gym admin', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockRejectedValue(new Error('Not platform admin'));
            vi.mocked(mockPermissionService.validateGymRole)
                .mockResolvedValue(true);

            const result = await permissionComposer.requireOwnershipOrAdmin('admin1', 'user1', 'gym1');
            expect(result).toBe(true);
            expect(mockPermissionService.validateGymRole).toHaveBeenCalledWith('admin1', 'gym1', GymRole.ADMIN);
        });

        it('should deny access for non-owner non-admin', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockRejectedValue(new Error('Not platform admin'));
            vi.mocked(mockPermissionService.validateGymRole)
                .mockRejectedValue(new Error('Not gym admin'));

            const result = await permissionComposer.requireOwnershipOrAdmin('user2', 'user1', 'gym1');
            expect(result).toBe(false);
        });
    });

    describe('requireMinimumRole', () => {
        it('should validate platform role correctly', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockResolvedValue(true);

            const result = await permissionComposer.requireMinimumRole('user1', PlatformRole.ADMIN);
            expect(result).toBe(true);
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith('user1', PlatformRole.ADMIN);
        });

        it('should validate gym role correctly', async () => {
            vi.mocked(mockPermissionService.validateGymRole)
                .mockResolvedValue(true);

            const result = await permissionComposer.requireMinimumRole('user1', GymRole.STAFF, 'gym1');
            expect(result).toBe(true);
            expect(mockPermissionService.validateGymRole).toHaveBeenCalledWith('user1', 'gym1', GymRole.STAFF);
        });

        it('should return false for invalid role validation', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockRejectedValue(new Error('Insufficient role'));

            const result = await permissionComposer.requireMinimumRole('user1', PlatformRole.ADMIN);
            expect(result).toBe(false);
        });
    });

    describe('requireCrossGymRole', () => {
        it('should allow platform admin to bypass gym checks', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockResolvedValue(true);

            const result = await permissionComposer.requireCrossGymRole('admin1', ['gym1', 'gym2'], GymRole.MEMBER);
            expect(result).toBe(true);
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith('admin1', PlatformRole.ADMIN);
        });

        it('should require role in all gyms for non-platform-admin', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockRejectedValue(new Error('Not platform admin'));
            vi.mocked(mockPermissionService.validateGymRole)
                .mockResolvedValue(true);

            const result = await permissionComposer.requireCrossGymRole('user1', ['gym1', 'gym2'], GymRole.MEMBER);
            expect(result).toBe(true);
            expect(mockPermissionService.validateGymRole).toHaveBeenCalledWith('user1', 'gym1', GymRole.MEMBER);
            expect(mockPermissionService.validateGymRole).toHaveBeenCalledWith('user1', 'gym2', GymRole.MEMBER);
        });

        it('should fail if user lacks role in any gym', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole)
                .mockRejectedValue(new Error('Not platform admin'));
            vi.mocked(mockPermissionService.validateGymRole)
                .mockResolvedValueOnce(true) // gym1 succeeds
                .mockRejectedValueOnce(new Error('No role in gym2')); // gym2 fails

            const result = await permissionComposer.requireCrossGymRole('user1', ['gym1', 'gym2'], GymRole.MEMBER);
            expect(result).toBe(false);
        });
    });
});

describe('createPermissionHelpers', () => {
    it('should create all helper instances', () => {
        const helpers = createPermissionHelpers(mockPermissionService);

        expect(helpers.helpers).toBeInstanceOf(PermissionHelpers);
        expect(helpers.composer).toBeInstanceOf(PermissionComposer);
        expect(helpers.roleUtils).toBe(RoleHierarchyUtils);
    });
});