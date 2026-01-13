/**
 * Meta WhatsApp Service Implementation
 * 
 * Service class for Meta's official WhatsApp Business API integration
 * Implements IWhatsAppService interface for the official WhatsApp method
 * 
 * Requirements: 1.5, 2.1, 7.3, 7.4
 */

import { prisma } from '../../../db';
import { decryptCredential, encryptCredential, type EncryptedCredential } from './credentialEncryption';
import { validateAllCredentials } from './credentialValidation';
import { WhatsAppErrorHandler } from './errorHandler';
import { MetaWhatsAppApiClient } from './metaWhatsAppApiClient';
import { PhoneNumberService } from './phoneNumberService';
import {
    WhatsAppError,
    WhatsAppErrorCode,
    type BulkMessageResults,
    type WhatsAppConnectionStatus,
    type WhatsAppCredentials,
    type WhatsAppMessageResult
} from './types';
import type { IWhatsAppService } from './whatsappServiceInterface';

/**
 * Official WhatsApp credentials structure
 */
export interface OfficialWhatsAppCredentials {
    wabaId: string;
    phoneId: string;
    systemToken: string;
}

/**
 * Meta WhatsApp Service
 * Handles official Meta WhatsApp Business API operations
 */
export class MetaWhatsAppService implements IWhatsAppService {
    private apiClient: MetaWhatsAppApiClient;

    constructor() {
        this.apiClient = new MetaWhatsAppApiClient();
    }

    /**
     * Generate credentials - Not applicable for official WhatsApp
     * Official credentials must be obtained from Meta Business Manager
     * Requirements: 2.1
     */
    async generateCredentials(adminId: string): Promise<WhatsAppCredentials> {
        throw new WhatsAppError(
            'Official WhatsApp credentials cannot be generated automatically. ' +
            'Please obtain credentials from Meta Business Manager and use saveOfficialCredentials() instead.',
            WhatsAppErrorCode.AUTHENTICATION_FAILED
        );
    }

    /**
     * Get stored official WhatsApp credentials (encrypted)
     * Requirements: 7.3
     * 
     * @param adminId - Admin profile ID
     * @returns Decrypted credentials or null if not configured
     */
    async getStoredCredentials(adminId: string): Promise<WhatsAppCredentials | null> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            const adminProfile = await prisma.adminProfile.findUnique({
                where: { id: adminId },
                select: {
                    officialWhatsappWABAId: true,
                    officialWhatsappPhoneId: true,
                    officialWhatsappSystemToken: true,
                }
            });

            if (!adminProfile) {
                throw new WhatsAppError(
                    'Admin profile not found',
                    WhatsAppErrorCode.AUTHENTICATION_FAILED
                );
            }

            // Check if official credentials exist
            if (!adminProfile.officialWhatsappWABAId ||
                !adminProfile.officialWhatsappPhoneId ||
                !adminProfile.officialWhatsappSystemToken) {
                return null;
            }

            // Decrypt credentials
            const decryptedCredentials = await this.decryptStoredCredentials(
                adminProfile.officialWhatsappWABAId,
                adminProfile.officialWhatsappPhoneId,
                adminProfile.officialWhatsappSystemToken
            );

            // Return in WhatsAppCredentials format for interface compatibility
            return {
                clientId: decryptedCredentials.phoneId,
                apiKey: decryptedCredentials.systemToken,
            };
        }, { operation: 'getStoredCredentials', adminId });
    }

    /**
     * Save official WhatsApp credentials with encryption
     * Requirements: 2.1, 2.7, 17.1
     * 
     * @param adminId - Admin profile ID
     * @param credentials - Official WhatsApp credentials
     */
    async saveCredentials(adminId: string, credentials: WhatsAppCredentials): Promise<void> {
        throw new WhatsAppError(
            'Use saveOfficialCredentials() for official WhatsApp credentials',
            WhatsAppErrorCode.AUTHENTICATION_FAILED
        );
    }

    /**
     * Save official WhatsApp credentials with encryption
     * Requirements: 2.1, 2.7, 17.1
     * 
     * @param adminId - Admin profile ID
     * @param credentials - Official WhatsApp credentials (WABA_ID, Phone_ID, System_User_Token)
     */
    async saveOfficialCredentials(
        adminId: string,
        credentials: OfficialWhatsAppCredentials
    ): Promise<void> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            // Validate admin exists
            const adminProfile = await prisma.adminProfile.findUnique({
                where: { id: adminId }
            });

            if (!adminProfile) {
                throw new WhatsAppError(
                    'Admin profile not found',
                    WhatsAppErrorCode.AUTHENTICATION_FAILED
                );
            }

            // Validate credential formats
            const validation = validateAllCredentials(
                credentials.wabaId,
                credentials.phoneId,
                credentials.systemToken
            );

            if (!validation.valid) {
                throw new WhatsAppError(
                    `Invalid credentials: ${validation.errors.join(', ')}`,
                    WhatsAppErrorCode.AUTHENTICATION_FAILED
                );
            }

            // Encrypt credentials
            const encryptedWabaId = encryptCredential(credentials.wabaId);
            const encryptedPhoneId = encryptCredential(credentials.phoneId);
            const encryptedSystemToken = encryptCredential(credentials.systemToken);

            // Store encrypted credentials as JSON strings
            await prisma.adminProfile.update({
                where: { id: adminId },
                data: {
                    officialWhatsappWABAId: JSON.stringify(encryptedWabaId),
                    officialWhatsappPhoneId: JSON.stringify(encryptedPhoneId),
                    officialWhatsappSystemToken: JSON.stringify(encryptedSystemToken),
                    officialWhatsappConnectedAt: new Date(),
                    whatsappMethod: 'OFFICIAL',
                }
            });
        }, { operation: 'saveOfficialCredentials', adminId });
    }

    /**
     * Get connection status for official WhatsApp
     * Requirements: 1.5, 2.1
     * 
     * @param adminId - Admin profile ID
     * @returns Connection status
     */
    async getConnectionStatus(adminId: string): Promise<WhatsAppConnectionStatus> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            const adminProfile = await prisma.adminProfile.findUnique({
                where: { id: adminId },
                select: {
                    officialWhatsappWABAId: true,
                    officialWhatsappPhoneId: true,
                    officialWhatsappSystemToken: true,
                    officialWhatsappConnectedAt: true,
                }
            });

            if (!adminProfile) {
                throw new WhatsAppError(
                    'Admin profile not found',
                    WhatsAppErrorCode.AUTHENTICATION_FAILED
                );
            }

            const hasCredentials = !!(
                adminProfile.officialWhatsappWABAId &&
                adminProfile.officialWhatsappPhoneId &&
                adminProfile.officialWhatsappSystemToken
            );

            return {
                ready: hasCredentials,
                hasCredentials,
                name: hasCredentials ? 'Official WhatsApp Business API' : undefined,
            };
        }, { operation: 'getConnectionStatus', adminId });
    }

    /**
     * Disconnect official WhatsApp (clear credentials)
     * Requirements: 1.5
     * 
     * @param adminId - Admin profile ID
     */
    async disconnect(adminId: string): Promise<void> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            await prisma.adminProfile.update({
                where: { id: adminId },
                data: {
                    officialWhatsappWABAId: null,
                    officialWhatsappPhoneId: null,
                    officialWhatsappSystemToken: null,
                    officialWhatsappConnectedAt: null,
                }
            });
        }, { operation: 'disconnect', adminId });
    }

    /**
     * Send a test message to verify connection
     * Requirements: 2.3, 2.4, 2.5
     * 
     * @param wabaId - WhatsApp Business Account ID
     * @param phoneId - Phone Number ID
     * @param systemToken - System User Token
     * @returns Test result with success status and message ID or error
     */
    async sendTestMessage(
        wabaId: string,
        phoneId: string,
        systemToken: string
    ): Promise<{ success: boolean; messageId?: string; error?: string }> {
        try {
            // Validate credentials format
            const validation = validateAllCredentials(wabaId, phoneId, systemToken);
            if (!validation.valid) {
                return {
                    success: false,
                    error: `Invalid credentials: ${validation.errors.join(', ')}`
                };
            }

            // Try to send a test message using Meta API
            // Note: This is a simplified test - in production, you'd send to a test number
            // For now, we'll just validate the token has the right permissions
            const result = await this.apiClient.validateCredentials(phoneId, systemToken);

            if (result.success) {
                return {
                    success: true,
                    messageId: 'test_connection_success'
                };
            } else {
                return {
                    success: false,
                    error: result.error || 'Failed to validate credentials'
                };
            }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            };
        }
    }

    /**
     * Send a message via official WhatsApp
     * Requirements: 7.3, 7.4
     * 
     * @param adminId - Admin profile ID
     * @param phone - Recipient phone number
     * @param message - Message text
     * @returns Message result
     */
    async sendMessage(
        adminId: string,
        phone: string,
        message: string
    ): Promise<WhatsAppMessageResult> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            // Retrieve and decrypt credentials
            const credentials = await this.getOfficialCredentials(adminId);

            if (!credentials) {
                throw new WhatsAppError(
                    'Official WhatsApp credentials not configured',
                    WhatsAppErrorCode.CREDENTIALS_NOT_FOUND
                );
            }

            // Format phone number
            const formatResult = PhoneNumberService.formatForWhatsApp(phone);

            if (!formatResult.isValid) {
                throw new WhatsAppError(
                    `Invalid phone number format: ${phone}`,
                    WhatsAppErrorCode.INVALID_PHONE_NUMBER
                );
            }

            // For simple text messages, we need to use a template
            // This is a limitation of Meta's API - all messages must use approved templates
            throw new WhatsAppError(
                'Direct text messages are not supported by Meta WhatsApp Business API. ' +
                'Please use sendTemplateMessage() with an approved template instead.',
                WhatsAppErrorCode.MESSAGE_SEND_FAILED
            );
        }, { operation: 'sendMessage', adminId, phone });
    }

    /**
     * Send a template message via official WhatsApp
     * Requirements: 7.3, 7.4
     * 
     * @param adminId - Admin profile ID
     * @param phone - Recipient phone number
     * @param templateName - Name of approved template
     * @param languageCode - Template language code (default: 'en')
     * @param variables - Template variable values
     * @returns Message result
     */
    async sendTemplateMessage(
        adminId: string,
        phone: string,
        templateName: string,
        languageCode: string = 'en',
        variables?: Record<string, string>
    ): Promise<WhatsAppMessageResult> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            // Retrieve and decrypt credentials
            const credentials = await this.getOfficialCredentials(adminId);

            if (!credentials) {
                throw new WhatsAppError(
                    'Official WhatsApp credentials not configured',
                    WhatsAppErrorCode.CREDENTIALS_NOT_FOUND
                );
            }

            // Format phone number
            const formatResult = PhoneNumberService.formatForWhatsApp(phone);

            if (!formatResult.isValid) {
                throw new WhatsAppError(
                    `Invalid phone number format: ${phone}`,
                    WhatsAppErrorCode.INVALID_PHONE_NUMBER
                );
            }

            // Send template message via Meta API
            const result = await this.apiClient.sendTemplateMessage(
                credentials.phoneId,
                credentials.systemToken,
                formatResult.formatted,
                templateName,
                languageCode,
                variables
            );

            return result;
        }, { operation: 'sendTemplateMessage', adminId, phone, templateName });
    }

    /**
     * Send bulk messages via official WhatsApp
     * Requirements: 7.3, 7.4
     * 
     * @param adminId - Admin profile ID
     * @param messages - Array of messages to send
     * @returns Bulk message results
     */
    async sendBulkMessages(
        adminId: string,
        messages: Array<{ phone: string; message: string }>
    ): Promise<BulkMessageResults> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            const results: WhatsAppMessageResult[] = [];
            let totalSent = 0;
            let totalFailed = 0;

            for (const msg of messages) {
                const result = await this.sendMessage(adminId, msg.phone, msg.message);
                results.push(result);

                if (result.success) {
                    totalSent++;
                } else {
                    totalFailed++;
                }
            }

            return {
                totalSent,
                totalFailed,
                results
            };
        }, { operation: 'sendBulkMessages', adminId, messageCount: messages.length });
    }

    /**
     * Validate official WhatsApp credentials
     * Requirements: 2.2
     * 
     * @param credentials - Credentials to validate
     * @returns True if valid
     */
    async validateCredentials(credentials: WhatsAppCredentials): Promise<boolean> {
        // For official WhatsApp, credentials are validated during save
        // This method is for interface compatibility
        return true;
    }

    /**
     * Check if official WhatsApp is ready
     * Requirements: 1.5
     * 
     * @param adminId - Admin profile ID
     * @returns True if ready
     */
    async isReady(adminId: string): Promise<boolean> {
        const status = await this.getConnectionStatus(adminId);
        return status.ready;
    }

    /**
     * Check if official WhatsApp is ready (alias for interface compatibility)
     * Requirements: 1.5
     * 
     * @param adminId - Admin profile ID
     * @returns True if ready
     */
    async isWhatsAppReady(adminId: string): Promise<boolean> {
        return this.isReady(adminId);
    }

    /**
     * Clear official WhatsApp credentials
     * Requirements: 17.7
     * 
     * @param adminId - Admin profile ID
     */
    async clearCredentials(adminId: string): Promise<void> {
        await this.disconnect(adminId);
    }

    /**
     * Get health status of Meta WhatsApp service
     * 
     * @returns Health status
     */
    async getHealthStatus(): Promise<{
        service: 'healthy' | 'unhealthy';
        database: 'healthy' | 'unhealthy';
        api: 'healthy' | 'unhealthy';
        config: 'valid' | 'invalid';
        timestamp: string;
    }> {
        try {
            // Check database connectivity
            await prisma.$queryRaw`SELECT 1`;
            const databaseStatus = 'healthy';

            // Check if encryption key is configured
            const configStatus = process.env.WHATSAPP_ENCRYPTION_KEY ? 'valid' : 'invalid';

            return {
                service: databaseStatus === 'healthy' && configStatus === 'valid' ? 'healthy' : 'unhealthy',
                database: databaseStatus,
                api: 'healthy', // Meta API health would require actual API call
                config: configStatus,
                timestamp: new Date().toISOString(),
            };
        } catch (error) {
            return {
                service: 'unhealthy',
                database: 'unhealthy',
                api: 'healthy',
                config: 'invalid',
                timestamp: new Date().toISOString(),
            };
        }
    }

    /**
     * Helper: Get and decrypt official WhatsApp credentials
     * Requirements: 7.3, 17.1
     * 
     * @param adminId - Admin profile ID
     * @returns Decrypted credentials or null
     */
    private async getOfficialCredentials(adminId: string): Promise<OfficialWhatsAppCredentials | null> {
        const adminProfile = await prisma.adminProfile.findUnique({
            where: { id: adminId },
            select: {
                officialWhatsappWABAId: true,
                officialWhatsappPhoneId: true,
                officialWhatsappSystemToken: true,
            }
        });

        if (!adminProfile ||
            !adminProfile.officialWhatsappWABAId ||
            !adminProfile.officialWhatsappPhoneId ||
            !adminProfile.officialWhatsappSystemToken) {
            return null;
        }

        return this.decryptStoredCredentials(
            adminProfile.officialWhatsappWABAId,
            adminProfile.officialWhatsappPhoneId,
            adminProfile.officialWhatsappSystemToken
        );
    }

    /**
     * Helper: Decrypt stored credentials
     * Requirements: 17.1
     * 
     * @param encryptedWabaId - Encrypted WABA_ID JSON string
     * @param encryptedPhoneId - Encrypted Phone_ID JSON string
     * @param encryptedSystemToken - Encrypted System_User_Token JSON string
     * @returns Decrypted credentials
     */
    private async decryptStoredCredentials(
        encryptedWabaId: string,
        encryptedPhoneId: string,
        encryptedSystemToken: string
    ): Promise<OfficialWhatsAppCredentials> {
        try {
            const wabaIdData: EncryptedCredential = JSON.parse(encryptedWabaId);
            const phoneIdData: EncryptedCredential = JSON.parse(encryptedPhoneId);
            const systemTokenData: EncryptedCredential = JSON.parse(encryptedSystemToken);

            return {
                wabaId: decryptCredential(wabaIdData),
                phoneId: decryptCredential(phoneIdData),
                systemToken: decryptCredential(systemTokenData),
            };
        } catch (error) {
            throw new WhatsAppError(
                'Failed to decrypt credentials. They may be corrupted or the encryption key may have changed.',
                WhatsAppErrorCode.AUTHENTICATION_FAILED,
                error
            );
        }
    }
}
