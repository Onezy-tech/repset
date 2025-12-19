/**
 * WhatsApp Error Handling Hook
 * Provides error handling utilities for WhatsApp operations in React components
 * Requirements: 8.1, 8.2, 8.6, 10.6
 */

import { useToast } from '@/hooks/useToast';
import {
    formatBulkOperationResults,
    formatWhatsAppErrorForToast,
    getContextualWhatsAppError,
    getErrorAction,
    getWhatsAppErrorFeedback
} from '@/lib/feedback/whatsappErrorFeedback';
import { WhatsAppError } from '@/server/services/whatsapp/types';
import { useCallback } from 'react';

export interface WhatsAppErrorHandlerOptions {
    operation?: 'setup' | 'connect' | 'send_message' | 'send_bulk' | 'status_check';
    showToast?: boolean;
    onRetry?: () => void;
    onSetup?: () => void;
    onReconnect?: () => void;
    onContactSupport?: () => void;
}

export interface WhatsAppErrorHandler {
    handleError: (error: Error, options?: WhatsAppErrorHandlerOptions) => void;
    handleBulkResults: (results: {
        totalSent: number;
        totalFailed: number;
        results: Array<{ success: boolean; memberName?: string; error?: string; }>;
    }) => void;
    showErrorToast: (error: Error, operation?: string) => void;
    showSuccessToast: (message: string, details?: string) => void;
    getErrorFeedback: (error: Error, operation?: string) => ReturnType<typeof getWhatsAppErrorFeedback>;
}

/**
 * Hook for handling WhatsApp errors with user-friendly feedback
 * Requirements: 8.1, 8.2, 8.6, 10.6
 */
export function useWhatsAppError(): WhatsAppErrorHandler {
    const { success, error: showToast, warning, info } = useToast();

    const handleError = useCallback((error: Error, options: WhatsAppErrorHandlerOptions = {}) => {
        const {
            operation,
            showToast: shouldShowToast = true,
            onRetry,
            onSetup,
            onReconnect,
            onContactSupport
        } = options;

        // Get contextual error feedback
        const feedback = operation
            ? getContextualWhatsAppError(error, operation)
            : getWhatsAppErrorFeedback(error);

        // Show toast notification if requested
        if (shouldShowToast) {
            const toastData = formatWhatsAppErrorForToast(error);

            switch (toastData.type) {
                case 'error':
                    showToast(toastData.title, toastData.message);
                    break;
                case 'warning':
                    warning(toastData.title, toastData.message);
                    break;
                case 'info':
                    info(toastData.title, toastData.message);
                    break;
            }
        }

        // Handle automatic actions based on error type
        const errorAction = getErrorAction(error);
        if (errorAction) {
            switch (errorAction.action) {
                case 'retry':
                    if (onRetry) {
                        // Add a small delay before retry to prevent immediate re-execution
                        setTimeout(onRetry, 1000);
                    }
                    break;
                case 'setup':
                    if (onSetup) {
                        onSetup();
                    }
                    break;
                case 'reconnect':
                    if (onReconnect) {
                        onReconnect();
                    }
                    break;
                case 'contact':
                    if (onContactSupport) {
                        onContactSupport();
                    }
                    break;
            }
        }

        // Log error for debugging
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('WhatsApp Error:', {
            error: error.message,
            code: error instanceof WhatsAppError ? error.code : 'UNKNOWN',
            operation,
            feedback: feedback.title,
            timestamp: new Date().toISOString()
        });
    }, [showToast, warning, info]);

    const handleBulkResults = useCallback((results: {
        totalSent: number;
        totalFailed: number;
        results: Array<{ success: boolean; memberName?: string; error?: string; }>;
    }) => {
        const formatted = formatBulkOperationResults(results);

        switch (formatted.type) {
            case 'success':
                success(formatted.title, formatted.message);
                break;
            case 'warning':
                warning(formatted.title, formatted.message);
                break;
            case 'error':
                showToast(formatted.title, formatted.message);
                break;
        }

        // Log detailed results for debugging
        process.env.NODE_ENV === "development" && console.log('WhatsApp bulk operation results:', {
            ...results,
            timestamp: new Date().toISOString()
        });
    }, [success, warning, showToast]);

    const showErrorToast = useCallback((error: Error, operation?: string) => {
        handleError(error, { operation: operation as any, showToast: true });
    }, [handleError]);

    const showSuccessToast = useCallback((message: string, details?: string) => {
        success('WhatsApp Success', details || message);
    }, [success]);

    const getErrorFeedback = useCallback((error: Error, operation?: string) => {
        return operation
            ? getContextualWhatsAppError(error, operation as any)
            : getWhatsAppErrorFeedback(error);
    }, []);

    return {
        handleError,
        handleBulkResults,
        showErrorToast,
        showSuccessToast,
        getErrorFeedback
    };
}

/**
 * Hook for WhatsApp operations with automatic error handling and retry logic
 * Requirements: 8.4, 8.5, 8.6
 */
export function useWhatsAppOperation<T = any>() {
    const errorHandler = useWhatsAppError();

    const executeWithRetry = useCallback(async (
        operation: () => Promise<T>,
        options: {
            maxRetries?: number;
            operation?: 'setup' | 'connect' | 'send_message' | 'send_bulk' | 'status_check';
            onSuccess?: (result: T) => void;
            onError?: (error: Error) => void;
            showToast?: boolean;
        } = {}
    ): Promise<T | null> => {
        const {
            maxRetries = 3,
            operation: operationType,
            onSuccess,
            onError,
            showToast = true
        } = options;

        let lastError: Error | null = null;

        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                const result = await operation();

                if (onSuccess) {
                    onSuccess(result);
                }

                return result;
            } catch (error) {
                lastError = error as Error;

                // Check if error is retryable
                const feedback = errorHandler.getErrorFeedback(lastError, operationType);

                if (!feedback.retryable || attempt === maxRetries - 1) {
                    // Don't retry or this is the last attempt
                    break;
                }

                // Calculate delay based on error type and attempt
                let delay = 1000; // Default 1 second
                if (lastError instanceof WhatsAppError) {
                    // Use exponential backoff for retryable errors
                    delay = Math.min(1000 * Math.pow(2, attempt), 10000);
                }

                console.log(`Retry attempt ${attempt + 1}/${maxRetries} after error:`, lastError.message);

                // Wait before retrying
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }

        // All retries failed
        if (lastError) {
            errorHandler.handleError(lastError, {
                operation: operationType,
                showToast
            });

            if (onError) {
                onError(lastError);
            }
        }

        return null;
    }, [errorHandler]);

    return {
        executeWithRetry,
        ...errorHandler
    };
}

/**
 * Hook for handling WhatsApp connection status with automatic error handling
 * Requirements: 8.1, 8.6, 10.6
 */
export function useWhatsAppConnectionError() {
    const errorHandler = useWhatsAppError();

    const handleConnectionError = useCallback((error: Error, onReconnect?: () => void) => {
        errorHandler.handleError(error, {
            operation: 'connect',
            onReconnect
        });
    }, [errorHandler]);

    const handleSetupError = useCallback((error: Error, onSetup?: () => void) => {
        errorHandler.handleError(error, {
            operation: 'setup',
            onSetup
        });
    }, [errorHandler]);

    const handleStatusError = useCallback((error: Error) => {
        errorHandler.handleError(error, {
            operation: 'status_check',
            showToast: false // Status checks are usually silent
        });
    }, [errorHandler]);

    return {
        handleConnectionError,
        handleSetupError,
        handleStatusError,
        ...errorHandler
    };
}
