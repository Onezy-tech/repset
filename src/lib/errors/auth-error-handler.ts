/**
 * Authentication-specific error handling for tRPC client
 * Implements Requirements 2.2, 2.4 for better authentication error messages
 */

import { TRPCClientError } from '@trpc/client';
import { toast } from 'sonner';
import { errorLogger } from './enhanced-logger';
import { ERROR_MESSAGES, ErrorCode } from './error-types';

export interface AuthErrorInfo {
    code: ErrorCode;
    message: string;
    userMessage: string;
    isAuthError: boolean;
    shouldRedirect: boolean;
    redirectPath?: string;
    requestId?: string;
    requiredRole?: string;
    currentRole?: string;
}

/**
 * Extract authentication-specific error information from tRPC errors
 */
export function extractAuthErrorInfo(error: unknown): AuthErrorInfo {
    // Handle tRPC authentication errors
    if (error instanceof TRPCClientError) {
        const errorCode = error.data?.code as ErrorCode;
        const httpStatus = error.data?.httpStatus;
        const authError = error.data?.authError;

        // Handle 401 Unauthorized errors
        if (errorCode === ErrorCode.UNAUTHORIZED || httpStatus === 401) {
            return {
                code: ErrorCode.UNAUTHORIZED,
                message: error.message,
                userMessage: error.data?.userMessage || 'You need to be logged in to access this feature. Please sign in and try again.',
                isAuthError: true,
                shouldRedirect: true,
                redirectPath: '/sign-in',
                requestId: error.data?.requestId,
            };
        }

        // Handle 403 Forbidden errors
        if (errorCode === ErrorCode.FORBIDDEN || httpStatus === 403) {
            const requiredRole = authError?.requiredRole || error.data?.requiredRole;
            const currentRole = authError?.currentRole || error.data?.currentRole;

            let userMessage = error.data?.userMessage;

            // Provide specific messages based on role requirements
            if (!userMessage) {
                if (requiredRole === 'SUPERADMIN') {
                    userMessage = 'This feature requires super admin privileges. Contact your administrator if you believe this is an error.';
                } else if (requiredRole === 'ADMIN') {
                    userMessage = 'This feature requires admin privileges. Contact your gym administrator for access.';
                } else if (requiredRole === 'STAFF') {
                    userMessage = 'This feature requires staff privileges. Contact your gym administrator for access.';
                } else {
                    userMessage = 'You do not have permission to access this feature. Contact your administrator if you believe this is an error.';
                }
            }

            return {
                code: ErrorCode.FORBIDDEN,
                message: error.message,
                userMessage,
                isAuthError: true,
                shouldRedirect: false,
                requestId: error.data?.requestId,
                requiredRole,
                currentRole,
            };
        }
    }

    // Handle network/connection errors that might be auth-related
    if (error instanceof TypeError && error.message.includes('fetch')) {
        return {
            code: ErrorCode.CONNECTION_ERROR,
            message: error.message,
            userMessage: 'Unable to connect to the server. Please check your internet connection and try again.',
            isAuthError: false,
            shouldRedirect: false,
        };
    }

    // Handle other errors
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
        code: ErrorCode.INTERNAL_ERROR,
        message: errorMessage,
        userMessage: ERROR_MESSAGES[ErrorCode.INTERNAL_ERROR],
        isAuthError: false,
        shouldRedirect: false,
    };
}

/**
 * Handle authentication errors with appropriate user feedback
 */
export function handleAuthError(
    error: unknown,
    options: {
        operation?: string;
        showToast?: boolean;
        logError?: boolean;
        onRedirect?: (path: string) => void;
    } = {}
): AuthErrorInfo {
    const {
        operation,
        showToast = true,
        logError = true,
        onRedirect,
    } = options;

    const authErrorInfo = extractAuthErrorInfo(error);

    // Log the error for debugging and monitoring
    if (logError) {
        if (error instanceof TRPCClientError && operation) {
            errorLogger.logTRPCError(
                error,
                operation,
                undefined, // Input not available on client
                undefined, // Duration not available
                {
                    source: 'auth-error-handler',
                    operation,
                    requestId: authErrorInfo.requestId,
                    authError: true,
                    requiredRole: authErrorInfo.requiredRole,
                    currentRole: authErrorInfo.currentRole,
                }
            );
        } else {
            errorLogger.logError(
                error instanceof Error ? error : new Error(String(error)),
                {
                    source: 'auth-error-handler',
                    operation,
                    requestId: authErrorInfo.requestId,
                    authError: authErrorInfo.isAuthError,
                }
            );
        }
    }

    // Show appropriate toast notification
    if (showToast) {
        if (authErrorInfo.code === ErrorCode.UNAUTHORIZED) {
            toast.error('Authentication Required', {
                description: authErrorInfo.userMessage,
                duration: 5000,
                action: authErrorInfo.shouldRedirect ? {
                    label: 'Sign In',
                    onClick: () => onRedirect?.(authErrorInfo.redirectPath || '/sign-in'),
                } : undefined,
            });
        } else if (authErrorInfo.code === ErrorCode.FORBIDDEN) {
            toast.error('Access Denied', {
                description: authErrorInfo.userMessage,
                duration: 6000,
            });
        } else {
            toast.error('Error', {
                description: authErrorInfo.userMessage,
                duration: 4000,
            });
        }
    }

    // Handle redirect if needed
    if (authErrorInfo.shouldRedirect && onRedirect) {
        // Delay redirect slightly to allow toast to show
        setTimeout(() => {
            onRedirect(authErrorInfo.redirectPath || '/sign-in');
        }, 1000);
    }

    return authErrorInfo;
}

/**
 * Create a specialized error handler for tRPC queries with authentication
 */
export function createAuthAwareQueryErrorHandler(options: {
    operation?: string;
    onRedirect?: (path: string) => void;
    customMessage?: string;
} = {}) {
    return (error: unknown) => {
        const authErrorInfo = handleAuthError(error, {
            operation: options.operation,
            onRedirect: options.onRedirect,
            showToast: true,
            logError: true,
        });

        // Return error info for component-level handling if needed
        return authErrorInfo;
    };
}

/**
 * Enhanced retry logic for authentication errors
 */
export function shouldRetryAuthError(
    failureCount: number,
    error: unknown,
    maxRetries: number = 2
): boolean {
    const authErrorInfo = extractAuthErrorInfo(error);

    // Never retry authentication or authorization errors
    if (authErrorInfo.isAuthError) {
        return false;
    }

    // Don't retry client errors (4xx)
    if (error instanceof TRPCClientError) {
        const httpStatus = error.data?.httpStatus;
        if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
            return false;
        }
    }

    // Retry other errors up to maxRetries
    return failureCount < maxRetries;
}

/**
 * Get user-friendly error message for authentication failures
 */
export function getAuthErrorMessage(error: unknown): string {
    const authErrorInfo = extractAuthErrorInfo(error);
    return authErrorInfo.userMessage;
}
