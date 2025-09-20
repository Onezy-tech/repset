/**
 * WhatsApp Service Implementation
 * 
 * Main service class for WhatsApp integration with credential management
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 10.3, 10.4
 */

import { prisma } from '../../../db';
import { WhatsAppConfigService } from './configService';
import { WhatsAppErrorHandler } from './errorHandler';
import { PhoneNumberService } from './phoneNumberService';
import {
    WhatsAppError,
    WhatsAppErrorCode,
    type BulkMessageResults,
    type WhatsAppConnectionStatus,
    type WhatsAppCredentials,
    type WhatsAppMessageResult
} from './types';
import { WhatsAppApiClient } from './whatsappApiClient';
import type { IWhatsAppService } from './whatsappServiceInterface';

export class WhatsAppService implements IWhatsAppService {
    private apiClient: WhatsAppApiClient;
    private configService: WhatsAppConfigService;

    constructor() {
        this.apiClient = new WhatsAppApiClient();
        this.configService = WhatsAppConfigService.getInstance();
    }

    /**
     * Generate new WhatsApp credentials for an admin
     * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 7.1, 7.2
     */
    async generateCredentials(adminId: string): Promise<WhatsAppCredentials> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            // Validate admin exists
            const adminProfile = await prisma.adminProfile.findUnique({
                where: { id: adminId },
                include: { user: true }
            });

            if (!adminProfile) {
                throw new WhatsAppError(
                    'Admin profile not found',
                    WhatsAppErrorCode.AUTHENTICATION_FAILED
                );
            }

            // Get admin credentials for BaaS authentication
            const { username, password } = this.configService.getAdminCredentials();

            // Authenticate with WhatsApp BaaS
            const { token } = await this.apiClient.authenticateAdmin(username, password);

            // Generate unique client name using admin info
            const clientName = `gym-admin-${adminProfile.user.name || adminProfile.id}-${Date.now()}`;

            // Create new API client
            const credentials = await this.apiClient.createClient(token, clientName);

            // Save credentials to database
            await this.saveCredentials(adminId, credentials);

            return credentials;
        }, { operation: 'generateCredentials', adminId });
    }

    /**
     * Retrieve stored WhatsApp credentials for an admin
     * Requirements: 7.3, 7.4, 10.3
     */
    async getStoredCredentials(adminId: string): Promise<WhatsAppCredentials | null> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            const adminProfile = await prisma.adminProfile.findUnique({
                where: { id: adminId },
                select: {
                    unofficialWhatsappClientId: true,
                    unofficialWhatsappAPIKey: true
                }
            });

            if (!adminProfile) {
                throw new WhatsAppError(
                    'Admin profile not found',
                    WhatsAppErrorCode.AUTHENTICATION_FAILED
                );
            }

            // Check if credentials exist
            if (!adminProfile.unofficialWhatsappClientId || !adminProfile.unofficialWhatsappAPIKey) {
                return null;
            }

            return {
                clientId: adminProfile.unofficialWhatsappClientId,
                apiKey: adminProfile.unofficialWhatsappAPIKey
            };
        }, { operation: 'getStoredCredentials', adminId });
    }

    /**
     * Save WhatsApp credentials to database
     * Requirements: 7.1, 7.2, 10.4
     */
    async saveCredentials(adminId: string, credentials: WhatsAppCredentials): Promise<void> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            // Validate credentials structure
            if (!credentials.clientId || !credentials.apiKey) {
                throw new WhatsAppError(
                    'Invalid credentials: clientId and apiKey are required',
                    WhatsAppErrorCode.AUTHENTICATION_FAILED
                );
            }

            // Update admin profile with credentials
            await prisma.adminProfile.update({
                where: { id: adminId },
                data: {
                    unofficialWhatsappClientId: credentials.clientId,
                    unofficialWhatsappAPIKey: credentials.apiKey
                }
            });
        }, { operation: 'saveCredentials', adminId, clientId: credentials.clientId });
    }

    /**
     * Get WhatsApp connection status using stored credentials
     * Requirements: 1.3, 1.4, 1.5, 7.3, 7.4
     */
    async getConnectionStatus(adminId: string): Promise<WhatsAppConnectionStatus> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            // Get stored credentials
            const credentials = await this.getStoredCredentials(adminId);

            if (!credentials) {
                return {
                    ready: false,
                    hasCredentials: false
                };
            }

            try {
                // Check connection status with BaaS
                const status = await this.apiClient.getStatus(credentials.apiKey, credentials.clientId);

                return {
                    ready: status.ready,
                    qr: status.qr,
                    name: status.name,
                    hasCredentials: true
                };
            } catch (error) {
                // If credentials are invalid, return appropriate status
                if (error instanceof Error && error.message.includes('Invalid API Key')) {
                    return {
                        ready: false,
                        hasCredentials: false
                    };
                }

                throw error;
            }
        }, { operation: 'getConnectionStatus', adminId });
    }

    /**
     * Disconnect WhatsApp client
     * Requirements: 2.6, 7.3, 7.4
     */
    async disconnect(adminId: string): Promise<void> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            const credentials = await this.getStoredCredentials(adminId);

            if (!credentials) {
                throw new WhatsAppError(
                    'No WhatsApp credentials found for admin',
                    WhatsAppErrorCode.CREDENTIALS_NOT_FOUND
                );
            }

            await this.apiClient.disconnect(credentials.apiKey, credentials.clientId);
        }, { operation: 'disconnect', adminId });
    }

    /**
     * Send a single WhatsApp message
     * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9
     */
    async sendMessage(
        adminId: string,
        phone: string,
        message: string
    ): Promise<WhatsAppMessageResult> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            // Get stored credentials
            const credentials = await this.getStoredCredentials(adminId);

            if (!credentials) {
                throw new WhatsAppError(
                    'No WhatsApp credentials found. Please set up WhatsApp integration first.',
                    WhatsAppErrorCode.CREDENTIALS_NOT_FOUND
                );
            }

            // Validate and format phone number
            const phoneResult = PhoneNumberService.formatForWhatsApp(phone);
            if (!phoneResult.isValid) {
                throw new WhatsAppError(
                    `Invalid phone number format: ${phone}`,
                    WhatsAppErrorCode.INVALID_PHONE_NUMBER
                );
            }

            // Validate message content
            if (!message || message.trim().length === 0) {
                throw new WhatsAppError(
                    'Message content cannot be empty',
                    WhatsAppErrorCode.MESSAGE_SEND_FAILED
                );
            }

            if (message.length > 1000) {
                throw new WhatsAppError(
                    'Message content exceeds maximum length of 1000 characters',
                    WhatsAppErrorCode.MESSAGE_SEND_FAILED
                );
            }

            try {
                // Debug log credentials (masked for security)
                console.log('WhatsApp credentials check:', {
                    hasApiKey: !!credentials.apiKey,
                    apiKeyLength: credentials.apiKey?.length,
                    apiKeyPrefix: credentials.apiKey?.substring(0, 8) + '...',
                    hasClientId: !!credentials.clientId,
                    clientIdLength: credentials.clientId?.length,
                });

                // Send message via API
                const result = await this.apiClient.sendMessage(
                    credentials.apiKey,
                    credentials.clientId,
                    phoneResult.formatted,
                    message.trim()
                );

                return {
                    success: result.success !== false,
                    message: result.message,
                    phone: phoneResult.formatted
                };
            } catch (error) {
                if (error instanceof Error && error.message.includes('not ready')) {
                    throw new WhatsAppError(
                        'WhatsApp is not connected. Please scan the QR code to connect.',
                        WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED,
                        error
                    );
                }

                throw new WhatsAppError(
                    `Failed to send message: ${error instanceof Error ? error.message : 'Unknown error'}`,
                    WhatsAppErrorCode.MESSAGE_SEND_FAILED,
                    error
                );
            }
        }, { operation: 'sendMessage', adminId, phone: PhoneNumberService.maskPhoneNumber(phone) });
    }

    /**
     * Send bulk WhatsApp messages
     * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9
     */
    async sendBulkMessages(
        adminId: string,
        messages: Array<{ phone: string; message: string }>
    ): Promise<BulkMessageResults> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            // Get stored credentials
            const credentials = await this.getStoredCredentials(adminId);

            if (!credentials) {
                throw new WhatsAppError(
                    'No WhatsApp credentials found. Please set up WhatsApp integration first.',
                    WhatsAppErrorCode.CREDENTIALS_NOT_FOUND
                );
            }

            // Validate bulk size limit
            const maxBulkSize = this.configService.getApiConfig().maxBulkSize;
            if (messages.length > maxBulkSize) {
                throw new WhatsAppError(
                    `Bulk message limit exceeded. Maximum ${maxBulkSize} messages allowed per batch.`,
                    WhatsAppErrorCode.MESSAGE_SEND_FAILED
                );
            }

            // Process and validate messages
            const validMessages: Array<{ phone: string; message: string; originalIndex: number }> = [];
            const results: WhatsAppMessageResult[] = [];

            for (let i = 0; i < messages.length; i++) {
                const messageItem = messages[i];
                if (!messageItem) continue;

                const { phone, message } = messageItem;

                // Validate phone number
                const phoneResult = PhoneNumberService.formatForWhatsApp(phone);
                if (!phoneResult.isValid) {
                    results.push({
                        success: false,
                        error: `Invalid phone number format: ${phone}`,
                        phone: phone
                    });
                    continue;
                }

                // Validate message content
                if (!message || message.trim().length === 0) {
                    results.push({
                        success: false,
                        error: 'Message content cannot be empty',
                        phone: phoneResult.formatted
                    });
                    continue;
                }

                if (message.length > 1000) {
                    results.push({
                        success: false,
                        error: 'Message content exceeds maximum length of 1000 characters',
                        phone: phoneResult.formatted
                    });
                    continue;
                }

                validMessages.push({
                    phone: phoneResult.formatted,
                    message: message.trim(),
                    originalIndex: i
                });
            }

            // Send messages individually for better reliability and individual results
            if (validMessages.length > 0) {
                for (const validMessage of validMessages) {
                    try {
                        const messageResult = await this.apiClient.sendMessage(
                            credentials.apiKey,
                            credentials.clientId,
                            validMessage.phone,
                            validMessage.message
                        );

                        results.push({
                            success: messageResult.success !== false,
                            message: messageResult.message,
                            phone: validMessage.phone
                        });

                        // Add small delay between messages to avoid rate limiting
                        if (validMessages.length > 1) {
                            await new Promise(resolve => setTimeout(resolve, 1000)); // 1 second delay
                        }
                    } catch (error) {
                        let errorMessage = 'Failed to send message';

                        if (error instanceof Error && error.message.includes('not ready')) {
                            errorMessage = 'WhatsApp is not connected. Please scan the QR code to connect.';
                        } else if (error instanceof Error) {
                            errorMessage = error.message;
                        }

                        results.push({
                            success: false,
                            error: errorMessage,
                            phone: validMessage.phone
                        });
                    }
                }
            }

            // Calculate totals
            const totalSent = results.filter(r => r.success).length;
            const totalFailed = results.filter(r => !r.success).length;

            return {
                totalSent,
                totalFailed,
                results
            };
        }, {
            operation: 'sendBulkMessages',
            adminId,
            messageCount: messages.length,
            phones: messages.map(m => PhoneNumberService.maskPhoneNumber(m.phone))
        });
    }

    /**
     * Validate WhatsApp credentials
     * Requirements: 7.3, 7.4, 7.5
     */
    async validateCredentials(credentials: WhatsAppCredentials): Promise<boolean> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            if (!credentials.clientId || !credentials.apiKey) {
                return false;
            }

            try {
                // Try to get status to validate credentials
                await this.apiClient.getStatus(credentials.apiKey, credentials.clientId);
                return true;
            } catch (error) {
                // If credentials are invalid, return false
                if (error instanceof Error &&
                    (error.message.includes('Invalid API Key') ||
                        error.message.includes('Unauthorized') ||
                        error.message.includes('Client not found'))) {
                    return false;
                }

                // For other errors, re-throw
                throw error;
            }
        }, { operation: 'validateCredentials', clientId: credentials.clientId });
    }

    /**
     * Check if WhatsApp is ready for messaging
     * Requirements: 1.5, 2.1, 2.2
     */
    async isWhatsAppReady(adminId: string): Promise<boolean> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            const status = await this.getConnectionStatus(adminId);
            return status.hasCredentials && status.ready;
        }, { operation: 'isWhatsAppReady', adminId });
    }

    /**
     * Clear stored credentials (for security or reset purposes)
     * Requirements: 7.5, 7.6
     */
    async clearCredentials(adminId: string): Promise<void> {
        return WhatsAppErrorHandler.withErrorHandling(async () => {
            await prisma.adminProfile.update({
                where: { id: adminId },
                data: {
                    unofficialWhatsappClientId: null,
                    unofficialWhatsappAPIKey: null
                }
            });
        }, { operation: 'clearCredentials', adminId });
    }

    /**
     * Get admin profile with WhatsApp credentials (for internal use)
     * Requirements: 10.3, 10.4
     */
    private async getAdminProfileWithCredentials(adminId: string) {
        const adminProfile = await prisma.adminProfile.findUnique({
            where: { id: adminId },
            select: {
                id: true,
                userId: true,
                unofficialWhatsappClientId: true,
                unofficialWhatsappAPIKey: true,
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });

        if (!adminProfile) {
            throw new WhatsAppError(
                'Admin profile not found',
                WhatsAppErrorCode.AUTHENTICATION_FAILED
            );
        }

        return adminProfile;
    }

    /**
     * Get service health status
     * Useful for monitoring and debugging
     */
    async getHealthStatus(): Promise<{
        service: 'healthy' | 'unhealthy';
        database: 'healthy' | 'unhealthy';
        api: 'healthy' | 'unhealthy';
        config: 'valid' | 'invalid';
        timestamp: string;
    }> {
        const timestamp = new Date().toISOString();

        try {
            // Test database connection
            let databaseStatus: 'healthy' | 'unhealthy' = 'healthy';
            try {
                await prisma.$queryRaw`SELECT 1`;
            } catch {
                databaseStatus = 'unhealthy';
            }

            // Test API client
            let apiStatus: 'healthy' | 'unhealthy' = 'healthy';
            try {
                const healthCheck = await this.apiClient.healthCheck();
                apiStatus = healthCheck.status;
            } catch {
                apiStatus = 'unhealthy';
            }

            // Test configuration
            const configStatus = this.configService.validateConfig() ? 'valid' : 'invalid';

            // Overall service status
            const serviceStatus = (databaseStatus === 'healthy' && configStatus === 'valid')
                ? 'healthy'
                : 'unhealthy';

            return {
                service: serviceStatus,
                database: databaseStatus,
                api: apiStatus,
                config: configStatus,
                timestamp
            };
        } catch (error) {
            return {
                service: 'unhealthy',
                database: 'unhealthy',
                api: 'unhealthy',
                config: 'invalid',
                timestamp
            };
        }
    }
}