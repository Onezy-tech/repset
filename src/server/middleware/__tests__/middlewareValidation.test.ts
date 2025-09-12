import { GymRole, PlatformRole } from '@/types/types';
import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PermissionService } from '../../services/permission/permissionService';
import { SecurityAuditor } from '../../services/security/securityAuditor';
import { SecurityError, SecurityErrorCode } from '../../services/security/securityError';
import { RoleMiddlewareFactory } from '../roleMiddlewareFactory';

// Mock the dependencies
vi.mock('../../services/permission/permissionService');
vi.mock('../../services/security/securityAuditor');

describe('Middleware Validation Logic', () => {
    let factory: RoleMiddlewareFactory;
    let mockPermissionService: vi.Mocked<PermissionService>;
    let mockSecurityAuditor: vi.Mocked<SecurityAuditor>;
    let mockContext: any;
    let mockNext: vi.Mock;

    beforeEach(() => {
        vi.clearAllMocks();

        mockPermissionService = {
            validatePlatformRole: vi.fn(),
            validateGymRole: vi.fn(),
            hasPlatformPermission: vi.fn(),
            hasGymPermission: vi.fn(),
            hasResourcePermission: vi.fn(),
            getRoleHierarchy: vi.fn(),
            getUserPermissions: vi.fn(),
            getUserGymMemberships: vi.fn(),
            validateCrossGymPermission: vi.fn(),
        } as any;

        mockSecurityAuditor = {
            logAccess: vi.fn(),
            logSecurityViolation: vi.fn(),
            getSecurityEvents: vi.fn(),
        } as any;

        vi.mocked(PermissionService).mockImplementation(() => mockPermissionService);
        vi.mocked(SecurityAuditor).mockImplementation(() => mockSecurityAuditor);

        factory = new RoleMiddlewareFactory();

        mockContext = {
            user: {
                id: 'user-123',
                platformRoles: PlatformRole.USER,
            },
        };

        mockNext = vi.fn().mockResolvedValue({ success: true });
    });

    describe('Platform Role Validation Edge Cases', () => {
        it('should handle role hierarchy correctly for SUPERADMIN', async () => {
            mockPermissionService.validatePlatformRole.mockResolvedValue(true);
            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.USER);

            mockContext.user.platformRoles = PlatformRole.SUPERADMIN;

            await middleware({
                next: mockNext,
                ctx: mockContext,
                path: 'test.procedure'
            });

            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith('user-123', PlatformRole.USER);
            expect(mockNext).toHaveBeenCalled();
        });

        it('should deny access when user role is insufficient', async () => {
            mockPermissionService.validatePlatformRole.mockRejectedValue(
                new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: 'Insufficient platform role',
                    requiredRole: PlatformRole.ADMIN.toString(),
                    currentRole: PlatformRole.USER.toString()
                })
            );

            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);

            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).not.toHaveBeenCalled(); // SecurityError should be thrown before logging
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should handle null/undefined platform roles', async () => {
            mockContext.user.platformRoles = null;
            mockPermissionService.validatePlatformRole.mockRejectedValue(
                new SecurityError({
                    code: SecurityErrorCode.INVALID_ROLE,
                    message: 'Invalid platform role'
                })
            );

            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.USER);

            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);
        });
    });

    describe('Gym Role Validation Edge Cases', () => {
        it('should handle gym role hierarchy correctly', async () => {
            mockPermissionService.validateGymRole.mockResolvedValue(true);
            const middleware = factory.createGymRoleMiddleware(GymRole.MEMBER);
            const rawInput = { gymId: 'gym-123' };

            await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'test.procedure'
            });

            expect(mockPermissionService.validateGymRole).toHaveBeenCalledWith('user-123', 'gym-123', GymRole.MEMBER);
            expect(mockNext).toHaveBeenCalled();
        });

        it('should handle missing gymId in various input formats', async () => {
            const middleware = factory.createGymRoleMiddleware(GymRole.MEMBER);

            const invalidInputs = [
                {},
                { id: 'not-gym-id' },
                { otherField: 'value' },
                null,
                undefined,
            ];

            for (const rawInput of invalidInputs) {
                await expect(middleware({
                    next: mockNext,
                    ctx: mockContext,
                    rawInput,
                    path: 'test.procedure'
                })).rejects.toThrow(TRPCError);

                expect(mockNext).not.toHaveBeenCalled();
                mockNext.mockClear();
            }
        });

        it('should extract gymId from nested objects', async () => {
            mockPermissionService.validateGymRole.mockResolvedValue(true);
            const middleware = factory.createGymRoleMiddleware(GymRole.MEMBER);

            const validInputs = [
                { gymId: 'gym-123' },
                { id: 'gym-123' },
                { gym: { id: 'gym-123' } },
            ];

            for (const rawInput of validInputs) {
                await middleware({
                    next: mockNext,
                    ctx: mockContext,
                    rawInput,
                    path: 'test.procedure'
                });

                expect(mockPermissionService.validateGymRole).toHaveBeenCalledWith('user-123', 'gym-123', GymRole.MEMBER);
                mockPermissionService.validateGymRole.mockClear();
                mockNext.mockClear();
            }
        });
    });

    describe('Permission Middleware Validation', () => {
        it('should validate multiple permissions correctly', async () => {
            mockPermissionService.hasPlatformPermission.mockResolvedValue(true);
            const middleware = factory.createPermissionMiddleware(['read.data', 'write.data']);

            await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput: {},
                path: 'test.procedure'
            });

            expect(mockPermissionService.hasPlatformPermission).toHaveBeenCalledTimes(2);
            expect(mockPermissionService.hasPlatformPermission).toHaveBeenCalledWith('user-123', 'read.data');
            expect(mockPermissionService.hasPlatformPermission).toHaveBeenCalledWith('user-123', 'write.data');
            expect(mockNext).toHaveBeenCalled();
        });

        it('should fail when any permission is denied', async () => {
            mockPermissionService.hasPlatformPermission
                .mockResolvedValueOnce(true)   // First permission granted
                .mockResolvedValueOnce(false); // Second permission denied

            const middleware = factory.createPermissionMiddleware(['read.data', 'write.data']);

            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput: {},
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalled();
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should switch to gym permissions when gymId is present', async () => {
            mockPermissionService.hasGymPermission.mockResolvedValue(true);
            const middleware = factory.createPermissionMiddleware(['gym.read']);
            const rawInput = { gymId: 'gym-123' };

            await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'test.procedure'
            });

            expect(mockPermissionService.hasGymPermission).toHaveBeenCalledWith('user-123', 'gym-123', 'gym.read');
            expect(mockPermissionService.hasPlatformPermission).not.toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalled();
        });

        it('should handle permission service errors gracefully', async () => {
            mockPermissionService.hasPlatformPermission.mockRejectedValue(
                new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: 'Permission denied'
                })
            );

            const middleware = factory.createPermissionMiddleware(['admin.access']);

            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput: {},
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);
        });
    });

    describe('Resource Middleware Validation', () => {
        it('should validate resource access correctly', async () => {
            mockPermissionService.hasResourcePermission.mockResolvedValue(true);
            const middleware = factory.createResourceMiddleware('workout');
            const rawInput = { id: 'workout-123' };

            await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'workout.get'
            });

            expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith(
                'user-123',
                'workout',
                'workout-123',
                'read'
            );
            expect(mockNext).toHaveBeenCalled();
        });

        it('should handle missing resource ID', async () => {
            const middleware = factory.createResourceMiddleware('workout');
            const rawInput = {}; // No resource ID

            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'workout.get'
            })).rejects.toThrow(TRPCError);

            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should extract resource ID from various input formats', async () => {
            mockPermissionService.hasResourcePermission.mockResolvedValue(true);
            const middleware = factory.createResourceMiddleware('workout');

            const validInputs = [
                { id: 'resource-123' },
                { workoutId: 'resource-123' },
                { resourceId: 'resource-123' },
                { workout: { id: 'resource-123' } },
            ];

            for (const rawInput of validInputs) {
                await middleware({
                    next: mockNext,
                    ctx: mockContext,
                    rawInput,
                    path: 'workout.get'
                });

                expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith(
                    'user-123',
                    'workout',
                    'resource-123',
                    'read'
                );
                mockPermissionService.hasResourcePermission.mockClear();
                mockNext.mockClear();
            }
        });

        it('should determine action from path correctly', async () => {
            mockPermissionService.hasResourcePermission.mockResolvedValue(true);
            const middleware = factory.createResourceMiddleware('workout');
            const rawInput = { id: 'workout-123' };

            const pathActionMap = [
                { path: 'workout.create', expectedAction: 'create' },
                { path: 'workout.add', expectedAction: 'create' },
                { path: 'workout.update', expectedAction: 'update' },
                { path: 'workout.edit', expectedAction: 'update' },
                { path: 'workout.delete', expectedAction: 'delete' },
                { path: 'workout.remove', expectedAction: 'delete' },
                { path: 'workout.get', expectedAction: 'read' },
                { path: 'workout.list', expectedAction: 'read' },
                { path: 'workout.find', expectedAction: 'read' },
                { path: 'workout.unknown', expectedAction: 'read' },
            ];

            for (const { path, expectedAction } of pathActionMap) {
                await middleware({
                    next: mockNext,
                    ctx: mockContext,
                    rawInput,
                    path
                });

                expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith(
                    'user-123',
                    'workout',
                    'workout-123',
                    expectedAction
                );
                mockPermissionService.hasResourcePermission.mockClear();
                mockNext.mockClear();
            }
        });

        it('should use action from input when provided', async () => {
            mockPermissionService.hasResourcePermission.mockResolvedValue(true);
            const middleware = factory.createResourceMiddleware('workout');
            const rawInput = { id: 'workout-123', action: 'custom' };

            await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'workout.get'
            });

            expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith(
                'user-123',
                'workout',
                'workout-123',
                'custom'
            );
        });
    });

    describe('Context Enhancement', () => {
        it('should enhance context with security information for platform middleware', async () => {
            mockPermissionService.validatePlatformRole.mockResolvedValue(true);
            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);

            await middleware({
                next: mockNext,
                ctx: mockContext,
                path: 'test.procedure'
            });

            expect(mockNext).toHaveBeenCalledWith({
                ctx: expect.objectContaining({
                    validatedPlatformRole: PlatformRole.ADMIN,
                    securityContext: expect.objectContaining({
                        platformRoleValidated: true,
                        validatedRole: PlatformRole.ADMIN
                    })
                })
            });
        });

        it('should enhance context with gym information for gym middleware', async () => {
            mockPermissionService.validateGymRole.mockResolvedValue(true);
            const middleware = factory.createGymRoleMiddleware(GymRole.STAFF);
            const rawInput = { gymId: 'gym-123' };

            await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'test.procedure'
            });

            expect(mockNext).toHaveBeenCalledWith({
                ctx: expect.objectContaining({
                    validatedGymRole: GymRole.STAFF,
                    validatedGymId: 'gym-123',
                    securityContext: expect.objectContaining({
                        gymRoleValidated: true,
                        validatedGymRole: GymRole.STAFF,
                        validatedGymId: 'gym-123'
                    })
                })
            });
        });

        it('should enhance context with permission information', async () => {
            mockPermissionService.hasPlatformPermission.mockResolvedValue(true);
            const middleware = factory.createPermissionMiddleware(['read.data']);

            await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput: {},
                path: 'test.procedure'
            });

            expect(mockNext).toHaveBeenCalledWith({
                ctx: expect.objectContaining({
                    validatedPermissions: ['read.data'],
                    securityContext: expect.objectContaining({
                        permissionsValidated: true,
                        validatedPermissions: ['read.data']
                    })
                })
            });
        });

        it('should enhance context with resource information', async () => {
            mockPermissionService.hasResourcePermission.mockResolvedValue(true);
            const middleware = factory.createResourceMiddleware('workout');
            const rawInput = { id: 'workout-123', gymId: 'gym-123' };

            await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'workout.get'
            });

            expect(mockNext).toHaveBeenCalledWith({
                ctx: expect.objectContaining({
                    validatedResource: {
                        type: 'workout',
                        id: 'workout-123',
                        action: 'read',
                        gymId: 'gym-123'
                    },
                    securityContext: expect.objectContaining({
                        resourceValidated: true,
                        validatedResourceType: 'workout',
                        validatedResourceId: 'workout-123',
                        validatedAction: 'read'
                    })
                })
            });
        });
    });

    describe('Audit Logging', () => {
        it('should log successful access for all middleware types', async () => {
            mockPermissionService.validatePlatformRole.mockResolvedValue(true);
            mockPermissionService.validateGymRole.mockResolvedValue(true);
            mockPermissionService.hasPlatformPermission.mockResolvedValue(true);
            mockPermissionService.hasResourcePermission.mockResolvedValue(true);

            // Test platform middleware
            const platformMiddleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);
            await platformMiddleware({ next: mockNext, ctx: mockContext, path: 'test' });

            // Test gym middleware
            const gymMiddleware = factory.createGymRoleMiddleware(GymRole.STAFF);
            await gymMiddleware({ next: mockNext, ctx: mockContext, rawInput: { gymId: 'gym-123' }, path: 'test' });

            // Test permission middleware
            const permissionMiddleware = factory.createPermissionMiddleware(['read.data']);
            await permissionMiddleware({ next: mockNext, ctx: mockContext, rawInput: {}, path: 'test' });

            // Test resource middleware
            const resourceMiddleware = factory.createResourceMiddleware('workout');
            await resourceMiddleware({ next: mockNext, ctx: mockContext, rawInput: { id: 'workout-123' }, path: 'workout.get' });

            expect(mockSecurityAuditor.logAccess).toHaveBeenCalledTimes(4);
        });

        it('should log security violations for failed access attempts', async () => {
            mockPermissionService.validatePlatformRole.mockResolvedValue(false);

            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);

            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'user-123',
                    action: 'platform_role_access_denied',
                    resource: 'platform',
                    result: 'DENIED',
                    severity: 'HIGH'
                })
            );
        });
    });
});