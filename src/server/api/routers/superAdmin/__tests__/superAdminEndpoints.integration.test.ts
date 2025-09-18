/**
 * Integration tests for tRPC authentication flow
 * Tests the complete authentication flow from client to server
 * Addresses requirements 1.1, 2.1, 2.2 from the specification
 */

import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Set up test environment
process.env.NODE_ENV = 'test';

// Define types locally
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

// Mock the dependencies
vi.mock('../../../../middleware/authenticationLogger', () => ({
    authenticationLogger: {
        logAuthenticationAttempt: vi.fn().mockResolvedValue(undefined),
        logAuthenticationSuccess: vi.fn().mockResolvedValue(undefined),
        logAuthenticationFailure: vi.fn().mockResolvedValue(undefined),
        logRoleValidation: vi.fn().mockResolvedValue(undefined),
    },
    AuthenticationLogger: {
        extractContext: vi.fn().mockReturnValue({
            clerkId: 'test-clerk-id',
            requestId: 'test-request-id',
            path: '/test/path',
        }),
    },
}));

vi.mock('../../../../services/security', () => ({
    securityAuditor: {
        logAccess: vi.fn().mockResolvedValue(undefined),
        logSecurityViolation: vi.fn().mockResolvedValue(undefined),
    },
}));

// Mock the platform plans service
const mockFindPlatformPlans = vi.fn();
vi.mock('../../../../services/superAdmin/plans', () => ({
    findPlatformPlans: mockFindPlatformPlans,
}));

// Mock Prisma
vi.mock('@/db', () => ({
    prisma: {},
}));

describe('tRPC Authentication Flow Integration Tests', () => {
    let mockContext: Context;

    beforeEach(() => {
        vi.clearAllMocks();

        mockContext = {
            auth: {
                userId: 'clerk_user123',
                sessionId: 'session_456',
            },
            prisma: {},
            requestId: 'req_789',
            user: null,
        };

        // Setup default mock response for platform plans
        mockFindPlatformPlans.mockResolvedValue([
            {
                id: 'plan_1',
                name: 'Basic Plan',
                price: 29.99,
                features: ['Feature 1', 'Feature 2'],
            },
            {
                id: 'plan_2',
                name: 'Premium Plan',
                price: 59.99,
                features: ['Feature 1', 'Feature 2', 'Feature 3'],
            },
        ]);
    });

    describe('End-to-End Authentication Flow Tests', () => {
        it('should complete full authentication flow for super admin user', async () => {
            // Arrange - Mock the complete tRPC context creation and router
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act - Simulate the complete flow from client request to server response
            const result = await getPlatformPlansRouter.getAllPlatformPlans({
                ctx: mockContext,
                type: 'query',
                path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                rawInput: {},
                input: {},
            });

            // Assert - Verify the complete flow worked
            expect(result).toEqual({
                plans: [
                    {
                        id: 'plan_1',
                        name: 'Basic Plan',
                        price: 29.99,
                        features: ['Feature 1', 'Feature 2'],
                    },
                    {
                        id: 'plan_2',
                        name: 'Premium Plan',
                        price: 59.99,
                        features: ['Feature 1', 'Feature 2', 'Feature 3'],
                    },
                ],
            });

            // Verify authentication middleware was called with correct context
            expect(mockFindPlatformPlans).toHaveBeenCalledWith(
                expect.objectContaining({
                    user: expect.objectContaining({
                        id: 'user_123',
                        platformRoles: PlatformRole.SUPERADMIN,
                    }),
                    isSuperAdmin: true,
                    isPlatformAdmin: true,
                })
            );
        });

        it('should handle authentication failure in complete flow', async () => {
            // Arrange - No authenticated user
            mockContext.user = null;

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act & Assert - Verify the complete authentication failure flow
            try {
                await getPlatformPlansRouter.getAllPlatformPlans({
                    ctx: mockContext,
                    type: 'query',
                    path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                    rawInput: {},
                    input: {},
                });
                expect.fail('Should have thrown authentication error');
            } catch (error) {
                // Verify proper error structure for client consumption
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('UNAUTHORIZED');
                expect((error as TRPCError).message).toBe('User profile not found');

                // Verify error can be serialized to JSON (critical for client)
                const serialized = JSON.stringify(error, Object.getOwnPropertyNames(error));
                const parsed = JSON.parse(serialized);
                expect(parsed.name).toBe('TRPCError');
                expect(parsed.code).toBe('UNAUTHORIZED');
            }

            // Verify service was not called due to authentication failure
            expect(mockFindPlatformPlans).not.toHaveBeenCalled();
        });

        it('should handle authorization failure in complete flow', async () => {
            // Arrange - Authenticated but insufficient role
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.USER,
            };

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act & Assert - Verify the complete authorization failure flow
            try {
                await getPlatformPlansRouter.getAllPlatformPlans({
                    ctx: mockContext,
                    type: 'query',
                    path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                    rawInput: {},
                    input: {},
                });
                expect.fail('Should have thrown authorization error');
            } catch (error) {
                // Verify proper error structure for client consumption
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('FORBIDDEN');
                expect((error as TRPCError).message).toBe('Super admin role required for this operation');

                // Verify error can be serialized to JSON (critical for client)
                const serialized = JSON.stringify(error, Object.getOwnPropertyNames(error));
                const parsed = JSON.parse(serialized);
                expect(parsed.name).toBe('TRPCError');
                expect(parsed.code).toBe('FORBIDDEN');
            }

            // Verify service was not called due to authorization failure
            expect(mockFindPlatformPlans).not.toHaveBeenCalled();
        });
    });

    describe('HTTP Response Format Validation', () => {
        it('should return JSON response for successful authentication', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act
            const result = await getPlatformPlansRouter.getAllPlatformPlans({
                ctx: mockContext,
                type: 'query',
                path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                rawInput: {},
                input: {},
            });

            // Assert - Verify response is valid JSON structure
            expect(result).toEqual(expect.objectContaining({
                plans: expect.any(Array),
            }));

            // Verify response can be serialized to JSON
            const serialized = JSON.stringify(result);
            const parsed = JSON.parse(serialized);
            expect(parsed).toEqual(result);

            // Verify no HTML content in response
            expect(typeof result).toBe('object');
            expect(JSON.stringify(result)).not.toMatch(/<html|<!DOCTYPE/i);
        });

        it('should return JSON error response instead of HTML for authentication failures', async () => {
            // Arrange
            mockContext.user = null;

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act & Assert
            try {
                await getPlatformPlansRouter.getAllPlatformPlans({
                    ctx: mockContext,
                    type: 'query',
                    path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                    rawInput: {},
                    input: {},
                });
                expect.fail('Should have thrown an error');
            } catch (error) {
                // Verify error is structured JSON, not HTML
                expect(error).toBeInstanceOf(TRPCError);

                // Verify error properties are accessible (not HTML)
                expect((error as TRPCError).code).toBe('UNAUTHORIZED');
                expect((error as TRPCError).message).toBe('User profile not found');
                expect(typeof (error as TRPCError).message).toBe('string');

                // Verify error can be serialized to JSON (no circular references)
                const serialized = JSON.stringify(error, Object.getOwnPropertyNames(error));
                expect(serialized).not.toMatch(/<html|<!DOCTYPE/i);

                const parsed = JSON.parse(serialized);
                expect(parsed.name).toBe('TRPCError');
                expect(parsed.code).toBe('UNAUTHORIZED');
                expect(parsed.message).toBe('User profile not found');

                // Verify no HTML content in error
                expect(serialized).not.toContain('<html>');
                expect(serialized).not.toContain('<!DOCTYPE');
                expect(serialized).not.toContain('<body>');
            }
        });

        it('should return JSON error response instead of HTML for authorization failures', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.ADMIN,
            };

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act & Assert
            try {
                await getPlatformPlansRouter.getAllPlatformPlans({
                    ctx: mockContext,
                    type: 'query',
                    path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                    rawInput: {},
                    input: {},
                });
                expect.fail('Should have thrown an error');
            } catch (error) {
                // Verify error is structured JSON, not HTML
                expect(error).toBeInstanceOf(TRPCError);

                // Verify error properties are accessible (not HTML)
                expect((error as TRPCError).code).toBe('FORBIDDEN');
                expect((error as TRPCError).message).toBe('Super admin role required for this operation');
                expect(typeof (error as TRPCError).message).toBe('string');

                // Verify error can be serialized to JSON (no circular references)
                const serialized = JSON.stringify(error, Object.getOwnPropertyNames(error));
                expect(serialized).not.toMatch(/<html|<!DOCTYPE/i);

                const parsed = JSON.parse(serialized);
                expect(parsed.name).toBe('TRPCError');
                expect(parsed.code).toBe('FORBIDDEN');
                expect(parsed.message).toBe('Super admin role required for this operation');

                // Verify no HTML content in error
                expect(serialized).not.toContain('<html>');
                expect(serialized).not.toContain('<!DOCTYPE');
                expect(serialized).not.toContain('<body>');
            }
        });
    });

    describe('Authentication State Variations', () => {
        it('should handle expired session gracefully', async () => {
            // Arrange - Simulate expired session
            mockContext.auth.sessionId = null;
            mockContext.user = null;

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act & Assert
            try {
                await getPlatformPlansRouter.getAllPlatformPlans({
                    ctx: mockContext,
                    type: 'query',
                    path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                    rawInput: {},
                    input: {},
                });
                expect.fail('Should have thrown authentication error');
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('UNAUTHORIZED');

                // Verify JSON serialization works
                const serialized = JSON.stringify(error, Object.getOwnPropertyNames(error));
                const parsed = JSON.parse(serialized);
                expect(parsed.code).toBe('UNAUTHORIZED');
            }
        });

        it('should handle invalid user ID gracefully', async () => {
            // Arrange - Invalid user context
            mockContext.auth.userId = 'invalid_user_id';
            mockContext.user = null;

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act & Assert
            try {
                await getPlatformPlansRouter.getAllPlatformPlans({
                    ctx: mockContext,
                    type: 'query',
                    path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                    rawInput: {},
                    input: {},
                });
                expect.fail('Should have thrown authentication error');
            } catch (error) {
                expect(error).toBeInstanceOf(TRPCError);
                expect((error as TRPCError).code).toBe('UNAUTHORIZED');

                // Verify JSON serialization works
                const serialized = JSON.stringify(error, Object.getOwnPropertyNames(error));
                const parsed = JSON.parse(serialized);
                expect(parsed.code).toBe('UNAUTHORIZED');
            }
        });

        it('should handle different platform roles correctly', async () => {
            const testCases = [
                { role: PlatformRole.USER, shouldFail: true },
                { role: PlatformRole.ADMIN, shouldFail: true },
                { role: PlatformRole.SUPERADMIN, shouldFail: false },
            ];

            for (const testCase of testCases) {
                // Arrange
                mockContext.user = {
                    id: 'user_123',
                    clerkId: 'clerk_user123',
                    platformRoles: testCase.role,
                };

                // Import the actual router after mocks are set up
                const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

                if (testCase.shouldFail) {
                    // Act & Assert - Should fail
                    try {
                        await getPlatformPlansRouter.getAllPlatformPlans({
                            ctx: mockContext,
                            type: 'query',
                            path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                            rawInput: {},
                            input: {},
                        });
                        expect.fail(`Should have thrown error for role: ${testCase.role}`);
                    } catch (error) {
                        expect(error).toBeInstanceOf(TRPCError);
                        expect((error as TRPCError).code).toBe('FORBIDDEN');

                        // Verify JSON serialization works
                        const serialized = JSON.stringify(error, Object.getOwnPropertyNames(error));
                        const parsed = JSON.parse(serialized);
                        expect(parsed.code).toBe('FORBIDDEN');
                    }
                } else {
                    // Act & Assert - Should succeed
                    const result = await getPlatformPlansRouter.getAllPlatformPlans({
                        ctx: mockContext,
                        type: 'query',
                        path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                        rawInput: {},
                        input: {},
                    });

                    expect(result).toEqual({
                        plans: expect.any(Array),
                    });
                }
            }
        });
    });

    describe('Performance and Reliability', () => {
        it('should handle concurrent requests properly', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act - Make multiple concurrent requests
            const requests = Array.from({ length: 5 }, (_, i) =>
                getPlatformPlansRouter.getAllPlatformPlans({
                    ctx: { ...mockContext, requestId: `req_${i}` },
                    type: 'query',
                    path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                    rawInput: {},
                    input: {},
                })
            );

            const results = await Promise.all(requests);

            // Assert
            expect(results).toHaveLength(5);
            results.forEach(result => {
                expect(result).toEqual({
                    plans: expect.any(Array),
                });

                // Verify each result is valid JSON
                const serialized = JSON.stringify(result);
                const parsed = JSON.parse(serialized);
                expect(parsed).toEqual(result);
            });

            expect(mockFindPlatformPlans).toHaveBeenCalledTimes(5);
        });

        it('should handle timeout scenarios gracefully', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            // Simulate a timeout
            mockFindPlatformPlans.mockImplementation(() =>
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Request timeout')), 100)
                )
            );

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act & Assert
            await expect(getPlatformPlansRouter.getAllPlatformPlans({
                ctx: mockContext,
                type: 'query',
                path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                rawInput: {},
                input: {},
            })).rejects.toThrow('Request timeout');
        });

        it('should maintain authentication context across multiple calls', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act - Make multiple sequential calls
            const result1 = await getPlatformPlansRouter.getAllPlatformPlans({
                ctx: mockContext,
                type: 'query',
                path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                rawInput: {},
                input: {},
            });

            const result2 = await getPlatformPlansRouter.getAllPlatformPlans({
                ctx: mockContext,
                type: 'query',
                path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                rawInput: {},
                input: {},
            });

            // Assert - Both calls should succeed with same context
            expect(result1).toEqual({
                plans: expect.any(Array),
            });
            expect(result2).toEqual({
                plans: expect.any(Array),
            });

            // Verify service was called twice with correct context
            expect(mockFindPlatformPlans).toHaveBeenCalledTimes(2);
            expect(mockFindPlatformPlans).toHaveBeenCalledWith(
                expect.objectContaining({
                    user: expect.objectContaining({
                        id: 'user_123',
                        platformRoles: PlatformRole.SUPERADMIN,
                    }),
                    isSuperAdmin: true,
                    isPlatformAdmin: true,
                })
            );
        });
    });

    describe('getAllPlatformPlans Endpoint Specific Tests', () => {
        it('should return platform plans for authenticated super admin', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act
            const result = await getPlatformPlansRouter.getAllPlatformPlans({
                ctx: mockContext,
                type: 'query',
                path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                rawInput: {},
                input: {},
            });

            // Assert
            expect(result).toEqual({
                plans: [
                    {
                        id: 'plan_1',
                        name: 'Basic Plan',
                        price: 29.99,
                        features: ['Feature 1', 'Feature 2'],
                    },
                    {
                        id: 'plan_2',
                        name: 'Premium Plan',
                        price: 59.99,
                        features: ['Feature 1', 'Feature 2', 'Feature 3'],
                    },
                ],
            });

            expect(mockFindPlatformPlans).toHaveBeenCalledWith(
                expect.objectContaining({
                    user: expect.objectContaining({
                        id: 'user_123',
                        platformRoles: PlatformRole.SUPERADMIN,
                    }),
                    isSuperAdmin: true,
                    isPlatformAdmin: true,
                })
            );
        });

        it('should reject access for non-authenticated user', async () => {
            // Arrange
            mockContext.user = null;

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act & Assert
            await expect(getPlatformPlansRouter.getAllPlatformPlans({
                ctx: mockContext,
                type: 'query',
                path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                rawInput: {},
                input: {},
            })).rejects.toThrow(TRPCError);

            expect(mockFindPlatformPlans).not.toHaveBeenCalled();
        });

        it('should handle service errors gracefully', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            mockFindPlatformPlans.mockRejectedValue(new Error('Database connection failed'));

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act & Assert
            await expect(getPlatformPlansRouter.getAllPlatformPlans({
                ctx: mockContext,
                type: 'query',
                path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                rawInput: {},
                input: {},
            })).rejects.toThrow('Database connection failed');

            expect(mockFindPlatformPlans).toHaveBeenCalled();
        });

        it('should return empty plans array when no plans exist', async () => {
            // Arrange
            mockContext.user = {
                id: 'user_123',
                clerkId: 'clerk_user123',
                platformRoles: PlatformRole.SUPERADMIN,
            };

            mockFindPlatformPlans.mockResolvedValue([]);

            // Import the actual router after mocks are set up
            const { getPlatformPlansRouter } = await import('../plans/getPlatformPlans');

            // Act
            const result = await getPlatformPlansRouter.getAllPlatformPlans({
                ctx: mockContext,
                type: 'query',
                path: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
                rawInput: {},
                input: {},
            });

            // Assert
            expect(result).toEqual({ plans: [] });
            expect(mockFindPlatformPlans).toHaveBeenCalled();
        });
    });
});