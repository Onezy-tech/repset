'use client';

import { useCallback, useState } from 'react';
import { toast } from 'sonner';

interface RetryConfig {
    maxRetries?: number;
    retryDelay?: number;
    exponentialBackoff?: boolean;
    retryCondition?: (error: any) => boolean;
    onRetry?: (attempt: number) => void;
    onMaxRetriesReached?: (error: any) => void;
}

interface RetryState {
    isRetrying: boolean;
    retryCount: number;
    lastError: any;
}

export function useRetryableQuery(config: RetryConfig = {}) {
    const {
        maxRetries = 3,
        retryDelay = 1000,
        exponentialBackoff = true,
        retryCondition = (error) => {
            // Default retry condition: retry on network errors, timeouts, and 5xx errors
            if (!error) return false;

            const retryableErrors = [
                'NetworkError',
                'TimeoutError',
                'AbortError',
                'Failed to fetch',
                'Load failed',
            ];

            const isNetworkError = retryableErrors.some(errorType =>
                error.message?.includes(errorType) || error.name?.includes(errorType)
            );

            const is5xxError = error.data?.httpStatus >= 500 && error.data?.httpStatus < 600;
            const isTimeoutError = error.data?.code === 'TIMEOUT';

            return isNetworkError || is5xxError || isTimeoutError;
        },
        onRetry,
        onMaxRetriesReached,
    } = config;

    const [retryState, setRetryState] = useState<RetryState>({
        isRetrying: false,
        retryCount: 0,
        lastError: null,
    });

    const executeWithRetry = useCallback(
        async <T>(operation: () => Promise<T>): Promise<T> => {
            let attempt = 0;
            let lastError: any;

            while (attempt <= maxRetries) {
                try {
                    setRetryState(prev => ({
                        ...prev,
                        isRetrying: attempt > 0,
                        retryCount: attempt,
                    }));

                    const result = await operation();

                    // Reset retry state on success
                    setRetryState({
                        isRetrying: false,
                        retryCount: 0,
                        lastError: null,
                    });

                    return result;
                } catch (error) {
                    lastError = error;
                    attempt++;

                    // Check if we should retry
                    if (attempt <= maxRetries && retryCondition(error)) {
                        // Calculate delay with exponential backoff
                        const delay = exponentialBackoff
                            ? retryDelay * Math.pow(2, attempt - 1)
                            : retryDelay;

                        // Call retry callback
                        if (onRetry) {
                            onRetry(attempt);
                        }

                        // Show retry toast
                        toast.info(`Retrying... (${attempt}/${maxRetries})`, {
                            duration: delay,
                        });

                        // Wait before retrying
                        await new Promise(resolve => setTimeout(resolve, delay));
                    } else {
                        // Max retries reached or error is not retryable
                        setRetryState({
                            isRetrying: false,
                            retryCount: attempt - 1,
                            lastError: error,
                        });

                        if (attempt > maxRetries && onMaxRetriesReached) {
                            onMaxRetriesReached(error);
                        }

                        throw error;
                    }
                }
            }

            throw lastError;
        },
        [maxRetries, retryDelay, exponentialBackoff, retryCondition, onRetry, onMaxRetriesReached]
    );

    const manualRetry = useCallback(() => {
        setRetryState({
            isRetrying: false,
            retryCount: 0,
            lastError: null,
        });
    }, []);

    return {
        executeWithRetry,
        manualRetry,
        retryState,
    };
}

// Hook for retrying tRPC queries specifically
export function useRetryableTRPCQuery<T>(
    queryFn: () => T,
    config: RetryConfig & {
        showErrorToast?: boolean;
        errorToastMessage?: string;
    } = {}
) {
    const {
        showErrorToast = true,
        errorToastMessage = 'Failed to load data',
        ...retryConfig
    } = config;

    const { executeWithRetry, manualRetry, retryState } = useRetryableQuery({
        ...retryConfig,
        onMaxRetriesReached: (error) => {
            if (showErrorToast) {
                toast.error(errorToastMessage);
            }
            config.onMaxRetriesReached?.(error);
        },
    });

    const retryableQuery = useCallback(() => {
        return executeWithRetry(async () => {
            const result = queryFn();
            // Handle tRPC query result
            if (result && typeof result === 'object' && 'refetch' in result) {
                const refetchResult = await (result as any).refetch();
                if (refetchResult.error) {
                    throw refetchResult.error;
                }
                return refetchResult.data;
            }
            return result;
        });
    }, [queryFn, executeWithRetry]);

    return {
        retryableQuery,
        manualRetry,
        retryState,
    };
}
