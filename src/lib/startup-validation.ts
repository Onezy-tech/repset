/**
 * Startup Validation
 * Validates critical service configurations on application startup
 */

import {
    getEnvironmentValidator
} from '../server/config/environmentValidator';
import { initializePermissionCache } from '../server/services/cache/permissionCache';
import { initializeRedisManager } from '../server/services/cache/redisManager';
import { getRecoveryActions, handleEnvironmentValidationErrors } from '../server/services/config/configurationErrorHandler';
import { logger } from './logger';
import { razorpayService } from './services/razorpay';

/**
 * Validation result interface
 */
interface ValidationResult {
    service: string;
    status: 'success' | 'warning' | 'error';
    message: string;
    details?: Record<string, any>;
}

/**
 * Startup configuration error
 */
class StartupConfigurationError extends Error {
    constructor(
        message: string,
        public readonly service: string,
        public readonly details?: Record<string, any>
    ) {
        super(message);
        this.name = 'StartupConfigurationError';
    }
}

/**
 * Initialize and validate cache system
 */
async function initializeAndValidateCacheSystem(): Promise<ValidationResult> {
    try {
        // Initialize Redis manager
        const redisResult = await initializeRedisManager();

        // Initialize permission cache
        await initializePermissionCache();

        return {
            service: 'Cache System',
            status: redisResult.success ? 'success' : 'warning',
            message: redisResult.success
                ? `Cache system initialized successfully (${redisResult.connectionType})`
                : `Cache system running in fallback mode: ${redisResult.error?.message}`,
            details: {
                redisConnected: redisResult.success,
                connectionType: redisResult.connectionType,
                fallbackMode: redisResult.fallbackMode
            }
        };
    } catch (error) {
        return {
            service: 'Cache System',
            status: 'warning',
            message: `Cache system initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            details: { error: error instanceof Error ? error.message : error },
        };
    }
}

/**
 * Validate Razorpay configuration and service health
 */
function validateRazorpayService(): ValidationResult {
    try {
        const healthStatus = razorpayService.getHealthStatus();

        if (!healthStatus.initialized) {
            return {
                service: 'Razorpay',
                status: 'error',
                message: 'Razorpay service failed to initialize',
                details: healthStatus.config,
            };
        }

        if (!healthStatus.config.hasKeyId || !healthStatus.config.hasKeySecret) {
            return {
                service: 'Razorpay',
                status: 'error',
                message: 'Missing required Razorpay configuration (Key ID or Key Secret)',
                details: healthStatus.config,
            };
        }

        if (!healthStatus.config.hasWebhookSecret) {
            return {
                service: 'Razorpay',
                status: 'warning',
                message: 'Razorpay webhook secret not configured - webhook verification will be disabled',
                details: healthStatus.config,
            };
        }

        return {
            service: 'Razorpay',
            status: 'success',
            message: 'Razorpay service initialized successfully',
            details: healthStatus.config,
        };
    } catch (error) {
        return {
            service: 'Razorpay',
            status: 'error',
            message: `Razorpay validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            details: { error: error instanceof Error ? error.message : error },
        };
    }
}

/**
 * Validate environment configuration
 */
function validateEnvironmentConfiguration(): ValidationResult {
    try {
        const validator = getEnvironmentValidator();
        const validation = validator.validateEnvironment();

        // Log detailed validation results
        validator.logValidationResults(validation);

        // Handle configuration errors with detailed error reporting
        const configErrors = handleEnvironmentValidationErrors(validation);

        if (!validation.isValid) {
            const criticalIssues = validation.summary.criticalIssues;
            const errorMessage = criticalIssues.length > 0
                ? `Critical configuration issues: ${criticalIssues.join(', ')}`
                : `Configuration validation failed with ${validation.summary.totalErrors} errors`;

            // Get recovery actions
            const recoveryActions = getRecoveryActions();
            const immediateActions = recoveryActions.filter(a => a.priority === 'immediate');

            return {
                service: 'Environment Configuration',
                status: 'error',
                message: errorMessage,
                details: {
                    totalErrors: validation.summary.totalErrors,
                    totalWarnings: validation.summary.totalWarnings,
                    criticalIssues: validation.summary.criticalIssues,
                    setupInstructions: validation.summary.setupInstructions,
                    configurationErrors: configErrors.length,
                    immediateActions: immediateActions.map(a => a.action),
                    categories: {
                        redis: validation.redis.isValid,
                        payment: validation.payment.isValid,
                        database: validation.database.isValid,
                        auth: validation.auth.isValid,
                        general: validation.general.isValid
                    }
                }
            };
        }

        if (validation.summary.totalWarnings > 0) {
            return {
                service: 'Environment Configuration',
                status: 'warning',
                message: `Configuration validation passed with ${validation.summary.totalWarnings} warnings`,
                details: {
                    totalWarnings: validation.summary.totalWarnings,
                    setupInstructions: validation.summary.setupInstructions,
                    configurationErrors: configErrors.length
                }
            };
        }

        return {
            service: 'Environment Configuration',
            status: 'success',
            message: 'All environment variables are properly configured',
            details: {
                categories: ['redis', 'payment', 'database', 'auth', 'general']
            }
        };
    } catch (error) {
        return {
            service: 'Environment Configuration',
            status: 'error',
            message: `Environment validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            details: { error: error instanceof Error ? error.message : error }
        };
    }
}

/**
 * Run all startup validations
 */
export async function validateStartupConfiguration(): Promise<ValidationResult[]> {
    const results: ValidationResult[] = [];

    logger.info('🚀 Starting application configuration validation');

    // First, validate environment configuration
    const envValidation = validateEnvironmentConfiguration();
    results.push(envValidation);

    // If environment validation fails critically, provide setup guidance and continue
    if (envValidation.status === 'error') {
        logger.error('❌ Environment configuration validation failed');

        if (envValidation.details?.setupInstructions) {
            logger.info('📋 Setup Instructions:', {
                instructions: envValidation.details.setupInstructions
            });
        }

        // Log development setup guidance
        logDevelopmentSetupGuidance();
    }

    // Initialize and validate cache system (with fallback behavior)
    results.push(await initializeAndValidateCacheSystem());

    // Validate Razorpay service (only if payments are enabled)
    if (process.env.NEXT_PUBLIC_ENABLE_PAYMENTS === 'true') {
        results.push(validateRazorpayService());
    } else {
        results.push({
            service: 'Razorpay',
            status: 'success',
            message: 'Payments disabled - Razorpay validation skipped',
            details: { enabled: false }
        });
    }

    // Log validation results
    results.forEach(result => {
        const logData = {
            service: result.service,
            status: result.status,
            message: result.message,
            details: result.details,
        };

        switch (result.status) {
            case 'success':
                logger.info(`✅ ${result.service} validation passed`, logData);
                break;
            case 'warning':
                logger.warn(`⚠️ ${result.service} validation warning`, logData);
                break;
            case 'error':
                logger.error(`❌ ${result.service} validation failed`, logData);
                break;
        }
    });

    // Check if any critical errors occurred
    const criticalErrors = results.filter(r => r.status === 'error');
    if (criticalErrors.length > 0) {
        logger.error('🔥 Critical configuration errors detected', {
            errorCount: criticalErrors.length,
            errors: criticalErrors.map(e => ({ service: e.service, message: e.message })),
        });

        // In development, provide helpful guidance
        if (process.env.NODE_ENV === 'development') {
            logger.info('💡 Development Mode: Application will continue with fallback behavior where possible');
        }
    } else {
        logger.info('✅ Application configuration validation completed successfully');
    }

    return results;
}

/**
 * Log development setup guidance
 */
function logDevelopmentSetupGuidance(): void {
    if (process.env.NODE_ENV !== 'development') return;

    logger.info('🛠️ Development Environment Setup Guide:', {
        steps: [
            '1. Copy .env.example to .env and configure required variables',
            '2. Set up Redis: Install locally or use Upstash (https://upstash.com)',
            '3. Configure Razorpay: Get keys from https://dashboard.razorpay.com',
            '4. Set up database: Configure DATABASE_URL for PostgreSQL',
            '5. Configure Clerk: Get keys from https://clerk.com',
            '6. Restart the application after configuration'
        ],
        documentation: 'See README.md for detailed setup instructions'
    });
}

/**
 * Validate configuration and throw on critical errors
 * Use this in environments where you want to fail fast on configuration issues
 */
export async function validateStartupConfigurationStrict(): Promise<void> {
    const results = await validateStartupConfiguration();
    const criticalErrors = results.filter(r => r.status === 'error');

    if (criticalErrors.length > 0) {
        const errorMessages = criticalErrors.map(e => `${e.service}: ${e.message}`).join('; ');

        // Create detailed error with setup instructions
        const setupInstructions = results
            .filter(r => r.details?.setupInstructions)
            .flatMap(r => r.details!.setupInstructions as string[]);

        const error = new StartupConfigurationError(
            `Critical configuration errors: ${errorMessages}`,
            'Startup Validation',
            {
                errors: criticalErrors,
                setupInstructions,
                environment: process.env.NODE_ENV
            }
        );

        // Log setup instructions before throwing
        if (setupInstructions.length > 0) {
            logger.error('📋 Required Setup Steps:', { instructions: setupInstructions });
        }

        throw error;
    }
}

/**
 * Validate configuration for production deployment
 * Ensures all production-critical services are properly configured
 */
export async function validateProductionConfiguration(): Promise<void> {
    if (process.env.NODE_ENV !== 'production') {
        logger.warn('Production validation called in non-production environment');
        return;
    }

    const validator = getEnvironmentValidator();
    const isReady = validator.isProductionReady();

    if (!isReady) {
        const validation = validator.validateEnvironment();
        const productionIssues = validation.summary.criticalIssues;

        throw new StartupConfigurationError(
            'Application is not ready for production deployment',
            'Production Validation',
            {
                issues: productionIssues,
                environment: 'production',
                validation: validation.summary
            }
        );
    }

    logger.info('✅ Production configuration validation passed');
}

/**
 * Get configuration health summary
 */
export async function getConfigurationHealth(): Promise<{
    overall: 'healthy' | 'degraded' | 'unhealthy';
    services: ValidationResult[];
    summary: {
        total: number;
        success: number;
        warnings: number;
        errors: number;
    };
}> {
    const services = await validateStartupConfiguration();

    const summary = {
        total: services.length,
        success: services.filter(s => s.status === 'success').length,
        warnings: services.filter(s => s.status === 'warning').length,
        errors: services.filter(s => s.status === 'error').length,
    };

    let overall: 'healthy' | 'degraded' | 'unhealthy';
    if (summary.errors > 0) {
        overall = 'unhealthy';
    } else if (summary.warnings > 0) {
        overall = 'degraded';
    } else {
        overall = 'healthy';
    }

    return {
        overall,
        services,
        summary,
    };
}