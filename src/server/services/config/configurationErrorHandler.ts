/**
 * Configuration Error Handler
 * 
 * Provides centralized error handling for configuration issues
 * with detailed error messages and recovery guidance.
 */

import { logger } from '@/lib/logger';
import type {
    CompleteValidationResult,
    EnvironmentValidationResult,
    PaymentValidationResult,
    RedisValidationResult
} from '../../config/environmentValidator';

/**
 * Configuration error types
 */
export type ConfigurationErrorType =
    | 'MISSING_VARIABLE'
    | 'INVALID_FORMAT'
    | 'CONNECTION_FAILED'
    | 'AUTHENTICATION_FAILED'
    | 'PERMISSION_DENIED'
    | 'SERVICE_UNAVAILABLE'
    | 'CONFIGURATION_CONFLICT';

/**
 * Configuration error severity levels
 */
export type ConfigurationErrorSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

/**
 * Configuration error interface
 */
export interface ConfigurationError {
    id: string;
    type: ConfigurationErrorType;
    severity: ConfigurationErrorSeverity;
    service: string;
    message: string;
    details: Record<string, any>;
    recoverySteps: string[];
    documentationUrl?: string;
    timestamp: Date;
}

/**
 * Recovery action interface
 */
export interface RecoveryAction {
    action: string;
    description: string;
    command?: string;
    url?: string;
    priority: 'immediate' | 'recommended' | 'optional';
}

/**
 * Configuration Error Handler Class
 */
export class ConfigurationErrorHandler {
    private readonly logger = logger;
    private readonly errors: ConfigurationError[] = [];

    /**
     * Handle environment validation errors
     */
    handleEnvironmentValidationErrors(validation: CompleteValidationResult): ConfigurationError[] {
        const errors: ConfigurationError[] = [];

        // Handle Redis errors
        if (!validation.redis.isValid) {
            errors.push(...this.handleRedisErrors(validation.redis as RedisValidationResult));
        }

        // Handle payment errors
        if (!validation.payment.isValid) {
            errors.push(...this.handlePaymentErrors(validation.payment as PaymentValidationResult));
        }

        // Handle database errors
        if (!validation.database.isValid) {
            errors.push(...this.handleDatabaseErrors(validation.database));
        }

        // Handle auth errors
        if (!validation.auth.isValid) {
            errors.push(...this.handleAuthErrors(validation.auth));
        }

        // Handle general errors
        if (!validation.general.isValid) {
            errors.push(...this.handleGeneralErrors(validation.general));
        }

        // Store errors for later reference
        this.errors.push(...errors);

        return errors;
    }

    /**
     * Handle Redis configuration errors
     */
    private handleRedisErrors(validation: RedisValidationResult): ConfigurationError[] {
        const errors: ConfigurationError[] = [];

        validation.errors.forEach((error, index) => {
            const errorId = `redis_error_${Date.now()}_${index}`;

            let errorType: ConfigurationErrorType = 'MISSING_VARIABLE';
            let severity: ConfigurationErrorSeverity = 'MEDIUM';
            let recoverySteps: string[] = [];

            // Determine error type and recovery steps based on error message
            if (error.includes('No Redis configuration found')) {
                errorType = 'MISSING_VARIABLE';
                severity = 'MEDIUM';
                recoverySteps = [
                    'Choose a Redis setup option:',
                    '1. Local Redis: Install Redis and set REDIS_HOST=localhost',
                    '2. Redis URL: Set REDIS_URL=redis://localhost:6379',
                    '3. Upstash Redis: Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN',
                    '4. Or continue without Redis (degraded performance)'
                ];
            } else if (error.includes('UPSTASH_REDIS_REST_URL')) {
                errorType = 'INVALID_FORMAT';
                severity = 'HIGH';
                recoverySteps = [
                    'Fix Upstash Redis configuration:',
                    '1. Go to https://upstash.com and create a Redis database',
                    '2. Copy the REST URL to UPSTASH_REDIS_REST_URL',
                    '3. Copy the REST Token to UPSTASH_REDIS_REST_TOKEN',
                    '4. Restart the application'
                ];
            } else if (error.includes('REDIS_URL')) {
                errorType = 'INVALID_FORMAT';
                severity = 'HIGH';
                recoverySteps = [
                    'Fix Redis URL format:',
                    '1. Use format: redis://[username:password@]host:port[/database]',
                    '2. Example: redis://localhost:6379',
                    '3. For authenticated Redis: redis://user:pass@host:6379',
                    '4. Verify Redis server is running'
                ];
            } else if (error.includes('port number')) {
                errorType = 'INVALID_FORMAT';
                severity = 'MEDIUM';
                recoverySteps = [
                    'Fix Redis port configuration:',
                    '1. Set REDIS_PORT to a valid port number (1-65535)',
                    '2. Default Redis port is 6379',
                    '3. Verify the port matches your Redis server configuration'
                ];
            }

            errors.push({
                id: errorId,
                type: errorType,
                severity,
                service: 'Redis',
                message: error,
                details: {
                    connectionType: validation.connectionType,
                    missingVariables: validation.missingVariables,
                    invalidVariables: validation.invalidVariables,
                    recommendedSetup: validation.recommendedSetup
                },
                recoverySteps,
                documentationUrl: 'docs/DEVELOPMENT_ENVIRONMENT_SETUP.md#redis-setup',
                timestamp: new Date()
            });
        });

        return errors;
    }

    /**
     * Handle payment configuration errors
     */
    private handlePaymentErrors(validation: PaymentValidationResult): ConfigurationError[] {
        const errors: ConfigurationError[] = [];

        validation.errors.forEach((error, index) => {
            const errorId = `payment_error_${Date.now()}_${index}`;

            let errorType: ConfigurationErrorType = 'MISSING_VARIABLE';
            let severity: ConfigurationErrorSeverity = 'HIGH';
            let recoverySteps: string[] = [];

            if (error.includes('RAZORPAY_KEY_ID')) {
                errorType = 'MISSING_VARIABLE';
                severity = 'HIGH';
                recoverySteps = [
                    'Configure Razorpay Key ID:',
                    '1. Go to https://dashboard.razorpay.com',
                    '2. Navigate to Settings > API Keys',
                    '3. Generate or copy your Key ID (starts with rzp_test_ or rzp_live_)',
                    '4. Set RAZORPAY_KEY_ID in your environment variables',
                    '5. Use test keys (rzp_test_) for development'
                ];
            } else if (error.includes('RAZORPAY_KEY_SECRET')) {
                errorType = 'MISSING_VARIABLE';
                severity = 'CRITICAL';
                recoverySteps = [
                    'Configure Razorpay Key Secret:',
                    '1. Go to https://dashboard.razorpay.com',
                    '2. Navigate to Settings > API Keys',
                    '3. Generate or copy your Key Secret',
                    '4. Set RAZORPAY_KEY_SECRET in your environment variables',
                    '5. Keep the secret secure and never commit it to version control'
                ];
            } else if (error.includes('test keys in production')) {
                errorType = 'CONFIGURATION_CONFLICT';
                severity = 'CRITICAL';
                recoverySteps = [
                    'Switch to live Razorpay keys for production:',
                    '1. Complete Razorpay account verification',
                    '2. Generate live API keys (start with rzp_live_)',
                    '3. Update RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET',
                    '4. Test payment flow in staging environment first',
                    '5. Configure webhook secret for production'
                ];
            } else if (error.includes('webhook secret')) {
                errorType = 'MISSING_VARIABLE';
                severity = validation.testMode ? 'MEDIUM' : 'CRITICAL';
                recoverySteps = [
                    'Configure Razorpay webhook secret:',
                    '1. Go to https://dashboard.razorpay.com',
                    '2. Navigate to Settings > Webhooks',
                    '3. Create a new webhook endpoint',
                    '4. Copy the webhook secret',
                    '5. Set RAZORPAY_WEBHOOK_SECRET in your environment variables'
                ];
            }

            errors.push({
                id: errorId,
                type: errorType,
                severity,
                service: 'Razorpay',
                message: error,
                details: {
                    razorpayConfigured: validation.razorpayConfigured,
                    webhookConfigured: validation.webhookConfigured,
                    testMode: validation.testMode,
                    securityIssues: validation.securityIssues
                },
                recoverySteps,
                documentationUrl: 'docs/DEVELOPMENT_ENVIRONMENT_SETUP.md#payment-setup-razorpay',
                timestamp: new Date()
            });
        });

        return errors;
    }

    /**
     * Handle database configuration errors
     */
    private handleDatabaseErrors(validation: EnvironmentValidationResult): ConfigurationError[] {
        const errors: ConfigurationError[] = [];

        validation.errors.forEach((error, index) => {
            const errorId = `database_error_${Date.now()}_${index}`;

            let errorType: ConfigurationErrorType = 'MISSING_VARIABLE';
            let severity: ConfigurationErrorSeverity = 'CRITICAL';
            let recoverySteps: string[] = [];

            if (error.includes('DATABASE_URL is required')) {
                errorType = 'MISSING_VARIABLE';
                severity = 'CRITICAL';
                recoverySteps = [
                    'Configure database connection:',
                    '1. Install PostgreSQL locally or use a cloud service',
                    '2. Create a database for the application',
                    '3. Set DATABASE_URL with format: postgresql://username:password@host:port/database',
                    '4. Example: postgresql://postgres:password@localhost:5432/repset_db',
                    '5. Run database migrations: npx prisma migrate dev'
                ];
            } else if (error.includes('protocol')) {
                errorType = 'INVALID_FORMAT';
                severity = 'CRITICAL';
                recoverySteps = [
                    'Fix DATABASE_URL protocol:',
                    '1. Use postgresql:// or postgres:// protocol',
                    '2. Example: postgresql://username:password@host:port/database',
                    '3. Verify the URL format is correct',
                    '4. Test connection: npx prisma db pull'
                ];
            } else if (error.includes('hostname')) {
                errorType = 'INVALID_FORMAT';
                severity = 'CRITICAL';
                recoverySteps = [
                    'Fix DATABASE_URL hostname:',
                    '1. Include a valid hostname in the URL',
                    '2. For local: localhost or 127.0.0.1',
                    '3. For cloud: use the provided connection string',
                    '4. Verify the database server is accessible'
                ];
            }

            errors.push({
                id: errorId,
                type: errorType,
                severity,
                service: 'Database',
                message: error,
                details: {
                    missingVariables: validation.missingVariables,
                    invalidVariables: validation.invalidVariables
                },
                recoverySteps,
                documentationUrl: 'docs/DEVELOPMENT_ENVIRONMENT_SETUP.md#database-setup',
                timestamp: new Date()
            });
        });

        return errors;
    }

    /**
     * Handle authentication configuration errors
     */
    private handleAuthErrors(validation: EnvironmentValidationResult): ConfigurationError[] {
        const errors: ConfigurationError[] = [];

        validation.errors.forEach((error, index) => {
            const errorId = `auth_error_${Date.now()}_${index}`;

            let errorType: ConfigurationErrorType = 'MISSING_VARIABLE';
            let severity: ConfigurationErrorSeverity = 'CRITICAL';
            let recoverySteps: string[] = [];

            if (error.includes('CLERK_PUBLISHABLE_KEY')) {
                errorType = 'MISSING_VARIABLE';
                severity = 'CRITICAL';
                recoverySteps = [
                    'Configure Clerk publishable key:',
                    '1. Go to https://clerk.com and create an application',
                    '2. Copy the publishable key from the dashboard',
                    '3. Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY in your environment',
                    '4. The key should start with pk_test_ or pk_live_'
                ];
            } else if (error.includes('CLERK_SECRET_KEY')) {
                errorType = 'MISSING_VARIABLE';
                severity = 'CRITICAL';
                recoverySteps = [
                    'Configure Clerk secret key:',
                    '1. Go to your Clerk dashboard',
                    '2. Copy the secret key (starts with sk_test_ or sk_live_)',
                    '3. Set CLERK_SECRET_KEY in your environment',
                    '4. Keep the secret secure and never commit it to version control'
                ];
            } else if (error.includes('NEXTAUTH_URL')) {
                errorType = 'INVALID_FORMAT';
                severity = 'MEDIUM';
                recoverySteps = [
                    'Fix NextAuth URL:',
                    '1. Set NEXTAUTH_URL to your application URL',
                    '2. For development: http://localhost:3000',
                    '3. For production: https://yourdomain.com',
                    '4. Ensure the URL is accessible'
                ];
            }

            errors.push({
                id: errorId,
                type: errorType,
                severity,
                service: 'Authentication',
                message: error,
                details: {
                    missingVariables: validation.missingVariables,
                    invalidVariables: validation.invalidVariables
                },
                recoverySteps,
                documentationUrl: 'docs/DEVELOPMENT_ENVIRONMENT_SETUP.md#authentication-setup-clerk',
                timestamp: new Date()
            });
        });

        return errors;
    }

    /**
     * Handle general configuration errors
     */
    private handleGeneralErrors(validation: EnvironmentValidationResult): ConfigurationError[] {
        const errors: ConfigurationError[] = [];

        validation.errors.forEach((error, index) => {
            const errorId = `general_error_${Date.now()}_${index}`;

            let errorType: ConfigurationErrorType = 'INVALID_FORMAT';
            let severity: ConfigurationErrorSeverity = 'LOW';
            let recoverySteps: string[] = [];

            if (error.includes('NEXT_PUBLIC_APP_URL')) {
                errorType = 'INVALID_FORMAT';
                severity = 'MEDIUM';
                recoverySteps = [
                    'Fix application URL:',
                    '1. Set NEXT_PUBLIC_APP_URL to a valid URL',
                    '2. For development: http://localhost:3000',
                    '3. For production: https://yourdomain.com',
                    '4. Ensure the URL matches your deployment'
                ];
            }

            errors.push({
                id: errorId,
                type: errorType,
                severity,
                service: 'General',
                message: error,
                details: {
                    missingVariables: validation.missingVariables,
                    invalidVariables: validation.invalidVariables
                },
                recoverySteps,
                documentationUrl: 'docs/DEVELOPMENT_ENVIRONMENT_SETUP.md#application-configuration',
                timestamp: new Date()
            });
        });

        return errors;
    }

    /**
     * Get recovery actions for configuration errors
     */
    getRecoveryActions(errors: ConfigurationError[]): RecoveryAction[] {
        const actions: RecoveryAction[] = [];

        // Group errors by service and priority
        const criticalErrors = errors.filter(e => e.severity === 'CRITICAL');
        const highErrors = errors.filter(e => e.severity === 'HIGH');
        const mediumErrors = errors.filter(e => e.severity === 'MEDIUM');

        // Critical actions (immediate)
        if (criticalErrors.length > 0) {
            actions.push({
                action: 'Fix Critical Configuration Issues',
                description: `${criticalErrors.length} critical configuration issues must be resolved before the application can function properly`,
                priority: 'immediate'
            });

            criticalErrors.forEach(error => {
                actions.push({
                    action: `Fix ${error.service} Configuration`,
                    description: error.message,
                    priority: 'immediate',
                    url: error.documentationUrl
                });
            });
        }

        // High priority actions (recommended)
        if (highErrors.length > 0) {
            actions.push({
                action: 'Resolve High Priority Issues',
                description: `${highErrors.length} high priority issues may cause functionality problems`,
                priority: 'recommended'
            });
        }

        // Medium priority actions (optional)
        if (mediumErrors.length > 0) {
            actions.push({
                action: 'Address Configuration Warnings',
                description: `${mediumErrors.length} configuration warnings detected`,
                priority: 'optional'
            });
        }

        // General recovery actions
        actions.push({
            action: 'Review Development Setup Guide',
            description: 'Complete setup instructions for all services',
            url: 'docs/DEVELOPMENT_ENVIRONMENT_SETUP.md',
            priority: 'recommended'
        });

        actions.push({
            action: 'Validate Configuration',
            description: 'Run configuration validation after making changes',
            command: 'npm run validate:env',
            priority: 'recommended'
        });

        return actions;
    }

    /**
     * Log configuration errors with appropriate severity
     */
    logConfigurationErrors(errors: ConfigurationError[]): void {
        if (errors.length === 0) {
            this.logger.info('✅ No configuration errors detected');
            return;
        }

        // Group by severity
        const critical = errors.filter(e => e.severity === 'CRITICAL');
        const high = errors.filter(e => e.severity === 'HIGH');
        const medium = errors.filter(e => e.severity === 'MEDIUM');
        const low = errors.filter(e => e.severity === 'LOW');

        // Log summary
        this.logger.error('🔥 Configuration errors detected:', {
            total: errors.length,
            critical: critical.length,
            high: high.length,
            medium: medium.length,
            low: low.length
        });

        // Log critical errors
        critical.forEach(error => {
            this.logger.error(`🚨 CRITICAL: ${error.service} - ${error.message}`, {
                errorId: error.id,
                type: error.type,
                recoverySteps: error.recoverySteps,
                documentation: error.documentationUrl
            });
        });

        // Log high priority errors
        high.forEach(error => {
            this.logger.error(`❌ HIGH: ${error.service} - ${error.message}`, {
                errorId: error.id,
                type: error.type,
                recoverySteps: error.recoverySteps
            });
        });

        // Log medium priority errors as warnings
        medium.forEach(error => {
            this.logger.warn(`⚠️ MEDIUM: ${error.service} - ${error.message}`, {
                errorId: error.id,
                recoverySteps: error.recoverySteps
            });
        });

        // Log recovery actions
        const recoveryActions = this.getRecoveryActions(errors);
        const immediateActions = recoveryActions.filter(a => a.priority === 'immediate');

        if (immediateActions.length > 0) {
            this.logger.error('🛠️ Immediate Actions Required:', {
                actions: immediateActions.map(a => ({
                    action: a.action,
                    description: a.description,
                    command: a.command,
                    url: a.url
                }))
            });
        }
    }

    /**
     * Get all recorded errors
     */
    getErrors(): ConfigurationError[] {
        return [...this.errors];
    }

    /**
     * Clear recorded errors
     */
    clearErrors(): void {
        this.errors.length = 0;
    }

    /**
     * Get error summary
     */
    getErrorSummary(): {
        total: number;
        bySeverity: Record<ConfigurationErrorSeverity, number>;
        byService: Record<string, number>;
        byType: Record<ConfigurationErrorType, number>;
    } {
        const bySeverity: Record<ConfigurationErrorSeverity, number> = {
            CRITICAL: 0,
            HIGH: 0,
            MEDIUM: 0,
            LOW: 0
        };

        const byService: Record<string, number> = {};
        const byType: Record<ConfigurationErrorType, number> = {
            MISSING_VARIABLE: 0,
            INVALID_FORMAT: 0,
            CONNECTION_FAILED: 0,
            AUTHENTICATION_FAILED: 0,
            PERMISSION_DENIED: 0,
            SERVICE_UNAVAILABLE: 0,
            CONFIGURATION_CONFLICT: 0
        };

        this.errors.forEach(error => {
            bySeverity[error.severity]++;
            byService[error.service] = (byService[error.service] || 0) + 1;
            byType[error.type] = (byType[error.type] || 0) + 1;
        });

        return {
            total: this.errors.length,
            bySeverity,
            byService,
            byType
        };
    }
}

// Singleton instance
let configurationErrorHandlerInstance: ConfigurationErrorHandler | null = null;

/**
 * Get singleton instance of configuration error handler
 */
export function getConfigurationErrorHandler(): ConfigurationErrorHandler {
    if (!configurationErrorHandlerInstance) {
        configurationErrorHandlerInstance = new ConfigurationErrorHandler();
    }
    return configurationErrorHandlerInstance;
}

/**
 * Handle environment validation errors
 */
export function handleEnvironmentValidationErrors(validation: CompleteValidationResult): ConfigurationError[] {
    const handler = getConfigurationErrorHandler();
    const errors = handler.handleEnvironmentValidationErrors(validation);
    handler.logConfigurationErrors(errors);
    return errors;
}

/**
 * Get recovery actions for current errors
 */
export function getRecoveryActions(): RecoveryAction[] {
    const handler = getConfigurationErrorHandler();
    const errors = handler.getErrors();
    return handler.getRecoveryActions(errors);
}
