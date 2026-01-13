/**
 * Error Handling and Logging Service
 * 
 * Centralized error handling for WhatsApp operations
 * Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 17.4
 */

import { logger } from "@/lib/logger";
import type { PrismaClient } from "@/lib/prisma/generated/client";

export enum WhatsAppErrorType {
    CREDENTIAL_ERROR = 'CREDENTIAL_ERROR',
    TEMPLATE_ERROR = 'TEMPLATE_ERROR',
    RATE_LIMIT_ERROR = 'RATE_LIMIT_ERROR',
    API_ERROR = 'API_ERROR',
    VALIDATION_ERROR = 'VALIDATION_ERROR',
    NETWORK_ERROR = 'NETWORK_ERROR',
}

export interface WhatsAppError {
    type: WhatsAppErrorType;
    message: string;
    userMessage: string;
    context?: Record<string, any>;
}

/**
 * Format user-facing error messages
 * Requirements: 12.1, 12.2, 12.3, 12.4, 12.5
 */
export function formatUserError(error: WhatsAppError): string {
    switch (error.type) {
        case WhatsAppErrorType.CREDENTIAL_ERROR:
            return `Credential Error: ${error.userMessage}. Please check your WhatsApp Business API credentials in settings.`;

        case WhatsAppErrorType.TEMPLATE_ERROR:
            return `Template Error: ${error.userMessage}. Please review your template configuration.`;

        case WhatsAppErrorType.RATE_LIMIT_ERROR:
            return `Rate Limit Exceeded: ${error.userMessage}. Please wait a moment before sending more messages.`;

        case WhatsAppErrorType.API_ERROR:
            return `API Error: ${error.userMessage}. Please try again later or contact support if the issue persists.`;

        case WhatsAppErrorType.VALIDATION_ERROR:
            return `Validation Error: ${error.userMessage}. Please check your input and try again.`;

        case WhatsAppErrorType.NETWORK_ERROR:
            return `Network Error: ${error.userMessage}. Please check your internet connection and try again.`;

        default:
            return `An error occurred: ${error.userMessage}. Please try again or contact support.`;
    }
}

/**
 * Log error with context
 * Requirements: 12.6
 */
export function logWhatsAppError(
    error: WhatsAppError,
    context: {
        gymId?: string;
        userId?: string;
        operation: string;
        timestamp?: Date;
    }
): void {
    logger.error('WhatsApp operation error', {
        errorType: error.type,
        message: error.message,
        userMessage: error.userMessage,
        operation: context.operation,
        gymId: context.gymId,
        userId: context.userId,
        timestamp: context.timestamp || new Date(),
        errorContext: error.context,
    });
}

/**
 * Audit log for credential operations
 * Requirements: 17.4
 */
export async function auditCredentialOperation(
    prisma: PrismaClient,
    operation: 'CREATE' | 'UPDATE' | 'DELETE' | 'ACCESS',
    userId: string,
    adminProfileId: string,
    details?: Record<string, any>
): Promise<void> {
    try {
        // Log to security audit system
        logger.info('WhatsApp credential operation', {
            operation,
            userId,
            adminProfileId,
            timestamp: new Date().toISOString(),
            details,
        });

        // Could also store in database audit table if needed
        // await prisma.securityAuditLog.create({ ... });
    } catch (error) {
        logger.error('Failed to audit credential operation', { error });
    }
}

/**
 * Parse Meta API errors into user-friendly messages
 */
export function parseMetaApiError(metaError: string): WhatsAppError {
    if (metaError.includes('Invalid OAuth')) {
        return {
            type: WhatsAppErrorType.CREDENTIAL_ERROR,
            message: metaError,
            userMessage: 'Your access token is invalid or expired. Please generate a new System User Token.',
        };
    }

    if (metaError.includes('permission')) {
        return {
            type: WhatsAppErrorType.CREDENTIAL_ERROR,
            message: metaError,
            userMessage: 'Your token lacks required permissions. Please ensure it has whatsapp_business_messaging and whatsapp_business_management permissions.',
        };
    }

    if (metaError.includes('429') || metaError.includes('rate limit')) {
        return {
            type: WhatsAppErrorType.RATE_LIMIT_ERROR,
            message: metaError,
            userMessage: 'You have exceeded the rate limit. Please wait before sending more messages.',
        };
    }

    if (metaError.includes('template')) {
        return {
            type: WhatsAppErrorType.TEMPLATE_ERROR,
            message: metaError,
            userMessage: 'There is an issue with your template. Please check that it is approved and correctly configured.',
        };
    }

    if (metaError.includes('network') || metaError.includes('timeout')) {
        return {
            type: WhatsAppErrorType.NETWORK_ERROR,
            message: metaError,
            userMessage: 'Network connection issue. Please check your internet connection.',
        };
    }

    return {
        type: WhatsAppErrorType.API_ERROR,
        message: metaError,
        userMessage: 'An unexpected error occurred with the WhatsApp API.',
    };
}
