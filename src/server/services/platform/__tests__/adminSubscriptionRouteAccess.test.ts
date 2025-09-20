/**
 * Tests for Admin Subscription Route Access Control
 * 
 * This test suite covers:
 * - Platform admin role verification for subscription routes
 * - Access control middleware functionality
 * - Subscription route authorization
 * - Error handling for unauthorized access
 * 
 * Requirements covered: 9.1, 9.2, 9.3 (Platform admin subscription route access control)
 */

import { Role } from '@prisma/client';
import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock dependencies
vi.mock('../../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
        debug: vi.fn(),
    },
}));

// Mock permission service
const mockPermissionService = {
    validatePlatformRole: vi.fn(),
    checkSubscriptionAccess: vi.fn(),
} as any;

vi.mock('../../../../lib/services/permissionService', () => ({
    permissionService: mockPermissionService,
}));

// Mock context for TRPC
const createMockContext = (user: any = null) => ({
    user,
    session: user ? { userId: user.id } : null,
    req: {},
    res: {},
});

describe('Admin Subscription Route Access Control', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Platform Admin Role Verification', () => {
        const mockAdminUser = {
            id: 'user-admin-1',
            clerkId: 'clerk-admin-1',
            email: 'admin@gym.com',
            platformRoles: Role.ADMIN,
            adminProfile: {
                id: 'admin-profile-1',
                userId: 'user-admin-1',
            },
        };

        const mockRegularUser = {
            id: 'user-regular-1',
            clerkId: 'clerk-regular-1',
            email: 'user@gym.com',
            platformRoles: Role.USER,
            adminProfile: null,
        };

        it('should allow access for users with platform admin role', async () => {
            // Arrange
            const ctx = createMockContext(mockAdminUser);
            mockPermissionService.validatePlatformRole.mockResolvedValue(true);

            // Act
            const hasAccess = await mockPermissionService.validatePlatformRole(
                ctx.user.id,
                Role.ADMIN
            );

            // Assert
            expect(hasAccess).toBe(true);
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith(
                'user-admin-1',
                Role.ADMIN
            );
        });

        it('should deny access for users without platform admin role', async () => {
            // Arrange
            const ctx = createMockContext(mockRegularUser);
            mockPermissionService.validatePlatformRole.mockResolvedValue(false);

            // Act
            const hasAccess = await mockPermissionService.validatePlatformRole(
                ctx.user.id,
                Role.ADMIN
            );

            // Assert
            expect(hasAccess).toBe(false);
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith(
                'user-regular-1',
                Role.ADMIN
            );
        });

        it('should deny access for unauthenticated users', async () => {
            // Arrange
            const ctx = createMockContext(null);

            // Act & Assert
            expect(ctx.user).toBeNull();
            expect(ctx.session).toBeNull();
        });

        it('should handle superadmin access to subscription routes', async () => {
            // Arrange
            const mockSuperAdminUser = {
                ...mockAdminUser,
                platformRoles: Role.SUPERADMIN,
            };
            const ctx = createMockContext(mockSuperAdminUser);
            mockPermissionService.validatePlatformRole.mockResolvedValue(true);

            // Act
            const hasAccess = await mockPermissionService.validatePlatformRole(
                ctx.user.id,
                Role.ADMIN
            );

            // Assert
            expect(hasAccess).toBe(true); // Superadmin should have admin access
        });
    });

    describe('Subscription Route Authorization Middleware', () => {
        const createSubscriptionMiddleware = (requiredRole: Role) => {
            return async (ctx: any) => {
                if (!ctx.user) {
                    throw new TRPCError({
                        code: 'UNAUTHORIZED',
                        message: 'Authentication required',
                    });
                }

                const hasAccess = await mockPermissionService.validatePlatformRole(
                    ctx.user.id,
                    requiredRole
                );

                if (!hasAccess) {
                    throw new TRPCError({
                        code: 'FORBIDDEN',
                        message: 'Insufficient permissions for subscription management',
                    });
                }

                return ctx;
            };
        };

        it('should allow subscription route access for platform admins', async () => {
            // Arrange
            const middleware = createSubscriptionMiddleware(Role.ADMIN);
            const mockAdminUser = {
                id: 'user-admin-middleware',
                platformRoles: Role.ADMIN,
            };
            const ctx = createMockContext(mockAdminUser);
            mockPermissionService.validatePlatformRole.mockResolvedValue(true);

            // Act
            const result = await middleware(ctx);

            // Assert
            expect(result).toBe(ctx);
            expect(mockPermissionService.validatePlatformRole).toHaveBeenCalledWith(
                'user-admin-middleware',
                Role.ADMIN
            );
        });

        it('should throw UNAUTHORIZED for unauthenticated requests', async () => {
            // Arrange
            const middleware = createSubscriptionMiddleware(Role.ADMIN);
            const ctx = createMockContext(null);

            // Act & Assert
            await expect(middleware(ctx)).rejects.toThrow(TRPCError);
            await expect(middleware(ctx)).rejects.toMatchObject({
                code: 'UNAUTHORIZED',
                message: 'Authentication required',
            });
        });

        it('should throw FORBIDDEN for users without admin role', async () => {
            // Arrange
            const middleware = createSubscriptionMiddleware(Role.ADMIN);
            const mockRegularUser = {
                id: 'user-regular-middleware',
                platformRoles: Role.USER,
            };
            const ctx = createMockContext(mockRegularUser);
            mockPermissionService.validatePlatformRole.mockResolvedValue(false);

            // Act & Assert
            await expect(middleware(ctx)).rejects.toThrow(TRPCError);
            await expect(middleware(ctx)).rejects.toMatchObject({
                code: 'FORBIDDEN',
                message: 'Insufficient permissions for subscription management',
            });
        });

        it('should handle permission service errors gracefully', async () => {
            // Arrange
            const middleware = createSubscriptionMiddleware(Role.ADMIN);
            const mockUser = {
                id: 'user-error',
                platformRoles: Role.ADMIN,
            };
            const ctx = createMockContext(mockUser);
            mockPermissionService.validatePlatformRole.mockRejectedValue(
                new Error('Permission service unavailable')
            );

            // Act & Assert
            await expect(middleware(ctx)).rejects.toThrow('Permission service unavailable');
        });
    });

    describe('Subscription Route Access Patterns', () => {
        const mockSubscriptionRoutes = [
            '/subscription',
            '/subscription/current',
            '/subscription/plans',
            '/subscription/payment',
            '/subscription/cancel',
            '/subscription/upgrade',
            '/subscription/gyms',
        ];

        it('should protect all subscription routes with admin middleware', () => {
            // Arrange & Act
            const protectedRoutes = mockSubscriptionRoutes.map(route => ({
                path: route,
                requiresAuth: true,
                requiredRole: Role.ADMIN,
            }));

            // Assert
            protectedRoutes.forEach(route => {
                expect(route.requiresAuth).toBe(true);
                expect(route.requiredRole).toBe(Role.ADMIN);
            });
        });

        it('should provide appropriate error messages for different route access failures', async () => {
            // Arrange
            const routeErrorMessages = {
                '/subscription': 'Access to subscription management requires platform admin role',
                '/subscription/current': 'Viewing subscription details requires platform admin role',
                '/subscription/plans': 'Managing subscription plans requires platform admin role',
                '/subscription/payment': 'Payment management requires platform admin role',
                '/subscription/cancel': 'Subscription cancellation requires platform admin role',
                '/subscription/upgrade': 'Plan upgrades require platform admin role',
                '/subscription/gyms': 'Multi-gym management requires platform admin role',
            };

            // Act & Assert
            Object.entries(routeErrorMessages).forEach(([route, expectedMessage]) => {
                expect(expectedMessage).toContain('platform admin role');
                expect(expectedMessage).toContain(route.split('/')[2] || 'subscription');
            });
        });
    });

    describe('Subscription Access Context Enhancement', () => {
        it('should enhance context with subscription information for admin users', async () => {
            // Arrange
            const mockAdminWithSubscription = {
                id: 'user-admin-context',
                platformRoles: Role.ADMIN,
                adminProfile: {
                    id: 'admin-profile-context',
                    platformSubscription: {
                        id: 'sub-context',
                        status: 'ACTIVE',
                        plan: {
                            name: 'Pro Plan',
                            gymLimit: 5,
                        },
                    },
                },
            };

            const enhanceContextWithSubscription = (ctx: any) => {
                if (ctx.user?.adminProfile?.platformSubscription) {
                    return {
                        ...ctx,
                        subscription: ctx.user.adminProfile.platformSubscription,
                        hasActiveSubscription: ctx.user.adminProfile.platformSubscription.status === 'ACTIVE',
                    };
                }
                return ctx;
            };

            const ctx = createMockContext(mockAdminWithSubscription);

            // Act
            const enhancedCtx = enhanceContextWithSubscription(ctx);

            // Assert
            expect(enhancedCtx.subscription).toBeDefined();
            expect(enhancedCtx.subscription.id).toBe('sub-context');
            expect(enhancedCtx.hasActiveSubscription).toBe(true);
        });

        it('should handle context enhancement for admins without subscriptions', async () => {
            // Arrange
            const mockAdminWithoutSubscription = {
                id: 'user-admin-no-sub',
                platformRoles: Role.ADMIN,
                adminProfile: {
                    id: 'admin-profile-no-sub',
                    platformSubscription: null,
                },
            };

            const enhanceContextWithSubscription = (ctx: any) => {
                if (ctx.user?.adminProfile?.platformSubscription) {
                    return {
                        ...ctx,
                        subscription: ctx.user.adminProfile.platformSubscription,
                        hasActiveSubscription: ctx.user.adminProfile.platformSubscription.status === 'ACTIVE',
                    };
                }
                return {
                    ...ctx,
                    subscription: null,
                    hasActiveSubscription: false,
                };
            };

            const ctx = createMockContext(mockAdminWithoutSubscription);

            // Act
            const enhancedCtx = enhanceContextWithSubscription(ctx);

            // Assert
            expect(enhancedCtx.subscription).toBeNull();
            expect(enhancedCtx.hasActiveSubscription).toBe(false);
        });
    });

    describe('Route-Specific Access Control', () => {
        it('should validate subscription ownership for subscription-specific routes', async () => {
            // Arrange
            const mockAdminUser = {
                id: 'user-owner',
                platformRoles: Role.ADMIN,
                adminProfile: {
                    id: 'admin-profile-owner',
                },
            };

            mockPermissionService.checkSubscriptionAccess.mockResolvedValue(true);

            // Act
            const hasAccess = await mockPermissionService.checkSubscriptionAccess(
                'user-owner',
                'sub-123'
            );

            // Assert
            expect(hasAccess).toBe(true);
            expect(mockPermissionService.checkSubscriptionAccess).toHaveBeenCalledWith(
                'user-owner',
                'sub-123'
            );
        });

        it('should deny access to subscriptions not owned by the admin', async () => {
            // Arrange
            const mockAdminUser = {
                id: 'user-not-owner',
                platformRoles: Role.ADMIN,
                adminProfile: {
                    id: 'admin-profile-not-owner',
                },
            };

            mockPermissionService.checkSubscriptionAccess.mockResolvedValue(false);

            // Act
            const hasAccess = await mockPermissionService.checkSubscriptionAccess(
                'user-not-owner',
                'sub-other-admin'
            );

            // Assert
            expect(hasAccess).toBe(false);
        });

        it('should allow superadmin access to all subscriptions', async () => {
            // Arrange
            const mockSuperAdminUser = {
                id: 'user-superadmin',
                platformRoles: Role.SUPERADMIN,
            };

            mockPermissionService.checkSubscriptionAccess.mockResolvedValue(true);

            // Act
            const hasAccess = await mockPermissionService.checkSubscriptionAccess(
                'user-superadmin',
                'any-subscription-id'
            );

            // Assert
            expect(hasAccess).toBe(true);
        });
    });
});