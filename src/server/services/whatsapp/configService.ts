/**
 * WhatsApp Configuration Service
 * 
 * Manages environment configuration and validation for WhatsApp integration
 * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6
 */

import { WhatsAppError, WhatsAppErrorCode, type WhatsAppConfig } from './types';
import type { IWhatsAppConfigService } from './whatsappServiceInterface';

export class WhatsAppConfigService implements IWhatsAppConfigService {
    private static instance: WhatsAppConfigService;
    private config: WhatsAppConfig | null = null;

    private constructor() {
        this.loadConfig();
    }

    public static getInstance(): WhatsAppConfigService {
        if (!WhatsAppConfigService.instance) {
            WhatsAppConfigService.instance = new WhatsAppConfigService();
        }
        return WhatsAppConfigService.instance;
    }

    /**
     * Load configuration from environment variables
     * Requirements: 9.1, 9.2, 9.3
     */
    private loadConfig(): void {
        try {
            this.config = {
                baasUrl: process.env.WHATSAPP_BAAS_URL || '',
                adminUsername: process.env.ADMIN_USERNAME || '',
                adminPassword: process.env.ADMIN_PASSWORD || '',
                jwtSecret: process.env.JWT_SECRET || '',
                jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
                jwtIssuer: process.env.JWT_ISSUER || 'whatsapp-admin-api',
                jwtAudience: process.env.JWT_AUDIENCE || 'admin-clients',
                requestTimeout: parseInt(process.env.WHATSAPP_REQUEST_TIMEOUT || '30000', 10),
                maxBulkSize: parseInt(process.env.WHATSAPP_MAX_BULK_SIZE || '100', 10),
                rateLimitPerMinute: parseInt(process.env.WHATSAPP_RATE_LIMIT_PER_MINUTE || '60', 10),
            };
        } catch (error) {
            throw new WhatsAppError(
                'Failed to load WhatsApp configuration from environment variables',
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR,
                error
            );
        }
    }

    /**
     * Get the current configuration
     * Requirements: 9.5
     */
    public getConfig(): WhatsAppConfig {
        if (!this.config) {
            this.loadConfig();
        }

        if (!this.config) {
            throw new WhatsAppError(
                'WhatsApp configuration is not available',
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR
            );
        }

        return this.config;
    }

    /**
     * Validate that all required configuration is present
     * Requirements: 9.4, 9.6
     */
    public validateConfig(): boolean {
        try {
            const config = this.getConfig();

            const requiredFields = [
                'adminUsername',
                'adminPassword',
                'jwtSecret',
            ];

            const missingFields = requiredFields.filter(field => {
                const value = config[field as keyof WhatsAppConfig];
                return !value || (typeof value === 'string' && value.trim() === '');
            });

            if (missingFields.length > 0) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('WhatsApp configuration validation failed. Missing required fields:', missingFields);
                return false;
            }

            // Validate numeric fields
            if (config.requestTimeout <= 0 || config.maxBulkSize <= 0 || config.rateLimitPerMinute <= 0) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('WhatsApp configuration validation failed. Invalid numeric values');
                return false;
            }

            return true;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('WhatsApp configuration validation error:', error);
            return false;
        }
    }

    /**
     * Check if WhatsApp feature is enabled
     * Requirements: 9.4
     */
    public isFeatureEnabled(): boolean {
        const featureEnabled = process.env.WHATSAPP_FEATURE_ENABLED;

        // If not explicitly set, default to enabled if config is valid
        if (featureEnabled === undefined) {
            return this.validateConfig();
        }

        return featureEnabled === 'true' && this.validateConfig();
    }

    /**
     * Get admin credentials for BaaS authentication
     * Requirements: 9.1, 9.2
     */
    public getAdminCredentials(): { username: string; password: string } {
        const config = this.getConfig();

        if (!config.adminUsername || !config.adminPassword) {
            throw new WhatsAppError(
                'WhatsApp admin credentials are not configured',
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR
            );
        }

        return {
            username: config.adminUsername,
            password: config.adminPassword,
        };
    }

    /**
     * Get JWT configuration
     * Requirements: 9.3
     */
    public getJwtConfig(): {
        secret: string;
        expiresIn: string;
        issuer: string;
        audience: string;
    } {
        const config = this.getConfig();

        if (!config.jwtSecret) {
            throw new WhatsAppError(
                'JWT secret is not configured',
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR
            );
        }

        return {
            secret: config.jwtSecret,
            expiresIn: config.jwtExpiresIn,
            issuer: config.jwtIssuer,
            audience: config.jwtAudience,
        };
    }

    /**
     * Get API configuration
     */
    public getApiConfig(): {
        baseUrl: string;
        timeout: number;
        maxBulkSize: number;
        rateLimitPerMinute: number;
    } {
        const config = this.getConfig();

        return {
            baseUrl: config.baasUrl,
            timeout: config.requestTimeout,
            maxBulkSize: config.maxBulkSize,
            rateLimitPerMinute: config.rateLimitPerMinute,
        };
    }

    /**
     * Reload configuration from environment variables
     * Useful for runtime configuration updates
     * Requirements: 9.5
     */
    public reloadConfig(): void {
        this.config = null;
        this.loadConfig();
    }

    /**
     * Get configuration summary for debugging
     */
    public getConfigSummary(): {
        isValid: boolean;
        isEnabled: boolean;
        baseUrl: string;
        hasCredentials: boolean;
        timeout: number;
        maxBulkSize: number;
    } {
        try {
            const config = this.getConfig();
            const isValid = this.validateConfig();
            const isEnabled = this.isFeatureEnabled();

            return {
                isValid,
                isEnabled,
                baseUrl: config.baasUrl,
                hasCredentials: !!(config.adminUsername && config.adminPassword),
                timeout: config.requestTimeout,
                maxBulkSize: config.maxBulkSize,
            };
        } catch (error) {
            return {
                isValid: false,
                isEnabled: false,
                baseUrl: '',
                hasCredentials: false,
                timeout: 0,
                maxBulkSize: 0,
            };
        }
    }
}
