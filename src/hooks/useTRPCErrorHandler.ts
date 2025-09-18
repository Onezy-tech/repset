/**
 * Enhanced tRPC error handling hook
 * Implements Requirements 2.2, 2.4 for better authentication error messages
 */

import { handleAuthError, type AuthErrorInfo } from '@/lib/errors/auth-error-handler';
import { TRPCClientError } from '@trpc/client';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

export interface TRPCErrorHandlerOptions {
    operation?: string;
    showToast?: boolean;
    logError?: boolean;
    onAuthError?: (authErrorInfo: AuthErrorInfo) => void;
    onError?: (error: unknown) => void;
}

/**
 * Hook for handling tRPC errors with authentication-specific logic
 */
export function useTRPCErrorHandler(options: TRPCErrorHandlerOptions = {}) {
    const router = useRouter();

    const handleError = useCallback((error: unknown) => {
        const {
            operation,
            showToast = true,
            logError = true,
            onAuthError,
            onError,
        } = options;

        // Handle authentication errors with specialized logic
        const authErrorInfo = handleAuthError(error, {
            operation,
            showToast,
            logError,
            onRedirect: (path: string) => router.push(path),
        });

        // Call custom auth error handler if provided
        if (authErrorInfo.isAuthError && onAuthError) {
            onAuthError(authErrorInfo);
        }

        // Call general error handler if provided
        if (onError) {
            onError(error);
        }

        return authErrorInfo;
    }, [router, options]);

    const createQueryConfig = useCallback((
        operation: string,
        options: {
            onAuthError?: (authErrorInfo: AuthErrorInfo) => void;
            onError?: (error: unknown) => void;
            enabled?: boolean;
            staleTime?: number;
            cacheTime?: number;
        } = {}
    ) => {
        return createAuthAwareQueryConfig(operation, router, options);
    }, [router]);

    const createMutationConfig = useCallback((
        operation: string,
        options: {
            onSuccess?: (data: any) => void;
            onAuthError?: (authErrorInfo: AuthErrorInfo) => void;
            onError?: (error: unknown) => void;
        } = {}
    ) => {
        return createAuthAwareMutationConfig(operation, router, options);
    }, [router]);

    return { handleError, createQueryConfig, createMutationConfig };
}

/**
 * Enhanced query configuration with authentication error handling
 */
export function createAuthAwareQueryConfig(
    operation: string,
    router: ReturnType<typeof useRouter>,
    options: {
        onAuthError?: (authErrorInfo: AuthErrorInfo) => void;
        onError?: (error: unknown) => void;
        enabled?: boolean;
        staleTime?: number;
        cacheTime?: number;
    } = {}
) {

    return {
        enabled: options.enabled,
        staleTime: options.staleTime || 2 * 60 * 1000, // 2 minutes
        cacheTime: options.cacheTime || 10 * 60 * 1000, // 10 minutes

        // Enhanced retry logic for authentication errors
        retry: (failureCount: number, error: unknown) => {
            // Don't retry authentication or authorization errors
            if (error instanceof TRPCClientError) {
                const errorCode = error.data?.code;
                if (errorCode === 'UNAUTHORIZED' || errorCode === 'FORBIDDEN') {
                    return false;
                }
            }

            // Retry up to 2 times for other errors
            return failureCount < 2;
        },

        // Authentication-aware error handling
        onError: (error: unknown) => {
            const authErrorInfo = handleAuthError(error, {
                operation,
                showToast: true,
                logError: true,
                onRedirect: (path: string) => router.push(path),
            });

            // Call custom handlers
            if (authErrorInfo.isAuthError && options.onAuthError) {
                options.onAuthError(authErrorInfo);
            }

            if (options.onError) {
                options.onError(error);
            }
        },

        // Prevent refetch on authentication errors
        refetchOnWindowFocus: (query: any) => {
            // Don't refetch if the last error was an auth error
            if (query.state.error instanceof TRPCClientError) {
                const errorCode = query.state.error.data?.code;
                if (errorCode === 'UNAUTHORIZED' || errorCode === 'FORBIDDEN') {
                    return false;
                }
            }
            return true;
        },
    };
}

/**
 * Enhanced mutation configuration with authentication error handling
 */
export function createAuthAwareMutationConfig(
    operation: string,
    router: ReturnType<typeof useRouter>,
    options: {
        onSuccess?: (data: any) => void;
        onAuthError?: (authErrorInfo: AuthErrorInfo) => void;
        onError?: (error: unknown) => void;
    } = {}
) {

    return {
        onSuccess: options.onSuccess,

        onError: (error: unknown) => {
            const authErrorInfo = handleAuthError(error, {
                operation,
                showToast: true,
                logError: true,
                onRedirect: (path: string) => router.push(path),
            });

            // Call custom handlers
            if (authErrorInfo.isAuthError && options.onAuthError) {
                options.onAuthError(authErrorInfo);
            }

            if (options.onError) {
                options.onError(error);
            }
        },

        // Don't retry mutations on authentication errors
        retry: (failureCount: number, error: unknown) => {
            if (error instanceof TRPCClientError) {
                const errorCode = error.data?.code;
                if (errorCode === 'UNAUTHORIZED' || errorCode === 'FORBIDDEN') {
                    return false;
                }
            }

            // Retry once for other errors
            return failureCount < 1;
        },
    };
}

/**
 * Hook for super admin operations with enhanced error handling
 */
export function useSuperAdminErrorHandler() {
    const { handleError } = useTRPCErrorHandler({
        onAuthError: (authErrorInfo) => {
            // Special handling for super admin errors
            if (authErrorInfo.code === 'FORBIDDEN' && authErrorInfo.requiredRole === 'SUPERADMIN') {
                console.warn('Super admin access required for operation');
            }
        },
    });

    return { handleError };
}