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

describe('PermissionService - Edge Cases and Error Handling', () => {
    let permissionService: PermissionService;

    beforeEach(() => {
        permissionService = new PermissionService();
        vi.clearAllMocks();
    });

    describe('Input Validation', () => {
        it('should handle empty string user IDs', async () => {
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validatePlatformRole('', PlatformRole.USER)
            ).rejects.toThrow(SecurityError);
        });

        it('should handle null user IDs', async () => {
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validatePlatformRole(null as any, PlatformRole.USER)
            ).rejects.toThrow();
        });

        it('should handle undefined user IDs', async () => {
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validatePlatformRole(undefined as any, PlatformRole.USER)
            ).rejects.toThrow();
        });

        it('should handle empty gym IDs', async () => {
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validateGymRole('user1', '', GymRole.MEMBER)
            ).rejects.toThrow(SecurityError);
        });

        it('should handle malformed permission strings', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.hasPlatformPermission('user1', '');
            expect(result).toBe(false);
        });
    });

    describe('Database Connection Issues', () => {
        it('should handle database timeout errors', async () => {
            mockPrisma.user.findUnique.mockRejectedValue(new Error('Connection timeout'));
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validatePlatformRole('user1', PlatformRole.USER)
            ).rejects.toThrow(SecurityError);
        });

        it('should handle database connection refused', async () => {
            mockPrisma.user.findUnique.mockRejectedValue(new Error('Connection refused'));
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.hasGymPermission('user1', 'gym1', 'gym.read')
            ).rejects.toThrow(SecurityError);
        });

        it('should handle database constraint violations', async () => {
            mockPrisma.user.findUnique.mockRejectedValue(new Error('Unique constraint failed'));
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.hasResourcePermission('user1', 'workout', 'workout1', 'read')
            ).rejects.toThrow(SecurityError);
        });
    });

    describe('Concurrent Access Scenarios', () => {
        it('should handle multiple simultaneous permission checks', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const promises = Array.from({ length: 10 }, (_, i) =>
                permissionService.hasPlatformPermission('user1', `permission${i}`)
            );

            const results = await Promise.allSettled(promises);
            expect(results.every(r => r.status === 'fulfilled')).toBe(true);
        });

        it('should handle role changes during permission checks', async () => {
            // First call returns USER role
            mockPrisma.user.findUnique.mockResolvedValueOnce({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            // Second call returns ADMIN role (simulating role change)
            mockPrisma.user.findUnique.mockResolvedValueOnce({
                id: 'user1',
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result1 = await permissionService.hasPlatformPermission('user1', 'admin.permission');
            const result2 = await permissionService.hasPlatformPermission('user1', 'admin.permission');

            expect(result1).toBe(false);
            expect(result2).toBe(true);
        });
    });

    describe('Memory and Performance Edge Cases', () => {
        it('should handle large permission lists', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.SUPERADMIN,
            });
            mockPrisma.userRole.findMany.mockResolvedValue([]);

            const permissions = await permissionService.getUserPermissions('user1');
            expect(Array.isArray(permissions)).toBe(true);
        });

        it('should handle users with many gym memberships', async () => {
            const manyMemberships = Array.from({ length: 100 }, (_, i) => ({
                gymId: `gym${i}`,
                role: GymRole.MEMBER,
                gym: {
                    id: `gym${i}`,
                    name: `Gym ${i}`,
                    status: 'ACTIVE',
                },
            }));

            mockPrisma.userRole.findMany.mockResolvedValue(manyMemberships);

            const memberships = await permissionService.getUserGymMemberships('user1');
            expect(memberships).toHaveLength(100);
        });
    });

    describe('Security Edge Cases', () => {
        it('should prevent SQL injection in user IDs', async () => {
            const maliciousUserId = "'; DROP TABLE users; --";
            mockPrisma.user.findUnique.mockResolvedValue(null);
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validatePlatformRole(maliciousUserId, PlatformRole.USER)
            ).rejects.toThrow(SecurityError);
        });

        it('should prevent privilege escalation through role manipulation', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            // Try to escalate to SUPERADMIN
            await expect(
                permissionService.validatePlatformRole('user1', PlatformRole.SUPERADMIN)
            ).rejects.toThrow(SecurityError);
        });

        it('should handle attempts to access deleted/suspended gyms', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'SUSPENDED',
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validateGymRole('user1', 'gym1', GymRole.MEMBER)
            ).rejects.toThrow(SecurityError);
        });
    });

    describe('Data Consistency Edge Cases', () => {
        it('should handle orphaned user roles (gym deleted but role exists)', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue(null);
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId: 'user1',
                gymId: 'deleted-gym',
                role: GymRole.ADMIN,
                user: {
                    platformRoles: PlatformRole.USER,
                },
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validateGymRole('user1', 'deleted-gym', GymRole.MEMBER)
            ).rejects.toThrow(SecurityError);
        });

        it('should handle inconsistent role data', async () => {
            mockPrisma.gym.findUnique.mockResolvedValue({
                id: 'gym1',
                status: 'ACTIVE',
            });
            mockPrisma.userRole.findUnique.mockResolvedValue({
                userId: 'user1',
                gymId: 'gym1',
                role: null as any, // Inconsistent data
                user: {
                    platformRoles: PlatformRole.USER,
                },
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.validateGymRole('user1', 'gym1', GymRole.MEMBER)
            ).rejects.toThrow();
        });
    });

    describe('Cross-Gym Permission Edge Cases', () => {
        it('should handle empty gym list in cross-gym validation', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.validateCrossGymPermission('user1', [], 'gym.read');
            expect(result).toBe(true); // Empty list should pass
        });

        it('should handle duplicate gym IDs in cross-gym validation', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            const result = await permissionService.validateCrossGymPermission(
                'user1',
                ['gym1', 'gym1', 'gym2'],
                'gym.read'
            );
            expect(result).toBe(true);
        });

        it('should handle mixed valid/invalid gyms in cross-gym validation', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            // Mock hasGymPermission to fail for one gym
            const hasGymPermissionSpy = vi.spyOn(permissionService, 'hasGymPermission');
            hasGymPermissionSpy.mockResolvedValueOnce(true);  // gym1 - allowed
            hasGymPermissionSpy.mockRejectedValueOnce(new SecurityError({
                code: SecurityErrorCode.GYM_ACCESS_DENIED,
                message: 'Gym not found'
            })); // gym2 - denied

            await expect(
                permissionService.validateCrossGymPermission('user1', ['gym1', 'gym2'], 'gym.read')
            ).rejects.toThrow(SecurityError);

            hasGymPermissionSpy.mockRestore();
        });
    });

    describe('Resource Permission Edge Cases', () => {
        it('should handle unknown resource types', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.hasResourcePermission('user1', 'unknown-resource', 'resource1', 'read')
            ).rejects.toThrow(SecurityError);
        });

        it('should handle resources with no owner', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.workoutRoutine.findUnique.mockResolvedValue({
                memberProfile: null, // No owner
                gym: {
                    id: 'gym1',
                    status: 'ACTIVE',
                },
            });
            mockPrisma.securityAuditLog.create.mockResolvedValue({});

            await expect(
                permissionService.hasResourcePermission('user1', 'workout', 'workout1', 'read')
            ).rejects.toThrow(SecurityError);
        });
    });

    describe('Audit Logging Edge Cases', () => {
        it('should continue operation even if audit logging fails', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.ADMIN,
            });
            mockPrisma.securityAuditLog.create.mockRejectedValue(new Error('Audit log failed'));

            // Should still return the permission result even if logging fails
            const result = await permissionService.hasPlatformPermission('user1', 'admin.permission');
            expect(result).toBe(true);
        });

        it('should handle audit log database full scenarios', async () => {
            mockPrisma.user.findUnique.mockResolvedValue({
                id: 'user1',
                platformRoles: PlatformRole.USER,
            });
            mockPrisma.securityAuditLog.create.mockRejectedValue(new Error('Database full'));

            const result = await permissionService.hasPlatformPermission('user1', 'user.permission');
            expect(result).toBe(true);
        });
    });
});