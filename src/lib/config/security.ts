/**
 * Security Configuration
 * Centralizes security-related configuration and validation
 * Implements requirements 10.1, 10.2, 10.3, 10.4
 */

import { logger } from "@/lib/logger";

export interface SecurityConfig {
    rateLimiting: {
        payment: {
            windowMs: number;
            maxRequests: number;
        };
        subscription: {
            windowMs: number;
            maxRequests: number;
        };
        webhook: {
            windowMs: number;
            maxRequests: number;
        };
        general: {
            windowMs: number;
            maxRequests: number;
        };
    };
    encryption: {
        algorithm: string;
        keyLength: number;
        ivLength: number;
        tagLength: number;
    };
    webhook: {
        signatureAlgorithm: string;
        timestampTolerance: number;
        maxPayloadSize: number;
        suspiciousActivityThreshold: number;
        suspiciousActivityWindow: number;
    };
    audit: {
        retentionDays: number;
        enableDetailedLogging: boolean;
        sensitiveFieldMasking: boolean;
    };
}

/**
 * Default security configuration
 */
const defaultSecurityConfig: SecurityConfig = {
    rateLimiting: {
        payment: {
            windowMs: 15 * 60 * 1000, // 15 minutes
            maxRequests: 5 // Very restrictive for payment operations
        },
        subscription: {
            windowMs: 5 * 60 * 1000, // 5 minutes
            maxRequests: 10 // Moderate for subscription operations
        },
        webhook: {
            windowMs: 60 * 1000, // 1 minute
            maxRequests: 100 // Generous for legitimate webhook traffic
        },
        general: {
            windowMs: 60 * 1000, // 1 minute
            maxRequests: 30 // General API operations
        }
    },
    encryption: {
        algorithm: 'aes-256-gcm',
        keyLength: 32, // 256 bits
        ivLength: 16,  // 128 bits
        tagLength: 16  // 128 bits
    },
    webhook: {
        signatureAlgorithm: 'sha256',
        timestampTolerance: 300, // 5 minutes
        maxPayloadSize: 1024 * 1024, // 1MB
        suspiciousActivityThreshold: 5,
        suspiciousActivityWindow: 15 * 60 * 1000 // 15 minutes
    },
    audit: {
        retentionDays: 90, // 3 months
        enableDetailedLogging: true,
        sensitiveFieldMasking: true
    }
};

/**
 * Environment-based security configuration
 */
function getEnvironmentSecurityConfig(): Partial<SecurityConfig> {
    const config: Partial<SecurityConfig> = {};

    // Rate limiting configuration from environment
    if (process.env.PAYMENT_RATE_LIMIT_REQUESTS) {
        config.rateLimiting = {
            ...defaultSecurityConfig.rateLimiting,
            payment: {
                ...defaultSecurityConfig.rateLimiting.payment,
                maxRequests: parseInt(process.env.PAYMENT_RATE_LIMIT_REQUESTS, 10)
            }
        };
    }

    if (process.env.PAYMENT_RATE_LIMIT_WINDOW_MS) {
        config.rateLimiting = {
            ...config.rateLimiting || defaultSecurityConfig.rateLimiting,
            payment: {
                ...config.rateLimiting?.payment || defaultSecurityConfig.rateLimiting.payment,
                windowMs: parseInt(process.env.PAYMENT_RATE_LIMIT_WINDOW_MS, 10)
            }
        };
    }

    // Webhook configuration from environment
    if (process.env.WEBHOOK_TIMESTAMP_TOLERANCE) {
        config.webhook = {
            ...defaultSecurityConfig.webhook,
            timestampTolerance: parseInt(process.env.WEBHOOK_TIMESTAMP_TOLERANCE, 10)
        };
    }

    if (process.env.WEBHOOK_MAX_PAYLOAD_SIZE) {
        config.webhook = {
            ...config.webhook || defaultSecurityConfig.webhook,
            maxPayloadSize: parseInt(process.env.WEBHOOK_MAX_PAYLOAD_SIZE, 10)
        };
    }

    // Audit configuration from environment
    if (process.env.AUDIT_RETENTION_DAYS) {
        config.audit = {
            ...defaultSecurityConfig.audit,
            retentionDays: parseInt(process.env.AUDIT_RETENTION_DAYS, 10)
        };
    }

    if (process.env.ENABLE_DETAILED_AUDIT_LOGGING) {
        config.audit = {
            ...config.audit || defaultSecurityConfig.audit,
            enableDetailedLogging: process.env.ENABLE_DETAILED_AUDIT_LOGGING === 'true'
        };
    }

    return config;
}

/**
 * Validate security configuration
 */
function validateSecurityConfig(config: SecurityConfig): void {
    const errors: string[] = [];

    // Validate rate limiting configuration
    if (config.rateLimiting.payment.maxRequests <= 0) {
        errors.push("Payment rate limit max requests must be positive");
    }

    if (config.rateLimiting.payment.windowMs <= 0) {
        errors.push("Payment rate limit window must be positive");
    }

    // Validate encryption configuration
    if (config.encryption.keyLength < 16) {
        errors.push("Encryption key length must be at least 16 bytes");
    }

    if (config.encryption.ivLength < 12) {
        errors.push("Encryption IV length must be at least 12 bytes");
    }

    // Validate webhook configuration
    if (config.webhook.timestampTolerance < 60) {
        errors.push("Webhook timestamp tolerance should be at least 60 seconds");
    }

    if (config.webhook.maxPayloadSize < 1024) {
        errors.push("Webhook max payload size should be at least 1KB");
    }

    // Validate audit configuration
    if (config.audit.retentionDays < 1) {
        errors.push("Audit retention days must be at least 1");
    }

    if (errors.length > 0) {
        throw new Error(`Security configuration validation failed: ${errors.join(', ')}`);
    }
}

/**
 * Get merged and validated security configuration
 */
export function getSecurityConfig(): SecurityConfig {
    try {
        const envConfig = getEnvironmentSecurityConfig();
        const mergedConfig: SecurityConfig = {
            ...defaultSecurityConfig,
            ...envConfig,
            rateLimiting: {
                ...defaultSecurityConfig.rateLimiting,
                ...envConfig.rateLimiting
            },
            encryption: {
                ...defaultSecurityConfig.encryption,
                ...envConfig.encryption
            },
            webhook: {
                ...defaultSecurityConfig.webhook,
                ...envConfig.webhook
            },
            audit: {
                ...defaultSecurityConfig.audit,
                ...envConfig.audit
            }
        };

        validateSecurityConfig(mergedConfig);

        logger.info("Security configuration loaded successfully", {
            rateLimitingEnabled: true,
            encryptionEnabled: true,
            webhookSecurityEnabled: true,
            auditLoggingEnabled: mergedConfig.audit.enableDetailedLogging
        });

        return mergedConfig;

    } catch (error) {
        logger.error("Failed to load security configuration", {
            error: error instanceof Error ? error.message : error
        });

        // In case of configuration error, use safe defaults
        logger.warn("Using default security configuration due to configuration error");
        return defaultSecurityConfig;
    }
}

/**
 * Validate required environment variables for security features
 */
export function validateSecurityEnvironment(): void {
    const requiredVars = [
        'RAZORPAY_WEBHOOK_SECRET'
    ];

    const recommendedVars = [
        'SUBSCRIPTION_ENCRYPTION_KEY'
    ];

    const missing: string[] = [];
    const missingRecommended: string[] = [];

    for (const varName of requiredVars) {
        if (!process.env[varName]) {
            missing.push(varName);
        }
    }

    for (const varName of recommendedVars) {
        if (!process.env[varName]) {
            missingRecommended.push(varName);
        }
    }

    if (missing.length > 0) {
        throw new Error(`Required security environment variables missing: ${missing.join(', ')}`);
    }

    if (missingRecommended.length > 0) {
        logger.warn("Recommended security environment variables missing", {
            missing: missingRecommended,
            impact: "Some security features may use less secure defaults"
        });
    }

    logger.info("Security environment validation completed", {
        requiredVariablesPresent: requiredVars.length,
        recommendedVariablesPresent: recommendedVars.length - missingRecommended.length
    });
}

// Export singleton configuration
export const securityConfig = getSecurityConfig();
