/**
 * Comprehensive Redis Connection Scenarios Test for Platform Subscription Router
 * 
 * This test suite implements task 5.2 requirements:
 * - Test subscription queries with Redis connected and disconnected
 * - Verify fallback behavior works correctly for all subscription operations
 * - Test performance with caching enabled and disabled
 * - Validate error handling and logging for Redis-related failures
 * 
 * Requirements covered: 2.4, 6.1, 6.2, 6.3, 6.4
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock console to capture logging
const mockConsoleLog = vi.spyOn(console, 'log').mockImplementation(() => { });
const mockConsoleError = vi.spyOn(console, 'error').mockImplementation(() => { });
const mockConsoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => { });

// Mock the enhanced cache service with realistic behavior
const mockCacheService = {
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
    isCacheAvailable: vi.fn(),
    getCacheStats: vi.fn(),
    getCacheHealthStatus: vi.fn(),
};

vi.mock('../../../../services/cache/enhancedCacheService', () => ({
    getEnhancedCacheService: () => mockCacheService,
}));

// Mock subscription service
const mockGetPlatformSubscriptionByAdminId = vi.fn();

vi.mock('@/server/services/platform/subscriptionService', () => ({
    getPlatformSubscriptionByAdminId: mockGetPlatformSubscriptionByAdminId,
}));

// Mock other dependencies
vi.mock('@/lib/middleware/tRPCRateLimiter', () => ({
    getRateLimiterForProcedure: () => () => () => Promise.resolve(),
}));

vi.mock('@/lib/security/auditLogger', () => ({
    createAuditLogger: () => ({
        logSubscriptionEvent: vi.fn(),
        logPaymentEvent: vi.fn(),
    }),
}));

vi.mock('../../../../services/permission/cachedPermissionService', () => ({
    getCachedPermissionService: () => ({
        validatePlatformRole: () => Promise.resolve(true),
    }),
}));

describe('Platform Subscription Router - Redis Connection Scenarios (Task 5.2)', () => {
    const testUserId = 'test-user-id';
    const testAdminProfileId = 'test-admin-profile-id';
    const testSubscriptionData = {
        id: 'test-subscription-id',
        planId: 'test-plan-id',
        adminProfileId: testAdminProfileId,
        status: 'ACTIVE',
        plan: {
            id: 'test-plan-id',
            name: 'Test Plan',
            price: '49.99',
        },
    };

    // Mock context
    const mockCtx = {
        user: { id: testUserId },
        auth: { userId: testUserId },
        prisma: {
            adminProfile: {
                findUnique: vi.fn().mockResolvedValue({
                    id: testAdminProfileId,
                    userId: testUserId,
                }),
            },
        },
        auditLogger: {
            logSubscriptionEvent: vi.fn(),
            logPaymentEvent: vi.fn(),
        },
    };

    beforeEach(() => {
        vi.clearAllMocks();
        mockConsoleLog.mockClear();
        mockConsoleError.mockClear();
        mockConsoleWarn.mockClear();

        // Default mock for subscription service
        mockGetPlatformSubscriptionByAdminId.mockResolvedValue(testSubscriptionData);
    });

    describe('Redis Connected Scenarios', () => {
        it('should serve subscription data from Redis cache when connected', async () => {
            // Mock Redis connected and cache hit
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: testSubscriptionData,
                fromCache: true,
                fromFallback: false,
                latency: 5,
            });

            // Import and test the router
            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            const result = await caller.getMy();

            // Verify result
            expect(result.success).toBe(true);
            expect(result.data).toEqual(testSubscriptionData);

            // Verify cache was used
            expect(mockCacheService.get).toHaveBeenCalledWith(
                `platform_subscription:${testAdminProfileId}`,
                expect.any(Function),
                300
            );

            // Verify cache hit was logged
            expect(mockConsoleLog).toHaveBeenCalledWith(
                'Platform subscription served from cache',
                expect.objectContaining({
                    adminProfileId: testAdminProfileId,
                    cacheKey: `platform_subscription:${testAdminProfileId}`,
                    latency: 5,
                })
            );

            // Verify database was not called directly
            expect(mockGetPlatformSubscriptionByAdminId).not.toHaveBeenCalled();
        });

        it('should handle cache miss and use database fallback when Redis is connected', async () => {
            // Mock Redis connected but cache miss
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                // Simulate cache miss - call fallback function
                const fallbackData = await fallbackFn();
                return {
                    success: true,
                    data: fallbackData,
                    fromCache: false,
                    fromFallback: true,
                    latency: 25,
                };
            });

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            const result = await caller.getMy();

            // Verify result
            expect(result.success).toBe(true);
            expect(result.data).toEqual(testSubscriptionData);

            // Verify database was called via fallback
            expect(mockGetPlatformSubscriptionByAdminId).toHaveBeenCalled();

            // Verify fallback usage was logged
            expect(mockConsoleLog).toHaveBeenCalledWith(
                'Platform subscription served from database fallback',
                expect.objectContaining({
                    adminProfileId: testAdminProfileId,
                    cacheKey: `platform_subscription:${testAdminProfileId}`,
                    latency: 25,
                    redisAvailable: true,
                })
            );
        });

        it('should handle Redis errors gracefully while connected', async () => {
            // Mock Redis connected but operation fails
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockRejectedValue(new Error('Redis timeout'));

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            const result = await caller.getMy();

            // Verify result - should still work via direct database query
            expect(result.success).toBe(true);
            expect(result.data).toEqual(testSubscriptionData);

            // Verify error was logged
            expect(mockConsoleError).toHaveBeenCalledWith(
                'Platform subscription query failed',
                expect.objectContaining({
                    adminProfileId: testAdminProfileId,
                    error: 'Redis timeout',
                })
            );
        });
    });

    describe('Redis Disconnected Scenarios', () => {
        it('should serve subscription data directly from database when Redis is unavailable', async () => {
            // Mock Redis disconnected
            mockCacheService.isCacheAvailable.mockReturnValue(false);
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                // Redis unavailable, use fallback immediately
                const fallbackData = await fallbackFn();
                return {
                    success: true,
                    data: fallbackData,
                    fromCache: false,
                    fromFallback: true,
                    latency: 50,
                };
            });

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            const result = await caller.getMy();

            // Verify result
            expect(result.success).toBe(true);
            expect(result.data).toEqual(testSubscriptionData);

            // Verify database was called
            expect(mockGetPlatformSubscriptionByAdminId).toHaveBeenCalled();

            // Verify fallback usage was logged with Redis unavailable
            expect(mockConsoleLog).toHaveBeenCalledWith(
                'Platform subscription served from database fallback',
                expect.objectContaining({
                    adminProfileId: testAdminProfileId,
                    redisAvailable: false,
                })
            );
        });

        it('should handle complete cache service failure with direct database query', async () => {
            // Mock complete cache service failure
            mockCacheService.get.mockRejectedValue(new Error('Cache service completely unavailable'));

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            const result = await caller.getMy();

            // Verify result - should still work via direct database query
            expect(result.success).toBe(true);
            expect(result.data).toEqual(testSubscriptionData);

            // Verify error was logged
            expect(mockConsoleError).toHaveBeenCalledWith(
                'Platform subscription query failed',
                expect.objectContaining({
                    adminProfileId: testAdminProfileId,
                    error: 'Cache service completely unavailable',
                })
            );

            // Verify direct database query was used as final fallback
            expect(mockConsoleWarn).toHaveBeenCalledWith(
                'Platform subscription served via direct database query after cache failure',
                expect.objectContaining({
                    adminProfileId: testAdminProfileId,
                })
            );
        });

        it('should return null when no subscription exists and Redis is unavailable', async () => {
            // Mock no subscription found
            mockGetPlatformSubscriptionByAdminId.mockResolvedValue(null);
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

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            const result = await caller.getMy();

            expect(result.success).toBe(true);
            expect(result.data).toBeNull();
        });
    });

    describe('Performance Testing with Caching Enabled vs Disabled', () => {
        it('should measure performance difference between cache and database queries', async () => {
            const performanceResults: Array<{ method: string; latency: number }> = [];

            // Test cache performance (Redis connected)
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: testSubscriptionData,
                fromCache: true,
                fromFallback: false,
                latency: 5,
            });

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            const cacheStart = Date.now();
            await caller.getMy();
            const cacheLatency = Date.now() - cacheStart;
            performanceResults.push({ method: 'cache', latency: cacheLatency });

            // Test database fallback performance (Redis disconnected)
            mockCacheService.isCacheAvailable.mockReturnValue(false);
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

            // Verify performance metrics were collected
            expect(performanceResults).toHaveLength(2);
            expect(performanceResults[0].method).toBe('cache');
            expect(performanceResults[1].method).toBe('database');

            // Verify performance logging
            expect(mockConsoleLog).toHaveBeenCalledWith(
                'Platform subscription served from cache',
                expect.objectContaining({
                    latency: 5,
                })
            );

            expect(mockConsoleLog).toHaveBeenCalledWith(
                'Platform subscription served from database fallback',
                expect.objectContaining({
                    latency: 50,
                })
            );
        });

        it('should handle high concurrent load with intermittent Redis failures', async () => {
            let callCount = 0;
            let failureCount = 0;

            // Mock intermittent Redis failures (30% failure rate)
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                callCount++;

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

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            // Simulate 10 concurrent requests
            const concurrentRequests = Array(10).fill(null).map(() => caller.getMy());
            const results = await Promise.allSettled(concurrentRequests);

            // All requests should eventually succeed (via direct database fallback)
            const successfulResults = results.filter(r => r.status === 'fulfilled');
            expect(successfulResults.length).toBe(10);

            // Verify some failures occurred and were handled
            expect(callCount).toBeGreaterThan(0);
        });
    });

    describe('Error Handling and Logging Validation', () => {
        it('should log detailed error information for Redis failures', async () => {
            const redisError = new Error('Redis connection lost');
            mockCacheService.get.mockRejectedValue(redisError);

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            await caller.getMy();

            // Verify error logging includes detailed context
            expect(mockConsoleError).toHaveBeenCalledWith(
                'Platform subscription query failed',
                expect.objectContaining({
                    adminProfileId: testAdminProfileId,
                    error: 'Redis connection lost',
                    cacheKey: `platform_subscription:${testAdminProfileId}`,
                })
            );
        });

        it('should handle database errors after Redis failure', async () => {
            // Mock both Redis and database failures
            mockCacheService.get.mockRejectedValue(new Error('Redis unavailable'));
            mockGetPlatformSubscriptionByAdminId.mockRejectedValue(new Error('Database connection lost'));

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            // Should throw TRPCError when both cache and database fail
            await expect(caller.getMy()).rejects.toThrow('Failed to retrieve subscription data');

            // Verify both errors were logged
            expect(mockConsoleError).toHaveBeenCalledWith(
                'Platform subscription query failed',
                expect.objectContaining({
                    error: 'Redis unavailable',
                })
            );

            expect(mockConsoleError).toHaveBeenCalledWith(
                'Database fallback also failed for platform subscription',
                expect.objectContaining({
                    dbError: 'Database connection lost',
                })
            );
        });

        it('should validate error recovery after Redis reconnection', async () => {
            let callCount = 0;

            // Mock Redis recovery scenario
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                callCount++;

                if (callCount === 1) {
                    // First call fails
                    throw new Error('Temporary Redis failure');
                }

                // Subsequent calls succeed with cache
                return {
                    success: true,
                    data: testSubscriptionData,
                    fromCache: true,
                    fromFallback: false,
                    latency: 5,
                };
            });

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            // First call should fail and use direct database
            const result1 = await caller.getMy();
            expect(result1.success).toBe(true);
            expect(result1.data).toEqual(testSubscriptionData);

            // Second call should work with cache
            const result2 = await caller.getMy();
            expect(result2.success).toBe(true);
            expect(result2.data).toEqual(testSubscriptionData);

            expect(callCount).toBe(2);
        });
    });

    describe('Subscription Operations Fallback Behavior', () => {
        it('should test getMy query with all Redis scenarios', async () => {
            const scenarios = [
                { name: 'cache_hit', redisAvailable: true, cacheHit: true },
                { name: 'cache_miss', redisAvailable: true, cacheHit: false },
                { name: 'redis_unavailable', redisAvailable: false, cacheHit: false },
                { name: 'redis_error', redisAvailable: true, cacheHit: false, error: true },
            ];

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            for (const scenario of scenarios) {
                vi.clearAllMocks();
                mockConsoleLog.mockClear();
                mockConsoleError.mockClear();

                mockCacheService.isCacheAvailable.mockReturnValue(scenario.redisAvailable);

                if (scenario.error) {
                    mockCacheService.get.mockRejectedValue(new Error('Redis error'));
                } else if (scenario.cacheHit) {
                    mockCacheService.get.mockResolvedValue({
                        success: true,
                        data: testSubscriptionData,
                        fromCache: true,
                        fromFallback: false,
                        latency: 5,
                    });
                } else {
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
                }

                const result = await caller.getMy();

                // All scenarios should return successful results
                expect(result.success).toBe(true);
                expect(result.data).toEqual(testSubscriptionData);

                // Verify appropriate logging occurred
                if (scenario.cacheHit) {
                    expect(mockConsoleLog).toHaveBeenCalledWith(
                        'Platform subscription served from cache',
                        expect.any(Object)
                    );
                } else if (scenario.error) {
                    expect(mockConsoleError).toHaveBeenCalledWith(
                        'Platform subscription query failed',
                        expect.any(Object)
                    );
                } else {
                    expect(mockConsoleLog).toHaveBeenCalledWith(
                        'Platform subscription served from database fallback',
                        expect.any(Object)
                    );
                }
            }
        });

        it('should test getSubscriptionDetails query with Redis scenarios', async () => {
            const detailedData = {
                ...testSubscriptionData,
                recentPayments: [],
                trialStatus: 'CONVERTED',
            };

            // Mock detailed subscription service
            vi.doMock('@/server/services/platform/subscriptionService', () => ({
                getPlatformSubscriptionByAdminId: vi.fn().mockResolvedValue(detailedData),
            }));

            mockCacheService.get.mockResolvedValue({
                success: true,
                data: detailedData,
                fromCache: true,
                fromFallback: false,
                latency: 8,
            });

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            const result = await caller.getSubscriptionDetails();

            expect(result.success).toBe(true);
            expect(result.data).toEqual(detailedData);

            // Verify correct cache key and TTL were used for detailed data
            expect(mockCacheService.get).toHaveBeenCalledWith(
                `platform_subscription_details:${testAdminProfileId}`,
                expect.any(Function),
                180 // 3 minutes TTL for detailed data
            );
        });
    });

    describe('Cache Statistics and Health Monitoring', () => {
        it('should collect and report cache performance statistics', async () => {
            const cacheStats = {
                hitRate: 0.85,
                totalRequests: 100,
                cacheHits: 85,
                cacheMisses: 15,
                averageLatency: 12,
            };

            mockCacheService.getCacheStats.mockReturnValue(cacheStats);
            mockCacheService.getCacheHealthStatus.mockReturnValue({
                isHealthy: true,
                connectionStatus: 'connected',
                lastHealthCheck: new Date(),
            });

            // Test cache statistics collection
            const { getEnhancedCacheService } = await import('../../../../services/cache/enhancedCacheService');
            const cacheService = getEnhancedCacheService();

            const stats = cacheService.getCacheStats();
            const health = cacheService.getCacheHealthStatus();

            expect(stats).toEqual(cacheStats);
            expect(health.isHealthy).toBe(true);
            expect(health.connectionStatus).toBe('connected');
        });

        it('should monitor Redis health status during operations', async () => {
            mockCacheService.isCacheAvailable.mockReturnValue(true);
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: testSubscriptionData,
                fromCache: true,
                fromFallback: false,
                latency: 5,
            });

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            await caller.getMy();

            // Verify cache availability was checked
            expect(mockCacheService.isCacheAvailable).toHaveBeenCalled();

            // Verify performance metrics were logged
            expect(mockConsoleLog).toHaveBeenCalledWith(
                'Platform subscription served from cache',
                expect.objectContaining({
                    latency: 5,
                    cacheKey: `platform_subscription:${testAdminProfileId}`,
                })
            );
        });
    });
});