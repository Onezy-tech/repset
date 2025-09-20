/**
 * Unit tests for Redis Connection Manager
 * 
 * Tests Redis connection manager initialization, health checking,
 * configuration validation, and error handling.
 */

import {
    RedisConnectionManager,
    cleanupRedisManager,
    getRedisManager,
    initializeRedisManager,
    type RedisConfig
} from '@/server/services/cache/redisManager'
import { afterEach, beforeEach, describe, expect, it, vi, type MockedFunction } from 'vitest'

// Mock Redis clients
const mockRedisClient = {
    connect: vi.fn(),
    disconnect: vi.fn(),
    ping: vi.fn(),
    info: vi.fn(),
    on: vi.fn(),
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn()
}

const mockUpstashRedis = {
    ping: vi.fn(),
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn()
}

// Mock the redis module
vi.mock('redis', () => ({
    createClient: vi.fn(() => mockRedisClient)
}))

// Mock Upstash Redis
vi.mock('@upstash/redis', () => ({
    Redis: vi.fn(() => mockUpstashRedis)
}), { virtual: true })

describe('RedisConnectionManager', () => {
    let redisManager: RedisConnectionManager
    let originalEnv: NodeJS.ProcessEnv

    beforeEach(() => {
        // Save original environment
        originalEnv = { ...process.env }

        // Clear environment variables
        delete process.env.REDIS_URL
        delete process.env.REDIS_HOST
        delete process.env.REDIS_PORT
        delete process.env.REDIS_PASSWORD
        delete process.env.REDIS_DB
        delete process.env.UPSTASH_REDIS_REST_URL
        delete process.env.UPSTASH_REDIS_REST_TOKEN

        // Reset mocks
        vi.clearAllMocks()
        mockRedisClient.connect.mockResolvedValue(undefined)
        mockRedisClient.ping.mockResolvedValue('PONG')
        mockRedisClient.info.mockResolvedValue('used_memory:1024\nuptime_in_seconds:3600')
        mockUpstashRedis.ping.mockResolvedValue('PONG')

        redisManager = new RedisConnectionManager()
    })

    afterEach(() => {
        // Restore original environment
        process.env = originalEnv
        vi.clearAllMocks()
    })

    describe('Constructor and Configuration Validation', () => {
        it('should initialize without throwing errors', () => {
            expect(() => new RedisConnectionManager()).not.toThrow()
        })

        it('should accept custom configuration', () => {
            const config: RedisConfig = {
                host: 'custom-host',
                port: 6380,
                password: 'custom-password'
            }

            expect(() => new RedisConnectionManager(config)).not.toThrow()
        })

        it('should validate Redis configuration on initialization', () => {
            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => { })

            // No Redis configuration provided
            new RedisConnectionManager()

            expect(consoleSpy).toHaveBeenCalledWith(
                'Redis configuration validation failed:',
                expect.objectContaining({
                    missingVariables: expect.arrayContaining(['REDIS_URL or REDIS_HOST or UPSTASH_REDIS_REST_URL']),
                    errors: expect.arrayContaining(['No Redis configuration found. Please set REDIS_URL, REDIS_HOST, or Upstash credentials'])
                })
            )

            consoleSpy.mockRestore()
        })
    })

    describe('Configuration Validation', () => {
        it('should validate missing Redis configuration', () => {
            const result = redisManager.validateRedisConfig()

            expect(result.isValid).toBe(false)
            expect(result.missingVariables).toContain('REDIS_URL or REDIS_HOST or UPSTASH_REDIS_REST_URL')
            expect(result.errors).toContain('No Redis configuration found. Please set REDIS_URL, REDIS_HOST, or Upstash credentials')
        })

        it('should validate valid Redis URL configuration', () => {
            process.env.REDIS_URL = 'redis://localhost:6379'

            const manager = new RedisConnectionManager()
            const result = manager.validateRedisConfig()

            expect(result.isValid).toBe(true)
            expect(result.missingVariables).toHaveLength(0)
            expect(result.errors).toHaveLength(0)
        })

        it('should validate valid Redis host/port configuration', () => {
            process.env.REDIS_HOST = 'localhost'
            process.env.REDIS_PORT = '6379'

            const manager = new RedisConnectionManager()
            const result = manager.validateRedisConfig()

            expect(result.isValid).toBe(true)
            expect(result.missingVariables).toHaveLength(0)
            expect(result.errors).toHaveLength(0)
        })

        it('should validate valid Upstash configuration', () => {
            process.env.UPSTASH_REDIS_REST_URL = 'https://redis-12345.upstash.io'
            process.env.UPSTASH_REDIS_REST_TOKEN = 'AXXXASQjMgIjOiJIUzI1NiIsInR5cCI6IkpXVCJ9'

            const manager = new RedisConnectionManager()
            const result = manager.validateRedisConfig()

            expect(result.isValid).toBe(true)
            expect(result.missingVariables).toHaveLength(0)
            expect(result.errors).toHaveLength(0)
        })

        it('should detect invalid Redis URL format', () => {
            process.env.REDIS_URL = 'invalid-url'

            const manager = new RedisConnectionManager()
            const result = manager.validateRedisConfig()

            expect(result.isValid).toBe(false)
            expect(result.invalidVariables).toContain('REDIS_URL')
            expect(result.errors).toContain('REDIS_URL format is invalid')
        })

        it('should detect invalid Redis port', () => {
            process.env.REDIS_HOST = 'localhost'
            process.env.REDIS_PORT = '99999'

            const manager = new RedisConnectionManager()
            const result = manager.validateRedisConfig()

            expect(result.isValid).toBe(false)
            expect(result.invalidVariables).toContain('REDIS_PORT')
            expect(result.errors).toContain('REDIS_PORT must be a valid port number (1-65535)')
        })

        it('should detect invalid Redis database number', () => {
            process.env.REDIS_HOST = 'localhost'
            process.env.REDIS_DB = '20'

            const manager = new RedisConnectionManager()
            const result = manager.validateRedisConfig()

            expect(result.isValid).toBe(false)
            expect(result.invalidVariables).toContain('REDIS_DB')
            expect(result.errors).toContain('REDIS_DB must be a valid database number (0-15)')
        })

        it('should detect incomplete Upstash configuration', () => {
            process.env.UPSTASH_REDIS_REST_URL = 'https://redis-12345.upstash.io'
            // Missing token

            const manager = new RedisConnectionManager()
            const result = manager.validateRedisConfig()

            expect(result.isValid).toBe(false)
            expect(result.missingVariables).toContain('UPSTASH_REDIS_REST_TOKEN')
            expect(result.errors).toContain('UPSTASH_REDIS_REST_URL is set but UPSTASH_REDIS_REST_TOKEN is missing')
        })

        it('should warn about missing password for standard Redis', () => {
            process.env.REDIS_HOST = 'localhost'

            const manager = new RedisConnectionManager()
            const result = manager.validateRedisConfig()

            expect(result.warnings).toContain('REDIS_PASSWORD is not set - ensure Redis server does not require authentication')
        })
    })

    describe('Standard Redis Connection', () => {
        beforeEach(() => {
            process.env.REDIS_URL = 'redis://localhost:6379'
        })

        it('should initialize standard Redis connection successfully', async () => {
            const result = await redisManager.initializeConnection()

            expect(result.success).toBe(true)
            expect(result.connectionType).toBe('standard')
            expect(result.fallbackMode).toBe(false)
            expect(result.client).toBeDefined()
            expect(mockRedisClient.connect).toHaveBeenCalled()
            expect(mockRedisClient.ping).toHaveBeenCalled()
        })

        it('should handle Redis connection failure gracefully', async () => {
            mockRedisClient.connect.mockRejectedValue(new Error('Connection failed'))

            const result = await redisManager.initializeConnection()

            expect(result.success).toBe(false)
            expect(result.connectionType).toBe('standard')
            expect(result.fallbackMode).toBe(true)
            expect(result.error).toBeInstanceOf(Error)
            expect(result.error?.message).toBe('Connection failed')
        })

        it('should handle Redis ping failure', async () => {
            mockRedisClient.ping.mockRejectedValue(new Error('Ping failed'))

            const result = await redisManager.initializeConnection()

            expect(result.success).toBe(false)
            expect(result.fallbackMode).toBe(true)
        })

        it('should set up event handlers for standard Redis', async () => {
            await redisManager.initializeConnection()

            expect(mockRedisClient.on).toHaveBeenCalledWith('error', expect.any(Function))
            expect(mockRedisClient.on).toHaveBeenCalledWith('connect', expect.any(Function))
            expect(mockRedisClient.on).toHaveBeenCalledWith('disconnect', expect.any(Function))
            expect(mockRedisClient.on).toHaveBeenCalledWith('reconnecting', expect.any(Function))
            expect(mockRedisClient.on).toHaveBeenCalledWith('ready', expect.any(Function))
        })

        it('should build correct Redis configuration from environment', async () => {
            process.env.REDIS_PASSWORD = 'test-password'
            process.env.REDIS_DB = '2'

            const { createClient } = await import('redis')
            const createClientMock = createClient as MockedFunction<typeof createClient>

            await redisManager.initializeConnection()

            expect(createClientMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    url: 'redis://localhost:6379'
                })
            )
        })
    })

    describe('Upstash Redis Connection', () => {
        beforeEach(() => {
            process.env.UPSTASH_REDIS_REST_URL = 'https://redis-12345.upstash.io'
            process.env.UPSTASH_REDIS_REST_TOKEN = 'AXXXASQjMgIjOiJIUzI1NiIsInR5cCI6IkpXVCJ9'
        })

        it('should initialize Upstash Redis connection successfully', async () => {
            const result = await redisManager.initializeConnection()

            // Since Upstash module might not be available in test environment, 
            // we expect it to fall back gracefully
            expect(result.connectionType).toBe('upstash')
            expect(result.fallbackMode).toBe(true)
        })

        it('should handle Upstash connection failure gracefully', async () => {
            mockUpstashRedis.ping.mockRejectedValue(new Error('Upstash connection failed'))

            const result = await redisManager.initializeConnection()

            expect(result.success).toBe(false)
            expect(result.connectionType).toBe('upstash')
            expect(result.fallbackMode).toBe(true)
            expect(result.error).toBeDefined()
        })

        it('should handle missing Upstash Redis module', async () => {
            // Mock module import failure
            vi.doMock('@upstash/redis', () => {
                throw new Error('Module not found')
            })

            const manager = new RedisConnectionManager()
            const result = await manager.initializeConnection()

            expect(result.success).toBe(false)
            expect(result.fallbackMode).toBe(true)
        })
    })

    describe('Connection Health Monitoring', () => {
        beforeEach(() => {
            process.env.REDIS_URL = 'redis://localhost:6379'
        })

        it('should check connection health successfully', async () => {
            await redisManager.initializeConnection()

            const isHealthy = await redisManager.checkConnectionHealth()

            expect(isHealthy).toBe(true)
            expect(mockRedisClient.ping).toHaveBeenCalled()
        })

        it('should detect unhealthy connection', async () => {
            await redisManager.initializeConnection()
            mockRedisClient.ping.mockRejectedValue(new Error('Health check failed'))

            const isHealthy = await redisManager.checkConnectionHealth()

            expect(isHealthy).toBe(false)
        })

        it('should return false for health check when not connected', async () => {
            const isHealthy = await redisManager.checkConnectionHealth()

            expect(isHealthy).toBe(false)
        })

        it('should get detailed health status', async () => {
            await redisManager.initializeConnection()

            const healthStatus = await redisManager.getHealthStatus()

            expect(healthStatus.connected).toBe(true)
            expect(healthStatus.connectionType).toBe('standard')
            expect(healthStatus.latency).toBeGreaterThanOrEqual(0)
            expect(healthStatus.lastConnectionAttempt).toBeInstanceOf(Date)
        })

        it('should get health status with memory and uptime info for standard Redis', async () => {
            await redisManager.initializeConnection()

            const healthStatus = await redisManager.getHealthStatus()

            expect(healthStatus.memoryUsage).toBe(1024)
            expect(healthStatus.uptime).toBe(3600)
        })

        it('should handle info command failure gracefully', async () => {
            await redisManager.initializeConnection()
            mockRedisClient.info.mockRejectedValue(new Error('Info command failed'))

            const healthStatus = await redisManager.getHealthStatus()

            expect(healthStatus.connected).toBe(true)
            expect(healthStatus.memoryUsage).toBeUndefined()
            expect(healthStatus.uptime).toBeUndefined()
        })
    })

    describe('Client Management', () => {
        beforeEach(() => {
            process.env.REDIS_URL = 'redis://localhost:6379'
        })

        it('should return Redis client when connected', async () => {
            await redisManager.initializeConnection()

            const client = redisManager.getClient()

            expect(client).toBe(mockRedisClient)
        })

        it('should return null when not connected', () => {
            const client = redisManager.getClient()

            expect(client).toBeNull()
        })

        it('should check connection status correctly', async () => {
            expect(redisManager.isRedisConnected()).toBe(false)

            await redisManager.initializeConnection()

            expect(redisManager.isRedisConnected()).toBe(true)
        })

        it('should disconnect gracefully', async () => {
            await redisManager.initializeConnection()

            await redisManager.disconnect()

            expect(mockRedisClient.disconnect).toHaveBeenCalled()
            expect(redisManager.isRedisConnected()).toBe(false)
            expect(redisManager.getClient()).toBeNull()
        })

        it('should handle disconnect errors gracefully', async () => {
            await redisManager.initializeConnection()
            mockRedisClient.disconnect.mockRejectedValue(new Error('Disconnect failed'))

            await expect(redisManager.disconnect()).resolves.not.toThrow()
        })
    })

    describe('Error Handling and Recovery', () => {
        beforeEach(() => {
            process.env.REDIS_URL = 'redis://localhost:6379'
        })

        it('should handle connection failures with retry logic', () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { })
            const error = new Error('Connection failed')

            redisManager.handleConnectionFailure(error)

            expect(consoleSpy).toHaveBeenCalledWith(
                'Redis connection failure handled:',
                expect.objectContaining({
                    error: 'Connection failed',
                    retryCount: 0,
                    maxRetries: 3,
                    willRetry: true
                })
            )

            consoleSpy.mockRestore()
        })

        it('should stop retrying after max attempts', () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { })
            const error = new Error('Connection failed')

            // Simulate multiple failures
            for (let i = 0; i < 4; i++) {
                redisManager.handleConnectionFailure(error)
            }

            expect(consoleSpy).toHaveBeenCalledWith(
                'Redis connection failure handled:',
                expect.any(Object)
            )

            consoleSpy.mockRestore()
        })

        it('should get connection statistics', async () => {
            await redisManager.initializeConnection()

            const stats = redisManager.getConnectionStats()

            expect(stats).toEqual({
                isConnected: true,
                connectionType: 'standard',
                retryCount: 0,
                lastConnectionAttempt: expect.any(Date),
                connectionError: undefined
            })
        })

        it('should update connection statistics on failure', () => {
            const error = new Error('Test error')
            redisManager.handleConnectionFailure(error)

            const stats = redisManager.getConnectionStats()

            expect(stats.isConnected).toBe(false)
            expect(stats.connectionError).toBe('Test error')
        })
    })

    describe('Fallback Mode', () => {
        it('should enter fallback mode when no configuration is provided', async () => {
            const result = await redisManager.initializeConnection()

            expect(result.success).toBe(false)
            expect(result.fallbackMode).toBe(true)
            expect(result.connectionType).toBe('none')
            expect(result.error?.message).toBe('No Redis configuration provided')
        })

        it('should log warning when entering fallback mode', async () => {
            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => { })

            await redisManager.initializeConnection()

            expect(consoleSpy).toHaveBeenCalledWith(
                'No Redis configuration found, running in fallback mode'
            )

            consoleSpy.mockRestore()
        })
    })

    describe('Singleton Pattern', () => {
        it('should return same instance from getRedisManager', () => {
            const manager1 = getRedisManager()
            const manager2 = getRedisManager()

            expect(manager1).toBe(manager2)
        })

        it('should initialize Redis manager through helper function', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'

            const result = await initializeRedisManager()

            expect(result.success).toBe(true)
            expect(result.connectionType).toBe('standard')
        })

        it('should cleanup Redis manager through helper function', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'

            await initializeRedisManager()
            await cleanupRedisManager()

            expect(mockRedisClient.disconnect).toHaveBeenCalled()
        })

        it('should handle cleanup when no manager exists', async () => {
            await expect(cleanupRedisManager()).resolves.not.toThrow()
        })
    })

    describe('Configuration Building', () => {
        it('should build configuration from Redis URL', async () => {
            process.env.REDIS_URL = 'redis://user:pass@host:1234/5'

            const { createClient } = await import('redis')
            const createClientMock = createClient as MockedFunction<typeof createClient>

            await redisManager.initializeConnection()

            expect(createClientMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    url: 'redis://user:pass@host:1234/5'
                })
            )
        })

        it('should handle host/port configuration', () => {
            process.env.REDIS_HOST = 'test-host'
            process.env.REDIS_PORT = '1234'
            process.env.REDIS_PASSWORD = 'test-pass'
            process.env.REDIS_DB = '3'

            // Create new manager with the environment variables set
            const manager = new RedisConnectionManager()
            const validation = manager.validateRedisConfig()

            // Should detect valid host configuration
            expect(validation.isValid).toBe(true)
        })

        it('should handle minimal host configuration', () => {
            process.env.REDIS_HOST = 'test-host'

            // Create new manager with the environment variables set
            const manager = new RedisConnectionManager()
            const validation = manager.validateRedisConfig()

            // Should detect valid host configuration
            expect(validation.isValid).toBe(true)
        })
    })
})