'use client';

import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { categorizeSalaryError, logSalaryError, SalaryErrorContext } from '../lib/salary-error-handling';

interface RetryConfig {
    maxRetries: number;
    baseDelay: number;
    maxDelay: number;
    exponentialBackoff: boolean;
    retryCondition?: (error: any, attempt: number) => boolean;
}

interface RetryState {
    isRetrying: boolean;
    retryCount: number;
    lastError: Error | null;
    canRetry: boolean;
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
    maxRetries: 3,
    baseDelay: 1000,
    maxDelay: 30000,
    exponentialBackoff: true
};

export function useSalaryRetry(
    context: SalaryErrorContext,
    config: Partial<RetryConfig> = {}
) {
    const retryConfig = { ...DEFAULT_RETRY_CONFIG, ...config };
    const [retryState, setRetryState] = useState<RetryState>({
        isRetrying: false,
        retryCount: 0,
        lastError: null,
        canRetry: false
    });

    const retryTimeoutRef = useRef<NodeJS.Timeout>();
    const abortControllerRef = useRef<AbortController>();

    const calculateDelay = useCallback((attempt: number): number => {
        if (!retryConfig.exponentialBackoff) {
            return retryConfig.baseDelay;
        }

        const delay = retryConfig.baseDelay * Math.pow(2, attempt);
        return Math.min(delay, retryConfig.maxDelay);
    }, [retryConfig]);

    const shouldRetry = useCallback((error: any, attempt: number): boolean => {
        // Check if we've exceeded max retries
        if (attempt >= retryConfig.maxRetries) {
            return false;
        }

        // Use custom retry condition if provided
        if (retryConfig.retryCondition) {
            return retryConfig.retryCondition(error, attempt);
        }

        // Default retry logic based on error categorization
        const salaryError = categorizeSalaryError(error, context);

        // Don't retry auth/permission errors
        if (salaryError.type === 'auth' || salaryError.type === 'permission') {
            return false;
        }

        // Don't retry validation errors
        if (salaryError.type === 'validation') {
            return false;
        }

        // Retry network and server errors
        return salaryError.type === 'network' || salaryError.type === 'server';
    }, [retryConfig, context]);

    const executeWithRetry = useCallback(async <T>(
        operation: (signal?: AbortSignal) => Promise<T>,
        onSuccess?: (result: T) => void,
        onError?: (error: any) => void
    ): Promise<T | null> => {
        // Reset state
        setRetryState({
            isRetrying: false,
            retryCount: 0,
            lastError: null,
            canRetry: false
        });

        let attempt = 0;
        let lastError: any = null;

        while (attempt <= retryConfig.maxRetries) {
            try {
                // Create new abort controller for each attempt
                abortControllerRef.current = new AbortController();

                if (attempt > 0) {
                    setRetryState(prev => ({
                        ...prev,
                        isRetrying: true,
                        retryCount: attempt
                    }));

                    toast.loading(`Retrying... (${attempt}/${retryConfig.maxRetries})`, {
                        id: `retry-${context.operation}`
                    });
                }

                const result = await operation(abortControllerRef.current.signal);

                // Success
                setRetryState({
                    isRetrying: false,
                    retryCount: attempt,
                    lastError: null,
                    canRetry: false
                });

                if (attempt > 0) {
                    toast.success('Operation completed successfully', {
                        id: `retry-${context.operation}`
                    });
                }

                onSuccess?.(result);
                return result;

            } catch (error: any) {
                lastError = error;

                // Log the error
                logSalaryError(error, {
                    ...context,
                    operation: context.operation
                });

                // Check if we should retry
                if (!shouldRetry(error, attempt)) {
                    break;
                }

                attempt++;

                // If this isn't the last attempt, wait before retrying
                if (attempt <= retryConfig.maxRetries) {
                    const delay = calculateDelay(attempt - 1);

                    await new Promise((resolve, reject) => {
                        retryTimeoutRef.current = setTimeout(resolve, delay);

                        // Allow cancellation during delay
                        if (abortControllerRef.current) {
                            abortControllerRef.current.signal.addEventListener('abort', () => {
                                if (retryTimeoutRef.current) {
                                    clearTimeout(retryTimeoutRef.current);
                                }
                                reject(new Error('Operation cancelled'));
                            });
                        }
                    });
                }
            }
        }

        // All retries failed
        const salaryError = categorizeSalaryError(lastError, context);

        setRetryState({
            isRetrying: false,
            retryCount: attempt,
            lastError,
            canRetry: false
        });

        toast.error('Operation failed after retries', {
            id: `retry-${context.operation}`,
            description: salaryError.userMessage,
            action: salaryError.recoveryActions.find(action => action.primary) ? {
                label: salaryError.recoveryActions.find(action => action.primary)!.label,
                onClick: salaryError.recoveryActions.find(action => action.primary)!.action
            } : undefined
        });

        onError?.(lastError);
        throw lastError;
    }, [retryConfig, context, shouldRetry, calculateDelay]);

    const cancel = useCallback(() => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }

        if (retryTimeoutRef.current) {
            clearTimeout(retryTimeoutRef.current);
        }

        setRetryState(prev => ({
            ...prev,
            isRetrying: false
        }));

        toast.dismiss(`retry-${context.operation}`);
    }, [context.operation]);

    const reset = useCallback(() => {
        cancel();

        setRetryState({
            isRetrying: false,
            retryCount: 0,
            lastError: null,
            canRetry: false
        });
    }, [cancel]);

    // Cleanup on unmount
    const cleanup = useCallback(() => {
        cancel();
    }, [cancel]);

    return {
        // State
        isRetrying: retryState.isRetrying,
        retryCount: retryState.retryCount,
        lastError: retryState.lastError,
        canRetry: retryState.canRetry,

        // Actions
        executeWithRetry,
        cancel,
        reset,
        cleanup,

        // Config
        maxRetries: retryConfig.maxRetries
    };
}

// Specialized hook for tRPC operations
export function useTRPCSalaryRetry(
    context: SalaryErrorContext,
    config: Partial<RetryConfig> = {}
) {
    const retry = useSalaryRetry(context, {
        ...config,
        retryCondition: (error, attempt) => {
            // Don't retry tRPC auth errors
            if (error?.data?.code === 'UNAUTHORIZED' || error?.data?.code === 'FORBIDDEN') {
                return false;
            }

            // Don't retry client errors (4xx)
            if (error?.data?.httpStatus >= 400 && error?.data?.httpStatus < 500) {
                return false;
            }

            // Retry server errors (5xx) and network errors
            return error?.data?.httpStatus >= 500 || !error?.data?.httpStatus;
        }
    });

    return retry;
}

// Hook for wrapping tRPC queries with retry logic
export function useQueryWithRetry<T>(
    queryFn: () => Promise<T>,
    context: SalaryErrorContext,
    config?: Partial<RetryConfig>
) {
    const [data, setData] = useState<T | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    const retry = useTRPCSalaryRetry(context, config);

    const execute = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            const result = await retry.executeWithRetry(
                queryFn,
                (result) => setData(result),
                (error) => setError(error)
            );
            return result;
        } catch (err) {
            setError(err as Error);
            throw err;
        } finally {
            setIsLoading(false);
        }
    }, [queryFn, retry]);

    const refetch = useCallback(() => {
        return execute();
    }, [execute]);

    return {
        data,
        isLoading: isLoading || retry.isRetrying,
        error,
        refetch,
        retry: retry.executeWithRetry,
        cancel: retry.cancel,
        reset: retry.reset,
        retryCount: retry.retryCount,
        isRetrying: retry.isRetrying
    };
}
