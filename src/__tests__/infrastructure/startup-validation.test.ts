/**
 * Tests for Startup Behavior with Various Configuration Scenarios
 * 
 * Tests startup behavior with various configuration scenarios,
 * environment validation, and application initialization.
 */

import { CSPConfigManager } from '@/lib/csp/csp-config'
import { EnvironmentValidator } from '@/server/config/environmentValidator'
import { RedisConnectionManager } from '@/server/services/cache/redisManager'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Mock process.exit to prevent actual exit during tests
const mockExit = vi.spyOn(process, 'exit').mockImplementation(() => {
    throw new Error('process.exit called')
})

describe('Startup Validation Tests', () => {
    let originalEnv: NodeJS.ProcessEnv
    let consoleSpy: {
        info: any
        warn: any
        error: any
    }

    beforeEach(() => {
        // Save original environment
        originalEnv = { ...process.env }

        // Clear environment variables
        Object.keys(process.env).forEach(key => {
            if (key.startsWith('REDIS_') ||
                key.startsWith('UPSTASH_') ||
                key.startsWith('RAZORPAY_') ||
                key.startsWith('NEXT_PUBLIC_') ||
                key.startsWith('CLERK_') ||
                key.startsWith('NEXTAUTH_') ||
                key === 'DATABASE_URL' ||
                key === 'OPENAI_API_KEY') {
                delete process.env[key]
            }
        })

        // Mock console methods
        consoleSpy = {
            info: vi.spyOn(console, 'info').mockImplementation(() => { }),
            warn: vi.spyOn(console, 'warn').mockImplementation(() => { }),
            error: vi.spyOn(console, 'error').mockImplementation(() => { })
        }

        vi.clearAllMocks()
    })

    afterEach(() => {
        // Restore original environment
        process.env = originalEnv
        Object.values(consoleSpy).forEach(spy => spy.mockRestore())
        mockExit.mockClear()
    })

    describe('Application Startup Validation', () => {
        it('should validate environment on startup and continue with valid configuration', () => {
            // Set up valid environment
            process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/mydb'
            process.env.REDIS_URL = 'redis://localhost:6379'
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_test_1234567890abcdef'
            process.env.NODE_ENV = 'development'

            const validator = new EnvironmentValidator()
            const result = validator.validateEnvironment()

            expect(result.isValid).toBe(true)
            expect(result.summary.totalErrors).toBe(0)

            // Should log successful validation
            validator.logValidationResults(result)
            expect(consoleSpy.info).toHaveBeenCalledWith(
                '✅ Environment validation passed',
                expect.any(Object)
            )
        })

        it('should fail startup with missing critical configuration', () => {
            // Missing DATABASE_URL (critical)
            const validator = new EnvironmentValidator()
            const result = validator.validateEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.summary.criticalIssues).toContain(
                'Database configuration is invalid - application cannot start'
            )

            // Should log validation failure
            validator.logValidationResults(result)
            expect(consoleSpy.error).toHaveBeenCalledWith(
                '❌ Environment validation failed',
                expect.any(Object)
            )
        })

        it('should provide setup instructions for missing configuration', () => {
            const validator = new EnvironmentValidator()
            const result = validator.validateEnvironment()

            expect(result.summary.setupInstructions).toContain(
                'Configure Database: Set valid DATABASE_URL'
            )
            expect(result.summary.setupInstructions).toContain(
                'Configure Authentication: Set Clerk keys (NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY)'
            )

            validator.logValidationResults(result)
            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Setup Instructions:',
                expect.arrayContaining([
                    expect.stringContaining('Configure Database'),
                    expect.stringContaining('Configure Authentication')
                ])
            )
        })

        it('should handle graceful startup with warnings', () => {
            // Valid but incomplete configuration
            process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/mydb'
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_test_1234567890abcdef'
            // Missing Redis - should warn but not fail

            const validator = new EnvironmentValidator()
            const result = validator.validateEnvironment()

            expect(result.isValid).toBe(true) // Can start without Redis
            expect(result.summary.totalWarnings).toBeGreaterThan(0)

            validator.logValidationResults(result)
            expect(consoleSpy.warn).toHaveBeenCalledWith(
                'Environment validation completed with warnings:',
                expect.any(Array)
            )
        })
    })

    describe('Redis Configuration Startup Tests', () => {
        it('should start successfully with valid Redis configuration', async () => {
            process.env.REDIS_URL = 'redis://localhost:6379'

            const redisManager = new RedisConnectionManager()
            const validation = redisManager.validateRedisConfig()

            expect(validation.isValid).toBe(true)
            expect(validation.errors).toHaveLength(0)

            // Should not log configuration errors
            expect(consoleSpy.error).not.toHaveBeenCalledWith(
                expect.stringContaining('Redis configuration'),
                expect.any(Object)
            )
        })

        it('should start in fallback mode with missing Redis configuration', async () => {
            // No Redis configuration
            const redisManager = new RedisConnectionManager()
            const validation = redisManager.validateRedisConfig()

            expect(validation.isValid).toBe(false)
            expect(validation.connectionType).toBe('none')

            // Should log warning about fallback mode
            expect(consoleSpy.warn).toHaveBeenCalledWith(
                'Redis configuration validation failed:',
                expect.objectContaining({
                    errors: expect.arrayContaining([
                        'No Redis configuration found. Please set REDIS_URL, REDIS_HOST, or Upstash credentials'
                    ])
                })
            )
        })

        it('should fail startup with invalid Redis configuration', () => {
            process.env.REDIS_URL = 'invalid-url-format'

            const redisManager = new RedisConnectionManager()
            const validation = redisManager.validateRedisConfig()

            expect(validation.isValid).toBe(false)
            expect(validation.invalidVariables).toContain('REDIS_URL')
            expect(validation.errors).toContain('REDIS_URL format is invalid')
        })

        it('should validate Upstash Redis configuration on startup', () => {
            process.env.UPSTASH_REDIS_REST_URL = 'https://redis-12345.upstash.io'
            process.env.UPSTASH_REDIS_REST_TOKEN = 'AXXXASQjMgIjOiJIUzI1NiIsInR5cCI6IkpXVCJ9'

            const redisManager = new RedisConnectionManager()
            const validation = redisManager.validateRedisConfig()

            expect(validation.isValid).toBe(true)
            expect(validation.connectionType).toBe('upstash')
            expect(validation.errors).toHaveLength(0)
        })
    })

    describe('Payment Configuration Startup Tests', () => {
        beforeEach(() => {
            process.env.NEXT_PUBLIC_ENABLE_PAYMENTS = 'true'
        })

        it('should start successfully with complete payment configuration', () => {
            process.env.RAZORPAY_KEY_ID = 'rzp_test_1234567890abcd'
            process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_1234567890abcdef'
            process.env.RAZORPAY_WEBHOOK_SECRET = 'webhook_secret_1234567890'

            const validator = new EnvironmentValidator()
            const result = validator.validatePaymentEnvironment()

            expect(result.isValid).toBe(true)
            expect(result.razorpayConfigured).toBe(true)
            expect(result.webhookConfigured).toBe(true)
        })

        it('should warn about missing payment configuration in development', () => {
            process.env.NODE_ENV = 'development'
            // Missing Razorpay configuration

            const validator = new EnvironmentValidator()
            const result = validator.validatePaymentEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.errors).toContain('RAZORPAY_KEY_ID is required for payment processing')

            validator.logValidationResults(validator.validateEnvironment())
            expect(consoleSpy.warn).toHaveBeenCalledWith(
                'Payment configuration incomplete - payment processing will be disabled',
                expect.any(Object)
            )
        })

        it('should fail startup with invalid payment configuration in production', () => {
            process.env.NODE_ENV = 'production'
            process.env.RAZORPAY_KEY_ID = 'rzp_test_1234567890abcd' // Test key in production
            process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_1234567890abcdef'

            const validator = new EnvironmentValidator()
            const result = validator.validatePaymentEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.securityIssues).toContain('Using test Razorpay keys in production environment')
            expect(result.errors).toContain('Production environment should use live Razorpay keys')
        })

        it('should skip payment validation when payments are disabled', () => {
            process.env.NEXT_PUBLIC_ENABLE_PAYMENTS = 'false'

            const validator = new EnvironmentValidator()
            const result = validator.validatePaymentEnvironment()

            expect(result.warnings).toContain('Payments are disabled (NEXT_PUBLIC_ENABLE_PAYMENTS=false)')
            expect(result.razorpayConfigured).toBe(false)
        })
    })

    describe('CSP Configuration Startup Tests', () => {
        it('should initialize CSP configuration with Razorpay domains', () => {
            const cspManager = new CSPConfigManager()
            const config = cspManager.getConfig()

            // Should include Razorpay domains by default
            expect(config['script-src']).toContain('https://checkout.razorpay.com')
            expect(config['connect-src']).toContain('https://api.razorpay.com')
            expect(config['frame-src']).toContain('https://api.razorpay.com')
        })

        it('should validate CSP security on startup', () => {
            const cspManager = new CSPConfigManager()
            const validation = cspManager.validateCSPConfig()

            expect(validation.isValid).toBe(true)
            expect(validation.vulnerabilities).toHaveLength(0)

            // Should have secure defaults
            const config = cspManager.getConfig()
            expect(config['object-src']).toContain("'none'")
            expect(config['base-uri']).toContain("'self'")
        })

        it('should detect CSP configuration issues on startup', () => {
            // Create CSP config without Razorpay domains
            const unsafeConfig = {
                'default-src': ["'self'"],
                'script-src': ["'self'"], // Missing Razorpay
                'script-src-elem': ["'self'"],
                'connect-src': ["'self'"], // Missing Razorpay
                'frame-src': ["'self'"],
                'style-src': ["'self'"],
                'img-src': ["'self'"],
                'font-src': ["'self'"],
                'worker-src': ["'self'"],
                'object-src': ["'self'"], // Should be 'none'
                'base-uri': ["'self'"],
                'form-action': ["'self'"],
                'report-uri': ['/api/csp-violation']
            }

            const cspManager = new CSPConfigManager(unsafeConfig)
            const validation = cspManager.validateCSPConfig()

            expect(validation.isValid).toBe(false)
            expect(validation.vulnerabilities).toContain("object-src should be set to 'none' for security")
        })
    })

    describe('Development Environment Setup Tests', () => {
        beforeEach(() => {
            process.env.NODE_ENV = 'development'
        })

        it('should provide development setup guidance', () => {
            const validator = new EnvironmentValidator()
            const result = validator.validateEnvironment()

            if (!result.isValid) {
                validator.logValidationResults(result)

                expect(consoleSpy.info).toHaveBeenCalledWith(
                    'Development Environment Setup Guide:',
                    expect.arrayContaining([
                        expect.stringContaining('Database'),
                        expect.stringContaining('Authentication'),
                        expect.stringContaining('Redis')
                    ])
                )
            }
        })

        it('should allow test keys in development', () => {
            process.env.NEXT_PUBLIC_ENABLE_PAYMENTS = 'true'
            process.env.RAZORPAY_KEY_ID = 'rzp_test_1234567890abcd'
            process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_1234567890abcdef'

            const validator = new EnvironmentValidator()
            const result = validator.validatePaymentEnvironment()

            expect(result.isValid).toBe(true)
            expect(result.testMode).toBe(true)
            expect(result.warnings).toContain('Using Razorpay test mode (rzp_test_)')
        })

        it('should validate development CSP configuration', () => {
            const cspManager = new CSPConfigManager()
            const headers = cspManager.getCSPHeaders()
            const cspHeader = headers['Content-Security-Policy']

            // Should allow development domains
            expect(cspHeader).toContain("'unsafe-eval'") // For development
            expect(cspHeader).toContain("'unsafe-inline'") // For development
            expect(cspHeader).toContain('https://checkout.razorpay.com') // For payments
        })

        it('should handle missing .env file gracefully', () => {
            // Simulate missing environment variables
            const validator = new EnvironmentValidator()
            const result = validator.validateEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.summary.setupInstructions.length).toBeGreaterThan(0)

            validator.logValidationResults(result)
            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Environment file (.env) appears to be missing or incomplete',
                expect.any(Object)
            )
        })
    })

    describe('Production Readiness Tests', () => {
        beforeEach(() => {
            process.env.NODE_ENV = 'production'
        })

        it('should pass production readiness with complete configuration', () => {
            // Set up production-ready environment
            process.env.DATABASE_URL = 'postgresql://user:pass@prod-db:5432/mydb'
            process.env.REDIS_URL = 'redis://prod-redis:6379'
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_live_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_live_1234567890abcdef'
            process.env.CLERK_WEBHOOK_SECRET = 'whsec_1234567890abcdef'
            process.env.NEXT_PUBLIC_ENABLE_PAYMENTS = 'true'
            process.env.RAZORPAY_KEY_ID = 'rzp_live_1234567890abcd'
            process.env.RAZORPAY_KEY_SECRET = 'live_key_secret_1234567890abcdef'
            process.env.RAZORPAY_WEBHOOK_SECRET = 'webhook_secret_1234567890'

            const validator = new EnvironmentValidator()
            const isReady = validator.isProductionReady()

            expect(isReady).toBe(true)
        })

        it('should fail production readiness with test keys', () => {
            process.env.DATABASE_URL = 'postgresql://user:pass@prod-db:5432/mydb'
            process.env.REDIS_URL = 'redis://prod-redis:6379'
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_1234567890abcdef' // Test key
            process.env.CLERK_SECRET_KEY = 'sk_test_1234567890abcdef' // Test key
            process.env.NEXT_PUBLIC_ENABLE_PAYMENTS = 'true'
            process.env.RAZORPAY_KEY_ID = 'rzp_test_1234567890abcd' // Test key
            process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_1234567890abcdef'

            const validator = new EnvironmentValidator()
            const isReady = validator.isProductionReady()

            expect(isReady).toBe(false)
            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Production readiness check failed:',
                expect.arrayContaining([
                    'Using test authentication keys in production',
                    'Using test payment keys in production'
                ])
            )
        })

        it('should require webhook secrets in production', () => {
            process.env.DATABASE_URL = 'postgresql://user:pass@prod-db:5432/mydb'
            process.env.REDIS_URL = 'redis://prod-redis:6379'
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_live_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_live_1234567890abcdef'
            // Missing CLERK_WEBHOOK_SECRET
            process.env.NEXT_PUBLIC_ENABLE_PAYMENTS = 'true'
            process.env.RAZORPAY_KEY_ID = 'rzp_live_1234567890abcd'
            process.env.RAZORPAY_KEY_SECRET = 'live_key_secret_1234567890abcdef'
            // Missing RAZORPAY_WEBHOOK_SECRET

            const validator = new EnvironmentValidator()
            const result = validator.validateEnvironment()

            expect(result.auth.warnings).toContain('CLERK_WEBHOOK_SECRET not set - webhook verification will be disabled')
            expect(result.payment.warnings).toContain('RAZORPAY_WEBHOOK_SECRET not set - webhook verification will be disabled')

            const isReady = validator.isProductionReady()
            expect(isReady).toBe(false)
        })

        it('should validate production CSP security', () => {
            const cspManager = new CSPConfigManager()
            const validation = cspManager.validateCSPConfig()

            // Should warn about unsafe directives in production
            expect(validation.warnings).toContain("'unsafe-eval' in script-src reduces security")
            expect(validation.warnings).toContain("'unsafe-inline' in script-src reduces security")

            // But should still be valid for Razorpay integration
            expect(validation.isValid).toBe(true)
        })
    })

    describe('Configuration Error Recovery', () => {
        it('should provide specific error messages for common configuration mistakes', () => {
            // Common mistake: wrong protocol in DATABASE_URL
            process.env.DATABASE_URL = 'mysql://user:pass@localhost:3306/mydb'

            const validator = new EnvironmentValidator()
            const result = validator.validateEnvironment()

            expect(result.database.errors).toContain('DATABASE_URL must use postgresql:// or postgres:// protocol')

            validator.logValidationResults(result)
            expect(consoleSpy.error).toHaveBeenCalledWith(
                'Configuration Error - DATABASE_URL:',
                expect.objectContaining({
                    error: 'Invalid protocol (expected postgresql://)',
                    provided: 'mysql://user:pass@localhost:3306/mydb',
                    suggestion: 'Change protocol to postgresql:// or postgres://'
                })
            )
        })

        it('should provide recovery instructions for Redis configuration', () => {
            process.env.REDIS_HOST = 'localhost'
            process.env.REDIS_PORT = '99999' // Invalid port

            const validator = new EnvironmentValidator()
            const result = validator.validateRedisEnvironment()

            expect(result.errors).toContain('REDIS_PORT must be a valid port number (1-65535)')
            expect(result.recommendedSetup).toContain('Set REDIS_PORT to a valid port number (default: 6379)')
        })

        it('should suggest environment file template for missing configuration', () => {
            const validator = new EnvironmentValidator()
            const result = validator.validateEnvironment()

            if (!result.isValid) {
                validator.logValidationResults(result)

                expect(consoleSpy.info).toHaveBeenCalledWith(
                    'Environment Template (.env):',
                    expect.stringContaining('DATABASE_URL=')
                )
                expect(consoleSpy.info).toHaveBeenCalledWith(
                    'Environment Template (.env):',
                    expect.stringContaining('REDIS_URL=')
                )
            }
        })
    })

    describe('Startup Performance', () => {
        it('should complete environment validation quickly', () => {
            const startTime = Date.now()

            const validator = new EnvironmentValidator()
            validator.validateEnvironment()

            const endTime = Date.now()
            const duration = endTime - startTime

            // Validation should be fast
            expect(duration).toBeLessThan(100)
        })

        it('should handle large environment configurations efficiently', () => {
            // Set many environment variables
            for (let i = 0; i < 100; i++) {
                process.env[`TEST_VAR_${i}`] = `value_${i}`
            }

            const startTime = Date.now()

            const validator = new EnvironmentValidator()
            validator.validateEnvironment()

            const endTime = Date.now()
            const duration = endTime - startTime

            // Should still be reasonably fast
            expect(duration).toBeLessThan(200)
        })
    })
})