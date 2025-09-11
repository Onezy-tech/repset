/**
 * Tests for Database Permission Validator Service
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma as db } from '../../../db';
import {
    DatabasePermissionValidator,
    createDatabasePermissionValidator,
    databasePermissionValidator,
    type CrossGymOperationType,
    type DatabasePermission,
    type ResourceType
} from '../databasePermissionValidator';

// Mock the database
vi.mock('../../../db', () => ({
    prisma: {
        $queryRaw: vi.fn(),
        $executeRaw: vi.fn(),
    }
}));

// Mock the RLS utility
vi.mock('../rowLevelSecurity', () => ({
    setCurrentUserForRLS: vi.fn().mockResolvedValue(undefined)
}));

const mockDb = vi.mocked(db);

describe('DatabasePermissionValidator', () => {
    let validator: DatabasePermissionValidator;

    beforeEach(() => {
        vi.clearAllMocks();
        validator = new DatabasePermissionValidator(mockDb);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('validateUserPermission', () => {
        it('should validate user permission successfully', async () => {
            const userId = 'user123';
            const permission: DatabasePermission = 'MANAGE_GYM';
            const gymId = 'gym456';

            mockDb.$queryRaw.mockResolvedValue([{ validate_user_permission: true }]);

            const result = await validator.validateUserPermission(userId, permission, undefined, undefined, gymId);

            expect(result).toBe(true);
            expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('SELECT validate_user_permission'),
                    userId,
                    permission,
                    null,
                    null,
                    gymId
                ])
            );
        });

        it('should return false when permission validation fails', async () => {
            const userId = 'user123';
            const permission: DatabasePermission = 'MANAGE_GYM';

            mockDb.$queryRaw.mockResolvedValue([{ validate_user_permission: false }]);

            const result = await validator.validateUserPermission(userId, permission);

            expect(result).toBe(false);
        });

        it('should handle database errors gracefully', async () => {
            const userId = 'user123';
            const permission: DatabasePermission = 'MANAGE_GYM';

            mockDb.$queryRaw.mockRejectedValue(new Error('Database error'));

            const result = await validator.validateUserPermission(userId, permission);

            expect(result).toBe(false);
        });

        it('should validate with all parameters', async () => {
            const userId = 'user123';
            const permission: DatabasePermission = 'VIEW_MEMBER_DATA';
            const resourceType = 'member_profile';
            const resourceId = 'resource789';
            const gymId = 'gym456';

            mockDb.$queryRaw.mockResolvedValue([{ validate_user_permission: true }]);

            const result = await validator.validateUserPermission(
                userId,
                permission,
                resourceType,
                resourceId,
                gymId
            );

            expect(result).toBe(true);
            expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('SELECT validate_user_permission'),
                    userId,
                    permission,
                    resourceType,
                    resourceId,
                    gymId
                ])
            );
        });
    });

    describe('validateResourceOwnership', () => {
        it('should validate resource ownership successfully', async () => {
            const userId = 'user123';
            const resourceType: ResourceType = 'workout_routine';
            const resourceId = 'routine456';

            mockDb.$queryRaw.mockResolvedValue([{ validate_resource_ownership: true }]);

            const result = await validator.validateResourceOwnership(userId, resourceType, resourceId);

            expect(result).toBe(true);
            expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('SELECT validate_resource_ownership'),
                    userId,
                    resourceType,
                    resourceId
                ])
            );
        });

        it('should return false when ownership validation fails', async () => {
            const userId = 'user123';
            const resourceType: ResourceType = 'diet_plan';
            const resourceId = 'plan789';

            mockDb.$queryRaw.mockResolvedValue([{ validate_resource_ownership: false }]);

            const result = await validator.validateResourceOwnership(userId, resourceType, resourceId);

            expect(result).toBe(false);
        });

        it('should handle database errors gracefully', async () => {
            const userId = 'user123';
            const resourceType: ResourceType = 'gym_subscription';
            const resourceId = 'sub123';

            mockDb.$queryRaw.mockRejectedValue(new Error('Database error'));

            const result = await validator.validateResourceOwnership(userId, resourceType, resourceId);

            expect(result).toBe(false);
        });
    });

    describe('getUserGymPermissions', () => {
        it('should return user gym permissions', async () => {
            const userId = 'user123';
            const gymId = 'gym456';
            const expectedPermissions: DatabasePermission[] = ['MANAGE_GYM', 'VIEW_GYM_DATA'];

            mockDb.$queryRaw.mockResolvedValue([{ get_user_gym_permissions: expectedPermissions }]);

            const result = await validator.getUserGymPermissions(userId, gymId);

            expect(result).toEqual(expectedPermissions);
            expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('SELECT get_user_gym_permissions'),
                    userId,
                    gymId
                ])
            );
        });

        it('should return empty array on database error', async () => {
            const userId = 'user123';
            const gymId = 'gym456';

            mockDb.$queryRaw.mockRejectedValue(new Error('Database error'));

            const result = await validator.getUserGymPermissions(userId, gymId);

            expect(result).toEqual([]);
        });

        it('should handle null result', async () => {
            const userId = 'user123';
            const gymId = 'gym456';

            mockDb.$queryRaw.mockResolvedValue([{ get_user_gym_permissions: null }]);

            const result = await validator.getUserGymPermissions(userId, gymId);

            expect(result).toEqual([]);
        });
    });

    describe('validateCrossGymOperation', () => {
        it('should validate cross-gym operation successfully', async () => {
            const userId = 'user123';
            const sourceGymId = 'gym456';
            const targetGymId = 'gym789';
            const operationType: CrossGymOperationType = 'TRANSFER_MEMBER';

            mockDb.$queryRaw.mockResolvedValue([{ validate_cross_gym_operation: true }]);

            const result = await validator.validateCrossGymOperation(
                userId,
                sourceGymId,
                targetGymId,
                operationType
            );

            expect(result).toBe(true);
            expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('SELECT validate_cross_gym_operation'),
                    userId,
                    sourceGymId,
                    targetGymId,
                    operationType
                ])
            );
        });

        it('should return false when cross-gym operation is not allowed', async () => {
            const userId = 'user123';
            const sourceGymId = 'gym456';
            const targetGymId = 'gym789';
            const operationType: CrossGymOperationType = 'VIEW_CROSS_GYM_DATA';

            mockDb.$queryRaw.mockResolvedValue([{ validate_cross_gym_operation: false }]);

            const result = await validator.validateCrossGymOperation(
                userId,
                sourceGymId,
                targetGymId,
                operationType
            );

            expect(result).toBe(false);
        });

        it('should handle database errors gracefully', async () => {
            const userId = 'user123';
            const sourceGymId = 'gym456';
            const targetGymId = 'gym789';
            const operationType: CrossGymOperationType = 'COPY_WORKOUT_ROUTINE';

            mockDb.$queryRaw.mockRejectedValue(new Error('Database error'));

            const result = await validator.validateCrossGymOperation(
                userId,
                sourceGymId,
                targetGymId,
                operationType
            );

            expect(result).toBe(false);
        });
    });

    describe('validateBulkOperation', () => {
        it('should validate bulk operation successfully', async () => {
            const userId = 'user123';
            const operationType = 'DELETE_MEMBERS';
            const resourceIds = ['member1', 'member2', 'member3'];
            const gymId = 'gym456';

            mockDb.$queryRaw.mockResolvedValue([{ validate_bulk_operation: true }]);

            const result = await validator.validateBulkOperation(userId, operationType, resourceIds, gymId);

            expect(result).toBe(true);
            expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('SELECT validate_bulk_operation'),
                    userId,
                    operationType,
                    resourceIds,
                    gymId
                ])
            );
        });

        it('should return false when bulk operation is not allowed', async () => {
            const userId = 'user123';
            const operationType = 'UPDATE_PLANS';
            const resourceIds = ['plan1', 'plan2'];

            mockDb.$queryRaw.mockResolvedValue([{ validate_bulk_operation: false }]);

            const result = await validator.validateBulkOperation(userId, operationType, resourceIds);

            expect(result).toBe(false);
        });
    });

    describe('validateGymDataIsolation', () => {
        it('should validate gym data isolation successfully', async () => {
            const userId = 'user123';
            const gymId = 'gym456';
            const resourceType: ResourceType = 'gym_plan';
            const resourceId = 'plan789';

            mockDb.$queryRaw.mockResolvedValue([{ validate_gym_data_isolation: true }]);

            const result = await validator.validateGymDataIsolation(userId, gymId, resourceType, resourceId);

            expect(result).toBe(true);
            expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('SELECT validate_gym_data_isolation'),
                    userId,
                    gymId,
                    resourceType,
                    resourceId
                ])
            );
        });

        it('should return false when data isolation is violated', async () => {
            const userId = 'user123';
            const gymId = 'gym456';
            const resourceType: ResourceType = 'class';
            const resourceId = 'class789';

            mockDb.$queryRaw.mockResolvedValue([{ validate_gym_data_isolation: false }]);

            const result = await validator.validateGymDataIsolation(userId, gymId, resourceType, resourceId);

            expect(result).toBe(false);
        });
    });

    describe('setAuditContext', () => {
        it('should set IP address and user agent for audit logging', async () => {
            const ipAddress = '192.168.1.1';
            const userAgent = 'Mozilla/5.0 Test Browser';

            mockDb.$executeRaw.mockResolvedValue(undefined);

            await validator.setAuditContext(ipAddress, userAgent);

            expect(mockDb.$executeRaw).toHaveBeenCalledTimes(2);
            expect(mockDb.$executeRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining("SELECT set_config('app.client_ip'"),
                    ipAddress
                ])
            );
            expect(mockDb.$executeRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining("SELECT set_config('app.user_agent'"),
                    userAgent
                ])
            );
        });

        it('should handle only IP address', async () => {
            const ipAddress = '10.0.0.1';

            mockDb.$executeRaw.mockResolvedValue(undefined);

            await validator.setAuditContext(ipAddress);

            expect(mockDb.$executeRaw).toHaveBeenCalledTimes(1);
        });

        it('should handle database errors gracefully', async () => {
            const ipAddress = '192.168.1.1';

            mockDb.$executeRaw.mockRejectedValue(new Error('Database error'));

            // Should not throw
            await expect(validator.setAuditContext(ipAddress)).resolves.toBeUndefined();
        });
    });

    describe('auditPermissionFailure', () => {
        it('should audit permission failure', async () => {
            const userId = 'user123';
            const actionAttempted = 'ACCESS_ADMIN_PANEL';
            const resourceType = 'admin_route';
            const resourceId = 'admin123';
            const gymId = 'gym456';
            const failureReason = 'Insufficient permissions';

            mockDb.$queryRaw.mockResolvedValue([]);

            await validator.auditPermissionFailure(
                userId,
                actionAttempted,
                resourceType,
                resourceId,
                gymId,
                failureReason
            );

            expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.stringContaining('SELECT audit_permission_failure'),
                    userId,
                    actionAttempted,
                    resourceType,
                    resourceId,
                    gymId,
                    failureReason
                ])
            );
        });

        it('should handle database errors gracefully', async () => {
            const userId = 'user123';
            const actionAttempted = 'ACCESS_ADMIN_PANEL';
            const resourceType = 'admin_route';

            mockDb.$queryRaw.mockRejectedValue(new Error('Database error'));

            // Should not throw
            await expect(validator.auditPermissionFailure(
                userId,
                actionAttempted,
                resourceType
            )).resolves.toBeUndefined();
        });
    });

    describe('convenience methods', () => {
        describe('hasGymAccess', () => {
            it('should check gym access', async () => {
                const userId = 'user123';
                const gymId = 'gym456';

                mockDb.$queryRaw.mockResolvedValue([{ user_has_gym_access: true }]);

                const result = await validator.hasGymAccess(userId, gymId);

                expect(result).toBe(true);
                expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                    expect.arrayContaining([
                        expect.stringContaining('SELECT user_has_gym_access'),
                        userId,
                        gymId
                    ])
                );
            });
        });

        describe('hasGymRole', () => {
            it('should check gym role', async () => {
                const userId = 'user123';
                const gymId = 'gym456';
                const role = 'ADMIN';

                mockDb.$queryRaw.mockResolvedValue([{ user_has_gym_role: true }]);

                const result = await validator.hasGymRole(userId, gymId, role);

                expect(result).toBe(true);
                expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                    expect.arrayContaining([
                        expect.stringContaining('SELECT user_has_gym_role'),
                        userId,
                        gymId,
                        role
                    ])
                );
            });
        });

        describe('isPlatformAdmin', () => {
            it('should check platform admin status', async () => {
                const userId = 'user123';

                mockDb.$queryRaw.mockResolvedValue([{ user_is_platform_admin: true }]);

                const result = await validator.isPlatformAdmin(userId);

                expect(result).toBe(true);
                expect(mockDb.$queryRaw).toHaveBeenCalledWith(
                    expect.arrayContaining([
                        expect.stringContaining('SELECT user_is_platform_admin'),
                        userId
                    ])
                );
            });
        });
    });

    describe('factory functions', () => {
        it('should create new validator instance', () => {
            const customValidator = createDatabasePermissionValidator(mockDb);

            expect(customValidator).toBeInstanceOf(DatabasePermissionValidator);
        });

        it('should provide default validator instance', () => {
            expect(databasePermissionValidator).toBeInstanceOf(DatabasePermissionValidator);
        });
    });
});