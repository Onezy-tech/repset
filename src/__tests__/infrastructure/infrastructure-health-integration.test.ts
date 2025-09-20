/**
 * Integration tests for Infrastructure Health Monitoring
 * 
 * Tests infrastructure health monitoring and alerting functionality,
 * error handling and fallback behavior in realistic failure scenarios.
 */

import { CSPViolationHandler } from '@/lib/csp/csp-violation-handler'
import { RedisConnectionManager } from '@/server/services/cache/redisManager'
import { InfrastructureMonitor } from '@/server/services/monitoring/infrastructureMonitor'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Mock Redis client
const mockRedisClient = {
    connect: vi.fn(),
    disconnect: vi.fn(),
    ping: vi.fn(),
    info: vi.fn(),
    on: vi.fn()
}

// Mock Redis module
vi.mock('redis', () => ({
    createClient: vi.fn(() => mockRedisClient)
}))

describe('Infrastructure Health Integration Tests', () => {
    let infrastructureMonitor: InfrastructureMonitor
    let redisManager: RedisConnectionManager
    let violationHandler: CSPViolationHandler
    let originalEnv: NodeJS.ProcessEnv
    let consoleSpy: {
        info: any
        warn: any
        error: any
    }

    beforeEach(() => {
        // Save original environment
        originalEnv = { ...process.env }

        // Mock console methods
        consoleSpy = {
            info: vi.spyOn(console, 'info').mockImplementation(() => { }),
            warn: vi.spyOn(console, 'warn').mockImplementation(() => { }),
            error: vi.spyOn(console, 'error').mockImplementation(() => { })
        }

        // Reset mocks
        vi.clearAllMocks()
        mockRedisClient.connect.mockResolvedValue(undefined)
        mockRedisClient.ping.mockResolvedValue('PONG')
        mockRedisClient.info.mockResolvedValue('used_memory:2048\nuptime_in_seconds:7200')

        redisManager = new RedisConnectionManager()
        violationHandler = new CSPViolationHandler()
        infrastructureMonitor = new InfrastructureMonitor(redisManager, violationHandler)
    })

    afterEach(() => {
        // Restore original environment
        process.env = originalEnv
        Object.values(consoleSpy).forEach(spy => spy.mockRestore())
    })

    describe('Redis Health Monitoring', () => {
        beforeEach(() => {
            process.env.REDIS_URL = 'redis://localhost:6379'
        })

        it('should monitor Redis health when connected', async () => {
            await redisManager.initializeConnection()

            const healthStatus = await infrastructureMonitor.monitorRedisHealth()

            expect(healthStatus.connected).toBe(true)
            expect(healthStatus.connectionType).toBe('standard')
            expect(healthStatus.latency).toBeGreaterThanOrEqual(0)
            expect(healthStatus.memoryUsage).toBe(2048)
            expect(healthStatus.uptime).toBe(7200)
            expect(healthStatus.lastConnectionAttempt).toBeInstanceOf(Date)
        })

        it('should detect Redis connection failures', async () => {
            mockRedisClient.ping.mockRejectedValue(new Error('Connection failed'))

            await redisManager.initializeConnection()
            const healthStatus = await infrastructureMonitor.monitorRedisHealth()

            expect(healthStatus.connected).toBe(false)
            expect(healthStatus.connectionError).toBe('Connection failed')
            expect(healthStatus.latency).toBeUndefined()
        })

        it('should monitor Redis health without connection', async () => {
            // No Redis configuration
            delete process.env.REDIS_URL
            const manager = new RedisConnectionManager()
            const monitor = new InfrastructureMonitor(manager, violationHandler)

            const healthStatus = await monitor.monitorRedisHealth()

            expect(healthStatus.connected).toBe(false)
            expect(healthStatus.connectionType).toBe('none')
            expect(healthStatus.connectionError).toBe('No Redis configuration provided')
        })

        it('should track Redis health over time', async () => {
            await redisManager.initializeConnection()

            // First health check - success
            const health1 = await infrastructureMonitor.monitorRedisHealth()
            expect(health1.connected).toBe(true)

            // Simulate connection failure
            mockRedisClient.ping.mockRejectedValue(new Error('Temporary failure'))

            // Second health check - failure
            const health2 = await infrastructureMonitor.monitorRedisHealth()
            expect(health2.connected).toBe(false)
            expect(health2.connectionError).toBe('Temporary failure')

            // Recovery
            mockRedisClient.ping.mockResolvedValue('PONG')

            // Third health check - recovered
            const health3 = await infrastructureMonitor.monitorRedisHealth()
            expect(health3.connected).toBe(true)
            expect(health3.connectionError).toBeUndefined()
        })
    })

    describe('CSP Violation Monitoring', () => {
        it('should log and monitor CSP violations', () => {
            const violation = {
                blockedURI: 'https://malicious-site.com/script.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date(),
                userAgent: 'Mozilla/5.0...',
                sourceFile: 'https://example.com/page.html',
                lineNumber: 42
            }

            infrastructureMonitor.logCSPViolation(violation)

            expect(consoleSpy.warn).toHaveBeenCalledWith(
                'CSP Violation detected:',
                expect.objectContaining({
                    category: 'CSP_VIOLATION',
                    severity: 'MEDIUM',
                    actionability: 'ACTIONABLE',
                    blockedURI: violation.blockedURI,
                    violatedDirective: violation.violatedDirective,
                    timestamp: violation.timestamp.toISOString(),
                    userAgent: violation.userAgent,
                    sourceFile: violation.sourceFile,
                    lineNumber: violation.lineNumber
                })
            )
        })

        it('should escalate critical CSP violations', () => {
            const criticalViolation = {
                blockedURI: 'javascript:alert(1)',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            infrastructureMonitor.logCSPViolation(criticalViolation)

            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Critical CSP Violation detected:',
                expect.objectContaining({
                    category: 'CSP_VIOLATION',
                    severity: 'HIGH',
                    actionability: 'IMMEDIATE_ACTION_REQUIRED',
                    securityRisk: 'HIGH',
                    blockedURI: criticalViolation.blockedURI
                })
            )
        })

        it('should track Razorpay-specific violations for payment monitoring', () => {
            const razorpayViolation = {
                blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            infrastructureMonitor.logCSPViolation(razorpayViolation)

            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Payment system CSP violation detected:',
                expect.objectContaining({
                    category: 'PAYMENT_CSP_VIOLATION',
                    severity: 'HIGH',
                    actionability: 'IMMEDIATE_ACTION_REQUIRED',
                    paymentImpact: 'PAYMENT_PROCESSING_BLOCKED',
                    blockedURI: razorpayViolation.blockedURI,
                    suggestedFix: 'Add Razorpay domains to CSP configuration'
                })
            )
        })
    })

    describe('Overall Infrastructure Health', () => {
        it('should assess overall infrastructure health when all systems are healthy', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            await redisManager.initializeConnection()

            const health = await infrastructureMonitor.checkInfrastructureHealth()

            expect(health.overall).toBe('healthy')
            expect(health.redis.connected).toBe(true)
            expect(health.csp.violationCount).toBe(0)
            expect(health.lastChecked).toBeInstanceOf(Date)
        })

        it('should detect degraded health when Redis is unavailable', async () => {
            // No Redis configuration
            delete process.env.REDIS_URL
            const manager = new RedisConnectionManager()
            const monitor = new InfrastructureMonitor(manager, violationHandler)

            const health = await monitor.checkInfrastructureHealth()

            expect(health.overall).toBe('degraded')
            expect(health.redis.connected).toBe(false)
            expect(health.degradationReasons).toContain('Redis not available - caching disabled')
        })

        it('should detect unhealthy status with critical CSP violations', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            await redisManager.initializeConnection()

            // Add critical CSP violations
            const criticalViolations = [
                {
                    blockedURI: 'javascript:alert(1)',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                },
                {
                    blockedURI: 'data:text/html,<script>alert(1)</script>',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                }
            ]

            criticalViolations.forEach(violation => {
                violationHandler.handleViolation(violation)
            })

            const health = await infrastructureMonitor.checkInfrastructureHealth()

            expect(health.overall).toBe('unhealthy')
            expect(health.csp.criticalViolations).toBe(2)
            expect(health.criticalIssues).toContain('Critical CSP violations detected - potential security breach')
        })

        it('should provide detailed health metrics', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            await redisManager.initializeConnection()

            // Add some violations for metrics
            const violations = [
                {
                    blockedURI: 'https://example.com/script1.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                },
                {
                    blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                }
            ]

            violations.forEach(violation => {
                violationHandler.handleViolation(violation)
            })

            const metrics = await infrastructureMonitor.getHealthMetrics()

            expect(metrics).toEqual({
                redis: {
                    connected: true,
                    connectionType: 'standard',
                    latency: expect.any(Number),
                    memoryUsage: 2048,
                    uptime: 7200
                },
                csp: {
                    totalViolations: 2,
                    razorpayViolations: 1,
                    criticalViolations: 0,
                    recentViolations: 2
                },
                overall: {
                    status: 'degraded', // Due to CSP violations
                    uptime: expect.any(Number),
                    lastHealthCheck: expect.any(Date)
                }
            })
        })
    })

    describe('Alerting and Notifications', () => {
        it('should generate alerts for Redis connection failures', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            mockRedisClient.connect.mockRejectedValue(new Error('Redis server unavailable'))

            await redisManager.initializeConnection()
            await infrastructureMonitor.monitorRedisHealth()

            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Infrastructure Alert - Redis Connection Failed:',
                expect.objectContaining({
                    alertType: 'REDIS_CONNECTION_FAILURE',
                    severity: 'HIGH',
                    impact: 'Caching disabled - performance degraded',
                    action: 'Check Redis server status and configuration',
                    timestamp: expect.any(String)
                })
            )
        })

        it('should generate alerts for payment-blocking CSP violations', () => {
            const paymentViolation = {
                blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            infrastructureMonitor.logCSPViolation(paymentViolation)

            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Infrastructure Alert - Payment Processing Blocked:',
                expect.objectContaining({
                    alertType: 'PAYMENT_CSP_VIOLATION',
                    severity: 'CRITICAL',
                    impact: 'Payment processing is blocked - revenue impact',
                    action: 'Update CSP configuration to allow Razorpay domains',
                    blockedURI: paymentViolation.blockedURI,
                    requiredDomains: [
                        'https://checkout.razorpay.com',
                        'https://api.razorpay.com'
                    ]
                })
            )
        })

        it('should throttle repeated alerts', () => {
            const violation = {
                blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            }

            // Generate multiple identical violations
            for (let i = 0; i < 10; i++) {
                infrastructureMonitor.logCSPViolation(violation)
            }

            // Should only generate one alert (throttled)
            const alertCalls = consoleSpy.error.mock.calls.filter(call =>
                call[0].includes('Infrastructure Alert')
            )

            expect(alertCalls.length).toBe(1)

            // Should log throttling message
            expect(consoleSpy.warn).toHaveBeenCalledWith(
                'Alert throttled - similar alert already sent recently',
                expect.objectContaining({
                    alertType: 'PAYMENT_CSP_VIOLATION',
                    occurrences: 10,
                    throttleWindow: expect.any(Number)
                })
            )
        })
    })

    describe('Health Check Endpoints', () => {
        it('should provide health check endpoint data', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            await redisManager.initializeConnection()

            const healthCheck = await infrastructureMonitor.getHealthCheckEndpoint()

            expect(healthCheck).toEqual({
                status: 'healthy',
                timestamp: expect.any(String),
                services: {
                    redis: {
                        status: 'connected',
                        responseTime: expect.any(Number),
                        details: {
                            connectionType: 'standard',
                            memoryUsage: 2048,
                            uptime: 7200
                        }
                    },
                    csp: {
                        status: 'ok',
                        violationCount: 0,
                        criticalViolations: 0
                    }
                },
                version: expect.any(String),
                uptime: expect.any(Number)
            })
        })

        it('should indicate unhealthy status in health check', async () => {
            // No Redis configuration
            delete process.env.REDIS_URL
            const manager = new RedisConnectionManager()
            const monitor = new InfrastructureMonitor(manager, violationHandler)

            // Add critical violation
            violationHandler.handleViolation({
                blockedURI: 'javascript:alert(1)',
                violatedDirective: 'script-src',
                originalPolicy: "script-src 'self'",
                timestamp: new Date()
            })

            const healthCheck = await monitor.getHealthCheckEndpoint()

            expect(healthCheck.status).toBe('unhealthy')
            expect(healthCheck.services.redis.status).toBe('disconnected')
            expect(healthCheck.services.csp.status).toBe('critical')
            expect(healthCheck.services.csp.criticalViolations).toBe(1)
        })
    })

    describe('Performance and Monitoring', () => {
        it('should track infrastructure performance metrics', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            await redisManager.initializeConnection()

            const startTime = Date.now()

            // Perform multiple health checks
            for (let i = 0; i < 5; i++) {
                await infrastructureMonitor.monitorRedisHealth()
            }

            const endTime = Date.now()
            const totalTime = endTime - startTime

            // Health checks should be reasonably fast
            expect(totalTime).toBeLessThan(1000)

            const metrics = await infrastructureMonitor.getHealthMetrics()
            expect(metrics.redis.latency).toBeGreaterThanOrEqual(0)
            expect(metrics.redis.latency).toBeLessThan(100) // Should be fast for local Redis
        })

        it('should handle concurrent health monitoring', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            await redisManager.initializeConnection()

            // Run multiple concurrent health checks
            const promises = Array.from({ length: 10 }, () =>
                infrastructureMonitor.checkInfrastructureHealth()
            )

            const results = await Promise.all(promises)

            // All should complete successfully
            results.forEach(result => {
                expect(result.overall).toBeDefined()
                expect(result.redis).toBeDefined()
                expect(result.csp).toBeDefined()
            })
        })

        it('should provide infrastructure monitoring summary', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'
            await redisManager.initializeConnection()

            // Add some violations and monitor over time
            const violations = [
                {
                    blockedURI: 'https://example.com/script.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                },
                {
                    blockedURI: 'https://checkout.razorpay.com/v1/checkout.js',
                    violatedDirective: 'script-src',
                    originalPolicy: "script-src 'self'",
                    timestamp: new Date()
                }
            ]

            violations.forEach(violation => {
                violationHandler.handleViolation(violation)
            })

            const summary = await infrastructureMonitor.getMonitoringSummary()

            expect(summary).toEqual({
                period: '24h',
                redis: {
                    availability: expect.any(Number),
                    averageLatency: expect.any(Number),
                    connectionFailures: 0
                },
                csp: {
                    totalViolations: 2,
                    razorpayViolations: 1,
                    criticalViolations: 0,
                    topViolatedDirectives: expect.any(Array)
                },
                alerts: {
                    total: expect.any(Number),
                    critical: expect.any(Number),
                    resolved: expect.any(Number)
                },
                recommendations: expect.any(Array)
            })
        })
    })
})