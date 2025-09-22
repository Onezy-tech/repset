/**
 * Infrastructure Error Handlers
 * 
 * Comprehensive error handling for CSP violations, Redis failures, and configuration issues.
 * Provides graceful error management with user-friendly messages and recovery guidance.
 */

import { CSPViolationEvent, cspViolationHandler as baseCspViolationHandler } from '../csp/csp-violation-handler';
import { logError } from './enhanced-logger';

/**
 * CSP Violation Handler for graceful CSP violation management
 */
export class CSPViolationHandler {
    private readonly logger = console;
    private notificationCallbacks: Array<(message: string, details?: any) => void> = [];

    /**
     * Handle CSP violation with enhanced error management
     */
    handleViolation(violation: CSPViolationEvent): void {
        // Use existing CSP violation handler for core functionality
        baseCspViolationHandler.handleViolation(violation);

        // Enhanced logging with categorization
        logError(
            new Error(`CSP Violation: ${violation.violatedDirective}`),
            {
                type: 'CSP_VIOLATION',
                blockedURI: violation.blockedURI,
                violatedDirective: violation.violatedDirective,
                sourceFile: violation.sourceFile,
                lineNumber: violation.lineNumber,
                timestamp: violation.timestamp,
                severity: this.getViolationSeverity(violation)
            }
        );

        // Handle specific violation types
        if (this.isRazorpayViolation(violation)) {
            this.handleRazorpayViolation(violation);
        } else if (this.isScriptViolation(violation)) {
            this.handleScriptViolation(violation);
        } else if (this.isStyleViolation(violation)) {
            this.handleStyleViolation(violation);
        }
    }

    /**
     * Handle Razorpay-specific CSP violations
     */
    private handleRazorpayViolation(violation: CSPViolationEvent): void {
        const errorMessage = 'Payment system temporarily unavailable due to security policy restrictions';
        const technicalDetails = {
            issue: 'Razorpay scripts blocked by Content Security Policy',
            blockedResource: violation.blockedURI,
            violatedDirective: violation.violatedDirective,
            solution: 'Add Razorpay domains to CSP configuration',
            requiredDomains: [
                'https://checkout.razorpay.com',
                'https://api.razorpay.com'
            ]
        };

        this.logger.error('🏦 Razorpay CSP Violation - Payment Processing Blocked', {
            userMessage: errorMessage,
            technicalDetails,
            timestamp: violation.timestamp,
            actionability: 'ACTIONABLE',
            priority: 'HIGH'
        });

        // Notify user-facing systems
        this.notifyPaymentError(errorMessage, technicalDetails);

        // Log recovery guidance
        this.logRecoveryGuidance('razorpay-csp', {
            steps: [
                'Update next.config.mjs to include Razorpay domains in CSP',
                'Add https://checkout.razorpay.com to script-src directive',
                'Add https://api.razorpay.com to connect-src and frame-src directives',
                'Test payment flow after CSP update'
            ],
            configExample: this.getRazorpayCSPExample()
        });
    }

    /**
     * Handle script-related CSP violations
     */
    private handleScriptViolation(violation: CSPViolationEvent): void {
        this.logger.warn('📜 Script CSP Violation', {
            blockedURI: violation.blockedURI,
            violatedDirective: violation.violatedDirective,
            recommendation: 'Consider using nonce-based CSP or adding domain to allowlist',
            securityNote: 'Verify the blocked script is legitimate before allowing'
        });
    }

    /**
     * Handle style-related CSP violations
     */
    private handleStyleViolation(violation: CSPViolationEvent): void {
        this.logger.warn('🎨 Style CSP Violation', {
            blockedURI: violation.blockedURI,
            violatedDirective: violation.violatedDirective,
            recommendation: 'Use external stylesheets or nonce-based CSP for inline styles'
        });
    }

    /**
     * Get violation severity level
     */
    private getViolationSeverity(violation: CSPViolationEvent): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
        if (this.isRazorpayViolation(violation)) {
            return 'HIGH'; // Blocks payment functionality
        }

        if (violation.blockedURI.includes('javascript:') || violation.blockedURI.includes('data:')) {
            return 'CRITICAL'; // Potential security threat
        }

        if (violation.violatedDirective.includes('script-src')) {
            return 'MEDIUM'; // May break functionality
        }

        return 'LOW'; // Minor issue
    }

    /**
     * Check if violation is Razorpay-related
     */
    private isRazorpayViolation(violation: CSPViolationEvent): boolean {
        const razorpayDomains = ['checkout.razorpay.com', 'api.razorpay.com', 'razorpay.com'];
        return razorpayDomains.some(domain => violation.blockedURI.includes(domain));
    }

    /**
     * Check if violation is script-related
     */
    private isScriptViolation(violation: CSPViolationEvent): boolean {
        return violation.violatedDirective.includes('script-src');
    }

    /**
     * Check if violation is style-related
     */
    private isStyleViolation(violation: CSPViolationEvent): boolean {
        return violation.violatedDirective.includes('style-src');
    }

    /**
     * Notify payment error to user-facing systems
     */
    private notifyPaymentError(message: string, details: any): void {
        this.notificationCallbacks.forEach(callback => {
            try {
                callback(message, details);
            } catch (error) {
                this.logger.error('Failed to notify payment error:', error);
            }
        });
    }

    /**
     * Log recovery guidance for specific error types
     */
    private logRecoveryGuidance(errorType: string, guidance: any): void {
        this.logger.info(`🔧 Recovery Guidance for ${errorType}:`, {
            type: 'RECOVERY_GUIDANCE',
            errorType,
            guidance,
            timestamp: new Date().toISOString()
        });
    }

    /**
     * Get Razorpay CSP configuration example
     */
    private getRazorpayCSPExample(): string {
        return `
// next.config.mjs
const cspConfig = {
  'script-src': [
    "'self'",
    "'unsafe-inline'",
    "https://checkout.razorpay.com"
  ],
  'connect-src': [
    "'self'",
    "https://api.razorpay.com",
    "https://checkout.razorpay.com"
  ],
  'frame-src': [
    "'self'",
    "https://api.razorpay.com"
  ]
}`;
    }

    /**
     * Register notification callback for user-facing error messages
     */
    registerNotificationCallback(callback: (message: string, details?: any) => void): void {
        this.notificationCallbacks.push(callback);
    }

    /**
     * Get CSP violation statistics
     */
    getViolationStats() {
        return baseCspViolationHandler.getStats();
    }
}

/**
 * Redis Error Handler for connection failures and query errors
 */
export class RedisErrorHandler {
    private readonly logger = console;
    private fallbackCallbacks: Array<(operation: string, error: Error) => void> = [];

    /**
     * Handle Redis connection errors
     */
    handleConnectionError(error: Error, context?: { host?: string; port?: number }): void {
        logError(error, {
            type: 'REDIS_CONNECTION_ERROR',
            context,
            timestamp: new Date().toISOString(),
            severity: 'HIGH',
            actionability: 'ACTIONABLE'
        });

        this.logger.error('🔴 Redis Connection Failed', {
            error: error.message,
            stack: error.stack,
            context,
            fallbackEnabled: true,
            recoveryActions: [
                'Check Redis server status',
                'Verify connection configuration',
                'Ensure Redis is running and accessible',
                'Check network connectivity'
            ]
        });

        // Log recovery guidance
        this.logConnectionRecoveryGuidance(error, context);
    }

    /**
     * Handle Redis query/operation errors
     */
    handleQueryError(operation: string, error: Error, key?: string): void {
        logError(error, {
            type: 'REDIS_QUERY_ERROR',
            operation,
            key,
            timestamp: new Date().toISOString(),
            severity: 'MEDIUM'
        });

        this.logger.warn('⚠️ Redis Operation Failed', {
            operation,
            key,
            error: error.message,
            fallbackAction: 'Continuing with database query',
            impact: 'Performance may be reduced without caching'
        });

        // Notify fallback systems
        this.notifyFallbackRequired(operation, error);
    }

    /**
     * Handle Redis initialization errors
     */
    handleInitializationError(error: Error, config?: any): void {
        logError(error, {
            type: 'REDIS_INITIALIZATION_ERROR',
            config: this.sanitizeConfig(config),
            timestamp: new Date().toISOString(),
            severity: 'HIGH'
        });

        this.logger.error('🚨 Redis Initialization Failed', {
            error: error.message,
            config: this.sanitizeConfig(config),
            consequence: 'Application will run without caching',
            nextSteps: [
                'Verify Redis configuration in environment variables',
                'Check Redis server availability',
                'Review connection parameters',
                'Consider using fallback mode'
            ]
        });
    }

    /**
     * Handle Redis timeout errors
     */
    handleTimeoutError(operation: string, timeout: number, error: Error): void {
        logError(error, {
            type: 'REDIS_TIMEOUT_ERROR',
            operation,
            timeout,
            timestamp: new Date().toISOString(),
            severity: 'MEDIUM'
        });

        this.logger.warn('⏱️ Redis Operation Timeout', {
            operation,
            timeout,
            error: error.message,
            recommendation: 'Consider increasing timeout or checking Redis performance'
        });
    }

    /**
     * Log connection recovery guidance
     */
    private logConnectionRecoveryGuidance(error: Error, context?: any): void {
        const guidance = {
            commonCauses: [
                'Redis server not running',
                'Incorrect connection parameters',
                'Network connectivity issues',
                'Authentication failure',
                'Firewall blocking connection'
            ],
            troubleshootingSteps: [
                'Check if Redis server is running: redis-cli ping',
                'Verify REDIS_HOST and REDIS_PORT environment variables',
                'Test network connectivity to Redis server',
                'Check Redis server logs for errors',
                'Verify authentication credentials if required'
            ],
            configurationCheck: [
                'REDIS_HOST: ' + (process.env.REDIS_HOST || 'not set'),
                'REDIS_PORT: ' + (process.env.REDIS_PORT || 'not set'),
                'REDIS_PASSWORD: ' + (process.env.REDIS_PASSWORD ? 'set' : 'not set'),
                'REDIS_URL: ' + (process.env.REDIS_URL ? 'set' : 'not set')
            ]
        };

        this.logger.info('🔧 Redis Connection Recovery Guidance:', {
            type: 'RECOVERY_GUIDANCE',
            error: error.message,
            context,
            guidance
        });
    }

    /**
     * Notify fallback systems that Redis operation failed
     */
    private notifyFallbackRequired(operation: string, error: Error): void {
        this.fallbackCallbacks.forEach(callback => {
            try {
                callback(operation, error);
            } catch (callbackError) {
                this.logger.error('Failed to notify fallback callback:', callbackError);
            }
        });
    }

    /**
     * Sanitize configuration for logging (remove sensitive data)
     */
    private sanitizeConfig(config: any): any {
        if (!config) return config;

        const sanitized = { ...config };
        if (sanitized.password) sanitized.password = '***';
        if (sanitized.auth) sanitized.auth = '***';
        if (sanitized.socket?.password) sanitized.socket.password = '***';
        return sanitized;
    }

    /**
     * Register fallback callback for when Redis operations fail
     */
    registerFallbackCallback(callback: (operation: string, error: Error) => void): void {
        this.fallbackCallbacks.push(callback);
    }
}

/**
 * Configuration Error Handler for environment setup issues
 */
export class ConfigurationErrorHandler {
    private readonly logger = console;

    /**
     * Handle missing environment variables
     */
    handleMissingEnvironmentVariables(missingVars: string[], context: string): void {
        const error = new Error(`Missing required environment variables: ${missingVars.join(', ')}`);

        logError(error, {
            type: 'CONFIGURATION_ERROR',
            missingVariables: missingVars,
            context,
            timestamp: new Date().toISOString(),
            severity: 'CRITICAL'
        });

        this.logger.error('🔧 Configuration Error - Missing Environment Variables', {
            missingVariables: missingVars,
            context,
            impact: 'Application functionality may be limited',
            setupInstructions: this.getSetupInstructions(missingVars)
        });
    }

    /**
     * Handle invalid environment variable values
     */
    handleInvalidEnvironmentVariables(invalidVars: Array<{ name: string; value: string; reason: string }>): void {
        const error = new Error(`Invalid environment variable values detected`);

        logError(error, {
            type: 'CONFIGURATION_ERROR',
            invalidVariables: invalidVars,
            timestamp: new Date().toISOString(),
            severity: 'HIGH'
        });

        this.logger.error('⚠️ Configuration Error - Invalid Environment Variables', {
            invalidVariables: invalidVars,
            impact: 'Services may not function correctly',
            correctionSteps: invalidVars.map(v => ({
                variable: v.name,
                currentValue: v.value,
                issue: v.reason,
                suggestion: this.getVariableSuggestion(v.name)
            }))
        });
    }

    /**
     * Handle Redis configuration errors
     */
    handleRedisConfigurationError(validationResult: any): void {
        const error = new Error('Redis configuration validation failed');

        logError(error, {
            type: 'REDIS_CONFIGURATION_ERROR',
            validationResult,
            timestamp: new Date().toISOString(),
            severity: 'HIGH'
        });

        this.logger.error('🔴 Redis Configuration Error', {
            missingVariables: validationResult.missingVariables,
            invalidVariables: validationResult.invalidVariables,
            errors: validationResult.errors,
            warnings: validationResult.warnings,
            setupInstructions: this.getRedisSetupInstructions()
        });
    }

    /**
     * Handle payment configuration errors
     */
    handlePaymentConfigurationError(service: string, missingConfig: string[]): void {
        const error = new Error(`${service} configuration incomplete`);

        logError(error, {
            type: 'PAYMENT_CONFIGURATION_ERROR',
            service,
            missingConfig,
            timestamp: new Date().toISOString(),
            severity: 'CRITICAL'
        });

        this.logger.error('💳 Payment Configuration Error', {
            service,
            missingConfiguration: missingConfig,
            impact: 'Payment processing will not work',
            setupInstructions: this.getPaymentSetupInstructions(service)
        });
    }

    /**
     * Handle startup validation errors
     */
    handleStartupValidationError(errors: string[], warnings: string[]): void {
        if (errors.length > 0) {
            const error = new Error('Application startup validation failed');

            logError(error, {
                type: 'STARTUP_VALIDATION_ERROR',
                errors,
                warnings,
                timestamp: new Date().toISOString(),
                severity: 'CRITICAL'
            });

            this.logger.error('🚨 Startup Validation Failed', {
                errors,
                warnings,
                consequence: 'Application may not function correctly',
                recommendation: 'Fix configuration errors before proceeding'
            });
        } else if (warnings.length > 0) {
            this.logger.warn('⚠️ Startup Validation Warnings', {
                warnings,
                impact: 'Some features may have reduced functionality',
                recommendation: 'Review and address warnings when possible'
            });
        }
    }

    /**
     * Get setup instructions for missing variables
     */
    private getSetupInstructions(missingVars: string[]): Record<string, string[]> {
        const instructions: Record<string, string[]> = {};

        missingVars.forEach(varName => {
            switch (varName) {
                case 'REDIS_HOST':
                case 'REDIS_PORT':
                case 'REDIS_PASSWORD':
                case 'REDIS_URL':
                    instructions[varName] = this.getRedisVariableInstructions(varName);
                    break;
                case 'RAZORPAY_KEY_ID':
                case 'RAZORPAY_KEY_SECRET':
                    instructions[varName] = this.getRazorpayVariableInstructions(varName);
                    break;
                default:
                    instructions[varName] = [`Set ${varName} environment variable with appropriate value`];
            }
        });

        return instructions;
    }

    /**
     * Get Redis variable setup instructions
     */
    private getRedisVariableInstructions(varName: string): string[] {
        switch (varName) {
            case 'REDIS_HOST':
                return [
                    'Set REDIS_HOST to your Redis server hostname',
                    'For local development: REDIS_HOST=localhost',
                    'For production: use your Redis server IP or hostname'
                ];
            case 'REDIS_PORT':
                return [
                    'Set REDIS_PORT to your Redis server port',
                    'Default Redis port: REDIS_PORT=6379',
                    'Use custom port if Redis runs on different port'
                ];
            case 'REDIS_PASSWORD':
                return [
                    'Set REDIS_PASSWORD if your Redis server requires authentication',
                    'Leave unset if Redis has no password',
                    'Use strong password for production environments'
                ];
            case 'REDIS_URL':
                return [
                    'Set REDIS_URL as complete Redis connection string',
                    'Format: redis://[password@]host:port[/database]',
                    'Example: redis://password@localhost:6379/0'
                ];
            default:
                return [`Configure ${varName} for Redis connection`];
        }
    }

    /**
     * Get Razorpay variable setup instructions
     */
    private getRazorpayVariableInstructions(varName: string): string[] {
        switch (varName) {
            case 'RAZORPAY_KEY_ID':
                return [
                    'Get Razorpay Key ID from Razorpay Dashboard',
                    'Go to Settings > API Keys in Razorpay Dashboard',
                    'Copy the Key ID and set as RAZORPAY_KEY_ID'
                ];
            case 'RAZORPAY_KEY_SECRET':
                return [
                    'Get Razorpay Key Secret from Razorpay Dashboard',
                    'Go to Settings > API Keys in Razorpay Dashboard',
                    'Copy the Key Secret and set as RAZORPAY_KEY_SECRET',
                    'Keep this secret secure and never expose in client-side code'
                ];
            default:
                return [`Configure ${varName} for Razorpay integration`];
        }
    }

    /**
     * Get variable-specific suggestions
     */
    private getVariableSuggestion(varName: string): string {
        switch (varName) {
            case 'REDIS_PORT':
                return 'Must be a valid port number (1-65535), default is 6379';
            case 'REDIS_DB':
                return 'Must be a valid Redis database number (0-15)';
            case 'REDIS_URL':
                return 'Must be a valid Redis URL format: redis://[password@]host:port[/database]';
            default:
                return `Check ${varName} format and value`;
        }
    }

    /**
     * Get Redis setup instructions
     */
    private getRedisSetupInstructions(): string[] {
        return [
            '1. Install Redis server locally or use cloud Redis service',
            '2. Set REDIS_HOST environment variable (e.g., localhost)',
            '3. Set REDIS_PORT environment variable (default: 6379)',
            '4. Set REDIS_PASSWORD if authentication is required',
            '5. Alternatively, set REDIS_URL with complete connection string',
            '6. Test connection: redis-cli -h <host> -p <port> ping',
            '7. Restart the application after configuration'
        ];
    }

    /**
     * Get payment setup instructions
     */
    private getPaymentSetupInstructions(service: string): string[] {
        switch (service.toLowerCase()) {
            case 'razorpay':
                return [
                    '1. Create Razorpay account at https://razorpay.com',
                    '2. Go to Dashboard > Settings > API Keys',
                    '3. Generate API keys for your environment',
                    '4. Set RAZORPAY_KEY_ID environment variable',
                    '5. Set RAZORPAY_KEY_SECRET environment variable',
                    '6. Configure webhook endpoints if needed',
                    '7. Test payment integration in sandbox mode'
                ];
            default:
                return [`Configure ${service} payment service according to documentation`];
        }
    }
}

// Export singleton instances
export const infrastructureCspViolationHandler = new CSPViolationHandler();
export const infrastructureRedisErrorHandler = new RedisErrorHandler();
export const infrastructureConfigurationErrorHandler = new ConfigurationErrorHandler();

/**
 * Initialize all infrastructure error handlers
 */
export function initializeInfrastructureErrorHandlers(): void {
    console.log('🔧 Initializing infrastructure error handlers...');

    // The handlers are ready to use as singletons
    console.log('✅ Infrastructure error handlers initialized');
}

/**
 * Get all error handler instances
 */
export function getInfrastructureErrorHandlers() {
    return {
        csp: infrastructureCspViolationHandler,
        redis: infrastructureRedisErrorHandler,
        configuration: infrastructureConfigurationErrorHandler
    };
}