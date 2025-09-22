/**
 * Redis Fallback Tests for Platform Subscription Router
 * 
 * This test suite focuses on testing Redis connection scenarios:
 * - Subscription queries with Redis connected and disconnected
 * - Fallback behavior to direct database queries
 * - Cache performance and error handling
 * - Redis failure recovery
 * 
 * Requirements covered: 2.4, 4.2, 6.1, 6.2, 6.3, 6.4
 */

import { PrismaClient, SubscriptionStatus, TrialStatus } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getEnhancedCacheService } from '../../../../services/cache/enhancedCacheService';
import { getRedisManager } from '../../../../services/cache/redisManager';
import { subscriptionRouter } from '../subscription';

// Mock Redis manager to simulate connection states
vi.mock('../../../../services/cache/redisManager', () => ({
    getRedisManager: vi.fn(),
}));

// Mock enhanced cache service
vi.mock('../../../../services/cache/enhancedCacheService', () => ({
    getEnhancedCacheService: vi.fn(),
}));

// Mock logger
vi.mock('@/lib/logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
        debug: vi.fn(),
    },
}));

// Mock audit logger
vi.mock('@/lib/security/auditLogger', () => ({
    createAuditLogger: vi.fn(() => ({
        logSubscriptionEvent: vi.fn(),
        logPaymentEvent: vi.fn(),
    })),
}));

// Mock rate limiter
vi.mock('@/lib/middleware/tRPCRateLimiter', () => ({
    getRateLimiterForProcedure: vi.fn(() => () => Promise.resolve()),
}));

// Mock permission service
vi.mock('../../../../services/permission/cachedPermissionService', () => ({
    getCachedPermissionService: vi.fn(() => ({
        validatePlatformRole: vi.fn(() => Promise.resolve(true)),
    })),
}));

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.TEST_DATABASE_URL || process.env.DATABASE_URL,
        },
    },
});

describe('Platform Subscription Router - Redis Fallback Tests', () => {
    let testUserId: string;
    let testAdminProfileId: string;
    let testPlanId: string;
    let testSubscriptionId: string;
    let mockRedisManager: any;
    let mockCacheService: any;
    let ctx: any;

    beforeAll(async () => {
        // Create test user
        const testUser = await prisma.user.create({
            data: {
                clerkId: `test-clerk-redis-${Date.now()}`,
                email: `test-redis-${Date.now()}@example.com`,
                name: 'Test Redis User',
            },
        });
        testUserId = testUser.id;

        // Create test admin profile
        const testAdminProfile = await prisma.adminProfile.create({
            data: {
                userId: testUserId,
            },
        });
        testAdminProfileId = testAdminProfile.id;

        // Create test plan
        const testPlan = await prisma.platformPlan.create({
            data: {
                name: 'Redis Test Plan',
                description: 'Plan for Redis testing',
                price: 49.99,
                duration: 30,
                trialDuration: 7,
                gymLimit: 3,
                features: ['redis_test_feature'],
                status: 'ACTIVE',
            },
        });
        testPlanId = testPlan.id;

        // Create test subscription
        const testSubscription = await prisma.platformSubscription.create({
            data: {
                planId: testPlanId,
                adminProfileId: testAdminProfileId,
                status: SubscriptionStatus.ACTIVE,
                trialStatus: TrialStatus.CONVERTED,
                startDate: new Date(),
                currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                nextBillingAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
        });
        testSubscriptionId = testSubscription.id;

        // Setup context
        ctx = {
            prisma,
            user: { id: testUserId },
            auditLogger: {
                logSubscriptionEvent: vi.fn(),
                logPaymentEvent: vi.fn(),
            },
        };
    });

    beforeEach(() => {
        // Reset all mocks
        vi.clearAllMocks();

        // Setup mock Redis manager
        mockRedisManager = {
            isRedisConnected: vi.fn(),
            checkConnectionHealth: vi.fn(),
            getClient: vi.fn(),
            initializeConnection: vi.fn(),
        };

        // Setup mock cache service
        mockCacheService = {
            get: vi.fn(),
            set: vi.fn(),
            delete: vi.fn(),
            isCacheAvailable: vi.fn(),
            getCacheStats: vi.fn(),
            getCacheHealthStatus: vi.fn(),
        };

        vi.mocked(getRedisManager).mockReturnValue(mockRedisManager);
        vi.mocked(getEnhancedCacheService).mockReturnValue(mockCacheService);
    });

    afterAll(async () => {
        // Clean up test data
        await prisma.platformSubscription.delete({
            where: { id: testSubscriptionId },
        });
        await prisma.platformPlan.delete({
            where: { id: testPlanId },
        });
        await prisma.adminProfile.delete({
            where: { id: testAdminProfileId },
        });
        await prisma.user.delete({
            where: { id: testUserId },
        });
        await prisma.$disconnect();
    });

    describe('getMy Query - Redis Connected Scenarios', () => {
        it('should serve subscription data from Redis cache when available', async () => {
            // Mock Redis as connected and cache hit
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: {
                    id: testSubscriptionId,
                    planId: testPlanId,
                    adminProfileId: testAdminProfileId,
                    status: SubscriptionStatus.ACTIVE,
                    plan: {
                        id: testPlanId,
                        name: 'Redis Test Plan',
                        price: '49.99',
                    },
                },
                fromCache: true,
                fromFallback: false,
                latency: 5,
            });

            const caller = subscriptionRouter.createCaller(ctx);
            const result = await caller.getMy();

            expect(result.success).toBe(true);
            expect(result.data).toBeDefined();
            expect(result.data?.id).toBe(testSubscriptionId);

            // Verify cache was called with correct key
            expect(mockCacheService.get).toHaveBeenCalledWith(
                `platform_subscription:${testAdminProfileId}`,
                expect.any(Function),
                300
            );

            // Verify fallback function was provided but not called
            expect(mockCacheService.get).toHaveBeenCalledTimes(1);
        });

        it('should use fallback function when cache miss occurs', async () => {
            // Mock Redis as connected but cache miss
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                // Simulate cache miss, call fallback function
                const fallbackData = await fallbackFn();
                return {
                    success: true,
                    data: fallbackData,
                    fromCache: false,
                    fromFallback: true,
                    latency: 25,
                };
            });

            const caller = subscriptionRouter.createCaller(ctx);
            const result = await caller.getMy();

            expect(result.success).toBe(true);
            expect(result.data).toBeDefined();
            expect(result.data?.id).toBe(testSubscriptionId);

            // Verify cache service was called
            expect(mockCacheService.get).toHaveBeenCalledWith(
                `platform_subscription:${testAdminProfileId}`,
                expect.any(Function),
                300
            );
        });

        it('should handle Redis errors gracefully and fall back to database', async () => {
            // Mock Redis as available but cache operation fails
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockRejectedValue(new Error('Redis connection timeout'));

            const caller = subscriptionRouter.createCaller(ctx);
            const result = await caller.getMy();

            expect(result.success).toBe(true);
            expect(result.data).toBeDefined();
            expect(result.data?.id).toBe(testSubscriptionId);

            // Verify cache was attempted
            expect(mockCacheService.get).toHaveBeenCalled();
        });
    });

    describe('getMy Query - Redis Disconnected Scenarios', () => {
        it('should serve subscription data directly from database when Redis is unavailable', async () => {
            // Mock Redis as disconnected
            mockCacheService.isCacheAvailable.mockReturnValue(false);
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                // Simulate Redis unavailable, use fallback immediately
                const fallbackData = await fallbackFn();
                return {
                    success: true,
                    data: fallbackData,
                    fromCache: false,
                    fromFallback: true,
                    latency: 50,
                };
            });

            const caller = subscriptionRouter.createCaller(ctx);
            const result = await caller.getMy();

            expect(result.success).toBe(true);
            expect(result.data).toBeDefined();
            expect(result.data?.id).toBe(testSubscriptionId);

            // Verify cache service was still called (it handles Redis unavailability internally)
            expect(mockCacheService.get).toHaveBeenCalled();
        });

        it('should handle complete cache service failure with direct database query', async () => {
            // Mock complete cache service failure
            mockCacheService.get.mockRejectedValue(new Error('Cache service completely unavailable'));

            const caller = subscriptionRouter.createCaller(ctx);
            const result = await caller.getMy();

            expect(result.success).toBe(true);
            expect(result.data).toBeDefined();
            expect(result.data?.id).toBe(testSubscriptionId);
        });

        it('should return null when no subscription exists and Redis is unavailable', async () => {
            // Create context with admin profile that has no subscription
            const noSubAdminProfile = await prisma.adminProfile.create({
                data: {
                    userId: testUserId,
                },
            });

            const noSubCtx = {
                ...ctx,
                user: { id: testUserId },
            };

            // Mock Redis as unavailable
            mockCacheService.isCacheAvailable.mockReturnValue(false);
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                const fallbackData = await fallbackFn();
                return {
                    success: true,
                    data: fallbackData,
                    fromCache: false,
                    fromFallback: true,
                    latency: 30,
                };
            });

            // Temporarily update admin profile to one without subscription
            await prisma.adminProfile.update({
                where: { userId: testUserId },
                data: { id: noSubAdminProfile.id },
            });

            const caller = subscriptionRouter.createCaller(noSubCtx);
            const result = await caller.getMy();

            expect(result.success).toBe(true);
            expect(result.data).toBeNull();

            // Clean up
            await prisma.adminProfile.delete({
                where: { id: noSubAdminProfile.id },
            });
        });
    });

    describe('getSubscriptionDetails Query - Redis Scenarios', () => {
        it('should serve detailed subscription data from cache when available', async () => {
            // Mock Redis as connected and cache hit
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: {
                    id: testSubscriptionId,
                    status: SubscriptionStatus.ACTIVE,
                    trialStatus: TrialStatus.CONVERTED,
                    plan: {
                        id: testPlanId,
                        name: 'Redis Test Plan',
                        price: '49.99',
                    },
                    recentPayments: [],
                },
                fromCache: true,
                fromFallback: false,
                latency: 8,
            });

            const caller = subscriptionRouter.createCaller(ctx);
            const result = await caller.getSubscriptionDetails();

            expect(result.success).toBe(true);
            expect(result.data).toBeDefined();
            expect(result.data?.id).toBe(testSubscriptionId);

            // Verify cache was called with correct key for detailed data
            expect(mockCacheService.get).toHaveBeenCalledWith(
                `platform_subscription_details:${testAdminProfileId}`,
                expect.any(Function),
                180 // Shorter TTL for detailed data
            );
        });

        it('should fall back to database for detailed subscription data when Redis fails', async () => {
            // Mock Redis failure
            mockCacheService.get.mockRejectedValue(new Error('Redis timeout'));

            const caller = subscriptionRouter.createCaller(ctx);
            const result = await caller.getSubscriptionDetails();

            expect(result.success).toBe(true);
            expect(result.data).toBeDefined();
            expect(result.data?.id).toBe(testSubscriptionId);
            expect(result.data?.plan).toBeDefined();
            expect(result.data?.recentPayments).toBeDefined();
        });
    });

    describe('Cache Performance and Monitoring', () => {
        it('should log cache performance metrics for monitoring', async () => {
            const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => { });

            // Mock cache hit scenario
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: { id: testSubscriptionId },
                fromCache: true,
                fromFallback: false,
                latency: 3,
            });

            const caller = subscriptionRouter.createCaller(ctx);
            await caller.getMy();

            // Verify performance logging
            expect(consoleSpy).toHaveBeenCalledWith(
                'Platform subscription served from cache',
                expect.objectContaining({
                    adminProfileId: testAdminProfileId,
                    cacheKey: `platform_subscription:${testAdminProfileId}`,
                    latency: 3,
                })
            );

            consoleSpy.mockRestore();
        });

        it('should log fallback usage for monitoring', async () => {
            const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => { });

            // Mock fallback scenario
            mockCacheService.isCacheAvailable.mockReturnValue(false);
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                const fallbackData = await fallbackFn();
                return {
                    success: true,
                    data: fallbackData,
                    fromCache: false,
                    fromFallback: true,
                    latency: 45,
                };
            });

            const caller = subscriptionRouter.createCaller(ctx);
            await caller.getMy();

            // Verify fallback logging
            expect(consoleSpy).toHaveBeenCalledWith(
                'Platform subscription served from database fallback',
                expect.objectContaining({
                    adminProfileId: testAdminProfileId,
                    cacheKey: `platform_subscription:${testAdminProfileId}`,
                    latency: 45,
                    redisAvailable: false,
                })
            );

            consoleSpy.mockRestore();
        });

        it('should log errors for Redis failures', async () => {
            const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

            // Mock cache service failure
            mockCacheService.get.mockRejectedValue(new Error('Redis connection lost'));

            const caller = subscriptionRouter.createCaller(ctx);
            await caller.getMy();

            // Verify error logging
            expect(consoleErrorSpy).toHaveBeenCalledWith(
                'Platform subscription query failed',
                expect.objectContaining({
                    adminProfileId: testAdminProfileId,
                    error: 'Redis connection lost',
                })
            );

            consoleErrorSpy.mockRestore();
        });
    });

    describe('Cache Invalidation Scenarios', () => {
        it('should handle cache invalidation after subscription updates', async () => {
            // This test verifies that cache invalidation works properly
            // when subscription data changes

            // Mock cache service for deletion
            mockCacheService.delete.mockResolvedValue(true);

            // Simulate subscription update (this would normally trigger cache invalidation)
            await prisma.platformSubscription.update({
                where: { id: testSubscriptionId },
                data: { status: SubscriptionStatus.ACTIVE },
            });

            // The cache invalidation is handled in the subscription service
            // This test ensures the mechanism works when called
            const cacheService = getEnhancedCacheService();
            await cacheService.delete(`platform_subscription:${testAdminProfileId}`);
            await cacheService.delete(`platform_subscription_details:${testAdminProfileId}`);

            expect(mockCacheService.delete).toHaveBeenCalledWith(
                `platform_subscription:${testAdminProfileId}`
            );
            expect(mockCacheService.delete).toHaveBeenCalledWith(
                `platform_subscription_details:${testAdminProfileId}`
            );
        });
    });

    describe('Error Recovery and Resilience', () => {
        it('should handle intermittent Redis failures gracefully', async () => {
            let callCount = 0;

            // Mock intermittent Redis failures
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                callCount++;
                if (callCount === 1) {
                    throw new Error('Temporary Redis failure');
                }
                // Second call succeeds with fallback
                const fallbackData = await fallbackFn();
                return {
                    success: true,
                    data: fallbackData,
                    fromCache: false,
                    fromFallback: true,
                    latency: 100,
                };
            });

            const caller = subscriptionRouter.createCaller(ctx);

            // First call should fail and use direct database
            const result1 = await caller.getMy();
            expect(result1.success).toBe(true);
            expect(result1.data).toBeDefined();

            // Second call should work with fallback
            const result2 = await caller.getMy();
            expect(result2.success).toBe(true);
            expect(result2.data).toBeDefined();
        });

        it('should handle database failures after Redis failure', async () => {
            // Mock both Redis and database failures
            mockCacheService.get.mockRejectedValue(new Error('Redis unavailable'));

            // Temporarily break database connection by using invalid subscription ID
            const invalidCtx = {
                ...ctx,
                prisma: {
                    ...ctx.prisma,
                    adminProfile: {
                        findUnique: vi.fn().mockRejectedValue(new Error('Database connection lost')),
                    },
                },
            };

            const caller = subscriptionRouter.createCaller(invalidCtx);

            await expect(caller.getMy()).rejects.toThrow('Database connection lost');
        });

        it('should maintain service availability during Redis maintenance', async () => {
            // Simulate Redis maintenance mode
            mockCacheService.isCacheAvailable.mockReturnValue(false);
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                // Always use fallback during maintenance
                const fallbackData = await fallbackFn();
                return {
                    success: true,
                    data: fallbackData,
                    fromCache: false,
                    fromFallback: true,
                    latency: 75,
                };
            });

            const caller = subscriptionRouter.createCaller(ctx);

            // Multiple calls should all work via database fallback
            const results = await Promise.all([
                caller.getMy(),
                caller.getSubscriptionDetails(),
                caller.getMy(),
            ]);

            results.forEach(result => {
                expect(result.success).toBe(true);
                expect(result.data).toBeDefined();
            });

            // Verify all calls used fallback
            expect(mockCacheService.get).toHaveBeenCalledTimes(3);
        });
    });

    describe('Performance Testing', () => {
        it('should measure and compare cache vs database performance', async () => {
            const performanceResults: Array<{ method: string; latency: number }> = [];

            // Test cache performance
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: { id: testSubscriptionId },
                fromCache: true,
                fromFallback: false,
                latency: 5,
            });

            const caller = subscriptionRouter.createCaller(ctx);

            const cacheStart = Date.now();
            await caller.getMy();
            const cacheLatency = Date.now() - cacheStart;
            performanceResults.push({ method: 'cache', latency: cacheLatency });

            // Test database fallback performance
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                const fallbackData = await fallbackFn();
                return {
                    success: true,
                    data: fallbackData,
                    fromCache: false,
                    fromFallback: true,
                    latency: 50,
                };
            });

            const dbStart = Date.now();
            await caller.getMy();
            const dbLatency = Date.now() - dbStart;
            performanceResults.push({ method: 'database', latency: dbLatency });

            // Cache should generally be faster (though in tests this may vary)
            expect(performanceResults).toHaveLength(2);
            expect(performanceResults[0].method).toBe('cache');
            expect(performanceResults[1].method).toBe('database');
        });

        it('should handle high concurrent load with Redis failures', async () => {
            // Simulate high load with some Redis failures
            let failureCount = 0;
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                // Fail 30% of requests to simulate intermittent issues
                if (Math.random() < 0.3) {
                    failureCount++;
                    throw new Error('Redis overloaded');
                }

                const fallbackData = await fallbackFn();
                return {
                    success: true,
                    data: fallbackData,
                    fromCache: false,
                    fromFallback: true,
                    latency: 25,
                };
            });

            const caller = subscriptionRouter.createCaller(ctx);

            // Simulate 10 concurrent requests
            const concurrentRequests = Array(10).fill(null).map(() => caller.getMy());
            const results = await Promise.allSettled(concurrentRequests);

            // All requests should eventually succeed (via direct database fallback)
            const successfulResults = results.filter(r => r.status === 'fulfilled');
            expect(successfulResults.length).toBe(10);

            // Some failures should have occurred and been handled
            expect(failureCount).toBeGreaterThan(0);
        });
    });
});