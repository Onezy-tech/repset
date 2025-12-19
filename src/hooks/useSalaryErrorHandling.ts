'use client';

import { categorizeError, ErrorInfo, getRetryDelay, logError, shouldRetryError } from '@/lib/errorHandling';
import { TRPCClientError } from '@trpc/client';
import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';

interface RetryConfig {
    maxRetries?: number;
    baseDelay?: number;
    maxDelay?: number;
    exponentialBackoff?: boolean;
}

interface ErrorHandlingOptions {
    showToast?: boolean;
    logErrors?: boolean;
    retryConfig?: RetryConfig;
    context?: string;
}

interface ErrorState {
    error: Error | TRPCClientError<any> | null;
    errorInfo: ErrorInfo | null;
    retryCount: number;
    isRetrying: boolean;
    canRetry: boolean;
}

export function useSalaryErrorHandling(options: ErrorHandlingOptions = {}) {
    const {
        showToast = true,
        logErrors = true,
        retryConfig = {},
        context = 'salary operation'
    } = options;

    const {
        maxRetries = 3,
        baseDelay = 1000,
        maxDelay = 30000,
        exponentialBackoff = true
    } = retryConfig;

    const [errorState, setErrorState] = useState<ErrorState>({
        error: null,
        errorInfo: null,
        retryCount: 0,
        isRetrying: false,
        canRetry: false
    });

    const retryTimeoutRef = useRef<NodeJS.Timeout>();

    const handleError = useCallback((error: Error | TRPCClientError<any>) => {
        const errorInfo = categorizeError(error);
        const canRetry = shouldRetryError(error) && errorState.retryCount < maxRetries;

        if (logErrors) {
            logError(error, context);
        }

        if (showToast) {
            toast.error(errorInfo.userMessage, {
                description: errorInfo.suggestedAction,
                action: canRetry ? {
                    label: 'Retry',
                    onClick: () => retry()
                } : undefined
            });
        }

        setErrorState(prev => ({
            error,
            errorInfo,
            retryCount: prev.retryCount,
            isRetrying: false,
            canRetry
        }));
    }, [context, logErrors, showToast, errorState.retryCount, maxRetries]);

    const retry = useCallback(async (operation?: () => Promise<void>) => {
        if (errorState.retryCount >= maxRetries) {
            if (showToast) {
                toast.error('Maximum retry attempts reached', {
                    description: 'Please refresh the page or contact support'
                });
            }
            return;
        }

        setErrorState(prev => ({
            ...prev,
            isRetrying: true
        }));

        const delay = exponentialBackoff
            ? getRetryDelay(errorState.retryCount, baseDelay, maxDelay)
            : baseDelay;

        // Clear any existing timeout
        if (retryTimeoutRef.current) {
            clearTimeout(retryTimeoutRef.current);
        }

        retryTimeoutRef.current = setTimeout(async () => {
            try {
                if (operation) {
                    await operation();
                }

                // Success - reset error state
                setErrorState({
                    error: null,
                    errorInfo: null,
                    retryCount: 0,
                    isRetrying: false,
                    canRetry: false
                });

                if (showToast) {
                    toast.success('Operation completed successfully');
                }
            } catch (error) {
                setErrorState(prev => ({
                    ...prev,
                    retryCount: prev.retryCount + 1,
                    isRetrying: false
                }));

                // Handle the retry error
                handleError(error as Error);
            }
        }, delay);
    }, [
        errorState.retryCount,
        maxRetries,
        exponentialBackoff,
        baseDelay,
        maxDelay,
        showToast,
        handleError
    ]);

    const reset = useCallback(() => {
        // Clear any pending retry
        if (retryTimeoutRef.current) {
            clearTimeout(retryTimeoutRef.current);
        }

        setErrorState({
            error: null,
            errorInfo: null,
            retryCount: 0,
            isRetrying: false,
            canRetry: false
        });
    }, []);

    const clearError = useCallback(() => {
        setErrorState(prev => ({
            ...prev,
            error: null,
            errorInfo: null
        }));
    }, []);

    // Cleanup timeout on unmount
    const cleanup = useCallback(() => {
        if (retryTimeoutRef.current) {
            clearTimeout(retryTimeoutRef.current);
        }
    }, []);

    return {
        // Error state
        error: errorState.error,
        errorInfo: errorState.errorInfo,
        hasError: !!errorState.error,
        isRetrying: errorState.isRetrying,
        canRetry: errorState.canRetry,
        retryCount: errorState.retryCount,

        // Actions
        handleError,
        retry,
        reset,
        clearError,
        cleanup
    };
}

// Specialized hook for tRPC query error handling
export function useTRPCErrorHandling(options: ErrorHandlingOptions = {}) {
    const errorHandling = useSalaryErrorHandling(options);

    const handleTRPCError = useCallback((error: TRPCClientError<any>) => {
        // Add specific tRPC error handling logic
        if (error.data?.code === 'UNAUTHORIZED') {
            toast.error('Session expired', {
                description: 'Please log in again',
                action: {
                    label: 'Login',
                    onClick: () => window.location.href = '/auth/signin'
                }
            });
            return;
        }

        if (error.data?.code === 'FORBIDDEN') {
            toast.error('Access denied', {
                description: 'You don\'t have permission to access this resource'
            });
            return;
        }

        errorHandling.handleError(error);
    }, [errorHandling]);

    return {
        ...errorHandling,
        handleTRPCError
    };
}

// Hook for handling async operations with error handling
export function useAsyncOperation<T>(
    operation: () => Promise<T>,
    options: ErrorHandlingOptions = {}
) {
    const [isLoading, setIsLoading] = useState(false);
    const [data, setData] = useState<T | null>(null);
    const errorHandling = useSalaryErrorHandling(options);

    const execute = useCallback(async () => {
        setIsLoading(true);
        errorHandling.clearError();

        try {
            const result = await operation();
            setData(result);
            return result;
        } catch (error) {
            errorHandling.handleError(error as Error);
            throw error;
        } finally {
            setIsLoading(false);
        }
    }, [operation, errorHandling]);

    const executeWithRetry = useCallback(async () => {
        return errorHandling.retry(async () => {
            await execute();
        });
    }, [execute, errorHandling]);

    return {
        // State
        isLoading,
        data,
        ...errorHandling,

        // Actions
        execute,
        executeWithRetry
    };
}
