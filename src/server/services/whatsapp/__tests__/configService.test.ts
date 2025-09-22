/**
 * Unit Tests for WhatsAppConfigService
 * 
 * Tests configuration loading, validation, and environment variable handling
 * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WhatsAppConfigService } from '../configService';
import { WhatsAppError } from '../types';

describe('WhatsAppConfigService', () => {
    let originalEnv: NodeJS.ProcessEnv;

    beforeEach(() => {
        // Save original environment
        originalEnv = { ...process.env };

        // Clear any existing instance
        (WhatsAppConfigService as any).instance = null;
    });

    afterEach(() => {
        // Restore original environment
        process.env = originalEnv;

        // Clear instance for next test
        (WhatsAppConfigService as any).instance = null;
    });

    describe('getInstance', () => {
        it('should return singleton instance', () => {
            const instance1 = WhatsAppConfigService.getInstance();
            const instance2 = WhatsAppConfigService.getInstance();

            expect(instance1).toBe(instance2);
        });
    });

    describe('getConfig', () => {
        it('should load configuration from environment variables', () => {
            // Requirement 9.1, 9.2, 9.3: Load from environment
            process.env.WHATSAPP_BAAS_URL = 'https://test-baas.example.com';
            process.env.ADMIN_USERNAME = 'test_admin';
            process.env.ADMIN_PASSWORD = 'test_password';
            process.env.JWT_SECRET = 'test_jwt_secret';
            process.env.JWT_EXPIRES_IN = '2h';
            process.env.JWT_ISSUER = 'test-issuer';
            process.env.JWT_AUDIENCE = 'test-audience';
            process.env.WHATSAPP_REQUEST_TIMEOUT = '45000';
            process.env.WHATSAPP_MAX_BULK_SIZE = '150';
            process.env.WHATSAPP_RATE_LIMIT_PER_MINUTE = '120';

            const config = WhatsAppConfigService.getInstance().getConfig();

            expect(config.baasUrl).toBe('https://test-baas.example.com');
            expect(config.adminUsername).toBe('test_admin');
            expect(config.adminPassword).toBe('test_password');
            expect(config.jwtSecret).toBe('test_jwt_secret');
            expect(config.jwtExpiresIn).toBe('2h');
            expect(config.jwtIssuer).toBe('test-issuer');
            expect(config.jwtAudience).toBe('test-audience');
            expect(config.requestTimeout).toBe(45000);
            expect(config.maxBulkSize).toBe(150);
            expect(config.rateLimitPerMinute).toBe(120);
        });

        it('should use default values when environment variables are not set', () => {
            // Clear all WhatsApp-related env vars
            delete process.env.WHATSAPP_BAAS_URL;
            delete process.env.ADMIN_USERNAME;
            delete process.env.ADMIN_PASSWORD;
            delete process.env.JWT_SECRET;
            delete process.env.JWT_EXPIRES_IN;
            delete process.env.JWT_ISSUER;
            delete process.env.JWT_AUDIENCE;
            delete process.env.WHATSAPP_REQUEST_TIMEOUT;
            delete process.env.WHATSAPP_MAX_BULK_SIZE;
            delete process.env.WHATSAPP_RATE_LIMIT_PER_MINUTE;

            const config = WhatsAppConfigService.getInstance().getConfig();

            expect(config.baasUrl).toBe('https://whatsapp-baas.onezy.in');
            expect(config.adminUsername).toBe('');
            expect(config.adminPassword).toBe('');
            expect(config.jwtSecret).toBe('');
            expect(config.jwtExpiresIn).toBe('1h');
            expect(config.jwtIssuer).toBe('whatsapp-admin-api');
            expect(config.jwtAudience).toBe('admin-clients');
            expect(config.requestTimeout).toBe(30000);
            expect(config.maxBulkSize).toBe(100);
            expect(config.rateLimitPerMinute).toBe(60);
        });
    });

    describe('validateConfig', () => {
        it('should validate complete configuration', () => {
            // Requirement 9.4, 9.6: Configuration validation
            process.env.ADMIN_USERNAME = 'test_admin';
            process.env.ADMIN_PASSWORD = 'test_password';
            process.env.JWT_SECRET = 'test_jwt_secret';
            process.env.WHATSAPP_REQUEST_TIMEOUT = '30000';
            process.env.WHATSAPP_MAX_BULK_SIZE = '100';
            process.env.WHATSAPP_RATE_LIMIT_PER_MINUTE = '60';

            const isValid = WhatsAppConfigService.getInstance().validateConfig();
            expect(isValid).toBe(true);
        });

        it('should fail validation for missing required fields', () => {
            // Test missing admin username
            delete process.env.ADMIN_USERNAME;
            process.env.ADMIN_PASSWORD = 'test_password';
            process.env.JWT_SECRET = 'test_jwt_secret';

            let isValid = WhatsAppConfigService.getInstance().validateConfig();
            expect(isValid).toBe(false);

            // Reset and test missing admin password
            (WhatsAppConfigService as any).instance = null;
            process.env.ADMIN_USERNAME = 'test_admin';
            delete process.env.ADMIN_PASSWORD;

            isValid = WhatsAppConfigService.getInstance().validateConfig();
            expect(isValid).toBe(false);

            // Reset and test missing JWT secret
            (WhatsAppConfigService as any).instance = null;
            process.env.ADMIN_PASSWORD = 'test_password';
            delete process.env.JWT_SECRET;

            isValid = WhatsAppConfigService.getInstance().validateConfig();
            expect(isValid).toBe(false);
        });

        it('should fail validation for empty required fields', () => {
            process.env.ADMIN_USERNAME = '';
            process.env.ADMIN_PASSWORD = 'test_password';
            process.env.JWT_SECRET = 'test_jwt_secret';

            const isValid = WhatsAppConfigService.getInstance().validateConfig();
            expect(isValid).toBe(false);
        });

        it('should fail validation for invalid numeric values', () => {
            process.env.ADMIN_USERNAME = 'test_admin';
            process.env.ADMIN_PASSWORD = 'test_password';
            process.env.JWT_SECRET = 'test_jwt_secret';
            process.env.WHATSAPP_REQUEST_TIMEOUT = '0'; // Invalid

            const isValid = WhatsAppConfigService.getInstance().validateConfig();
            expect(isValid).toBe(false);
        });
    });

    describe('isFeatureEnabled', () => {
        it('should return true when feature is enabled and config is valid', () => {
            // Requirement 9.4: Feature flag handling
            process.env.WHATSAPP_FEATURE_ENABLED = 'true';
            process.env.ADMIN_USERNAME = 'test_admin';
            process.env.ADMIN_PASSWORD = 'test_password';
            process.env.JWT_SECRET = 'test_jwt_secret';

            const isEnabled = WhatsAppConfigService.getInstance().isFeatureEnabled();
            expect(isEnabled).toBe(true);
        });

        it('should return false when feature is explicitly disabled', () => {
            process.env.WHATSAPP_FEATURE_ENABLED = 'false';
            process.env.ADMIN_USERNAME = 'test_admin';
            process.env.ADMIN_PASSWORD = 'test_password';
            process.env.JWT_SECRET = 'test_jwt_secret';

            const isEnabled = WhatsAppConfigService.getInstance().isFeatureEnabled();
            expect(isEnabled).toBe(false);
        });

        it('should return false when config is invalid even if feature is enabled', () => {
            process.env.WHATSAPP_FEATURE_ENABLED = 'true';
            delete process.env.ADMIN_USERNAME; // Invalid config

            const isEnabled = WhatsAppConfigService.getInstance().isFeatureEnabled();
            expect(isEnabled).toBe(false);
        });

        it('should default to config validity when feature flag is not set', () => {
            delete process.env.WHATSAPP_FEATURE_ENABLED;
            process.env.ADMIN_USERNAME = 'test_admin';
            process.env.ADMIN_PASSWORD = 'test_password';
            process.env.JWT_SECRET = 'test_jwt_secret';

            const isEnabled = WhatsAppConfigService.getInstance().isFeatureEnabled();
            expect(isEnabled).toBe(true);
        });
    });

    describe('getAdminCredentials', () => {
        it('should return admin credentials', () => {
            // Requirement 9.1, 9.2: Admin credentials
            process.env.ADMIN_USERNAME = 'test_admin';
            process.env.ADMIN_PASSWORD = 'test_password';

            const credentials = WhatsAppConfigService.getInstance().getAdminCredentials();
            expect(credentials.username).toBe('test_admin');
            expect(credentials.password).toBe('test_password');
        });

        it('should throw error when credentials are missing', () => {
            delete process.env.ADMIN_USERNAME;
            delete process.env.ADMIN_PASSWORD;

            expect(() => {
                WhatsAppConfigService.getInstance().getAdminCredentials();
            }).toThrow(WhatsAppError);
        });
    });

    describe('getJwtConfig', () => {
        it('should return JWT configuration', () => {
            // Requirement 9.3: JWT configuration
            process.env.JWT_SECRET = 'test_jwt_secret';
            process.env.JWT_EXPIRES_IN = '2h';
            process.env.JWT_ISSUER = 'test-issuer';
            process.env.JWT_AUDIENCE = 'test-audience';

            const jwtConfig = WhatsAppConfigService.getInstance().getJwtConfig();
            expect(jwtConfig.secret).toBe('test_jwt_secret');
            expect(jwtConfig.expiresIn).toBe('2h');
            expect(jwtConfig.issuer).toBe('test-issuer');
            expect(jwtConfig.audience).toBe('test-audience');
        });

        it('should throw error when JWT secret is missing', () => {
            delete process.env.JWT_SECRET;

            expect(() => {
                WhatsAppConfigService.getInstance().getJwtConfig();
            }).toThrow(WhatsAppError);
        });
    });

    describe('getApiConfig', () => {
        it('should return API configuration', () => {
            process.env.WHATSAPP_BAAS_URL = 'https://test-baas.example.com';
            process.env.WHATSAPP_REQUEST_TIMEOUT = '45000';
            process.env.WHATSAPP_MAX_BULK_SIZE = '150';
            process.env.WHATSAPP_RATE_LIMIT_PER_MINUTE = '120';

            const apiConfig = WhatsAppConfigService.getInstance().getApiConfig();
            expect(apiConfig.baseUrl).toBe('https://test-baas.example.com');
            expect(apiConfig.timeout).toBe(45000);
            expect(apiConfig.maxBulkSize).toBe(150);
            expect(apiConfig.rateLimitPerMinute).toBe(120);
        });
    });

    describe('reloadConfig', () => {
        it('should reload configuration from environment', () => {
            // Requirement 9.5: Runtime configuration updates
            process.env.ADMIN_USERNAME = 'initial_admin';

            const service = WhatsAppConfigService.getInstance();
            let config = service.getConfig();
            expect(config.adminUsername).toBe('initial_admin');

            // Change environment and reload
            process.env.ADMIN_USERNAME = 'updated_admin';
            service.reloadConfig();

            config = service.getConfig();
            expect(config.adminUsername).toBe('updated_admin');
        });
    });

    describe('getConfigSummary', () => {
        it('should return configuration summary', () => {
            process.env.ADMIN_USERNAME = 'test_admin';
            process.env.ADMIN_PASSWORD = 'test_password';
            process.env.JWT_SECRET = 'test_jwt_secret';
            process.env.WHATSAPP_BAAS_URL = 'https://test-baas.example.com';
            process.env.WHATSAPP_REQUEST_TIMEOUT = '30000';
            process.env.WHATSAPP_MAX_BULK_SIZE = '100';

            const summary = WhatsAppConfigService.getInstance().getConfigSummary();

            expect(summary.isValid).toBe(true);
            expect(summary.isEnabled).toBe(true);
            expect(summary.baseUrl).toBe('https://test-baas.example.com');
            expect(summary.hasCredentials).toBe(true);
            expect(summary.timeout).toBe(30000);
            expect(summary.maxBulkSize).toBe(100);
        });

        it('should handle invalid configuration gracefully', () => {
            delete process.env.ADMIN_USERNAME;
            delete process.env.ADMIN_PASSWORD;
            delete process.env.JWT_SECRET;

            const summary = WhatsAppConfigService.getInstance().getConfigSummary();

            expect(summary.isValid).toBe(false);
            expect(summary.isEnabled).toBe(false);
            expect(summary.hasCredentials).toBe(false);
        });
    });

    describe('error handling', () => {
        it('should throw WhatsAppError for configuration errors', () => {
            // Mock a configuration loading error
            const originalEnv = process.env;

            // Create a scenario that would cause an error during config loading
            Object.defineProperty(process, 'env', {
                get: () => {
                    throw new Error('Environment access error');
                },
                configurable: true,
            });

            expect(() => {
                (WhatsAppConfigService as any).instance = null;
                WhatsAppConfigService.getInstance();
            }).toThrow(WhatsAppError);

            // Restore environment
            Object.defineProperty(process, 'env', {
                value: originalEnv,
                configurable: true,
            });
        });
    });
});