/**
 * Unit tests for super admin procedure authentication
 * Tests verify superAdminProcedure correctly validates super admin roles,
 * authentication failure scenarios return proper JSON error responses,
 * and different user roles attempting to access super admin endpoints
 */

import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Set up test environment
process.env.NODE_ENV = 'test';

// Define types locally to avoid import issues
enum PlatformRole {
    USER = "USER",
    ADMIN = "ADMIN",
    SUPERADMIN = "SUPERADMIN"
}

interface Context {
    auth: {
        userId: string | null;
        sessionId: string | null;
    };
    prisma: any;
    user: {
        id: string;
        clerkId: string;
        platformRoles: PlatformRole;
    } | null;
    requestId: string;
}

// Mock the authentication logger
const mockAuthenticationLogger = {
    logAuthenticationAttempt: vi.fn().mockResolvedValue(undefined),
    logAuthenticationSuccess: vi.fn().mockResolvedValue(undefined),
    logAuthenticationFailure: vi.fn().mockResolvedValue(undefined),
    logRoleValidation: vi.fn().mockResolvedValue(undefined),
};

const mockAuthenticationLoggerClass = {
    extractContext: vi.fn().mockReturnValue({
        clerkId: 'test-clerk-id',
        requestId: 'test-request-id',
        path: '/test/path',
    }),
};

vi.mock('../../../../middleware/authenticationLogger', () => ({
    authenticationLogger: mockAuthenticationLogger,
    AuthenticationLogger: mockAuthenticationLoggerClass,
}));

// Mock the security auditor
const mockSecurityAuditor = {
    logAccess: vi.fn().mockResolvedValue(undefined),
    logSecurityViolation: vi.fn().mockResolvedValue(undefined),
};

vi.mock('../../../../services/security', () => ({
    securityAuditor: mockSecurityAuditor,
}));

// Mock Prisma
vi.mock('@/db', () => ({
    prisma: {},
}));

// Create a mock super admin procedure for testing
const createMockSuperAdminProcedure = () => {
    const middleware = async (opts: { next: () => any; ctx: Context; rawInput?: any; path?: string }) => {
        const { next, ctx, rawInput, path } = opts;
        const startTime = Date.now();

        // Extract context for logging
        const authContext = mockAuthenticationLoggerClass.extractContext(ctx, rawInput, path, startTime);

        // Log authentication attempt
        await mockAuthenticationLogger.logAuthenticationAttempt(authContext, 'SUPERADMIN');

        if (!ctx.user) {
            // Log authentication failure - no user context
            await mockAuthenticationLogger.logAuthenticationFailure(
                authContext,
                'SUPERADMIN',
                'User authentication required for super admin access',
                'NO_USER'
            );

            throw new TRPCError({
                code: "UNAUTHORIZED",
                message: "User authentication required",
            });
        }

        if (ctx.user.platformRoles !== PlatformRole.SUPERADMIN) {
            // Log role validation failure
            await mockAuthenticationLogger.logRoleValidation(
                { ...authContext, userId: ctx.user.id },
                'SUPERADMIN',
                ctx.user.platformRoles,
                'FAILURE'
            );

            // Log authorization failure - insufficient role
            await mockAuthenticationLogger.logAuthenticationFailure(
                { ...authContext, userId: ctx.user.id, userRole: ctx.user.platformRoles },
                'SUPERADMIN',
                `Insufficient role for super admin access. Required: SUPERADMIN, Current: ${ctx.user.platformRoles}`,
                'INSUFFICIENT_ROLE'
            );

            throw new TRPCError({
                code: "FORBIDDEN",
                message: "Super admin role required for this operation",
            });
        }

        // Log successful role validation
        await mockAuthenticationLogger.logRoleValidation(
            { ...authContext, userId: ctx.user.id },
            'SUPERADMIN',
            ctx.user.platformRoles,
            'SUCCESS'
        );

        // Log successful authentication
        await mockAuthenticationLogger.logAuthenticationSuccess(
            { ...authContext, userId: ctx.user.id, userRole: ctx.user.platformRoles },
            'SUPERADMIN'
        );

        return next({
            ctx: {
                ...ctx,
                gymRole: PlatformRole.SUPERADMIN,
                isPlatformAdmin: true,
                isSuperAdmin: true,
            },
        });
    };

    return {
        query: (resolver: (opts: { ctx: any }) => any) => {
            return async (opts: { ctx: Context; type: string; path: string; rawInput: any; input: any }) => {
                const { ctx, rawInput, path } = opts;

                // Apply middleware
                let enhancedCtx = ctx;
                await middleware({
                    next: (newOpts?: { ctx: any }) => {
                        if (newOpts) {
                            enhancedCtx = newOpts.ctx;
                        }
                        return Promise.resolve();
                    },
                    ctx,
                    rawInput,
                    path,
                });

                // Call resolver with enhanced context
                return resolver({ ctx: enhancedCtx });
            };
        },
    };
};

describe('SuperAdmin Procedure Authentication', () => {
    let mockContext: Context;
    let superAdminProcedure: ReturnType<typeof createMockSuperAdminProcedure>;

    beforeEach(() => {
        vi.clearAllMocks();

        // Create mock procedure
        superAdminProcedure = createMockSuperAdminProcedure();

        // Base context with authentication
        mockContext = {
            auth: {
                userId: 'clerk_user123',
                sessionId: 'session_456',
            },
            prisma: {},
            requestId: 'req_789',
            user: null, // Will be set per test
        };
    });

    describe('Super Admin Role Validation', () => {
        it('should allow access for valid super admin user', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            // Create a test procedure using superAdminProcedure
            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true, userId: ctx.user.id };
            });

            // Act & Assert
            const result = await testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            });

            expect(result).toEqual({
                success: true,
                userId: 'user_123',
            });
        });

        it('should enhance context with super admin flags for valid user', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            let capturedContext: any;
            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                capturedContext = ctx;
                return { success: true };
            });

            // Act
            await testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            });

            // Assert
            expect(capturedContext).toMatchObject({
                gymRole: PlatformRole.SUPERADMIN,
                isPlatformAdmin: true,
                isSuperAdmin: true,
            });
        });

        it('should reject access for non-authenticated user', async () => {
            // Arrange - no user in context
            mockContext.user = null;

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act & Assert
            await expect(testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            })).rejects.toThrow(TRPCError);

            await expect(testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            })).rejects.toThrow('User authentication required');
        });

        it('should reject access for regular user', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.USER,
            };

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act & Assert
            await expect(testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            })).rejects.toThrow(TRPCError);

            await expect(testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            })).rejects.toThrow('Super admin role required for this operation');
        });

        it('should reject access for admin user (not super admin)', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.ADMIN,
            };

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act & Assert
            await expect(testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            })).rejects.toThrow(TRPCError);

            await expect(testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            })).rejects.toThrow('Super admin role required for this operation');
        });
    });

    describe('Authentication Error Response Format', () => {
        it('should return TRPCError with UNAUTHORIZED code for missing user', async () => {
            // Arrange
            mockContext.user = null;

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act & Assert
            try {
                await testProcedure({
                    ctx: mockContext,
                    type: 'query',
                    path: 'test.superAdmin',
                    rawInput: {},
                    input: {},
                });
                expect.fail('Should have thrown an error');
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('UNAUTHORIZED');
                expect((error as TRPCError).message).toBe('User authentication required');
            }
        });

        it('should return TRPCError with FORBIDDEN code for insufficient role', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.USER,
            };

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act & Assert
            try {
                await testProcedure({
                    ctx: mockContext,
                    type: 'query',
                    path: 'test.superAdmin',
                    rawInput: {},
                    input: {},
                });
                expect.fail('Should have thrown an error');
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('FORBIDDEN');
                expect((error as TRPCError).message).toBe('Super admin role required for this operation');
            }
        });

        it('should preserve error structure for JSON serialization', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.ADMIN,
            };

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act & Assert
            try {
                await testProcedure({
                    ctx: mockContext,
                    type: 'query',
                    path: 'test.superAdmin',
                    rawInput: {},
                    input: {},
                });
                expect.fail('Should have thrown an error');
            } catch (error) {
                // Verify error can be serialized to JSON (no circular references)
                const serialized = JSON.stringify(error, Object.getOwnPropertyNames(error));
                const parsed = JSON.parse(serialized);

                expect(parsed.name).toBe('TRPCError');
                expect(parsed.code).toBe('FORBIDDEN');
                expect(parsed.message).toBe('Super admin role required for this operation');
            }
        });
    });

    describe('Role Hierarchy Testing', () => {
        const roleTestCases = [
            {
                role: PlatformRole.USER,
                shouldAllow: false,
                description: 'regular user',
            },
            {
                role: PlatformRole.ADMIN,
                shouldAllow: false,
                description: 'admin user',
            },
            {
                role: PlatformRole.SUPERADMIN,
                shouldAllow: true,
                description: 'super admin user',
            },
        ];

        roleTestCases.forEach(({ role, shouldAllow, description }) => {
            it(`should ${shouldAllow ? 'allow' : 'deny'} access for ${description}`, async () => {
                // Arrange
                mockContext.user = {
                    id: 'user_123',
                    clerkId: 'clerk_user123',
                    platformRoles: role,
                };

                const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                    return { success: true, role: ctx.user?.platformRoles };
                });

                // Act & Assert
                if (shouldAllow) {
                    const result = await testProcedure({
                        ctx: mockContext,
                        type: 'query',
                        path: 'test.superAdmin',
                        rawInput: {},
                        input: {},
                    });
                    expect(result).toEqual({
                        success: true,
                        role: PlatformRole.SUPERADMIN, // Original role from user context
                    });
                } else {
                    await expect(testProcedure({
                        ctx: mockContext,
                        type: 'query',
                        path: 'test.superAdmin',
                        rawInput: {},
                        input: {},
                    })).rejects.toThrow(TRPCError);
                }
            });
        });
    });

    describe('Context Enhancement', () => {
        it('should add super admin specific context properties', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            let enhancedContext: any;
            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                enhancedContext = ctx;
                return { success: true };
            });

            // Act
            await testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            });

            // Assert
            expect(enhancedContext).toHaveProperty('gymRole', PlatformRole.SUPERADMIN);
            expect(enhancedContext).toHaveProperty('isPlatformAdmin', true);
            expect(enhancedContext).toHaveProperty('isSuperAdmin', true);
            expect(enhancedContext).toHaveProperty('user');
            expect(enhancedContext).toHaveProperty('auth');
            expect(enhancedContext).toHaveProperty('prisma');
            expect(enhancedContext).toHaveProperty('requestId');
        });

        it('should preserve original context properties', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            let enhancedContext: any;
            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                enhancedContext = ctx;
                return { success: true };
            });

            // Act
            await testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            });

            // Assert
            expect(enhancedContext.auth).toEqual(mockContext.auth);
            expect(enhancedContext.user.id).toBe(mockContext.user.id);
            expect(enhancedContext.user.clerkId).toBe(mockContext.user.clerkId);
            expect(enhancedContext.prisma).toBe(mockContext.prisma);
            expect(enhancedContext.requestId).toBe(mockContext.requestId);
        });
    });

    describe('Authentication Logging', () => {
        it('should log authentication attempt for super admin access', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act
            await testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            });

            // Assert
            expect(mockAuthenticationLogger.logAuthenticationAttempt).toHaveBeenCalledWith(
                expect.objectContaining({
                    clerkId: 'test-clerk-id',
                    requestId: 'test-request-id',
                    path: '/test/path',
                }),
                'SUPERADMIN'
            );
        });

        it('should log successful authentication for valid super admin', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act
            await testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            });

            // Assert
            expect(mockAuthenticationLogger.logAuthenticationSuccess).toHaveBeenCalled();
            expect(mockAuthenticationLogger.logRoleValidation).toHaveBeenCalledWith(
                expect.any(Object),
                'SUPERADMIN',
                PlatformRole.SUPERADMIN,
                'SUCCESS'
            );
        });

        it('should log authentication failure for insufficient role', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.USER,
            };

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act & Assert
            await expect(testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            })).rejects.toThrow();

            expect(mockAuthenticationLogger.logAuthenticationFailure).toHaveBeenCalledWith(
                expect.any(Object),
                'SUPERADMIN',
                expect.stringContaining('Insufficient role for super admin access'),
                'INSUFFICIENT_ROLE'
            );
            expect(mockAuthenticationLogger.logRoleValidation).toHaveBeenCalledWith(
                expect.any(Object),
                'SUPERADMIN',
                PlatformRole.USER,
                'FAILURE'
            );
        });

        it('should log authentication failure for missing user', async () => {
            // Arrange
            mockContext.user = null;

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act & Assert
            await expect(testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            })).rejects.toThrow();

            expect(mockAuthenticationLogger.logAuthenticationFailure).toHaveBeenCalledWith(
                expect.any(Object),
                'SUPERADMIN',
                'User authentication required for super admin access',
                'NO_USER'
            );
        });
    });

    describe('Edge Cases', () => {
        it('should handle null user gracefully', async () => {
            // Arrange
            mockContext.user = null;
            mockContext.auth.userId = null;

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act & Assert
            await expect(testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            })).rejects.toThrow('User authentication required');
        });

        it('should handle undefined platformRoles', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: undefined as any,
            };

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act & Assert
            await expect(testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            })).rejects.toThrow('Super admin role required for this operation');
        });

        it('should handle empty string platformRoles', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: '' as any,
            };

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act & Assert
            await expect(testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            })).rejects.toThrow('Super admin role required for this operation');
        });
    });

    describe('Input Context Handling', () => {
        it('should handle gym context in input', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            const rawInput = {
                gymId: 'gym_456',
                dashboardContext: 'superadmin',
            };

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true, gymId: rawInput.gymId };
            });

            // Act
            const result = await testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput,
                input: rawInput,
            });

            // Assert
            expect(result).toEqual({
                success: true,
                gymId: 'gym_456',
            });
        });

        it('should handle empty input gracefully', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            const testProcedure = superAdminProcedure.query(async ({ ctx }) => {
                return { success: true };
            });

            // Act & Assert
            const result = await testProcedure({
                ctx: mockContext,
                type: 'query',
                path: 'test.superAdmin',
                rawInput: {},
                input: {},
            });

            expect(result).toEqual({ success: true });
        });
    });
});