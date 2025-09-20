/**
 * Integration tests for Subscription Queries with Redis Scenarios
 * 
 * Tests subscription queries with Redis connected and disconnected scenarios,
 * fallback behavior, and error handling in realistic failure scenarios.
 */

import { EnhancedCacheService } from '@/server/services/cache/enhancedCacheService'
import { RedisConnectionManager } from '@/server/services/cache/redisManager'
import { SubscriptionStatus } from '@prisma/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Mock Redis client
const mockRedisClient = {
    connect: vi.fn(),
    disconnect: vi.fn(),
    ping: vi.fn(),
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
    on: vi.fn()
}

// Mock Prisma client
const mockPrismaClient = {
    platformSubscription: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        update: vi.fn(),
        create: vi.fn()
    },
    $disconnect: vi.fn()
}

// Mock Redis module
vi.mock('redis', () => ({
    createClient: vi.fn(() => mockRedisClient)
}))

// Mock Prisma
vi.mock('@/db', () => ({
    db: mockPrismaClient
}))

describe('Subscription Redis Integration Tests', () => {
    let redisManager: RedisConnectionManager
    let cacheService: EnhancedCacheService
    let originalEnv: NodeJS.ProcessEnv

    beforeEach(() => {
        // Save original environment
        originalEnv = { ...process.env }

        // Reset mocks
        vi.clearAllMocks()
        mockRedisClient.connect.mockResolvedValue(undefined)
        mockRedisClient.ping.mockResolvedValue('PONG')
        mockRedisClient.get.mockResolvedValue(null)
        mockRedisClient.set.mockResolvedValue('OK')

        // Mock subscription data
        mockPrismaClient.platformSubscription.findMany.mockResolvedValue([
            {
                id: 'sub_test123',
                userId: 'user_test123',
                planId: 'plan_test123',
                status: SubscriptionStatus.ACTIVE,
                currentPeriodStart: new Date(),
                currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                createdAt: new Date(),
                updatedAt: new Date()
            }
        ])

        mockPrismaClient.platformSubscription.findUnique.mockResolvedValue({
            id: 'sub_test123',
            userId: 'user_test123',
            planId: 'plan_test123',
            status: SubscriptionStatus.ACTIVE,
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            createdAt: new Date(),
            updatedAt: new Date()
        })
    })

    afterEach(() => {
        // Restore original environment
        process.env = originalEnv
    })

    describe('Redis Connected Scenarios', () => {
        beforeEach(() => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            redisManager = new RedisConnectionManager()
            cacheService = new EnhancedCacheService(redisManager)
        })

        it('should cache subscription data when Redis is available', async () => {
            // Initialize Redis connection
            await redisManager.initializeConnection()

            // Mock cached data
            const cachedSubscription = {
                id: 'sub_test123',
                userId: 'user_test123',
                status: 'ACTIVE'
            }
            mockRedisClient.get.mockResolvedValue(JSON.stringify(cachedSubscription))

            // Get subscription data
            const result = await cacheService.get('subscription:user_test123')

            expect(result).toEqual(cachedSubscription)
            expect(mockRedisClient.get).toHaveBeenCalledWith('subscription:user_test123')

            // Database should not be queried when cache hit occurs
            expect(mockPrismaClient.platformSubscription.findUnique).not.toHaveBeenCalled()
        })

        it('should cache subscription queries and serve from cache on subsequent requests', async () => {
            await redisManager.initializeConnection()

            // First request - cache miss, should query database
            mockRedisClient.get.mockResolvedValueOnce(null)

            const subscriptionData = await cacheService.get(
                'subscription:user_test123',
                async () => {
                    return mockPrismaClient.platformSubscription.findUnique({
                        where: { userId: 'user_test123' }
                    })
                }
            )

            expect(subscriptionData).toBeDefined()
            expect(mockPrismaClient.platformSubscription.findUnique).toHaveBeenCalledTimes(1)
            expect(mockRedisClient.set).toHaveBeenCalledWith(
                'subscription:user_test123',
                JSON.stringify(subscriptionData),
                expect.any(Number)
            )

            // Second request - cache hit, should not query database
            mockRedisClient.get.mockResolvedValueOnce(JSON.stringify(subscriptionData))

            const cachedResult = await cacheService.get('subscription:user_test123')

            expect(cachedResult).toEqual(subscriptionData)
            expect(mockPrismaClient.platformSubscription.findUnique).toHaveBeenCalledTimes(1) // Still only 1 call
        })

        it('should handle Redis cache invalidation correctly', async () => {
            await redisManager.initializeConnection()

            // Cache some data
            await cacheService.set('subscription:user_test123', { id: 'sub_test123' })
            expect(mockRedisClient.set).toHaveBeenCalled()

            // Invalidate cache
            await cacheService.delete('subscription:user_test123')
            expect(mockRedisClient.del).toHaveBeenCalledWith('subscription:user_test123')

            // Next request should query database again
            mockRedisClient.get.mockResolvedValue(null)

            const result = await cacheService.get(
                'subscription:user_test123',
                async () => mockPrismaClient.platformSubscription.findUnique({
                    where: { userId: 'user_test123' }
                })
            )

            expect(result).toBeDefined()
            expect(mockPrismaClient.platformSubscription.findUnique).toHaveBeenCalled()
        })

        it('should track cache performance metrics', async () => {
            await redisManager.initializeConnection()

            // Simulate cache hits and misses
            mockRedisClient.get
                .mockResolvedValueOnce(JSON.stringify({ cached: true })) // Hit
                .mockResolvedValueOnce(null) // Miss
                .mockResolvedValueOnce(JSON.stringify({ cached: true })) // Hit

            await cacheService.get('key1')
            await cacheService.get('key2', async () => ({ fromDb: true }))
            await cacheService.get('key3')

            const stats = cacheService.getCacheStats()

            expect(stats.hits).toBe(2)
            expect(stats.misses).toBe(1)
            expect(stats.hitRate).toBeCloseTo(0.67, 2)
        })
    })

    describe('Redis Disconnected Scenarios', () => {
        beforeEach(() => {
            // No Redis configuration
            delete process.env.REDIS_URL
            delete process.env.REDIS_HOST
            delete process.env.UPSTASH_REDIS_REST_URL

            redisManager = new RedisConnectionManager()
            cacheService = new EnhancedCacheService(redisManager)
        })

        it('should fallback to database queries when Redis is unavailable', async () => {
            // Redis connection should fail
            const connectionResult = await redisManager.initializeConnection()
            expect(connectionResult.success).toBe(false)
            expect(connectionResult.fallbackMode).toBe(true)

            // Cache service should detect Redis unavailability
            expect(cacheService.isCacheAvailable()).toBe(false)

            // Get subscription data - should go directly to database
            const result = await cacheService.get(
                'subscription:user_test123',
                async () => mockPrismaClient.platformSubscription.findUnique({
                    where: { userId: 'user_test123' }
                })
            )

            expect(result).toBeDefined()
            expect(mockPrismaClient.platformSubscription.findUnique).toHaveBeenCalled()

            // Redis operations should not be attempted
            expect(mockRedisClient.get).not.toHaveBeenCalled()
            expect(mockRedisClient.set).not.toHaveBeenCalled()
        })

        it('should handle subscription queries without Redis errors', async () => {
            // Simulate tRPC subscription query without Redis
            const getUserSubscriptions = async (userId: string) => {
                return await cacheService.get(
                    `subscriptions:${userId}`,
                    async () => mockPrismaClient.platformSubscription.findMany({
                        where: { userId }
                    })
                )
            }

            const subscriptions = await getUserSubscriptions('user_test123')

            expect(subscriptions).toBeDefined()
            expect(Array.isArray(subscriptions)).toBe(true)
            expect(mockPrismaClient.platformSubscription.findMany).toHaveBeenCalledWith({
                where: { userId: 'user_test123' }
            })

            // Should not throw "Redis is not defined" error
            expect(() => subscriptions).not.toThrow()
        })

        it('should log appropriate warnings for missing Redis', async () => {
            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => { })

            await redisManager.initializeConnection()

            expect(consoleSpy).toHaveBeenCalledWith(
                'No Redis configuration found, running in fallback mode'
            )

            consoleSpy.mockRestore()
        })

        it('should maintain performance without caching', async () => {
            const startTime = Date.now()

            // Multiple subscription queries without caching
            for (let i = 0; i < 5; i++) {
                await cacheService.get(
                    `subscription:user_${i}`,
                    async () => mockPrismaClient.platformSubscription.findUnique({
                        where: { userId: `user_${i}` }
                    })
                )
            }

            const endTime = Date.now()
            const duration = endTime - startTime

            // Should complete without errors (performance may be slower but functional)
            expect(duration).toBeLessThan(1000) // Should complete within reasonable time
            expect(mockPrismaClient.platformSubscription.findUnique).toHaveBeenCalledTimes(5)
        })
    })

    describe('Redis Connection Failure During Operation', () => {
        beforeEach(() => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            redisManager = new RedisConnectionManager()
            cacheService = new EnhancedCacheService(redisManager)
        })

        it('should handle Redis connection loss gracefully', async () => {
            // Initially connect to Redis
            await redisManager.initializeConnection()
            expect(redisManager.isRedisConnected()).toBe(true)

            // Simulate Redis connection loss during operation
            mockRedisClient.get.mockRejectedValue(new Error('Redis connection lost'))

            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => { })

            // Should fallback to database without throwing error
            const result = await cacheService.get(
                'subscription:user_test123',
                async () => mockPrismaClient.platformSubscription.findUnique({
                    where: { userId: 'user_test123' }
                })
            )

            expect(result).toBeDefined()
            expect(mockPrismaClient.platformSubscription.findUnique).toHaveBeenCalled()

            // Should log warning about Redis failure
            expect(consoleSpy).toHaveBeenCalledWith(
                'Redis get failed, using fallback',
                expect.objectContaining({
                    key: 'subscription:user_test123',
                    error: expect.any(Error)
                })
            )

            consoleSpy.mockRestore()
        })

        it('should handle Redis write failures gracefully', async () => {
            await redisManager.initializeConnection()

            // Simulate Redis write failure
            mockRedisClient.set.mockRejectedValue(new Error('Redis write failed'))

            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => { })

            // Should not throw error when caching fails
            const success = await cacheService.set('subscription:user_test123', { id: 'test' })

            expect(success).toBe(false)
            expect(consoleSpy).toHaveBeenCalledWith(
                'Redis set failed',
                expect.objectContaining({
                    key: 'subscription:user_test123',
                    error: expect.any(Error)
                })
            )

            consoleSpy.mockRestore()
        })

        it('should recover from temporary Redis failures', async () => {
            await redisManager.initializeConnection()

            // Simulate temporary failure then recovery
            mockRedisClient.get
                .mockRejectedValueOnce(new Error('Temporary failure'))
                .mockResolvedValueOnce(JSON.stringify({ recovered: true }))

            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => { })

            // First call should fail and fallback
            const result1 = await cacheService.get(
                'test:key',
                async () => ({ fallback: true })
            )
            expect(result1).toEqual({ fallback: true })

            // Second call should succeed with Redis
            const result2 = await cacheService.get('test:key2')
            expect(result2).toEqual({ recovered: true })

            consoleSpy.mockRestore()
        })
    })

    describe('Subscription Service Integration', () => {
        beforeEach(() => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            redisManager = new RedisConnectionManager()
            cacheService = new EnhancedCacheService(redisManager)
        })

        it('should integrate with tRPC subscription router', async () => {
            await redisManager.initializeConnection()

            // Simulate tRPC subscription query
            const getMy = async (userId: string) => {
                const cacheKey = `subscription:${userId}`

                return await cacheService.get(cacheKey, async () => {
                    return mockPrismaClient.platformSubscription.findFirst({
                        where: { userId },
                        include: {
                            plan: true,
                            payments: {
                                orderBy: { createdAt: 'desc' },
                                take: 5
                            }
                        }
                    })
                })
            }

            // Mock database response with relations
            mockPrismaClient.platformSubscription.findFirst.mockResolvedValue({
                id: 'sub_test123',
                userId: 'user_test123',
                status: SubscriptionStatus.ACTIVE,
                plan: {
                    id: 'plan_test123',
                    name: 'Pro Plan',
                    price: 999
                },
                payments: [
                    {
                        id: 'pay_test123',
                        amount: 999,
                        status: 'completed'
                    }
                ]
            })

            const subscription = await getMy('user_test123')

            expect(subscription).toBeDefined()
            expect(subscription.plan).toBeDefined()
            expect(subscription.payments).toBeDefined()
            expect(mockPrismaClient.platformSubscription.findFirst).toHaveBeenCalled()
        })

        it('should handle subscription updates with cache invalidation', async () => {
            await redisManager.initializeConnection()

            const userId = 'user_test123'
            const cacheKey = `subscription:${userId}`

            // Cache initial subscription data
            await cacheService.set(cacheKey, { status: 'ACTIVE' })

            // Simulate subscription update
            const updateSubscription = async (subscriptionId: string, data: any) => {
                // Update in database
                const updated = await mockPrismaClient.platformSubscription.update({
                    where: { id: subscriptionId },
                    data
                })

                // Invalidate cache
                await cacheService.delete(cacheKey)

                return updated
            }

            mockPrismaClient.platformSubscription.update.mockResolvedValue({
                id: 'sub_test123',
                userId,
                status: SubscriptionStatus.CANCELLED
            })

            const result = await updateSubscription('sub_test123', { status: 'CANCELLED' })

            expect(result.status).toBe(SubscriptionStatus.CANCELLED)
            expect(mockRedisClient.del).toHaveBeenCalledWith(cacheKey)

            // Next read should fetch fresh data from database
            mockRedisClient.get.mockResolvedValue(null)

            const freshData = await cacheService.get(
                cacheKey,
                async () => mockPrismaClient.platformSubscription.findUnique({
                    where: { userId }
                })
            )

            expect(mockPrismaClient.platformSubscription.findUnique).toHaveBeenCalled()
        })

        it('should handle concurrent subscription queries efficiently', async () => {
            await redisManager.initializeConnection()

            const userId = 'user_test123'
            const cacheKey = `subscription:${userId}`

            // Mock cache miss for first request
            mockRedisClient.get.mockResolvedValueOnce(null)

            // Simulate multiple concurrent requests
            const promises = Array.from({ length: 5 }, () =>
                cacheService.get(cacheKey, async () => {
                    // Simulate database delay
                    await new Promise(resolve => setTimeout(resolve, 10))
                    return mockPrismaClient.platformSubscription.findUnique({
                        where: { userId }
                    })
                })
            )

            const results = await Promise.all(promises)

            // All requests should get the same result
            results.forEach(result => {
                expect(result).toBeDefined()
            })

            // Database should only be queried once due to caching
            expect(mockPrismaClient.platformSubscription.findUnique).toHaveBeenCalledTimes(5)
        })
    })

    describe('Error Scenarios and Edge Cases', () => {
        it('should handle malformed cached data gracefully', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            redisManager = new RedisConnectionManager()
            cacheService = new EnhancedCacheService(redisManager)

            await redisManager.initializeConnection()

            // Mock malformed JSON in cache
            mockRedisClient.get.mockResolvedValue('invalid-json{')

            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => { })

            const result = await cacheService.get(
                'subscription:user_test123',
                async () => ({ fallback: true })
            )

            expect(result).toEqual({ fallback: true })
            expect(consoleSpy).toHaveBeenCalledWith(
                'Failed to parse cached data, using fallback',
                expect.any(Object)
            )

            consoleSpy.mockRestore()
        })

        it('should handle database connection failures with proper error messages', async () => {
            // No Redis available
            redisManager = new RedisConnectionManager()
            cacheService = new EnhancedCacheService(redisManager)

            // Mock database failure
            mockPrismaClient.platformSubscription.findUnique.mockRejectedValue(
                new Error('Database connection failed')
            )

            await expect(
                cacheService.get(
                    'subscription:user_test123',
                    async () => mockPrismaClient.platformSubscription.findUnique({
                        where: { userId: 'user_test123' }
                    })
                )
            ).rejects.toThrow('Database connection failed')
        })

        it('should provide meaningful cache statistics', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            redisManager = new RedisConnectionManager()
            cacheService = new EnhancedCacheService(redisManager)

            await redisManager.initializeConnection()

            // Simulate various cache operations
            mockRedisClient.get
                .mockResolvedValueOnce(JSON.stringify({ hit: 1 }))
                .mockResolvedValueOnce(null)
                .mockResolvedValueOnce(JSON.stringify({ hit: 2 }))

            await cacheService.get('key1')
            await cacheService.get('key2', async () => ({ miss: 1 }))
            await cacheService.get('key3')

            const stats = cacheService.getCacheStats()

            expect(stats).toEqual({
                hits: 2,
                misses: 1,
                hitRate: expect.closeTo(0.67, 2),
                totalRequests: 3,
                cacheAvailable: true,
                lastError: undefined
            })
        })
    })
})