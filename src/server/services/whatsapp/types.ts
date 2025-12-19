/**
 * WhatsApp Service Types and Interfaces
 * 
 * Core type definitions for WhatsApp integration functionality
 */

export interface WhatsAppCredentials {
    clientId: string;
    apiKey: string;
}

export interface WhatsAppConnectionStatus {
    ready: boolean;
    qr?: string;
    name?: string;
    hasCredentials: boolean;
}

export interface WhatsAppMessageRequest {
    gymId: string;
    memberId?: string;
    memberIds?: string[];
    message: string;
}

export interface WhatsAppMessageResult {
    success: boolean;
    message?: string;
    error?: string;
    memberId?: string;
    memberName?: string;
    phone?: string;
}

export interface BulkMessageResults {
    totalSent: number;
    totalFailed: number;
    results: WhatsAppMessageResult[];
}

// BaaS API Response Types
export interface BaaSAuthResponse {
    success: boolean;
    token: string;
    expiresIn: number;
    message: string;
}

export interface BaaSClientResponse {
    success: boolean;
    data: {
        id: string;
        name: string;
        apiKey: string;
        createdAt: string;
    };
    message: string;
}

export interface BaaSStatusResponse {
    ready: boolean;
    qr?: string;
    name?: string;
}

export interface BaaSMessageResponse {
    message: string;
    success?: boolean;
}

export interface BulkMessageItem {
    number: string;
    message: string;
}

// Service Context Interface
export interface WhatsAppServiceContext {
    adminId: string;
    gymId: string;
}

// Error Types
export enum WhatsAppErrorCode {
    AUTHENTICATION_FAILED = 'AUTHENTICATION_FAILED',
    CREDENTIALS_NOT_FOUND = 'CREDENTIALS_NOT_FOUND',
    CONNECTION_FAILED = 'CONNECTION_FAILED',
    INVALID_PHONE_NUMBER = 'INVALID_PHONE_NUMBER',
    MESSAGE_SEND_FAILED = 'MESSAGE_SEND_FAILED',
    RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
    WHATSAPP_NOT_CONNECTED = 'WHATSAPP_NOT_CONNECTED',
    ENVIRONMENT_CONFIG_ERROR = 'ENVIRONMENT_CONFIG_ERROR',
}

export class WhatsAppError extends Error {
    constructor(
        message: string,
        public code: WhatsAppErrorCode,
        public originalError?: any
    ) {
        super(message);
        this.name = 'WhatsAppError';
    }
}

// Member Profile Extension for WhatsApp
export interface MemberWithWhatsApp {
    id: string;
    name?: string | null;
    phone?: string | null;
    formattedPhone?: string;
    canReceiveWhatsApp: boolean;
}

// Environment Configuration
export interface WhatsAppConfig {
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
}
