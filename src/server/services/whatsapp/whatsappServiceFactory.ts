/**
 * WhatsApp Service Factory
 * 
 * Factory class for creating WhatsApp service instances
 * Provides dependency injection and configuration management
 */

import { WhatsAppConfigService } from './configService';
import { WhatsAppError, WhatsAppErrorCode } from './types';
import { WhatsAppApiClient } from './whatsappApiClient';
import type { IWhatsAppApiClient, IWhatsAppServiceFactory } from './whatsappServiceInterface';

export class WhatsAppServiceFactory implements IWhatsAppServiceFactory {
    private static instance: WhatsAppServiceFactory;
    private configService: WhatsAppConfigService;

    private constructor() {
        this.configService = WhatsAppConfigService.getInstance();
    }

    public static getInstance(): WhatsAppServiceFactory {
        if (!WhatsAppServiceFactory.instance) {
            WhatsAppServiceFactory.instance = new WhatsAppServiceFactory();
        }
        return WhatsAppServiceFactory.instance;
    }

    /**
     * Create WhatsApp API client instance
     * Requirements: 8.1, 9.4
     */
    createApiClient(): IWhatsAppApiClient {
        // Validate configuration before creating client
        if (!this.configService.isFeatureEnabled()) {
            throw new WhatsAppError(
                'WhatsApp feature is not enabled or properly configured',
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR
            );
        }

        return new WhatsAppApiClient();
    }

    /**
     * Create WhatsApp service instance (placeholder for future implementation)
     * This will be implemented in Task 3
     */
    createService(): any {
        throw new Error('WhatsApp service implementation not yet available. Will be implemented in Task 3.');
    }

    /**
     * Validate factory configuration
     */
    validateConfiguration(): boolean {
        return this.configService.validateConfig();
    }

    /**
     * Get configuration summary
     */
    getConfigurationSummary(): {
        isValid: boolean;
        isEnabled: boolean;
        baseUrl: string;
        hasCredentials: boolean;
    } {
        return this.configService.getConfigSummary();
    }
}