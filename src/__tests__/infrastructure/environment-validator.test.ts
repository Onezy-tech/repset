/**
 * Unit tests for Environment Configuration Validator
 * 
 * Tests environment validator with various configuration scenarios,
 * validation logic, and error reporting.
 */

import {
    EnvironmentValidator,
    getEnvironmentValidator,
    isEnvironmentProductionReady,
    validateEnvironment,
    validatePaymentEnvironment,
    validateRedisEnvironment
} from '@/server/config/environmentValidator'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('EnvironmentValidator', () => {
    let validator: EnvironmentValidator
    let originalEnv: NodeJS.ProcessEnv

    beforeEach(() => {
        // Save original environment
        originalEnv = { ...process.env }

        // Clear all environment variables
        Object.keys(process.env).forEach(key => {
            if (key.startsWith('REDIS_') ||
                key.startsWith('UPSTASH_') ||
                key.startsWith('RAZORPAY_') ||
                key.startsWith('NEXT_PUBLIC_') ||
                key.startsWith('CLERK_') ||
                key.startsWith('NEXTAUTH_') ||
                key === 'DATABASE_URL' ||
                key === 'NODE_ENV' ||
                key === 'OPENAI_API_KEY') {
                delete process.env[key]
            }
        })

        validator = new EnvironmentValidator()
        vi.clearAllMocks()
    })

    afterEach(() => {
        // Restore original environment
        process.env = originalEnv
    })

    describe('Constructor and Initialization', () => {
        it('should initialize without throwing errors', () => {
            expect(() => new EnvironmentValidator()).not.toThrow()
        })

        it('should return same instance from singleton', () => {
            const validator1 = getEnvironmentValidator()
            const validator2 = getEnvironmentValidator()

            expect(validator1).toBe(validator2)
        })
    })

    describe('Redis Environment Validation', () => {
        it('should detect missing Redis configuration', () => {
            const result = validator.validateRedisEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.connectionType).toBe('none')
            expect(result.hasValidConfiguration).toBe(false)
            expect(result.missingVariables).toContain('REDIS_URL or REDIS_HOST or UPSTASH_REDIS_REST_URL')
            expect(result.errors).toContain('No Redis configuration found')
        })

        it('should validate standard Redis URL configuration', () => {
            process.env.REDIS_URL = 'redis://localhost:6379'

            const result = validator.validateRedisEnvironment()

            expect(result.isValid).toBe(true)
            expect(result.connectionType).toBe('standard')
            expect(result.hasValidConfiguration).toBe(true)
            expect(result.missingVariables).toHaveLength(0)
            expect(result.errors).toHaveLength(0)
        })

        it('should validate standard Redis host/port configuration', () => {
            process.env.REDIS_HOST = 'localhost'
            process.env.REDIS_PORT = '6379'

            const result = validator.validateRedisEnvironment()

            expect(result.isValid).toBe(true)
            expect(result.connectionType).toBe('standard')
            expect(result.hasValidConfiguration).toBe(true)
        })

        it('should validate Upstash Redis configuration', () => {
            process.env.UPSTASH_REDIS_REST_URL = 'https://redis-12345.upstash.io'
            process.env.UPSTASH_REDIS_REST_TOKEN = 'AXXXASQjMgIjOiJIUzI1NiIsInR5cCI6IkpXVCJ9'

            const result = validator.validateRedisEnvironment()

            expect(result.isValid).toBe(true)
            expect(result.connectionType).toBe('upstash')
            expect(result.hasValidConfiguration).toBe(true)
        })

        it('should detect invalid Redis URL format', () => {
            process.env.REDIS_URL = 'invalid-url'

            const result = validator.validateRedisEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.invalidVariables).toContain('REDIS_URL')
            expect(result.errors).toContain('REDIS_URL is not a valid URL format')
        })

        it('should detect invalid Redis URL protocol', () => {
            process.env.REDIS_URL = 'http://localhost:6379'

            const result = validator.validateRedisEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.invalidVariables).toContain('REDIS_URL')
            expect(result.errors).toContain('REDIS_URL must use redis:// or rediss:// protocol')
        })

        it('should detect invalid Redis port', () => {
            process.env.REDIS_HOST = 'localhost'
            process.env.REDIS_PORT = '99999'

            const result = validator.validateRedisEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.invalidVariables).toContain('REDIS_PORT')
            expect(result.errors).toContain('REDIS_PORT must be a valid port number (1-65535)')
        })

        it('should detect invalid Redis database number', () => {
            process.env.REDIS_HOST = 'localhost'
            process.env.REDIS_DB = '20'

            const result = validator.validateRedisEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.invalidVariables).toContain('REDIS_DB')
            expect(result.errors).toContain('REDIS_DB must be a valid database number (0-15)')
        })

        it('should detect incomplete Upstash configuration', () => {
            process.env.UPSTASH_REDIS_REST_URL = 'https://redis-12345.upstash.io'
            // Missing token

            const result = validator.validateRedisEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.missingVariables).toContain('UPSTASH_REDIS_REST_TOKEN')
            expect(result.errors.some(error => error.includes('UPSTASH_REDIS_REST_TOKEN is required'))).toBe(true)
        })

        it('should warn about missing Redis password', () => {
            process.env.REDIS_HOST = 'localhost'

            const result = validator.validateRedisEnvironment()

            expect(result.warnings).toContain('REDIS_PASSWORD not set - ensure Redis server allows unauthenticated connections')
        })

        it('should validate Upstash URL format', () => {
            process.env.UPSTASH_REDIS_REST_URL = 'https://not-upstash.com'
            process.env.UPSTASH_REDIS_REST_TOKEN = 'valid-token-12345'

            const result = validator.validateRedisEnvironment()

            // Should be valid configuration but may have warnings
            expect(result.isValid).toBe(true)
            expect(result.connectionType).toBe('upstash')
        })

        it('should detect short Upstash token', () => {
            process.env.UPSTASH_REDIS_REST_URL = 'https://redis-12345.upstash.io'
            process.env.UPSTASH_REDIS_REST_TOKEN = 'short'

            const result = validator.validateRedisEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.invalidVariables).toContain('UPSTASH_REDIS_REST_TOKEN')
            expect(result.errors).toContain('UPSTASH_REDIS_REST_TOKEN appears to be too short')
        })

        it('should provide setup recommendations', () => {
            const result = validator.validateRedisEnvironment()

            expect(result.recommendedSetup).toContain('Choose one of the following Redis setup options:')
            expect(result.recommendedSetup).toContain('1. Standard Redis: Set REDIS_URL or REDIS_HOST/REDIS_PORT')
            expect(result.recommendedSetup).toContain('2. Upstash Redis: Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN')
        })
    })

    describe('Payment Environment Validation', () => {
        beforeEach(() => {
            process.env.NEXT_PUBLIC_ENABLE_PAYMENTS = 'true'
        })

        it('should skip validation when payments are disabled', () => {
            process.env.NEXT_PUBLIC_ENABLE_PAYMENTS = 'false'

            const result = validator.validatePaymentEnvironment()

            expect(result.warnings).toContain('Payments are disabled (NEXT_PUBLIC_ENABLE_PAYMENTS=false)')
            expect(result.razorpayConfigured).toBe(false)
        })

        it('should validate complete Razorpay configuration', () => {
            process.env.RAZORPAY_KEY_ID = 'rzp_test_1234567890abcd'
            process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_1234567890abcdef'
            process.env.RAZORPAY_WEBHOOK_SECRET = 'webhook_secret_1234567890'

            const result = validator.validatePaymentEnvironment()

            expect(result.isValid).toBe(true)
            expect(result.razorpayConfigured).toBe(true)
            expect(result.webhookConfigured).toBe(true)
            expect(result.testMode).toBe(true)
        })

        it('should detect missing Razorpay key ID', () => {
            process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_1234567890abcdef'

            const result = validator.validatePaymentEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.missingVariables).toContain('RAZORPAY_KEY_ID')
            expect(result.errors).toContain('RAZORPAY_KEY_ID is required for payment processing')
        })

        it('should detect invalid Razorpay key ID format', () => {
            process.env.RAZORPAY_KEY_ID = 'invalid_key_format'
            process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_1234567890abcdef'

            const result = validator.validatePaymentEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.invalidVariables).toContain('RAZORPAY_KEY_ID')
            expect(result.errors).toContain('RAZORPAY_KEY_ID should start with "rzp_"')
        })

        it('should detect test vs live mode correctly', () => {
            // Test mode
            process.env.RAZORPAY_KEY_ID = 'rzp_test_1234567890abcd'
            process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_1234567890abcdef'

            let result = validator.validatePaymentEnvironment()
            expect(result.testMode).toBe(true)
            expect(result.warnings).toContain('Using Razorpay test mode (rzp_test_)')

            // Live mode
            process.env.RAZORPAY_KEY_ID = 'rzp_live_1234567890abcd'

            result = validator.validatePaymentEnvironment()
            expect(result.testMode).toBe(false)
            expect(result.warnings).toContain('Using Razorpay live mode - ensure proper security measures')
        })

        it('should detect short Razorpay key secret', () => {
            process.env.RAZORPAY_KEY_ID = 'rzp_test_1234567890abcd'
            process.env.RAZORPAY_KEY_SECRET = 'short'

            const result = validator.validatePaymentEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.invalidVariables).toContain('RAZORPAY_KEY_SECRET')
            expect(result.errors).toContain('RAZORPAY_KEY_SECRET appears to be too short')
        })

        it('should warn about missing webhook secret', () => {
            process.env.RAZORPAY_KEY_ID = 'rzp_test_1234567890abcd'
            process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_1234567890abcdef'

            const result = validator.validatePaymentEnvironment()

            expect(result.webhookConfigured).toBe(false)
            expect(result.warnings).toContain('RAZORPAY_WEBHOOK_SECRET not set - webhook verification will be disabled')
        })

        it('should detect security issues in production', () => {
            process.env.NODE_ENV = 'production'
            process.env.RAZORPAY_KEY_ID = 'rzp_test_1234567890abcd' // Test key in production
            process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_1234567890abcdef'

            const result = validator.validatePaymentEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.securityIssues).toContain('Using test Razorpay keys in production environment')
            expect(result.errors).toContain('Production environment should use live Razorpay keys')
        })

        it('should require webhook secret in production', () => {
            process.env.NODE_ENV = 'production'
            process.env.RAZORPAY_KEY_ID = 'rzp_live_1234567890abcd'
            process.env.RAZORPAY_KEY_SECRET = 'live_key_secret_1234567890abcdef'

            const result = validator.validatePaymentEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.securityIssues).toContain('Webhook secret not configured in production')
            expect(result.errors).toContain('RAZORPAY_WEBHOOK_SECRET is required in production for security')
        })
    })

    describe('Database Environment Validation', () => {
        it('should detect missing database URL', () => {
            const result = validator.validateEnvironment()

            expect(result.database.isValid).toBe(false)
            expect(result.database.missingVariables).toContain('DATABASE_URL')
            expect(result.database.errors).toContain('DATABASE_URL is required for database connection')
        })

        it('should validate correct PostgreSQL URL', () => {
            process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/mydb'

            const result = validator.validateEnvironment()

            expect(result.database.isValid).toBe(true)
            expect(result.database.errors).toHaveLength(0)
        })

        it('should detect invalid database URL protocol', () => {
            process.env.DATABASE_URL = 'mysql://user:pass@localhost:3306/mydb'

            const result = validator.validateEnvironment()

            expect(result.database.isValid).toBe(false)
            expect(result.database.invalidVariables).toContain('DATABASE_URL')
            expect(result.database.errors).toContain('DATABASE_URL must use postgresql:// or postgres:// protocol')
        })

        it('should detect malformed database URL', () => {
            process.env.DATABASE_URL = 'not-a-url'

            const result = validator.validateEnvironment()

            expect(result.database.isValid).toBe(false)
            expect(result.database.invalidVariables).toContain('DATABASE_URL')
            expect(result.database.errors).toContain('DATABASE_URL is not a valid URL format')
        })

        it('should warn about missing database name', () => {
            process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/'

            const result = validator.validateEnvironment()

            expect(result.database.warnings).toContain('DATABASE_URL does not specify a database name')
        })
    })

    describe('Authentication Environment Validation', () => {
        it('should validate complete Clerk configuration', () => {
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_test_1234567890abcdef'
            process.env.CLERK_WEBHOOK_SECRET = 'whsec_1234567890abcdef'

            const result = validator.validateEnvironment()

            expect(result.auth.isValid).toBe(true)
            expect(result.auth.errors).toHaveLength(0)
        })

        it('should detect missing Clerk publishable key', () => {
            process.env.CLERK_SECRET_KEY = 'sk_test_1234567890abcdef'

            const result = validator.validateEnvironment()

            expect(result.auth.isValid).toBe(false)
            expect(result.auth.missingVariables).toContain('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY')
            expect(result.auth.errors).toContain('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is required for authentication')
        })

        it('should detect invalid Clerk key formats', () => {
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'invalid_format'
            process.env.CLERK_SECRET_KEY = 'invalid_format'

            const result = validator.validateEnvironment()

            expect(result.auth.isValid).toBe(false)
            expect(result.auth.invalidVariables).toContain('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY')
            expect(result.auth.invalidVariables).toContain('CLERK_SECRET_KEY')
            expect(result.auth.errors).toContain('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY should start with "pk_"')
            expect(result.auth.errors).toContain('CLERK_SECRET_KEY should start with "sk_"')
        })

        it('should warn about missing webhook secret', () => {
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_test_1234567890abcdef'

            const result = validator.validateEnvironment()

            expect(result.auth.warnings).toContain('CLERK_WEBHOOK_SECRET not set - webhook verification will be disabled')
        })

        it('should validate NextAuth configuration', () => {
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_test_1234567890abcdef'
            process.env.NEXTAUTH_URL = 'https://example.com'
            process.env.NEXTAUTH_SECRET = 'very-long-secret-key-for-nextauth-security'

            const result = validator.validateEnvironment()

            expect(result.auth.isValid).toBe(true)
        })

        it('should detect invalid NextAuth URL', () => {
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_test_1234567890abcdef'
            process.env.NEXTAUTH_URL = 'not-a-url'

            const result = validator.validateEnvironment()

            expect(result.auth.isValid).toBe(false)
            expect(result.auth.invalidVariables).toContain('NEXTAUTH_URL')
            expect(result.auth.errors).toContain('NEXTAUTH_URL is not a valid URL')
        })

        it('should warn about short NextAuth secret', () => {
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_test_1234567890abcdef'
            process.env.NEXTAUTH_SECRET = 'short'

            const result = validator.validateEnvironment()

            expect(result.auth.warnings).toContain('NEXTAUTH_SECRET should be at least 32 characters long')
        })
    })

    describe('General Environment Validation', () => {
        it('should validate NODE_ENV values', () => {
            process.env.NODE_ENV = 'development'

            const result = validator.validateEnvironment()

            expect(result.general.isValid).toBe(true)
        })

        it('should warn about non-standard NODE_ENV', () => {
            process.env.NODE_ENV = 'custom'

            const result = validator.validateEnvironment()

            expect(result.general.warnings).toContain('NODE_ENV="custom" is not a standard value (development, production, test)')
        })

        it('should validate app URL', () => {
            process.env.NEXT_PUBLIC_APP_URL = 'https://example.com'

            const result = validator.validateEnvironment()

            expect(result.general.isValid).toBe(true)
        })

        it('should detect invalid app URL', () => {
            process.env.NEXT_PUBLIC_APP_URL = 'not-a-url'

            const result = validator.validateEnvironment()

            expect(result.general.isValid).toBe(false)
            expect(result.general.invalidVariables).toContain('NEXT_PUBLIC_APP_URL')
            expect(result.general.errors).toContain('NEXT_PUBLIC_APP_URL is not a valid URL')
        })

        it('should warn about invalid OpenAI API key format', () => {
            process.env.OPENAI_API_KEY = 'invalid-key-format'

            const result = validator.validateEnvironment()

            expect(result.general.warnings).toContain('OPENAI_API_KEY does not start with "sk-" - may be invalid')
        })
    })

    describe('Complete Environment Validation', () => {
        it('should validate complete valid environment', () => {
            // Set up complete valid environment
            process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/mydb'
            process.env.REDIS_URL = 'redis://localhost:6379'
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_test_1234567890abcdef'
            process.env.NEXT_PUBLIC_ENABLE_PAYMENTS = 'true'
            process.env.RAZORPAY_KEY_ID = 'rzp_test_1234567890abcd'
            process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_1234567890abcdef'
            process.env.NODE_ENV = 'development'

            const result = validator.validateEnvironment()

            expect(result.isValid).toBe(true)
            expect(result.summary.totalErrors).toBe(0)
        })

        it('should detect critical issues', () => {
            // Missing database configuration
            const result = validator.validateEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.summary.criticalIssues).toContain('Database configuration is invalid - application cannot start')
            expect(result.summary.criticalIssues).toContain('Authentication configuration is invalid - users cannot sign in')
        })

        it('should provide setup instructions', () => {
            const result = validator.validateEnvironment()

            expect(result.summary.setupInstructions).toContain('Configure Database: Set valid DATABASE_URL')
            expect(result.summary.setupInstructions).toContain('Configure Authentication: Set Clerk keys (NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY)')
        })

        it('should count errors and warnings correctly', () => {
            process.env.DATABASE_URL = 'invalid-url'
            process.env.REDIS_HOST = 'localhost'
            process.env.REDIS_PORT = '99999'

            const result = validator.validateEnvironment()

            expect(result.summary.totalErrors).toBeGreaterThan(0)
            expect(result.summary.totalWarnings).toBeGreaterThan(0)
        })
    })

    describe('Production Readiness Check', () => {
        beforeEach(() => {
            process.env.NODE_ENV = 'production'
        })

        it('should pass production readiness with valid configuration', () => {
            // Set up production-ready environment
            process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/mydb'
            process.env.REDIS_URL = 'redis://localhost:6379'
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_live_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_live_1234567890abcdef'
            process.env.NEXT_PUBLIC_ENABLE_PAYMENTS = 'true'
            process.env.RAZORPAY_KEY_ID = 'rzp_live_1234567890abcd'
            process.env.RAZORPAY_KEY_SECRET = 'live_key_secret_1234567890abcdef'
            process.env.RAZORPAY_WEBHOOK_SECRET = 'webhook_secret_1234567890'

            const isReady = validator.isProductionReady()

            expect(isReady).toBe(true)
        })

        it('should fail production readiness with test keys', () => {
            process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/mydb'
            process.env.REDIS_URL = 'redis://localhost:6379'
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_live_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_live_1234567890abcdef'
            process.env.NEXT_PUBLIC_ENABLE_PAYMENTS = 'true'
            process.env.RAZORPAY_KEY_ID = 'rzp_test_1234567890abcd' // Test key in production
            process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_1234567890abcdef'

            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { })

            const isReady = validator.isProductionReady()

            expect(isReady).toBe(false)
            expect(consoleSpy).toHaveBeenCalledWith(
                'Production readiness check failed:',
                expect.arrayContaining(['Using test payment keys in production'])
            )

            consoleSpy.mockRestore()
        })

        it('should fail production readiness without Redis', () => {
            process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/mydb'
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_live_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_live_1234567890abcdef'

            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { })

            const isReady = validator.isProductionReady()

            expect(isReady).toBe(false)
            expect(consoleSpy).toHaveBeenCalledWith(
                'Production readiness check failed:',
                expect.arrayContaining(['Redis not configured'])
            )

            consoleSpy.mockRestore()
        })
    })

    describe('Logging and Reporting', () => {
        it('should log validation results correctly', () => {
            const consoleSpy = {
                info: vi.spyOn(console, 'info').mockImplementation(() => { }),
                warn: vi.spyOn(console, 'warn').mockImplementation(() => { }),
                error: vi.spyOn(console, 'error').mockImplementation(() => { })
            }

            // Set up environment with some issues
            process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/mydb'
            process.env.REDIS_HOST = 'localhost' // Missing port, will warn

            const result = validator.validateEnvironment()
            validator.logValidationResults(result)

            expect(consoleSpy.error).toHaveBeenCalledWith(
                '❌ Environment validation failed',
                expect.any(Object)
            )

            Object.values(consoleSpy).forEach(spy => spy.mockRestore())
        })

        it('should log successful validation', () => {
            const consoleSpy = vi.spyOn(console, 'info').mockImplementation(() => { })

            // Set up complete valid environment
            process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/mydb'
            process.env.REDIS_URL = 'redis://localhost:6379'
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_1234567890abcdef'
            process.env.CLERK_SECRET_KEY = 'sk_test_1234567890abcdef'
            process.env.NODE_ENV = 'development'

            const result = validator.validateEnvironment()
            validator.logValidationResults(result)

            expect(consoleSpy).toHaveBeenCalledWith(
                '✅ Environment validation passed',
                expect.any(Object)
            )

            consoleSpy.mockRestore()
        })
    })

    describe('Helper Functions', () => {
        it('should validate environment through helper function', () => {
            const result = validateEnvironment()

            expect(result).toBeDefined()
            expect(result.isValid).toBeDefined()
            expect(result.summary).toBeDefined()
        })

        it('should validate Redis environment through helper function', () => {
            const result = validateRedisEnvironment()

            expect(result).toBeDefined()
            expect(result.connectionType).toBeDefined()
            expect(result.hasValidConfiguration).toBeDefined()
        })

        it('should validate payment environment through helper function', () => {
            const result = validatePaymentEnvironment()

            expect(result).toBeDefined()
            expect(result.razorpayConfigured).toBeDefined()
            expect(result.webhookConfigured).toBeDefined()
        })

        it('should check production readiness through helper function', () => {
            const isReady = isEnvironmentProductionReady()

            expect(typeof isReady).toBe('boolean')
        })
    })

    describe('Edge Cases and Error Handling', () => {
        it('should handle missing environment variables gracefully', () => {
            // Clear all environment variables
            const originalEnv = process.env
            process.env = {}

            expect(() => validator.validateEnvironment()).not.toThrow()

            process.env = originalEnv
        })

        it('should handle malformed environment variables', () => {
            process.env.REDIS_HOST = 'localhost'  // Need host for port validation
            process.env.REDIS_PORT = 'not-a-number'
            process.env.REDIS_DB = 'not-a-number'

            const result = validator.validateRedisEnvironment()

            expect(result.isValid).toBe(false)
            expect(result.invalidVariables).toContain('REDIS_PORT')
            expect(result.invalidVariables).toContain('REDIS_DB')
        })

        it('should get missing variables across all categories', () => {
            const missing = validator.getMissingVariables()

            expect(Array.isArray(missing)).toBe(true)
            expect(missing.length).toBeGreaterThan(0)
        })
    })
})