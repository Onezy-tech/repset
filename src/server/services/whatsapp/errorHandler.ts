/**
 * WhatsApp Error Handling Utilities
 * 
 * Provides centralized error handling and mapping for WhatsApp integration
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7
 */

import { WhatsAppError, WhatsAppErrorCode } from './types';

export class WhatsAppErrorHandler {
    /**
     * Handle and map API errors to WhatsApp errors
     * Requirements: 8.1, 8.2, 8.3, 8.4
     */
    static handleApiError(error: any): WhatsAppError {
        if (error instanceof WhatsAppError) {
            return error;
        }

        // Handle fetch/network errors
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            return new WhatsAppError(
                'Unable to connect to WhatsApp service. Please check your internet connection.',
                WhatsAppErrorCode.CONNECTION_FAILED,
                error
            );
        }

        // Handle timeout errors
        if (error.name === 'AbortError' || error.message?.includes('timeout')) {
            return new WhatsAppError(
                'WhatsApp service request timed out. Please try again.',
                WhatsAppErrorCode.CONNECTION_FAILED,
                error
            );
        }

        // Map specific API error messages
        const errorMessage = error.message || error.toString();

        if (errorMessage.includes('Invalid API Key') || errorMessage.includes('Invalid credentials')) {
            return new WhatsAppError(
                'WhatsApp credentials are invalid. Please regenerate your credentials.',
                WhatsAppErrorCode.AUTHENTICATION_FAILED,
                error
            );
        }

        if (errorMessage.includes('not ready') || errorMessage.includes('not connected')) {
            return new WhatsAppError(
                'WhatsApp is not connected. Please scan the QR code to connect.',
                WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED,
                error
            );
        }

        // Handle generic "Internal server error" from BaaS (usually means not connected)
        if (errorMessage.includes('Internal server error') || errorMessage.includes('500')) {
            return new WhatsAppError(
                'WhatsApp service error. This usually means WhatsApp is not connected. Please check connection status and scan QR code if needed.',
                WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED,
                error
            );
        }

        if (errorMessage.includes('rate limit') || errorMessage.includes('too many requests')) {
            return new WhatsAppError(
                'Rate limit exceeded. Please wait a moment before sending more messages.',
                WhatsAppErrorCode.RATE_LIMIT_EXCEEDED,
                error
            );
        }

        if (errorMessage.includes('invalid phone') || errorMessage.includes('invalid number')) {
            return new WhatsAppError(
                'Invalid phone number format. Please check the phone number.',
                WhatsAppErrorCode.INVALID_PHONE_NUMBER,
                error
            );
        }

        if (errorMessage.includes('message failed') || errorMessage.includes('send failed')) {
            return new WhatsAppError(
                'Failed to send WhatsApp message. Please try again.',
                WhatsAppErrorCode.MESSAGE_SEND_FAILED,
                error
            );
        }

        // Default error for unknown cases
        return new WhatsAppError(
            'An unexpected error occurred with WhatsApp integration.',
            WhatsAppErrorCode.CONNECTION_FAILED,
            error
        );
    }

    /**
     * Get user-friendly error message based on error code
     * Requirements: 8.1, 8.6
     */
    static getUserFriendlyMessage(error: WhatsAppError): string {
        switch (error.code) {
            case WhatsAppErrorCode.AUTHENTICATION_FAILED:
                return 'WhatsApp credentials are invalid. Please regenerate your credentials in the WhatsApp setup.';

            case WhatsAppErrorCode.CREDENTIALS_NOT_FOUND:
                return 'WhatsApp is not set up. Please complete the WhatsApp setup first.';

            case WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED:
                return 'WhatsApp is not connected. Please scan the QR code to connect your WhatsApp account.';

            case WhatsAppErrorCode.INVALID_PHONE_NUMBER:
                return 'Invalid phone number format. Please check the member\'s phone number.';

            case WhatsAppErrorCode.MESSAGE_SEND_FAILED:
                return 'Failed to send WhatsApp message. Please check your connection and try again.';

            case WhatsAppErrorCode.RATE_LIMIT_EXCEEDED:
                return 'Too many messages sent. Please wait a moment before sending more messages.';

            case WhatsAppErrorCode.CONNECTION_FAILED:
                return 'Unable to connect to WhatsApp service. Please check your internet connection.';

            case WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR:
                return 'WhatsApp service is not properly configured. Please contact support.';

            default:
                return error.message || 'An error occurred with WhatsApp integration.';
        }
    }

    /**
     * Check if error is retryable
     * Requirements: 8.4, 8.5
     */
    static isRetryableError(error: WhatsAppError): boolean {
        const retryableCodes = [
            WhatsAppErrorCode.CONNECTION_FAILED,
            WhatsAppErrorCode.MESSAGE_SEND_FAILED,
            WhatsAppErrorCode.RATE_LIMIT_EXCEEDED,
        ];

        return retryableCodes.includes(error.code);
    }

    /**
     * Get retry delay in milliseconds based on error type
     * Requirements: 8.4, 8.5
     */
    static getRetryDelay(error: WhatsAppError, attempt: number): number {
        switch (error.code) {
            case WhatsAppErrorCode.RATE_LIMIT_EXCEEDED:
                // Exponential backoff for rate limits: 5s, 10s, 20s, 40s
                return Math.min(5000 * Math.pow(2, attempt), 60000);

            case WhatsAppErrorCode.CONNECTION_FAILED:
                // Linear backoff for connection issues: 2s, 4s, 6s, 8s
                return Math.min(2000 * (attempt + 1), 10000);

            case WhatsAppErrorCode.MESSAGE_SEND_FAILED:
                // Short delay for message failures: 1s, 2s, 3s, 4s
                return Math.min(1000 * (attempt + 1), 5000);

            default:
                return 1000; // Default 1 second delay
        }
    }

    /**
     * Log error with appropriate level and context
     * Requirements: 8.7
     */
    static logError(error: WhatsAppError, context?: Record<string, any>): void {
        const logData = {
            error: {
                name: error.name,
                message: error.message,
                code: error.code,
                stack: error.stack,
            },
            context,
            timestamp: new Date().toISOString(),
        };

        // Log with appropriate level based on error severity
        switch (error.code) {
            case WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR:
            case WhatsAppErrorCode.AUTHENTICATION_FAILED:
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('WhatsApp Critical Error:', logData);
                break;

            case WhatsAppErrorCode.CONNECTION_FAILED:
            case WhatsAppErrorCode.MESSAGE_SEND_FAILED:
                break;

            case WhatsAppErrorCode.RATE_LIMIT_EXCEEDED:
            case WhatsAppErrorCode.INVALID_PHONE_NUMBER:
                break;

            default:
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('WhatsApp Unknown Error:', logData);
        }
    }

    /**
     * Create error response for API endpoints
     * Requirements: 8.6, 8.7
     */
    static createErrorResponse(error: WhatsAppError): {
        success: false;
        error: {
            code: string;
            message: string;
            userMessage: string;
        };
    } {
        return {
            success: false,
            error: {
                code: error.code,
                message: error.message,
                userMessage: this.getUserFriendlyMessage(error),
            },
        };
    }

    /**
     * Wrap async function with error handling
     * Requirements: 8.1, 8.7
     */
    static async withErrorHandling<T>(
        operation: () => Promise<T>,
        context?: Record<string, any>
    ): Promise<T> {
        try {
            return await operation();
        } catch (error) {
            const whatsappError = this.handleApiError(error);
            this.logError(whatsappError, context);
            throw whatsappError;
        }
    }

    /**
     * Retry operation with exponential backoff
     * Requirements: 8.4, 8.5
     */
    static async withRetry<T>(
        operation: () => Promise<T>,
        maxAttempts: number = 3,
        context?: Record<string, any>
    ): Promise<T> {
        let lastError: WhatsAppError | null = null;

        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
                return await operation();
            } catch (error) {
                const whatsappError = this.handleApiError(error);
                lastError = whatsappError;

                // Don't retry if error is not retryable or this is the last attempt
                if (!this.isRetryableError(whatsappError) || attempt === maxAttempts - 1) {
                    this.logError(whatsappError, { ...context, attempt, maxAttempts });
                    throw whatsappError;
                }

                // Wait before retrying
                const delay = this.getRetryDelay(whatsappError, attempt);
                console.warn(`WhatsApp operation failed (attempt ${attempt + 1}/${maxAttempts}), retrying in ${delay}ms:`, whatsappError.message);

                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }

        // This should never be reached, but TypeScript requires it
        throw lastError || new WhatsAppError('Unknown error during retry operation', WhatsAppErrorCode.CONNECTION_FAILED);
    }
}
