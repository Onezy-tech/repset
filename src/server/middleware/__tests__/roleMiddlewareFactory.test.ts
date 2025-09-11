import { GymRole, PlatformRole } from '@/types/types';
import { TRPCError } from '@trpc/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PermissionService } from '../../services/permission/permissionService';
import { SecurityAuditor } from '../../services/security/securityAuditor';
import { SecurityError, SecurityErrorCode } from '../../services/security/securityError';
import { RoleMiddlewareFactory } from '../roleMiddlewareFactory';

// Mock the dependencies
vi.mock('../../services/permission/permissionService');
vi.mock('../../services/security/securityAuditor');
vi.mock('@/lib/logger');

describe('RoleMiddlewareFactory', () => {
    let factory: RoleMiddlewareFactory;
    let mockPermissionService: vi.Mocked<PermissionService>;
    let mockSecurityAuditor: vi.Mocked<SecurityAuditor>;
    let mockContext: any;
    let mockNext: vi.Mock;

    beforeEach(() => {
        // Reset all mocks
        vi.clearAllMocks();

        // Create mock instances
        mockPermissionService = {
            validatePlatformRole: vi.fn(),
            validateGymRole: vi.fn(),
            hasPlatformPermission: vi.fn(),
            hasGymPermission: vi.fn(),
            hasResourcePermission: vi.fn(),
            getRoleHierarchy: vi.fn(),
        } as any;

        mockSecurityAuditor = {
            logAccess: vi.fn(),
            logSecurityViolation: vi.fn(),
        } as any;

        // Mock the constructors
        vi.mocked(PermissionService).mockImplementation(() => mockPermissionService);
        vi.mocked(SecurityAuditor).mockImplementation(() => mockSecurityAuditor);

        factory = new RoleMiddlewareFactory();

        // Setup mock context
        mockContext = {
            user: {
                id: 'user-123',
                platformRoles: PlatformRole.USER,
            },
            prisma: {
                userRole: {
                    findUnique: vi.fn(),
                },
            },
        };

        mockNext = vi.fn().mockResolvedValue({ success: true });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('createPlatformRoleMiddleware', () => {
        it('should allow access when user has required platform role', async () => {
            // Arrange
            mockPermissionService.validatePlatformRole.mockResolvedValue(true);
            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);

            // Act
            const result = await middleware({
                next: mockNext,
                ctx: mockContext,
                path: 'test.procedure'
            });

            // Assert
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith('user-123', PlatformRole.ADMIN);
            expect(mockSecurityAuditor.logAccess).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith({
                ctx: expect.objectContaining({
                    validatedPlatformRole: PlatformRole.ADMIN,
                    securityContext: expect.objectContaining({
                        platformRoleValidated: true,
                    }),
                }),
            });
            expect(result).toEqual({ success: true });
        });

        it('should deny access when user lacks required platform role', async () => {
            // Arrange
            mockPermissionService.validatePlatformRole.mockResolvedValue(false);
            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);

            // Act & Assert
            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalled();
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should deny access when user is not authenticated', async () => {
            // Arrange
            const unauthenticatedContext = { ...mockContext, user: null };
            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);

            // Act & Assert
            await expect(middleware({
                next: mockNext,
                ctx: unauthenticatedContext,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should handle SecurityError from permission service', async () => {
            // Arrange
            const securityError = new SecurityError({
                code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                message: 'Insufficient permissions',
            });
            mockPermissionService.validatePlatformRole.mockRejectedValue(securityError);
            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);

            // Act & Assert
            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('createGymRoleMiddleware', () => {
        it('should allow access when user has required gym role', async () => {
            // Arrange
            mockPermissionService.validateGymRole.mockResolvedValue(true);
            const middleware = factory.createGymRoleMiddleware(GymRole.ADMIN);
            const rawInput = { gymId: 'gym-123' };

            // Act
            const result = await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'test.procedure'
            });

            // Assert
            expect(mockPermissionService.validateGymRole).toHaveBeenCalledWith('user-123', 'gym-123', GymRole.ADMIN);
            expect(mockSecurityAuditor.logAccess).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith({
                ctx: expect.objectContaining({
                    validatedGymRole: GymRole.ADMIN,
                    validatedGymId: 'gym-123',
                }),
            });
            expect(result).toEqual({ success: true });
        });

        it('should deny access when gym ID is missing', async () => {
            // Arrange
            const middleware = factory.createGymRoleMiddleware(GymRole.ADMIN);
            const rawInput = {}; // No gymId

            // Act & Assert
            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should deny access when user lacks required gym role', async () => {
            // Arrange
            mockPermissionService.validateGymRole.mockResolvedValue(false);
            const middleware = factory.createGymRoleMiddleware(GymRole.ADMIN);
            const rawInput = { gymId: 'gym-123' };

            // Act & Assert
            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalled();
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('createPermissionMiddleware', () => {
        it('should allow access when user has all required permissions', async () => {
            // Arrange
            mockPermissionService.hasPlatformPermission.mockResolvedValue(true);
            const middleware = factory.createPermissionMiddleware(['read.users', 'write.users']);

            // Act
            const result = await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput: {},
                path: 'test.procedure'
            });

            // Assert
            expect(mockPermissionService.hasPlatformPermission).toHaveBeenCalledTimes(2);
            expect(mockSecurityAuditor.logAccess).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalled();
            expect(result).toEqual({ success: true });
        });

        it('should use gym permissions when gymId is provided', async () => {
            // Arrange
            mockPermissionService.hasGymPermission.mockResolvedValue(true);
            const middleware = factory.createPermissionMiddleware(['read.members']);
            const rawInput = { gymId: 'gym-123' };

            // Act
            await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'test.procedure'
            });

            // Assert
            expect(mockPermissionService.hasGymPermission).toHaveBeenCalledWith('user-123', 'gym-123', 'read.members');
            expect(mockNext).toHaveBeenCalled();
        });

        it('should deny access when user lacks required permissions', async () => {
            // Arrange
            mockPermissionService.hasPlatformPermission
                .mockResolvedValueOnce(true)  // First permission granted
                .mockResolvedValueOnce(false); // Second permission denied
            const middleware = factory.createPermissionMiddleware(['read.users', 'write.users']);

            // Act & Assert
            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput: {},
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockSecurityAuditor.logSecurityViolation).toHaveBeenCalled();
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('createResourceMiddleware', () => {
        it('should allow access when user has resource permission', async () => {
            // Arrange
            mockPermissionService.hasResourcePermission.mockResolvedValue(true);
            const middleware = factory.createResourceMiddleware('workout');
            const rawInput = { id: 'workout-123' };

            // Act
            const result = await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'workout.get'
            });

            // Assert
            expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith(
                'user-123',
                'workout',
                'workout-123',
                'read'
            );
            expect(mockSecurityAuditor.logAccess).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalled();
            expect(result).toEqual({ success: true });
        });

        it('should deny access when resource ID is missing', async () => {
            // Arrange
            const middleware = factory.createResourceMiddleware('workout');
            const rawInput = {}; // No resource ID

            // Act & Assert
            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'workout.get'
            })).rejects.toThrow(TRPCError);

            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should correctly determine action from path', async () => {
            // Arrange
            mockPermissionService.hasResourcePermission.mockResolvedValue(true);
            const middleware = factory.createResourceMiddleware('workout');
            const rawInput = { id: 'workout-123' };

            // Test different path patterns
            const testCases = [
                { path: 'workout.create', expectedAction: 'create' },
                { path: 'workout.update', expectedAction: 'update' },
                { path: 'workout.delete', expectedAction: 'delete' },
                { path: 'workout.get', expectedAction: 'read' },
                { path: 'workout.list', expectedAction: 'read' },
            ];

            for (const testCase of testCases) {
                // Act
                await middleware({
                    next: mockNext,
                    ctx: mockContext,
                    rawInput,
                    path: testCase.path
                });

                // Assert
                expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith(
                    'user-123',
                    'workout',
                    'workout-123',
                    testCase.expectedAction
                );
            }
        });
    });

    describe('Error Handling', () => {
        it('should handle SecurityError from permission service in platform middleware', async () => {
            // Arrange
            const securityError = new SecurityError({
                code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                message: 'Insufficient permissions',
            });
            mockPermissionService.validatePlatformRole.mockRejectedValue(securityError);
            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);

            // Act & Assert
            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should handle unexpected errors gracefully', async () => {
            // Arrange
            mockPermissionService.validatePlatformRole.mockRejectedValue(new Error('Unexpected error'));
            const middleware = factory.createPlatformRoleMiddleware(PlatformRole.ADMIN);

            // Act & Assert
            await expect(middleware({
                next: mockNext,
                ctx: mockContext,
                path: 'test.procedure'
            })).rejects.toThrow(TRPCError);

            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('Input Extraction', () => {
        it('should extract gymId from different input formats', async () => {
            // Arrange
            mockPermissionService.validateGymRole.mockResolvedValue(true);
            const middleware = factory.createGymRoleMiddleware(GymRole.MEMBER);

            const testCases = [
                { gymId: 'gym-123' },
                { id: 'gym-123' },
                { gym: { id: 'gym-123' } },
            ];

            for (const rawInput of testCases) {
                // Act
                await middleware({
                    next: mockNext,
                    ctx: mockContext,
                    rawInput,
                    path: 'test.procedure'
                });

                // Assert
                expect(mockPermissionService.validateGymRole).toHaveBeenCalledWith(
                    'user-123',
                    'gym-123',
                    GymRole.MEMBER
                );
            }
        });

        it('should extract resource information correctly', async () => {
            // Arrange
            mockPermissionService.hasResourcePermission.mockResolvedValue(true);
            const middleware = factory.createResourceMiddleware('workout');

            const testCases = [
                { id: 'resource-123' },
                { workoutId: 'resource-123' },
                { resourceId: 'resource-123' },
                { workout: { id: 'resource-123' } },
            ];

            for (const rawInput of testCases) {
                // Act
                await middleware({
                    next: mockNext,
                    ctx: mockContext,
                    rawInput,
                    path: 'workout.get'
                });

                // Assert
                expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith(
                    'user-123',
                    'workout',
                    'resource-123',
                    'read'
                );
            }
        });
    });

    describe('Action Determination', () => {
        it('should correctly map tRPC procedure names to actions', async () => {
            // Arrange
            mockPermissionService.hasResourcePermission.mockResolvedValue(true);
            const middleware = factory.createResourceMiddleware('workout');
            const rawInput = { id: 'workout-123' };

            const testCases = [
                { path: 'workout.create', expectedAction: 'create' },
                { path: 'workout.add', expectedAction: 'create' },
                { path: 'workout.update', expectedAction: 'update' },
                { path: 'workout.edit', expectedAction: 'update' },
                { path: 'workout.delete', expectedAction: 'delete' },
                { path: 'workout.remove', expectedAction: 'delete' },
                { path: 'workout.get', expectedAction: 'read' },
                { path: 'workout.list', expectedAction: 'read' },
                { path: 'workout.find', expectedAction: 'read' },
                { path: 'workout.unknown', expectedAction: 'read' }, // Default
            ];

            for (const testCase of testCases) {
                // Act
                await middleware({
                    next: mockNext,
                    ctx: mockContext,
                    rawInput,
                    path: testCase.path
                });

                // Assert
                expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith(
                    'user-123',
                    'workout',
                    'workout-123',
                    testCase.expectedAction
                );
            }
        });

        it('should use action from input when provided', async () => {
            // Arrange
            mockPermissionService.hasResourcePermission.mockResolvedValue(true);
            const middleware = factory.createResourceMiddleware('workout');
            const rawInput = { id: 'workout-123', action: 'custom' };

            // Act
            await middleware({
                next: mockNext,
                ctx: mockContext,
                rawInput,
                path: 'workout.get'
            });

            // Assert
            expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith(
                'user-123',
                'workout',
                'workout-123',
                'custom'
            );
        });
    });
});