import { PermissionService } from '@/server/services/permission/permissionService';
import { SecurityError, SecurityErrorCode } from '@/server/types/permission';
import { GymRole, PlatformRole } from '@/types/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    CompileTimeValidation,
    RequireCustomPermission,
    RequireGymRole,
    RequireMultiplePermissions,
    RequireOwnershipOrAdmin,
    RequirePermissions,
    RequirePlatformRole,
    RequiresPermissions,
    getPermissionMetadata,
    validatePermissionDecorators
} from '../permissionDecorators';

// Mock reflect-metadata
vi.mock('reflect-metadata', () => ({
    defineMetadata: vi.fn(),
    getMetadata: vi.fn()
}));

// Mock the permission service
const mockPermissionService = {
    validatePlatformRole: vi.fn(),
    validateGymRole: vi.fn(),
    hasPlatformPermission: vi.fn(),
    hasGymPermission: vi.fn(),
    hasResourcePermission: vi.fn(),
} as unknown as PermissionService;

describe('Permission Decorators', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Reset environment
        delete process.env.NODE_ENV;
    });

    describe('@RequiresPermissions Class Decorator', () => {
        it('should add permission service to class prototype', () => {
            @RequiresPermissions(mockPermissionService)
            class TestClass {
                testMethod() {
                    return 'test';
                }
            }

            const instance = new TestClass();
            expect((instance as any)._permissionService).toBe(mockPermissionService);
        });

        it('should extend existing class functionality', () => {
            @RequiresPermissions(mockPermissionService)
            class TestClass {
                getValue() {
                    return 'original';
                }
            }

            const instance = new TestClass();
            expect(instance.getValue()).toBe('original');
            expect((instance as any)._permissionService).toBe(mockPermissionService);
        });
    });

    describe('@RequirePlatformRole Method Decorator', () => {
        let TestClass: any;
        let instance: any;

        beforeEach(() => {
            @RequiresPermissions(mockPermissionService)
            class TestClassImpl {
                @RequirePlatformRole(PlatformRole.ADMIN)
                async adminMethod(userId: string) {
                    return 'admin action';
                }

                @RequirePlatformRole(PlatformRole.ADMIN, {
                    errorMessage: 'Custom error',
                    contextExtractor: (args) => ({ userId: args[0].id })
                })
                async customAdminMethod(user: { id: string }) {
                    return 'custom admin action';
                }

                @RequirePlatformRole(PlatformRole.USER, { skipInDev: true })
                async devSkipMethod(userId: string) {
                    return 'dev action';
                }
            }

            TestClass = TestClassImpl;
            instance = new TestClass();
        });

        it('should allow access with sufficient platform role', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole).mockResolvedValue(true);

            const result = await instance.adminMethod('user1');
            expect(result).toBe('admin action');
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith('user1', PlatformRole.ADMIN);
        });

        it('should deny access with insufficient platform role', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole).mockRejectedValue(
                new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: 'Insufficient role'
                })
            );

            await expect(instance.adminMethod('user1')).rejects.toThrow(SecurityError);
        });

        it('should use custom context extractor', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole).mockResolvedValue(true);

            const result = await instance.customAdminMethod({ id: 'user1' });
            expect(result).toBe('custom admin action');
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith('user1', PlatformRole.ADMIN);
        });

        it('should use custom error message', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole).mockRejectedValue(new Error('Generic error'));

            await expect(instance.customAdminMethod({ id: 'user1' })).rejects.toThrow('Custom error');
        });

        it('should skip validation in development mode when configured', async () => {
            Object.assign(process.env, { NODE_ENV: 'development' });

            const result = await instance.devSkipMethod('user1');
            expect(result).toBe('dev action');
            expect(mockPermissionService.validatePlatformRole).not.toHaveBeenCalled();
        });

        it('should throw error when no user ID provided', async () => {
            await expect(instance.adminMethod('')).rejects.toThrow('User ID required for permission validation');
        });

        it('should throw error when permission service not available', async () => {
            class TestClassWithoutService {
                @RequirePlatformRole(PlatformRole.ADMIN)
                async adminMethod(userId: string) {
                    return 'admin action';
                }
            }

            const instanceWithoutService = new TestClassWithoutService();
            await expect(instanceWithoutService.adminMethod('user1')).rejects.toThrow('Permission service not available');
        });
    });

    describe('@RequireGymRole Method Decorator', () => {
        let TestClass: any;
        let instance: any;

        beforeEach(() => {
            @RequiresPermissions(mockPermissionService)
            class TestClassImpl {
                @RequireGymRole(GymRole.ADMIN)
                async gymAdminMethod(context: { userId: string; gymId: string }) {
                    return 'gym admin action';
                }

                @RequireGymRole(GymRole.STAFF, { errorMessage: 'Staff access required' })
                async gymStaffMethod(context: { userId: string; gymId: string }) {
                    return 'gym staff action';
                }
            }

            TestClass = TestClassImpl;
            instance = new TestClass();
        });

        it('should allow access with sufficient gym role', async () => {
            vi.mocked(mockPermissionService.validateGymRole).mockResolvedValue(true);

            const result = await instance.gymAdminMethod({ userId: 'user1', gymId: 'gym1' });
            expect(result).toBe('gym admin action');
            expect(mockPermissionService.validateGymRole).toHaveBeenCalledWith('user1', 'gym1', GymRole.ADMIN);
        });

        it('should deny access with insufficient gym role', async () => {
            vi.mocked(mockPermissionService.validateGymRole).mockRejectedValue(
                new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: 'Insufficient gym role'
                })
            );

            await expect(instance.gymAdminMethod({ userId: 'user1', gymId: 'gym1' })).rejects.toThrow(SecurityError);
        });

        it('should throw error when no gym ID provided', async () => {
            await expect(instance.gymAdminMethod({ userId: 'user1', gymId: '' })).rejects.toThrow('Gym ID required for gym role validation');
        });

        it('should use custom error message', async () => {
            vi.mocked(mockPermissionService.validateGymRole).mockRejectedValue(new Error('Generic error'));

            await expect(instance.gymStaffMethod({ userId: 'user1', gymId: 'gym1' })).rejects.toThrow('Staff access required');
        });
    });

    describe('@RequirePermissions Method Decorator', () => {
        let TestClass: any;
        let instance: any;

        beforeEach(() => {
            @RequiresPermissions(mockPermissionService)
            class TestClassImpl {
                @RequirePermissions(['platform.users.manage'])
                async platformPermissionMethod(context: { userId: string }) {
                    return 'platform permission action';
                }

                @RequirePermissions(['gym.members.manage'], true)
                async gymPermissionMethod(context: { userId: string; gymId: string }) {
                    return 'gym permission action';
                }

                @RequirePermissions(['workout.create'], true)
                async resourcePermissionMethod(context: { userId: string; resourceId: string }) {
                    return 'resource permission action';
                }

                @RequirePermissions(['perm1', 'perm2'], false)
                async anyPermissionMethod(context: { userId: string }) {
                    return 'any permission action';
                }
            }

            TestClass = TestClassImpl;
            instance = new TestClass();
        });

        it('should allow access with platform permission', async () => {
            vi.mocked(mockPermissionService.hasPlatformPermission).mockResolvedValue(true);

            const result = await instance.platformPermissionMethod({ userId: 'user1' });
            expect(result).toBe('platform permission action');
            expect(mockPermissionService.hasPlatformPermission).toHaveBeenCalledWith('user1', 'platform.users.manage');
        });

        it('should allow access with gym permission', async () => {
            vi.mocked(mockPermissionService.hasGymPermission).mockResolvedValue(true);

            const result = await instance.gymPermissionMethod({ userId: 'user1', gymId: 'gym1' });
            expect(result).toBe('gym permission action');
            expect(mockPermissionService.hasGymPermission).toHaveBeenCalledWith('user1', 'gym1', 'gym.members.manage');
        });

        it('should allow access with resource permission', async () => {
            vi.mocked(mockPermissionService.hasResourcePermission).mockResolvedValue(true);

            const result = await instance.resourcePermissionMethod({ userId: 'user1', resourceId: 'resource1' });
            expect(result).toBe('resource permission action');
            expect(mockPermissionService.hasResourcePermission).toHaveBeenCalledWith('user1', 'workout', 'resource1', 'create');
        });

        it('should allow access when any permission matches (requireAll=false)', async () => {
            vi.mocked(mockPermissionService.hasPlatformPermission)
                .mockResolvedValueOnce(false) // perm1 fails
                .mockResolvedValueOnce(true); // perm2 succeeds

            const result = await instance.anyPermissionMethod({ userId: 'user1' });
            expect(result).toBe('any permission action');
        });

        it('should deny access when no permissions match', async () => {
            vi.mocked(mockPermissionService.hasPlatformPermission).mockResolvedValue(false);

            await expect(instance.platformPermissionMethod({ userId: 'user1' })).rejects.toThrow(SecurityError);
        });
    });

    describe('@RequireOwnershipOrAdmin Method Decorator', () => {
        let TestClass: any;
        let instance: any;

        beforeEach(() => {
            @RequiresPermissions(mockPermissionService)
            class TestClassImpl {
                @RequireOwnershipOrAdmin()
                async ownershipMethod(context: { userId: string; ownerId: string; gymId?: string }) {
                    return 'ownership action';
                }

                @RequireOwnershipOrAdmin({ errorMessage: 'Access denied' })
                async customOwnershipMethod(context: { userId: string; ownerId: string }) {
                    return 'custom ownership action';
                }
            }

            TestClass = TestClassImpl;
            instance = new TestClass();
        });

        it('should allow access for resource owner', async () => {
            const result = await instance.ownershipMethod({ userId: 'user1', ownerId: 'user1' });
            expect(result).toBe('ownership action');
        });

        it('should allow access for platform admin', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole).mockResolvedValue(true);

            const result = await instance.ownershipMethod({ userId: 'admin1', ownerId: 'user1' });
            expect(result).toBe('ownership action');
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith('admin1', PlatformRole.ADMIN);
        });

        it('should allow access for gym admin', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole).mockRejectedValue(new Error('Not platform admin'));
            vi.mocked(mockPermissionService.validateGymRole).mockResolvedValue(true);

            const result = await instance.ownershipMethod({ userId: 'gymadmin1', ownerId: 'user1', gymId: 'gym1' });
            expect(result).toBe('ownership action');
            expect(mockPermissionService.validateGymRole).toHaveBeenCalledWith('gymadmin1', 'gym1', GymRole.ADMIN);
        });

        it('should deny access for non-owner non-admin', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole).mockRejectedValue(new Error('Not platform admin'));
            vi.mocked(mockPermissionService.validateGymRole).mockRejectedValue(new Error('Not gym admin'));

            await expect(instance.ownershipMethod({ userId: 'user2', ownerId: 'user1', gymId: 'gym1' })).rejects.toThrow(SecurityError);
        });

        it('should use custom error message', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole).mockRejectedValue(new Error('Not admin'));

            await expect(instance.customOwnershipMethod({ userId: 'user2', ownerId: 'user1' })).rejects.toThrow('Access denied');
        });
    });

    describe('@RequireCustomPermission Method Decorator', () => {
        let TestClass: any;
        let instance: any;

        beforeEach(() => {
            const customValidator = vi.fn();

            @RequiresPermissions(mockPermissionService)
            class TestClassImpl {
                @RequireCustomPermission(customValidator)
                async customMethod(context: { userId: string }) {
                    return 'custom action';
                }
            }

            TestClass = TestClassImpl;
            instance = new TestClass();
        });

        it('should allow access when custom validator returns true', async () => {
            const customValidator = vi.fn().mockResolvedValue(true);

            @RequiresPermissions(mockPermissionService)
            class TestClassImpl {
                @RequireCustomPermission(customValidator)
                async customMethod(context: { userId: string }) {
                    return 'custom action';
                }
            }

            const testInstance = new TestClassImpl();
            const result = await testInstance.customMethod({ userId: 'user1' });
            expect(result).toBe('custom action');
            expect(customValidator).toHaveBeenCalledWith({ userId: 'user1' }, mockPermissionService);
        });

        it('should deny access when custom validator returns false', async () => {
            const customValidator = vi.fn().mockResolvedValue(false);

            @RequiresPermissions(mockPermissionService)
            class TestClassImpl {
                @RequireCustomPermission(customValidator)
                async customMethod(context: { userId: string }) {
                    return 'custom action';
                }
            }

            const testInstance = new TestClassImpl();
            await expect(testInstance.customMethod({ userId: 'user1' })).rejects.toThrow('Custom permission validation failed');
        });
    });

    describe('@RequireMultiplePermissions Composite Decorator', () => {
        it('should apply multiple decorators in sequence', () => {
            const decorator1 = vi.fn();
            const decorator2 = vi.fn();

            class TestClass {
                @RequireMultiplePermissions(decorator1, decorator2)
                testMethod() {
                    return 'test';
                }
            }

            // Decorators should be called in reverse order (decorator2 first, then decorator1)
            expect(decorator2).toHaveBeenCalled();
            expect(decorator1).toHaveBeenCalled();
        });
    });

    describe('Utility Functions', () => {
        describe('getPermissionMetadata', () => {
            it('should retrieve permission metadata for a method', () => {
                const mockMetadata = { requiredRole: PlatformRole.ADMIN };
                vi.mocked(Reflect.getMetadata).mockReturnValue(mockMetadata);

                const metadata = getPermissionMetadata({}, 'testMethod');

                expect(metadata).toHaveProperty('platformRole');
                expect(metadata).toHaveProperty('gymRole');
                expect(metadata).toHaveProperty('permissions');
                expect(metadata).toHaveProperty('resourceOwner');
                expect(metadata).toHaveProperty('customValidator');
            });
        });

        describe('validatePermissionDecorators', () => {
            it('should validate decorator configuration', () => {
                class TestClass {
                    testMethod() {
                        return 'test';
                    }
                }

                const issues = validatePermissionDecorators(TestClass);
                expect(Array.isArray(issues)).toBe(true);
            });
        });

        describe('CompileTimeValidation', () => {
            it('should provide type guard for permission service', () => {
                const objWithService = { _permissionService: mockPermissionService };
                const objWithoutService = {};

                expect(CompileTimeValidation.hasPermissionService(objWithService)).toBe(true);
                expect(CompileTimeValidation.hasPermissionService(objWithoutService)).toBe(false);
            });
        });
    });

    describe('Error Handling', () => {
        let TestClass: any;
        let instance: any;

        beforeEach(() => {
            @RequiresPermissions(mockPermissionService)
            class TestClassImpl {
                @RequirePlatformRole(PlatformRole.ADMIN)
                async errorMethod(userId: string) {
                    return 'success';
                }
            }

            TestClass = TestClassImpl;
            instance = new TestClass();
        });

        it('should preserve SecurityError instances', async () => {
            const securityError = new SecurityError({
                code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                message: 'Original security error'
            });

            vi.mocked(mockPermissionService.validatePlatformRole).mockRejectedValue(securityError);

            await expect(instance.errorMethod('user1')).rejects.toThrow(securityError);
        });

        it('should wrap generic errors in SecurityError', async () => {
            vi.mocked(mockPermissionService.validatePlatformRole).mockRejectedValue(new Error('Generic error'));

            await expect(instance.errorMethod('user1')).rejects.toThrow(SecurityError);
        });
    });

    describe('Development Mode Behavior', () => {
        let TestClass: any;
        let instance: any;

        beforeEach(() => {
            @RequiresPermissions(mockPermissionService)
            class TestClassImpl {
                @RequirePlatformRole(PlatformRole.ADMIN, { skipInDev: true })
                async devSkipMethod(userId: string) {
                    return 'dev success';
                }

                @RequirePlatformRole(PlatformRole.ADMIN, { skipInDev: false })
                async noDevSkipMethod(userId: string) {
                    return 'no dev skip';
                }
            }

            TestClass = TestClassImpl;
            instance = new TestClass();
        });

        it('should skip validation in development when skipInDev is true', async () => {
            Object.assign(process.env, { NODE_ENV: 'development' });

            const result = await instance.devSkipMethod('user1');
            expect(result).toBe('dev success');
            expect(mockPermissionService.validatePlatformRole).not.toHaveBeenCalled();
        });

        it('should not skip validation in development when skipInDev is false', async () => {
            Object.assign(process.env, { NODE_ENV: 'development' });
            vi.mocked(mockPermissionService.validatePlatformRole).mockResolvedValue(true);

            const result = await instance.noDevSkipMethod('user1');
            expect(result).toBe('no dev skip');
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalled();
        });

        it('should not skip validation in production regardless of skipInDev', async () => {
            Object.assign(process.env, { NODE_ENV: 'production' });
            vi.mocked(mockPermissionService.validatePlatformRole).mockResolvedValue(true);

            const result = await instance.devSkipMethod('user1');
            expect(result).toBe('dev success');
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalled();
        });
    });
});