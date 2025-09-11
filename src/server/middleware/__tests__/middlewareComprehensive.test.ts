import { PlatformRole } from '@/types/types';
import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PermissionService } from '../../services/permission/permissionService';
import { SecurityAuditor } from '../../services/security/securityAuditor';
import { SecurityError, SecurityErrorCode } from '../../services/security/securityError';
import { RoleMiddlewareFactory } from '../roleMiddlewareFactory';

// Mock the dependencies
vi.mock('../../services/permission/permissionService');
vi.mock('../../services/security/securityAuditor');

describe('Middleware Comprehensive Testing', () => {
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

    describe('Platform Role Middleware - All Role Combinations', () => {
        const roleTestCases = [
            { userRole: PlatformRole.SUPERADMIN, requiredRole: PlatformRole.SUPERADMIN, shouldPass: true },
            { userRole: PlatformRole.SUPERADMIN, requiredRole: PlatformRole.ADMIN, shouldPass: true },
            { userRole: PlatformRole.SUPERADMIN, requiredRole: PlatformRole.USER, shouldPass: true },
            { userRole: PlatformRole.ADMIN, requiredRole: PlatformRole.SUPERADMIN, shouldPass: false },
            { userRole: PlatformRole.ADMIN, requiredRole: PlatformRole.ADMIN, shouldPass: true },
            { userRole: PlatformRole.ADMIN, requiredRole: PlatformRole.USER, shouldPass: true },
            { userRole: PlatformRole.USER, requiredRole: PlatformRole.SUPERADMIN, shouldPass: false },
            { userRole: PlatformRole.USER, requiredRole: PlatformRole.ADMIN, shouldPass: false },
            { userRole: PlatformRole.USER, requiredRole: PlatformRole.USER, shouldPass: true },
        ];

        roleTestCases.forEach(({ userRole, requiredRole, shouldPass }) => {
            it(`should ${shouldPass ? 'allow' : 'deny'} ${userRole} access to ${requiredRole} middleware`, async () => {
                mockContext.user.platformRoles = userRole;
                mockPermissionService.validatePlatformRole.mockResolvedValue(shouldPass);

                if (!shouldPass) {
                    mockPermissionService.validatePlatformRole.mockRejectedValue(
                        new SecurityError(SecurityErrorCode.INSUFFICIENT_PERMISSIONS, 'Insufficient role')
                    );
                }

                const middleware = factory.createPlatformRoleMiddleware(requiredRole);

                if (shouldPass) {
                    await middleware({
                        next: mockNext,
                        ctx: mockContext,
                        path: 'test.procedure'
                    });
                    expect(mockNext).toHaveBeenCalled();
                    expect(mockSecurityAuditor.logAccess).toHaveBeenCalled();
                } else {
                    await expect(middleware({
                        next: mockNext,
                        ctx: mockContext,
                        path: 'test.procedure'
                    })).rejects.toThrow(TRPCError);
                    expect(mockNext).not.toHaveBeenCalled();
                }
            });
        });
    }); d
    escribe('Gym Role Middleware - All Role Combinations', () => {
        const gymRoleTestCases = [
            { userRole: GymRole.ADMIN, requiredRole: GymRole.ADMIN, shouldPass: true },
            { userRole: GymRole.ADMIN, requiredRole: GymRole.STAFF, shouldPass: true },
            { userRole: GymRole.ADMIN, requiredRole: GymRole.MEMBER, shouldPass: true },
            { userRole: GymRole.STAFF, requiredRole: GymRole.ADMIN, shouldPass: false },
            { userRole: GymRole.STAFF, requiredRole: GymRole.STAFF, shouldPass: true },
            { userRole: GymRole.STAFF, requiredRole: GymRole.MEMBER, shouldPass: true },
            { userRole: GymRole.MEMBER, requiredRole: GymRole.ADMIN, shouldPass: false },
            { userRole: GymRole.MEMBER, requiredRole: GymRole.STAFF, shouldPass: false },
            { userRole: GymRole.MEMBER, requiredRole: GymRole.MEMBER, shouldPass: true },
        ];

        gymRoleTestCases.forEach(({ userRole, requiredRole, shouldPass }) => {
            it(`should ${shouldPass ? 'allow' : 'deny'} ${userRole} access to ${requiredRole} gym middleware`, async () => {
                mockPermissionService.validateGymRole.mockResolvedValue(shouldPass);

                if (!shouldPass) {
                    mockPermissionService.validateGymRole.mockRejectedValue(
                        new SecurityError(SecurityErrorCode.INSUFFICIENT_PERMISSIONS, 'Insufficient gym role')
                    );
                }

                const middleware = factory.createGymRoleMiddleware(requiredRole);
                const rawInput = { gymId: 'gym-123' };

                if (shouldPass) {
                    await middleware({
                        next: mockNext,
                        ctx: mockContext,
                        rawInput,
                        path: 'test.procedure'
                    });
                    expect(mockNext).toHaveBeenCalled();
                    expect(mockSecurityAuditor.logAccess).toHaveBeenCalled();
                } else {
                    await expect(middleware({
                        next: mockNext,
                        ctx: mockContext,
                        rawInput,
                        path: 'test.procedure'
                    })).rejects.toThrow(TRPCError);
                    expect(mockNext).not.toHaveBeenCalled();
                }
            });
        });
    });

    describe('Permission Middleware - Complex Permission Scenarios', () => {
        it('should handle multiple permissions - all granted', async () => {
            mockPermissionService.hasPlatformPermission.mockResolvedValue(true);
            const middleware = factory.createPermissionMiddleware(['read.data', 'write.data', 'delete.data']);

            await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput: {},
                path: 'test.procedure'
            });

            expect(mockPermissionService.hasPlatformPermission).toHaveBeenCalledTimes(3);
            expect(mockNext).toHaveBeenCalled();
            expect(mockSecurityAuditor.logAccess).toHaveBeenCalled();
        });

        it('should handle multiple permissions - some denied', async () => {
            mockPermissionService.hasPlatformPermission
                .mockResolvedValueOnce(true)   // read.data - granted
                .mockResolvedValueOnce(true)   // write.data - granted
                .mockResolvedValueOnce(false); // delete.data - denied

            const middleware = factory.createPermissionMiddleware(['read.data', 'write.data', 'delete.data']);

            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput: {},
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockNext).not.toHaveBeenCalled();
            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalled();
        });

        it('should switch to gym permissions when gymId is present', async () => {
            mockPermissionService.hasGymPermission.mockResolvedValue(true);
            const middleware = factory.createPermissionMiddleware(['gym.manage']);
            const rawInput = { gymId: 'gym-123' };

            await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'test.procedure'
            });

            expect(mockPermissionService.hasGymPermission).toHaveBeenCalledWith('user-123', 'gym-123', 'gym.manage');
            expect(mockPermissionService.hasPlatformPermission).not.toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalled();
        });

        it('should handle permission service errors', async () => {
            mockPermissionService.hasPlatformPermission.mockRejectedValue(
                new SecurityError(SecurityErrorCode.INSUFFICIENT_PERMISSIONS, 'Permission denied')
            );

            const middleware = factory.createPermissionMiddleware(['admin.access']);

            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput: {},
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockNext).not.toHaveBeenCalled();
        });
    });
    describe('Resource Middleware - All Resource Types and Actions', () => {
        const resourceTypes = ['workout', 'member', 'class', 'attendance'];
        const actions = ['create', 'read', 'update', 'delete'];
        const pathMappings = [
            { path: 'resource.create', expectedAction: 'create' },
            { path: 'resource.add', expectedAction: 'create' },
            { path: 'resource.get', expectedAction: 'read' },
            { path: 'resource.list', expectedAction: 'read' },
            { path: 'resource.find', expectedAction: 'read' },
            { path: 'resource.update', expectedAction: 'update' },
            { path: 'resource.edit', expectedAction: 'update' },
            { path: 'resource.delete', expectedAction: 'delete' },
            { path: 'resource.remove', expectedAction: 'delete' },
            { path: 'resource.unknown', expectedAction: 'read' }, // default
        ];

        resourceTypes.forEach(resourceType => {
            actions.forEach(action => {
                it(`should validate ${resourceType} resource with ${action} action`, async () => {
                    mockPermissionService.hasResourcePermission.mockResolvedValue(true);
                    const middleware = factory.createResourceMiddleware(resourceType);
                    const rawInput = { id: `${resourceType}-123` };

                    await middleware({
                        next: mockNext,
                        ctx: mockContext,
                        rawInput,
                        path: `${resourceType}.${action}`
                    });

                    expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith(
                        'user-123',
                        resourceType,
                        `${resourceType}-123`,
                        action
                    );
                    expect(mockNext).toHaveBeenCalled();
                });
            });
        });

        pathMappings.forEach(({ path, expectedAction }) => {
            it(`should map path ${path} to action ${expectedAction}`, async () => {
                mockPermissionService.hasResourcePermission.mockResolvedValue(true);
                const middleware = factory.createResourceMiddleware('workout');
                const rawInput = { id: 'workout-123' };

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
            });
        });

        it('should handle resource access denial', async () => {
            mockPermissionService.hasResourcePermission.mockRejectedValue(
                new SecurityError(SecurityErrorCode.RESOURCE_ACCESS_DENIED, 'Resource access denied')
            );

            const middleware = factory.createResourceMiddleware('workout');
            const rawInput = { id: 'workout-123' };

            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'workout.get'
            })).rejects.toThrow(TRPCError);

            expect(mockNext).not.toHaveBeenCalled();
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
    });

    describe('Error Handling and Edge Cases', () => {
        it('should handle unauthenticated users', async () => {
            const unauthenticatedContext = { ...mockContext, user: null };
            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.USER);

            await expect(middleware({
                next: mockNext,
                ctx: unauthenticatedContext,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should handle SecurityError conversion to TRPCError', async () => {
            const securityError = new SecurityError(
                SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                'Insufficient permissions'
            );
            mockPermissionService.validatePlatformRole.mockRejectedValue(securityError);

            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);

            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);
        });

        it('should handle unexpected errors gracefully', async () => {
            mockPermissionService.validatePlatformRole.mockRejectedValue(new Error('Unexpected database error'));

            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);

            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);
        });

        it('should handle malformed input gracefully', async () => {
            const middleware = factory.createGymRoleMiddleware(GymRole.MEMBER);
            const malformedInputs = [null, undefined, 'string', 123, []];

            for (const rawInput of malformedInputs) {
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
    });

    describe('Context Enhancement Validation', () => {
        it('should properly enhance context with security information', async () => {
            mockPermissionService.validatePlatformRole.mockResolvedValue(true);
            mockPermissionService.validateGymRole.mockResolvedValue(true);
            mockPermissionService.hasPlatformPermission.mockResolvedValue(true);
            mockPermissionService.hasResourcePermission.mockResolvedValue(true);

            // Test platform middleware context enhancement
            const platformMiddleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);
            await platformMiddleware({ next: mockNext, ctx: mockContext, path: 'test' });

            expect(mockNext).toHaveBeenCalledWith({
                ctx: expect.objectContaining({
                    validatedPlatformRole: PlatformRole.ADMIN,
                    securityContext: expect.objectContaining({
                        platformRoleValidated: true,
                        validatedRole: PlatformRole.ADMIN
                    })
                })
            });

            mockNext.mockClear();

            // Test gym middleware context enhancement
            const gymMiddleware = factory.createGymRoleMiddleware(GymRole.STAFF);
            await gymMiddleware({
                next: mockNext,
                ctx: mockContext,
                rawInput: { gymId: 'gym-123' },
                path: 'test'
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
    });
});