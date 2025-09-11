/**
 * Tests for Database Security Integration Service
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma as db } from '../../../db';
import type { DatabasePermission } from '../databasePermissionValidator';
import {
    DatabaseSecurityIntegration,
    createDatabaseSecurityIntegration,
    databaseSecurityIntegration,
    type DatabaseSecurityContext
} from '../databaseSecurityIntegration';

// Mock dependencies
vi.mock('../../../db', () => ({
    prisma: {
        $transaction: vi.fn(),
    }
}));

vi.mock('../databasePermissionValidator', () => ({
    DatabasePermissionValidator: vi.fn().mockImplementation(() => ({
        setAuditContext: vi.fn().mockResolvedValue(undefined),
        validateUserPermission: vi.fn().mockResolvedValue(true),
        validateResourceOwnership: vi.fn().mockResolvedValue(true),
        validateGymDataIsolation: vi.fn().mockResolvedValue(true),
        validateBulkOperation: vi.fn().mockResolvedValue(true),
    }))
}));

vi.mock('../rowLevelSecurity', () => ({
    RLSContextManager: vi.fn().mockImplementation(() => ({
        setUser: vi.fn().mockResolvedValue(undefined),
        clearUser: vi.fn().mockResolvedValue(undefined),
        executeAs: vi.fn().mockImplementation((userId, operation) => operation(db)),
    }))
}));

vi.mock('../securityAuditor', () => ({
    SecurityAuditor: vi.fn().mockImplementation(() => ({
        logAccess: vi.fn().mockResolvedValue(undefined),
        logSecurityViolation: vi.fn().mockResolvedValue(undefined),
    }))
}));

const mockDb = vi.mocked(db);

describe('DatabaseSecurityIntegration', () => {
    let integration: DatabaseSecurityIntegration;
    let mockDbValidator: any;
    let mockRlsManager: any;
    let mockAuditor: any;

    beforeEach(() => {
        vi.clearAllMocks();
        integration = new DatabaseSecurityIntegration(mockDb);

        // Get mocked instances
        mockDbValidator = (integration as any).dbValidator;
        mockRlsManager = (integration as any).rlsManager;
        mockAuditor = (integration as any).auditor;
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    const createTestContext = (): DatabaseSecurityContext => ({
        userId: 'user123',
        platformRole: 'USER',
        gymId: 'gym456',
        resourceId: 'resource789',
        action: 'TEST_ACTION',
        resource: 'test_resource',
        ipAddress: '192.168.1.1',
        userAgent: 'Test Browser',
        requestId: 'req123'
    });

    describe('validatePermissionWithDatabase', () => {
        it('should validate permission successfully', async () => {
            const context = createTestContext();
            const permission: DatabasePermission = 'MANAGE_GYM';

            mockDbValidator.validateUserPermission.mockResolvedValue(true);

            const result = await integration.validatePermissionWithDatabase(context, permission);

            expect(result).toBe(true);
            expect(mockDbValidator.setAuditContext).toHaveBeenCalledWith(
                context.ipAddress,
                context.userAgent
            );
            expect(mockRlsManager.setUser).toHaveBeenCalledWith(context.userId);
            expect(mockDbValidator.validateUserPermission).toHaveBeenCalledWith(
                context.userId,
                permission,
                context.resource,
                context.resourceId,
                context.gymId
            );
            expect(mockAuditor.logAccess).toHaveBeenCalled();
            expect(mockRlsManager.clearUser).toHaveBeenCalled();
        });

        it('should return false when permission is denied', async () => {
            const context = createTestContext();
            const permission: DatabasePermission = 'MANAGE_GYM';

            mockDbValidator.validateUserPermission.mockResolvedValue(false);

            const result = await integration.validatePermissionWithDatabase(context, permission);

            expect(result).toBe(false);
            expect(mockAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    result: 'DENIED',
                    severity: 'HIGH'
                })
            );
        });

        it('should handle validation errors gracefully', async () => {
            const context = createTestContext();
            const permission: DatabasePermission = 'MANAGE_GYM';

            mockDbValidator.validateUserPermission.mockRejectedValue(new Error('Database error'));

            const result = await integration.validatePermissionWithDatabase(context, permission);

            expect(result).toBe(false);
            expect(mockAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    result: 'DENIED',
                    severity: 'CRITICAL',
                    reason: expect.stringContaining('Database validation error')
                })
            );
            expect(mockRlsManager.clearUser).toHaveBeenCalled();
        });

        it('should work without audit context', async () => {
            const context = { ...createTestContext(), ipAddress: undefined, userAgent: undefined };
            const permission: DatabasePermission = 'VIEW_GYM_DATA';

            mockDbValidator.validateUserPermission.mockResolvedValue(true);

            const result = await integration.validatePermissionWithDatabase(context, permission);

            expect(result).toBe(true);
            expect(mockDbValidator.setAuditContext).not.toHaveBeenCalled();
        });
    });

    describe('validateResourceOwnershipWithDatabase', () => {
        it('should validate resource ownership successfully', async () => {
            const context = createTestContext();
            const resourceType = 'workout_routine';
            const resourceId = 'routine123';

            mockDbValidator.validateResourceOwnership.mockResolvedValue(true);

            const result = await integration.validateResourceOwnershipWithDatabase(
                context,
                resourceType,
                resourceId
            );

            expect(result).toBe(true);
            expect(mockRlsManager.setUser).toHaveBeenCalledWith(context.userId);
            expect(mockDbValidator.validateResourceOwnership).toHaveBeenCalledWith(
                context.userId,
                resourceType,
                resourceId
            );
            expect(mockAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'VALIDATE_OWNERSHIP_WORKOUT_ROUTINE',
                    result: 'ALLOWED'
                })
            );
        });

        it('should return false when ownership validation fails', async () => {
            const context = createTestContext();
            const resourceType = 'diet_plan';
            const resourceId = 'plan456';

            mockDbValidator.validateResourceOwnership.mockResolvedValue(false);

            const result = await integration.validateResourceOwnershipWithDatabase(
                context,
                resourceType,
                resourceId
            );

            expect(result).toBe(false);
            expect(mockAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    result: 'DENIED',
                    severity: 'MEDIUM'
                })
            );
        });

        it('should handle ownership validation errors', async () => {
            const context = createTestContext();
            const resourceType = 'gym_subscription';
            const resourceId = 'sub789';

            mockDbValidator.validateResourceOwnership.mockRejectedValue(new Error('Validation error'));

            const result = await integration.validateResourceOwnershipWithDatabase(
                context,
                resourceType,
                resourceId
            );

            expect(result).toBe(false);
            expect(mockAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    result: 'DENIED',
                    severity: 'HIGH',
                    reason: expect.stringContaining('Ownership validation error')
                })
            );
        });
    });

    describe('executeWithSecurityContext', () => {
        it('should execute operation with security context', async () => {
            const context = createTestContext();
            const expectedResult = { data: 'test' };
            const operation = vi.fn().mockResolvedValue(expectedResult);

            const result = await integration.executeWithSecurityContext(context, operation);

            expect(result).toBe(expectedResult);
            expect(mockDbValidator.setAuditContext).toHaveBeenCalledWith(
                context.ipAddress,
                context.userAgent
            );
            expect(mockRlsManager.executeAs).toHaveBeenCalledWith(context.userId, operation);
        });

        it('should handle operation errors and log security violations', async () => {
            const context = createTestContext();
            const operation = vi.fn().mockRejectedValue(new Error('Operation failed'));

            await expect(integration.executeWithSecurityContext(context, operation)).rejects.toThrow(
                'Operation failed'
            );

            expect(mockAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    result: 'DENIED',
                    severity: 'HIGH',
                    reason: expect.stringContaining('Operation execution error')
                })
            );
        });
    });

    describe('validateGymIsolation', () => {
        it('should validate gym isolation successfully', async () => {
            const context = createTestContext();
            const resourceType = 'gym_plan';
            const resourceId = 'plan123';

            mockDbValidator.validateGymDataIsolation.mockResolvedValue(true);

            const result = await integration.validateGymIsolation(context, resourceType, resourceId);

            expect(result).toBe(true);
            expect(mockDbValidator.validateGymDataIsolation).toHaveBeenCalledWith(
                context.userId,
                context.gymId,
                resourceType,
                resourceId
            );
        });

        it('should return true when no gym context is provided', async () => {
            const context = { ...createTestContext(), gymId: undefined };
            const resourceType = 'gym_plan';
            const resourceId = 'plan123';

            const result = await integration.validateGymIsolation(context, resourceType, resourceId);

            expect(result).toBe(true);
            expect(mockDbValidator.validateGymDataIsolation).not.toHaveBeenCalled();
        });

        it('should return false when isolation is violated', async () => {
            const context = createTestContext();
            const resourceType = 'class';
            const resourceId = 'class456';

            mockDbValidator.validateGymDataIsolation.mockResolvedValue(false);

            const result = await integration.validateGymIsolation(context, resourceType, resourceId);

            expect(result).toBe(false);
            expect(mockAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    result: 'DENIED',
                    severity: 'HIGH'
                })
            );
        });
    });

    describe('executeSecureTransaction', () => {
        it('should execute transaction with security context', async () => {
            const context = createTestContext();
            const expectedResult = { data: 'transaction result' };
            const operation = vi.fn().mockResolvedValue(expectedResult);

            mockDb.$transaction.mockImplementation((callback) => callback(mockDb));

            const result = await integration.executeSecureTransaction(context, operation);

            expect(result).toBe(expectedResult);
            expect(mockDb.$transaction).toHaveBeenCalled();
        });
    });

    describe('validateBulkOperationWithDatabase', () => {
        it('should validate bulk operation successfully', async () => {
            const context = createTestContext();
            const operationType = 'DELETE_MEMBERS';
            const resourceIds = ['member1', 'member2', 'member3'];

            mockDbValidator.validateBulkOperation.mockResolvedValue(true);

            const result = await integration.validateBulkOperationWithDatabase(
                context,
                operationType,
                resourceIds
            );

            expect(result).toBe(true);
            expect(mockDbValidator.validateBulkOperation).toHaveBeenCalledWith(
                context.userId,
                operationType,
                resourceIds,
                context.gymId
            );
            expect(mockAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    action: 'BULK_DELETE_MEMBERS',
                    result: 'ALLOWED',
                    severity: 'MEDIUM'
                })
            );
        });

        it('should return false when bulk operation is denied', async () => {
            const context = createTestContext();
            const operationType = 'UPDATE_PLANS';
            const resourceIds = ['plan1', 'plan2'];

            mockDbValidator.validateBulkOperation.mockResolvedValue(false);

            const result = await integration.validateBulkOperationWithDatabase(
                context,
                operationType,
                resourceIds
            );

            expect(result).toBe(false);
            expect(mockAuditor.logAccess).toHaveBeenCalledWith(
                expect.objectContaining({
                    result: 'DENIED',
                    severity: 'HIGH'
                })
            );
        });
    });

    describe('createSecurityMiddleware', () => {
        it('should create middleware that validates permissions', async () => {
            const permission: DatabasePermission = 'MANAGE_GYM';
            const middleware = integration.createSecurityMiddleware(permission);

            const mockCtx = {
                session: { user: { id: 'user123', platformRoles: 'USER' } },
                gymId: 'gym456',
                resourceId: 'resource789',
                action: 'TEST_ACTION',
                resource: 'test_resource',
                req: { ip: '192.168.1.1', headers: { 'user-agent': 'Test Browser' } },
                requestId: 'req123'
            };

            const mockNext = vi.fn().mockResolvedValue('next result');

            // Mock the validation to return true
            vi.spyOn(integration, 'validatePermissionWithDatabase').mockResolvedValue(true);

            const result = await middleware({ ctx: mockCtx, next: mockNext });

            expect(result).toBe('next result');
            expect(integration.validatePermissionWithDatabase).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalled();
        });

        it('should throw UNAUTHORIZED when no user session', async () => {
            const permission: DatabasePermission = 'MANAGE_GYM';
            const middleware = integration.createSecurityMiddleware(permission);

            const mockCtx = { session: null };
            const mockNext = vi.fn();

            await expect(middleware({ ctx: mockCtx, next: mockNext })).rejects.toThrow(
                expect.objectContaining({
                    code: 'UNAUTHORIZED',
                    message: 'Authentication required'
                })
            );
        });

        it('should throw FORBIDDEN when permission is denied', async () => {
            const permission: DatabasePermission = 'MANAGE_GYM';
            const middleware = integration.createSecurityMiddleware(permission);

            const mockCtx = {
                session: { user: { id: 'user123', platformRoles: 'USER' } }
            };
            const mockNext = vi.fn();

            // Mock the validation to return false
            vi.spyOn(integration, 'validatePermissionWithDatabase').mockResolvedValue(false);

            await expect(middleware({ ctx: mockCtx, next: mockNext })).rejects.toThrow(
                expect.objectContaining({
                    code: 'FORBIDDEN',
                    message: expect.stringContaining('Insufficient permissions')
                })
            );
        });
    });

    describe('factory functions', () => {
        it('should create new integration instance', () => {
            const customIntegration = createDatabaseSecurityIntegration(mockDb);

            expect(customIntegration).toBeInstanceOf(DatabaseSecurityIntegration);
        });

        it('should provide default integration instance', () => {
            expect(databaseSecurityIntegration).toBeInstanceOf(DatabaseSecurityIntegration);
        });
    });
});