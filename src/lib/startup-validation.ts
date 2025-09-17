/**
 * Startup Validation
 * Validates critical service configurations on application startup
 */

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
 * Run all startup validations
 */
export function validateStartupConfiguration(): ValidationResult[] {
    const results: ValidationResult[] = [];

    logger.info('Starting application configuration validation');

    // Validate Razorpay service
    results.push(validateRazorpayService());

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
        logger.error('Critical configuration errors detected', {
            errorCount: criticalErrors.length,
            errors: criticalErrors.map(e => ({ service: e.service, message: e.message })),
        });
    } else {
        logger.info('Application configuration validation completed successfully');
    }

    return results;
}

/**
 * Validate configuration and throw on critical errors
 * Use this in environments where you want to fail fast on configuration issues
 */
export function validateStartupConfigurationStrict(): void {
    const results = validateStartupConfiguration();
    const criticalErrors = results.filter(r => r.status === 'error');

    if (criticalErrors.length > 0) {
        const errorMessages = criticalErrors.map(e => `${e.service}: ${e.message}`).join('; ');
        throw new Error(`Critical configuration errors: ${errorMessages}`);
    }
}

/**
 * Get configuration health summary
 */
export function getConfigurationHealth(): {
    overall: 'healthy' | 'degraded' | 'unhealthy';
    services: ValidationResult[];
    summary: {
        total: number;
        success: number;
        warnings: number;
        errors: number;
    };
} {
    const services = validateStartupConfiguration();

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