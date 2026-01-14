/**
 * WhatsApp Service Factory
 * 
 * Factory class for creating WhatsApp service instances
 * Provides dependency injection and configuration management
 * Supports both unofficial (BaaS) and official (Meta) WhatsApp methods
 * 
 * Requirements: 1.2, 1.5
 */

import { prisma } from '../../../db';
import { WhatsAppConfigService } from './configService';
import { MetaWhatsAppService } from './metaWhatsAppService';
import { WhatsAppError, WhatsAppErrorCode } from './types';
import { WhatsAppApiClient } from './whatsappApiClient';
import { WhatsAppService } from './whatsappService';
import type { IWhatsAppApiClient, IWhatsAppService, IWhatsAppServiceFactory } from './whatsappServiceInterface';

export class WhatsAppServiceFactory implements IWhatsAppServiceFactory {
    private static instance: WhatsAppServiceFactory;
    private configService: WhatsAppConfigService;

    // Cache for provider instances to avoid recreating them
    // Key: adminProfileId, Value: provider instance
    private providerCache: Map<string, IWhatsAppService>;

    private constructor() {
        this.configService = WhatsAppConfigService.getInstance();
        this.providerCache = new Map();
    }

    public static getInstance(): WhatsAppServiceFactory {
        if (!WhatsAppServiceFactory.instance) {
            WhatsAppServiceFactory.instance = new WhatsAppServiceFactory();
        }
        return WhatsAppServiceFactory.instance;
    }

    /**
     * Get WhatsApp provider based on admin's selected method
     * Returns MetaWhatsAppService for OFFICIAL method, WhatsAppService for UNOFFICIAL
     * Implements caching to avoid recreating provider instances
     * 
     * Requirements: 1.2, 1.5
     * 
     * @param adminProfileId - The admin profile ID
     * @returns Promise<IWhatsAppService> - The appropriate WhatsApp service provider
     */
    async getProvider(adminProfileId: string): Promise<IWhatsAppService> {
        // Check cache first
        const cachedProvider = this.providerCache.get(adminProfileId);
        if (cachedProvider) {
            return cachedProvider;
        }

        // Query database for admin's WhatsApp method preference
        const adminProfile = await prisma.adminProfile.findUnique({
            where: { id: adminProfileId },
            select: { whatsappMethod: true }
        });

        if (!adminProfile) {
            throw new WhatsAppError(
                'Admin profile not found',
                WhatsAppErrorCode.AUTHENTICATION_FAILED
            );
        }

        // Create appropriate provider based on method
        let provider: IWhatsAppService;

        if (adminProfile.whatsappMethod === 'OFFICIAL') {
            provider = new MetaWhatsAppService();
        } else {
            // Default to unofficial (BaaS) method
            provider = new WhatsAppService();
        }

        // Cache the provider instance
        this.providerCache.set(adminProfileId, provider);

        return provider;
    }

    /**
     * Clear cached provider for an admin
     * Useful when method is changed or credentials are updated
     * 
     * @param adminProfileId - The admin profile ID
     */
    clearProviderCache(adminProfileId: string): void {
        this.providerCache.delete(adminProfileId);
    }

    /**
     * Clear all cached providers
     * Useful for testing or when resetting the factory
     */
    clearAllProviderCaches(): void {
        this.providerCache.clear();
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
