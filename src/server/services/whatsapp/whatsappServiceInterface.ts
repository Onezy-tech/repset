/**
 * WhatsApp Service Interface
 * 
 * Defines the contract for WhatsApp service implementations
 * This interface ensures consistent behavior across different implementations
 */

import type {
    BulkMessageResults,
    WhatsAppConnectionStatus,
    WhatsAppCredentials,
    WhatsAppMessageResult
} from './types';

export interface IWhatsAppService {
    // Credential Management (Database operations)
    generateCredentials(adminId: string): Promise<WhatsAppCredentials>;
    getStoredCredentials(adminId: string): Promise<WhatsAppCredentials | null>;
    saveCredentials(adminId: string, credentials: WhatsAppCredentials): Promise<void>;

    // Connection Management (Uses credentials from database)
    getConnectionStatus(adminId: string): Promise<WhatsAppConnectionStatus>;
    disconnect(adminId: string): Promise<void>;

    // Message Operations (Fetches credentials from database)
    sendMessage(
        adminId: string,
        phone: string,
        message: string
    ): Promise<WhatsAppMessageResult>;

    sendBulkMessages(
        adminId: string,
        messages: Array<{ phone: string; message: string }>
    ): Promise<BulkMessageResults>;

    // Utility Methods
    validateCredentials(credentials: WhatsAppCredentials): Promise<boolean>;
    isWhatsAppReady(adminId: string): Promise<boolean>;
    clearCredentials(adminId: string): Promise<void>;
    getHealthStatus(): Promise<{
        service: 'healthy' | 'unhealthy';
        database: 'healthy' | 'unhealthy';
        api: 'healthy' | 'unhealthy';
        config: 'valid' | 'invalid';
        timestamp: string;
    }>;
}

export interface IWhatsAppApiClient {
    // Authentication
    authenticateAdmin(username: string, password: string): Promise<{ token: string; expiresIn: number }>;

    // Client Management
    createClient(token: string, name: string): Promise<WhatsAppCredentials>;

    // Connection Management
    getStatus(apiKey: string, clientId: string): Promise<{ ready: boolean; qr?: string; name?: string }>;
    disconnect(apiKey: string, clientId: string): Promise<void>;

    // Message Operations
    sendMessage(
        apiKey: string,
        clientId: string,
        number: string,
        message: string
    ): Promise<{ message: string; success?: boolean }>;

    sendBulkMessages(
        apiKey: string,
        clientId: string,
        messages: Array<{ number: string; message: string }>
    ): Promise<{ message: string; success?: boolean }>;
}

// Service Factory Interface
export interface IWhatsAppServiceFactory {
    createService(): IWhatsAppService;
    createApiClient(): IWhatsAppApiClient;
}

// Configuration Interface
export interface IWhatsAppConfigService {
    getConfig(): {
        baasUrl: string;
        adminUsername: string;
        adminPassword: string;
        jwtSecret: string;
        jwtExpiresIn: string;
        jwtIssuer: string;
        jwtAudience: string;
        requestTimeout: number;
        maxBulkSize: number;
        rateLimitPerMinute: number;
    };

    validateConfig(): boolean;
    isFeatureEnabled(): boolean;
}
