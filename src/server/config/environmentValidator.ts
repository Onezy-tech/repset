/**
 * Environment Configuration Validator
 * 
 * Validates all required environment variables for the application,
 * with specific focus on Redis and payment-related configuration.
 * Provides detailed error messages and setup guidance.
 */

/**
 * Environment variable validation result
 */
export interface EnvironmentValidationResult {
    isValid: boolean;
    missingVariables: string[];
    invalidVariables: string[];
    errors: string[];
    warnings: string[];
    category: 'redis' | 'payment' | 'database' | 'auth' | 'general';
}

/**
 * Complete validation result for all environment categories
 */
export interface CompleteValidationResult {
    isValid: boolean;
    redis: EnvironmentValidationResult;
    payment: EnvironmentValidationResult;
    database: EnvironmentValidationResult;
    auth: EnvironmentValidationResult;
    general: EnvironmentValidationResult;
    qrAttendance: EnvironmentValidationResult;
    summary: {
        totalErrors: number;
        totalWarnings: number;
        criticalIssues: string[];
        setupInstructions: string[];
    };
}

/**
 * Redis-specific validation result
 */
export interface RedisValidationResult extends EnvironmentValidationResult {
    connectionType: 'upstash' | 'standard' | 'none';
    hasValidConfiguration: boolean;
    recommendedSetup: string[];
}

/**
 * Payment-specific validation result
 */
export interface PaymentValidationResult extends EnvironmentValidationResult {
    razorpayConfigured: boolean;
    webhookConfigured: boolean;
    testMode: boolean;
    securityIssues: string[];
}

/**
 * Environment Configuration Validator Class
 * 
 * Provides comprehensive validation of environment variables
 * with detailed error reporting and setup guidance.
 */
export class EnvironmentValidator {
    private readonly logger = console; // Can be replaced with proper logger

    /**
     * Validate all environment variables
     */
    validateEnvironment(): CompleteValidationResult {
        const redis = this.validateRedisEnvironment();
        const payment = this.validatePaymentEnvironment();
        const database = this.validateDatabaseEnvironment();
        const auth = this.validateAuthEnvironment();
        const general = this.validateGeneralEnvironment();
        const qrAttendance = this.validateQRAttendanceEnvironment();

        const isValid = redis.isValid && payment.isValid && database.isValid && auth.isValid && general.isValid && qrAttendance.isValid;

        const totalErrors = redis.errors.length + payment.errors.length + database.errors.length + auth.errors.length + general.errors.length + qrAttendance.errors.length;
        const totalWarnings = redis.warnings.length + payment.warnings.length + database.warnings.length + auth.warnings.length + general.warnings.length + qrAttendance.warnings.length;

        const criticalIssues = this.getCriticalIssues([redis, payment, database, auth, general, qrAttendance]);
        const setupInstructions = this.getSetupInstructions([redis, payment, database, auth, general, qrAttendance]);

        return {
            isValid,
            redis,
            payment,
            database,
            auth,
            general,
            qrAttendance,
            summary: {
                totalErrors,
                totalWarnings,
                criticalIssues,
                setupInstructions
            }
        };
    }

    /**
     * Validate Redis-specific environment configuration
     */
    validateRedisEnvironment(): RedisValidationResult {
        const result: RedisValidationResult = {
            isValid: true,
            missingVariables: [],
            invalidVariables: [],
            errors: [],
            warnings: [],
            category: 'redis',
            connectionType: 'none',
            hasValidConfiguration: false,
            recommendedSetup: []
        };

        // Check for Upstash Redis configuration
        const hasUpstashUrl = !!process.env.UPSTASH_REDIS_REST_URL;
        const hasUpstashToken = !!process.env.UPSTASH_REDIS_REST_TOKEN;

        // Check for standard Redis configuration
        const hasRedisUrl = !!process.env.REDIS_URL;
        const hasRedisHost = !!process.env.REDIS_HOST;

        // Determine connection type and validate accordingly
        if (hasUpstashUrl || hasUpstashToken) {
            result.connectionType = 'upstash';
            this.validateUpstashConfiguration(result);
        } else if (hasRedisUrl || hasRedisHost) {
            result.connectionType = 'standard';
            this.validateStandardRedisConfiguration(result);
        } else {
            result.connectionType = 'none';
            result.errors.push('No Redis configuration found');
            result.missingVariables.push('REDIS_URL or REDIS_HOST or UPSTASH_REDIS_REST_URL');
            result.isValid = false;
            result.recommendedSetup.push(
                'Choose one of the following Redis setup options:',
                '1. Standard Redis: Set REDIS_URL or REDIS_HOST/REDIS_PORT',
                '2. Upstash Redis: Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN',
                '3. Local Redis: Install Redis locally and set REDIS_HOST=localhost'
            );
        }

        // Validate optional Redis configuration
        this.validateOptionalRedisConfiguration(result);

        result.hasValidConfiguration = result.isValid;

        return result;
    }

    /**
     * Validate Upstash Redis configuration
     */
    private validateUpstashConfiguration(result: RedisValidationResult): void {
        const hasUrl = !!process.env.UPSTASH_REDIS_REST_URL;
        const hasToken = !!process.env.UPSTASH_REDIS_REST_TOKEN;

        if (!hasUrl) {
            result.missingVariables.push('UPSTASH_REDIS_REST_URL');
            result.errors.push('UPSTASH_REDIS_REST_URL is required for Upstash Redis');
            result.isValid = false;
        } else {
            // Validate URL format
            try {
                const url = new URL(process.env.UPSTASH_REDIS_REST_URL!);
                if (!url.hostname.includes('upstash')) {
                    result.warnings.push('UPSTASH_REDIS_REST_URL does not appear to be an Upstash URL');
                }
            } catch {
                result.invalidVariables.push('UPSTASH_REDIS_REST_URL');
                result.errors.push('UPSTASH_REDIS_REST_URL is not a valid URL');
                result.isValid = false;
            }
        }

        if (!hasToken) {
            result.missingVariables.push('UPSTASH_REDIS_REST_TOKEN');
            result.errors.push('UPSTASH_REDIS_REST_TOKEN is required for Upstash Redis');
            result.isValid = false;
        } else {
            // Basic token format validation
            const token = process.env.UPSTASH_REDIS_REST_TOKEN!;
            if (token.length < 10) {
                result.invalidVariables.push('UPSTASH_REDIS_REST_TOKEN');
                result.errors.push('UPSTASH_REDIS_REST_TOKEN appears to be too short');
                result.isValid = false;
            }
        }

        if (result.isValid) {
            result.recommendedSetup.push('Upstash Redis configuration appears valid');
        } else {
            result.recommendedSetup.push(
                'To configure Upstash Redis:',
                '1. Create an Upstash Redis database at https://upstash.com',
                '2. Copy the REST URL to UPSTASH_REDIS_REST_URL',
                '3. Copy the REST Token to UPSTASH_REDIS_REST_TOKEN'
            );
        }
    }

    /**
     * Validate standard Redis configuration
     */
    private validateStandardRedisConfiguration(result: RedisValidationResult): void {
        const hasUrl = !!process.env.REDIS_URL;
        const hasHost = !!process.env.REDIS_HOST;

        if (hasUrl) {
            // Validate Redis URL format
            try {
                const url = new URL(process.env.REDIS_URL!);
                if (!['redis:', 'rediss:'].includes(url.protocol)) {
                    result.invalidVariables.push('REDIS_URL');
                    result.errors.push('REDIS_URL must use redis:// or rediss:// protocol');
                    result.isValid = false;
                }
            } catch {
                result.invalidVariables.push('REDIS_URL');
                result.errors.push('REDIS_URL is not a valid URL format');
                result.isValid = false;
            }
        } else if (hasHost) {
            // Validate host/port configuration
            const host = process.env.REDIS_HOST!;
            const port = process.env.REDIS_PORT;

            if (!host.trim()) {
                result.invalidVariables.push('REDIS_HOST');
                result.errors.push('REDIS_HOST cannot be empty');
                result.isValid = false;
            }

            if (port) {
                const portNum = parseInt(port);
                if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
                    result.invalidVariables.push('REDIS_PORT');
                    result.errors.push('REDIS_PORT must be a valid port number (1-65535)');
                    result.isValid = false;
                }
            } else {
                result.warnings.push('REDIS_PORT not set, using default port 6379');
            }
        } else {
            result.missingVariables.push('REDIS_URL or REDIS_HOST');
            result.errors.push('Either REDIS_URL or REDIS_HOST must be provided for standard Redis');
            result.isValid = false;
        }

        if (result.isValid) {
            result.recommendedSetup.push('Standard Redis configuration appears valid');
        } else {
            result.recommendedSetup.push(
                'To configure standard Redis:',
                '1. Install Redis server locally or use a cloud Redis service',
                '2. Set REDIS_URL (e.g., redis://localhost:6379) OR',
                '3. Set REDIS_HOST and optionally REDIS_PORT',
                '4. Set REDIS_PASSWORD if authentication is required'
            );
        }
    }

    /**
     * Validate optional Redis configuration
     */
    private validateOptionalRedisConfiguration(result: RedisValidationResult): void {
        // Validate Redis database number
        if (process.env.REDIS_DB) {
            const db = parseInt(process.env.REDIS_DB);
            if (isNaN(db) || db < 0 || db > 15) {
                result.invalidVariables.push('REDIS_DB');
                result.errors.push('REDIS_DB must be a valid database number (0-15)');
                result.isValid = false;
            }
        }

        // Check for password configuration
        if (!process.env.REDIS_PASSWORD && result.connectionType === 'standard') {
            result.warnings.push('REDIS_PASSWORD not set - ensure Redis server allows unauthenticated connections');
        }

        // Validate timeout settings
        if (process.env.REDIS_CONNECT_TIMEOUT) {
            const timeout = parseInt(process.env.REDIS_CONNECT_TIMEOUT);
            if (isNaN(timeout) || timeout < 1000) {
                result.warnings.push('REDIS_CONNECT_TIMEOUT should be at least 1000ms for reliable connections');
            }
        }

        if (process.env.REDIS_COMMAND_TIMEOUT) {
            const timeout = parseInt(process.env.REDIS_COMMAND_TIMEOUT);
            if (isNaN(timeout) || timeout < 1000) {
                result.warnings.push('REDIS_COMMAND_TIMEOUT should be at least 1000ms for reliable operations');
            }
        }
    }

    /**
     * Validate payment environment configuration (Razorpay)
     */
    validatePaymentEnvironment(): PaymentValidationResult {
        const result: PaymentValidationResult = {
            isValid: true,
            missingVariables: [],
            invalidVariables: [],
            errors: [],
            warnings: [],
            category: 'payment',
            razorpayConfigured: false,
            webhookConfigured: false,
            testMode: false,
            securityIssues: []
        };

        // Check if payments are enabled
        const paymentsEnabled = process.env.NEXT_PUBLIC_ENABLE_PAYMENTS === 'true';

        if (!paymentsEnabled) {
            result.warnings.push('Payments are disabled (NEXT_PUBLIC_ENABLE_PAYMENTS=false)');
            return result; // Skip validation if payments are disabled
        }

        // Validate Razorpay configuration
        const keyId = process.env.RAZORPAY_KEY_ID;
        const keySecret = process.env.RAZORPAY_KEY_SECRET;
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

        if (!keyId) {
            result.missingVariables.push('RAZORPAY_KEY_ID');
            result.errors.push('RAZORPAY_KEY_ID is required for payment processing');
            result.isValid = false;
        } else {
            // Validate key format
            if (!keyId.startsWith('rzp_')) {
                result.invalidVariables.push('RAZORPAY_KEY_ID');
                result.errors.push('RAZORPAY_KEY_ID should start with "rzp_"');
                result.isValid = false;
            } else {
                result.razorpayConfigured = true;

                // Check if it's test mode
                if (keyId.startsWith('rzp_test_')) {
                    result.testMode = true;
                    result.warnings.push('Using Razorpay test mode (rzp_test_)');
                } else if (keyId.startsWith('rzp_live_')) {
                    result.warnings.push('Using Razorpay live mode - ensure proper security measures');
                }
            }
        }

        if (!keySecret) {
            result.missingVariables.push('RAZORPAY_KEY_SECRET');
            result.errors.push('RAZORPAY_KEY_SECRET is required for payment processing');
            result.isValid = false;
        } else {
            // Basic secret validation
            if (keySecret.length < 10) {
                result.invalidVariables.push('RAZORPAY_KEY_SECRET');
                result.errors.push('RAZORPAY_KEY_SECRET appears to be too short');
                result.isValid = false;
            }
        }

        if (!webhookSecret) {
            result.missingVariables.push('RAZORPAY_WEBHOOK_SECRET');
            result.warnings.push('RAZORPAY_WEBHOOK_SECRET not set - webhook verification will be disabled');
        } else {
            result.webhookConfigured = true;
            if (webhookSecret.length < 10) {
                result.invalidVariables.push('RAZORPAY_WEBHOOK_SECRET');
                result.warnings.push('RAZORPAY_WEBHOOK_SECRET appears to be too short');
            }
        }

        // Security checks
        if (process.env.NODE_ENV === 'production') {
            if (result.testMode) {
                result.securityIssues.push('Using test Razorpay keys in production environment');
                result.errors.push('Production environment should use live Razorpay keys');
                result.isValid = false;
            }

            if (!webhookSecret) {
                result.securityIssues.push('Webhook secret not configured in production');
                result.errors.push('RAZORPAY_WEBHOOK_SECRET is required in production for security');
                result.isValid = false;
            }
        }

        return result;
    }

    /**
     * Validate database environment configuration
     */
    private validateDatabaseEnvironment(): EnvironmentValidationResult {
        const result: EnvironmentValidationResult = {
            isValid: true,
            missingVariables: [],
            invalidVariables: [],
            errors: [],
            warnings: [],
            category: 'database'
        };

        const databaseUrl = process.env.DATABASE_URL;

        if (!databaseUrl) {
            result.missingVariables.push('DATABASE_URL');
            result.errors.push('DATABASE_URL is required for database connection');
            result.isValid = false;
        } else {
            try {
                const url = new URL(databaseUrl);

                if (!['postgresql:', 'postgres:'].includes(url.protocol)) {
                    result.invalidVariables.push('DATABASE_URL');
                    result.errors.push('DATABASE_URL must use postgresql:// or postgres:// protocol');
                    result.isValid = false;
                }

                if (!url.hostname) {
                    result.invalidVariables.push('DATABASE_URL');
                    result.errors.push('DATABASE_URL must include a hostname');
                    result.isValid = false;
                }

                if (!url.pathname || url.pathname === '/') {
                    result.warnings.push('DATABASE_URL does not specify a database name');
                }

            } catch {
                result.invalidVariables.push('DATABASE_URL');
                result.errors.push('DATABASE_URL is not a valid URL format');
                result.isValid = false;
            }
        }

        return result;
    }

    /**
     * Validate authentication environment configuration
     */
    private validateAuthEnvironment(): EnvironmentValidationResult {
        const result: EnvironmentValidationResult = {
            isValid: true,
            missingVariables: [],
            invalidVariables: [],
            errors: [],
            warnings: [],
            category: 'auth'
        };

        // Validate Clerk configuration
        const clerkPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
        const clerkSecretKey = process.env.CLERK_SECRET_KEY;
        const clerkWebhookSecret = process.env.CLERK_WEBHOOK_SECRET;

        if (!clerkPublishableKey) {
            result.missingVariables.push('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY');
            result.errors.push('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is required for authentication');
            result.isValid = false;
        } else if (!clerkPublishableKey.startsWith('pk_')) {
            result.invalidVariables.push('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY');
            result.errors.push('NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY should start with "pk_"');
            result.isValid = false;
        }

        if (!clerkSecretKey) {
            result.missingVariables.push('CLERK_SECRET_KEY');
            result.errors.push('CLERK_SECRET_KEY is required for authentication');
            result.isValid = false;
        } else if (!clerkSecretKey.startsWith('sk_')) {
            result.invalidVariables.push('CLERK_SECRET_KEY');
            result.errors.push('CLERK_SECRET_KEY should start with "sk_"');
            result.isValid = false;
        }

        if (!clerkWebhookSecret) {
            result.warnings.push('CLERK_WEBHOOK_SECRET not set - webhook verification will be disabled');
        } else if (!clerkWebhookSecret.startsWith('whsec_')) {
            result.warnings.push('CLERK_WEBHOOK_SECRET should start with "whsec_"');
        }

        // Validate NextAuth configuration
        const nextAuthUrl = process.env.NEXTAUTH_URL;
        const nextAuthSecret = process.env.NEXTAUTH_SECRET;

        if (!nextAuthUrl) {
            result.warnings.push('NEXTAUTH_URL not set - may cause issues in production');
        } else {
            try {
                new URL(nextAuthUrl);
            } catch {
                result.invalidVariables.push('NEXTAUTH_URL');
                result.errors.push('NEXTAUTH_URL is not a valid URL');
                result.isValid = false;
            }
        }

        if (!nextAuthSecret) {
            result.warnings.push('NEXTAUTH_SECRET not set - may cause authentication issues');
        } else if (nextAuthSecret.length < 32) {
            result.warnings.push('NEXTAUTH_SECRET should be at least 32 characters long');
        }

        return result;
    }

    /**
     * Validate general environment configuration
     */
    private validateGeneralEnvironment(): EnvironmentValidationResult {
        const result: EnvironmentValidationResult = {
            isValid: true,
            missingVariables: [],
            invalidVariables: [],
            errors: [],
            warnings: [],
            category: 'general'
        };

        // Validate Node environment
        const nodeEnv = process.env.NODE_ENV;
        if (!nodeEnv) {
            result.warnings.push('NODE_ENV not set, defaulting to development');
        } else if (!['development', 'production', 'test'].includes(nodeEnv)) {
            result.warnings.push(`NODE_ENV="${nodeEnv}" is not a standard value (development, production, test)`);
        }

        // Validate app URL
        const appUrl = process.env.NEXT_PUBLIC_APP_URL;
        if (!appUrl) {
            result.warnings.push('NEXT_PUBLIC_APP_URL not set - may cause issues with absolute URLs');
        } else {
            try {
                new URL(appUrl);
            } catch {
                result.invalidVariables.push('NEXT_PUBLIC_APP_URL');
                result.errors.push('NEXT_PUBLIC_APP_URL is not a valid URL');
                result.isValid = false;
            }
        }

        // Validate OpenAI configuration if used
        const openaiApiKey = process.env.OPENAI_API_KEY;
        if (openaiApiKey && !openaiApiKey.startsWith('sk-')) {
            result.warnings.push('OPENAI_API_KEY does not start with "sk-" - may be invalid');
        }

        return result;
    }

    /**
     * Validate QR attendance environment configuration
     */
    private validateQRAttendanceEnvironment(): EnvironmentValidationResult {
        const result: EnvironmentValidationResult = {
            isValid: true,
            missingVariables: [],
            invalidVariables: [],
            errors: [],
            warnings: [],
            category: 'general'
        };

        // Check if QR attendance is enabled
        const qrAttendanceEnabled = process.env.ENABLE_QR_ATTENDANCE === 'true';

        if (!qrAttendanceEnabled) {
            result.warnings.push('QR attendance is disabled (ENABLE_QR_ATTENDANCE=false)');
            return result; // Skip validation if QR attendance is disabled
        }

        // Validate QR_CODE_SECRET
        const qrCodeSecret = process.env.QR_CODE_SECRET;
        if (!qrCodeSecret) {
            result.missingVariables.push('QR_CODE_SECRET');
            result.errors.push('QR_CODE_SECRET is required for QR attendance security');
            result.isValid = false;
        } else {
            // Validate secret length (should be at least 32 characters for security)
            if (qrCodeSecret.length < 32) {
                result.invalidVariables.push('QR_CODE_SECRET');
                result.errors.push('QR_CODE_SECRET should be at least 32 characters for security (256-bit recommended)');
                result.isValid = false;
            } else if (qrCodeSecret.length < 64) {
                result.warnings.push('QR_CODE_SECRET is less than 64 characters - consider using a 256-bit (64 hex chars) secret');
            }

            // Check if it's a hex string (recommended format)
            if (!/^[0-9a-fA-F]+$/.test(qrCodeSecret)) {
                result.warnings.push('QR_CODE_SECRET is not a hex string - consider using a hex-encoded secret for consistency');
            }
        }

        // Validate QR_CODE_DUPLICATE_WINDOW_HOURS
        const duplicateWindowHours = process.env.QR_CODE_DUPLICATE_WINDOW_HOURS;
        if (duplicateWindowHours) {
            const hours = parseInt(duplicateWindowHours);
            if (isNaN(hours) || hours < 1) {
                result.invalidVariables.push('QR_CODE_DUPLICATE_WINDOW_HOURS');
                result.errors.push('QR_CODE_DUPLICATE_WINDOW_HOURS must be a positive number');
                result.isValid = false;
            } else if (hours > 24) {
                result.warnings.push('QR_CODE_DUPLICATE_WINDOW_HOURS is greater than 24 hours - consider a shorter window');
            }
        } else {
            result.warnings.push('QR_CODE_DUPLICATE_WINDOW_HOURS not set, using default value of 4 hours');
        }

        // Validate QR_CODE_MAX_SCANS_PER_MINUTE
        const maxScansPerMinute = process.env.QR_CODE_MAX_SCANS_PER_MINUTE;
        if (maxScansPerMinute) {
            const scans = parseInt(maxScansPerMinute);
            if (isNaN(scans) || scans < 1) {
                result.invalidVariables.push('QR_CODE_MAX_SCANS_PER_MINUTE');
                result.errors.push('QR_CODE_MAX_SCANS_PER_MINUTE must be a positive number');
                result.isValid = false;
            } else if (scans < 10) {
                result.warnings.push('QR_CODE_MAX_SCANS_PER_MINUTE is very low - may cause legitimate check-ins to be rejected');
            } else if (scans > 1000) {
                result.warnings.push('QR_CODE_MAX_SCANS_PER_MINUTE is very high - may not provide adequate rate limiting');
            }
        } else {
            result.warnings.push('QR_CODE_MAX_SCANS_PER_MINUTE not set, using default value of 100');
        }

        // Validate ENABLE_QR_CHECKOUT
        const qrCheckoutEnabled = process.env.ENABLE_QR_CHECKOUT;
        if (qrCheckoutEnabled && qrCheckoutEnabled !== 'true' && qrCheckoutEnabled !== 'false') {
            result.warnings.push('ENABLE_QR_CHECKOUT should be "true" or "false"');
        }

        // Security checks for production
        if (process.env.NODE_ENV === 'production') {
            if (!qrCodeSecret) {
                result.errors.push('QR_CODE_SECRET is required in production for security');
                result.isValid = false;
            } else if (qrCodeSecret.length < 64) {
                result.warnings.push('Production environment should use a 256-bit (64 hex chars) QR_CODE_SECRET');
            }
        }

        return result;
    }

    /**
     * Get missing environment variables across all categories
     */
    getMissingVariables(): string[] {
        const validation = this.validateEnvironment();
        return [
            ...validation.redis.missingVariables,
            ...validation.payment.missingVariables,
            ...validation.database.missingVariables,
            ...validation.auth.missingVariables,
            ...validation.general.missingVariables,
            ...validation.qrAttendance.missingVariables
        ];
    }

    /**
     * Get critical issues that prevent application startup
     */
    private getCriticalIssues(results: EnvironmentValidationResult[]): string[] {
        const critical: string[] = [];

        results.forEach(result => {
            if (result.category === 'database' && !result.isValid) {
                critical.push('Database configuration is invalid - application cannot start');
            }
            if (result.category === 'auth' && !result.isValid) {
                critical.push('Authentication configuration is invalid - users cannot sign in');
            }
            if (result.category === 'redis' && !result.isValid) {
                critical.push('Redis configuration is invalid - caching and subscriptions may fail');
            }
            if (result.category === 'payment' && !result.isValid && process.env.NEXT_PUBLIC_ENABLE_PAYMENTS === 'true') {
                critical.push('Payment configuration is invalid - payment processing will fail');
            }
        });

        return critical;
    }

    /**
     * Get setup instructions based on validation results
     */
    private getSetupInstructions(results: EnvironmentValidationResult[]): string[] {
        const instructions: string[] = [];

        results.forEach(result => {
            if (!result.isValid) {
                switch (result.category) {
                    case 'redis':
                        instructions.push('Configure Redis: Set REDIS_URL or UPSTASH_REDIS_REST_URL/TOKEN');
                        break;
                    case 'payment':
                        instructions.push('Configure Razorpay: Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET');
                        break;
                    case 'database':
                        instructions.push('Configure Database: Set valid DATABASE_URL');
                        break;
                    case 'auth':
                        instructions.push('Configure Authentication: Set Clerk keys (NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY)');
                        break;
                    case 'general':
                        // Check if this is QR attendance related
                        if (result.missingVariables.includes('QR_CODE_SECRET') || result.invalidVariables.includes('QR_CODE_SECRET')) {
                            instructions.push('Configure QR Attendance: Set QR_CODE_SECRET (minimum 32 characters, 64 recommended)');
                        } else {
                            instructions.push('Configure General Settings: Set NEXT_PUBLIC_APP_URL and NODE_ENV');
                        }
                        break;
                }
            }
        });

        return instructions;
    }

    /**
     * Log validation results with appropriate log levels
     */
    logValidationResults(validation: CompleteValidationResult): void {
        if (validation.isValid) {
            this.logger.info('✅ Environment validation passed', {
                warnings: validation.summary.totalWarnings,
                categories: ['redis', 'payment', 'database', 'auth', 'general', 'qrAttendance']
            });
        } else {
            this.logger.error('❌ Environment validation failed', {
                errors: validation.summary.totalErrors,
                warnings: validation.summary.totalWarnings,
                criticalIssues: validation.summary.criticalIssues
            });
        }

        // Log category-specific results
        Object.entries(validation).forEach(([category, result]) => {
            if (category === 'summary' || category === 'isValid') return;

            const categoryResult = result as EnvironmentValidationResult;

            if (!categoryResult.isValid) {
                this.logger.error(`❌ ${category.toUpperCase()} configuration invalid:`, {
                    missing: categoryResult.missingVariables,
                    invalid: categoryResult.invalidVariables,
                    errors: categoryResult.errors
                });
            } else if (categoryResult.warnings.length > 0) {
                this.logger.warn(`⚠️  ${category.toUpperCase()} configuration warnings:`, {
                    warnings: categoryResult.warnings
                });
            } else {
                this.logger.info(`✅ ${category.toUpperCase()} configuration valid`);
            }
        });

        // Log setup instructions if there are issues
        if (validation.summary.setupInstructions.length > 0) {
            this.logger.info('📋 Setup Instructions:', {
                instructions: validation.summary.setupInstructions
            });
        }
    }

    /**
     * Check if environment is ready for production
     */
    isProductionReady(): boolean {
        const validation = this.validateEnvironment();

        // Check for production-specific requirements
        if (process.env.NODE_ENV === 'production') {
            const productionIssues = [];

            // Redis should be configured in production
            if (!validation.redis.isValid) {
                productionIssues.push('Redis not configured');
            }

            // Payments should use live keys in production
            const paymentResult = validation.payment as PaymentValidationResult;
            if (paymentResult.testMode && process.env.NEXT_PUBLIC_ENABLE_PAYMENTS === 'true') {
                productionIssues.push('Using test payment keys in production');
            }

            // Webhook secrets should be configured
            if (!paymentResult.webhookConfigured && process.env.NEXT_PUBLIC_ENABLE_PAYMENTS === 'true') {
                productionIssues.push('Payment webhook secret not configured');
            }

            if (productionIssues.length > 0) {
                this.logger.error('Production readiness check failed:', productionIssues);
                return false;
            }
        }

        return validation.isValid;
    }
}

// Singleton instance
let environmentValidatorInstance: EnvironmentValidator | null = null;

/**
 * Get singleton instance of environment validator
 */
export function getEnvironmentValidator(): EnvironmentValidator {
    if (!environmentValidatorInstance) {
        environmentValidatorInstance = new EnvironmentValidator();
    }
    return environmentValidatorInstance;
}

/**
 * Validate environment and return results
 */
export function validateEnvironment(): CompleteValidationResult {
    const validator = getEnvironmentValidator();
    return validator.validateEnvironment();
}

/**
 * Validate Redis environment specifically
 */
export function validateRedisEnvironment(): RedisValidationResult {
    const validator = getEnvironmentValidator();
    return validator.validateRedisEnvironment();
}

/**
 * Validate payment environment specifically
 */
export function validatePaymentEnvironment(): PaymentValidationResult {
    const validator = getEnvironmentValidator();
    return validator.validatePaymentEnvironment();
}

/**
 * Check if environment is production ready
 */
export function isEnvironmentProductionReady(): boolean {
    const validator = getEnvironmentValidator();
    return validator.isProductionReady();
}