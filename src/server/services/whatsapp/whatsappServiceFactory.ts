/**
 * WhatsApp Service Factory
 * 
 * Factory class for creating WhatsApp service instances
 * Provides dependency injection and configuration management
 */

import { WhatsAppConfigService } from './configService';
import { WhatsAppError, WhatsAppErrorCode } from './types';
import { WhatsAppApiClient } from './whatsappApiClient';
import { WhatsAppService } from './whatsappService';
import type { IWhatsAppApiClient, IWhatsAppService, IWhatsAppServiceFactory } from './whatsappServiceInterface';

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
     * Create WhatsApp service instance
     * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 10.3, 10.4
     */
    createService(): IWhatsAppService {
        // Validate configuration before creating service
        if (!this.configService.isFeatureEnabled()) {
            throw new WhatsAppError(
                'WhatsApp feature is not enabled or properly configured',
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR
            );
        }

        return new WhatsAppService();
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
