/**
 * Integration Test for Platform Subscription Router Redis Fallback
 * 
 * This test demonstrates the actual Redis fallback functionality
 * working end-to-end in the subscription router.
 * 
 * Requirements covered: 2.4, 4.2, 6.3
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

describe('Platform Subscription Router - Redis Integration Test', () => {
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
        it('should serve data from cache and log cache hit', async () => {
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

            // Verify database was not called
            expect(mockGetPlatformSubscriptionByAdminId).not.toHaveBeenCalled();
        });

        it('should use database fallback on cache miss and log fallback usage', async () => {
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
            expect(mockGetPlatformSubscriptionByAdminId).toHaveBeenCalledWith(
                mockCtx,
                testAdminProfileId
            );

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
    });

    describe('Redis Disconnected Scenarios', () => {
        it('should use database fallback when Redis is unavailable', async () => {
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
            expect(mockGetPlatformSubscriptionByAdminId).toHaveBeenCalledWith(
                mockCtx,
                testAdminProfileId
            );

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
    });

    describe('Error Handling', () => {
        it('should handle database errors gracefully', async () => {
            // Mock cache failure and database failure
            mockCacheService.get.mockRejectedValue(new Error('Redis timeout'));
            mockGetPlatformSubscriptionByAdminId.mockRejectedValue(new Error('Database connection lost'));

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            // Should throw TRPCError when both cache and database fail
            await expect(caller.getMy()).rejects.toThrow('Failed to retrieve subscription data');

            // Verify both errors were logged
            expect(mockConsoleError).toHaveBeenCalledWith(
                'Platform subscription query failed',
                expect.objectContaining({
                    error: 'Redis timeout',
                })
            );

            expect(mockConsoleError).toHaveBeenCalledWith(
                'Database fallback also failed for platform subscription',
                expect.objectContaining({
                    dbError: 'Database connection lost',
                })
            );
        });

        it('should return null when no subscription exists', async () => {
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

    describe('getSubscriptionDetails Integration', () => {
        it('should use shorter TTL for detailed subscription data', async () => {
            const detailedData = {
                ...testSubscriptionData,
                recentPayments: [],
                trialStatus: 'CONVERTED',
            };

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

            // Verify correct cache key and TTL were used
            expect(mockCacheService.get).toHaveBeenCalledWith(
                `platform_subscription_details:${testAdminProfileId}`,
                expect.any(Function),
                180 // 3 minutes TTL for detailed data
            );
        });
    });

    describe('Performance Monitoring', () => {
        it('should log performance metrics for monitoring', async () => {
            // Test cache performance
            mockCacheService.get.mockResolvedValue({
                success: true,
                data: testSubscriptionData,
                fromCache: true,
                fromFallback: false,
                latency: 3,
            });

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            await caller.getMy();

            expect(mockConsoleLog).toHaveBeenCalledWith(
                'Platform subscription served from cache',
                expect.objectContaining({
                    latency: 3,
                })
            );

            // Test fallback performance
            mockConsoleLog.mockClear();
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

            await caller.getMy();

            expect(mockConsoleLog).toHaveBeenCalledWith(
                'Platform subscription served from database fallback',
                expect.objectContaining({
                    latency: 45,
                })
            );
        });
    });

    describe('Concurrent Requests', () => {
        it('should handle multiple concurrent requests efficiently', async () => {
            let callCount = 0;
            mockCacheService.get.mockImplementation(async (key, fallbackFn) => {
                callCount++;
                // Simulate some processing time
                await new Promise(resolve => setTimeout(resolve, 5));

                if (callCount === 1) {
                    // First call uses fallback
                    const fallbackData = await fallbackFn();
                    return {
                        success: true,
                        data: fallbackData,
                        fromCache: false,
                        fromFallback: true,
                        latency: 25,
                    };
                } else {
                    // Subsequent calls hit cache
                    return {
                        success: true,
                        data: testSubscriptionData,
                        fromCache: true,
                        fromFallback: false,
                        latency: 5,
                    };
                }
            });

            const { subscriptionRouter } = await import('../subscription');
            const caller = subscriptionRouter.createCaller(mockCtx);

            // Make concurrent requests
            const requests = Array(3).fill(null).map(() => caller.getMy());
            const results = await Promise.all(requests);

            // All should succeed
            results.forEach(result => {
                expect(result.success).toBe(true);
                expect(result.data).toEqual(testSubscriptionData);
            });

            expect(callCount).toBe(3);
        });
    });
});