"use client";

import { categorizeError, getRetryDelay, shouldRetryError } from '@/lib/errorHandling';
import { useCallback, useRef, useState } from 'react';

interface UseErrorRecoveryOptions {
    maxRetries?: number;
    baseDelay?: number;
    maxDelay?: number;
    onError?: (error: any, context?: string) => void;
    onRetrySuccess?: () => void;
    onRetryFailure?: (error: any) => void;
    onMaxRetriesReached?: () => void;
}

interface ErrorRecoveryState {
    error: any | null;
    isRetrying: boolean;
    retryCount: number;
    canRetry: boolean;
    nextRetryDelay: number;
}

export function useErrorRecovery(options: UseErrorRecoveryOptions = {}) {
    const {
        maxRetries = 3,
        baseDelay = 1000,
        maxDelay = 30000,
        onError,
        onRetrySuccess,
        onRetryFailure,
        onMaxRetriesReached
    } = options;

    const [state, setState] = useState<ErrorRecoveryState>({
        error: null,
        isRetrying: false,
        retryCount: 0,
        canRetry: false,
        nextRetryDelay: 0
    });

    const retryTimeoutRef = useRef<NodeJS.Timeout>();

    const handleError = useCallback((error: any, context?: string) => {
        const errorInfo = categorizeError(error);
        const canRetry = shouldRetryError(error) && errorInfo.canRetry !== false;

        setState(prevState => ({
            error,
            isRetrying: false,
            retryCount: 0,
            canRetry,
            nextRetryDelay: 0
        }));

        onError?.(error, context);
    }, [onError]);

    const retry = useCallback(async (operation: () => Promise<any>) => {
        if (!state.canRetry || state.retryCount >= maxRetries || state.isRetrying) {
            return;
        }

        const newRetryCount = state.retryCount + 1;
        const delay = getRetryDelay(newRetryCount - 1, baseDelay, maxDelay);

        setState(prevState => ({
            ...prevState,
            isRetrying: true,
            retryCount: newRetryCount,
            nextRetryDelay: delay
        }));

        try {
            // Wait for the calculated delay
            if (delay > 0) {
                await new Promise(resolve => {
                    retryTimeoutRef.current = setTimeout(resolve, delay);
                });
            }

            // Execute the operation
            const result = await operation();

            // Success - clear error state
            setState({
                error: null,
                isRetrying: false,
                retryCount: 0,
                canRetry: false,
                nextRetryDelay: 0
            });

            onRetrySuccess?.();
            return result;
        } catch (retryError) {
            const stillCanRetry = newRetryCount < maxRetries && shouldRetryError(retryError);

            setState(prevState => ({
                ...prevState,
                error: retryError,
                isRetrying: false,
                canRetry: stillCanRetry,
                nextRetryDelay: 0
            }));

            if (!stillCanRetry) {
                onMaxRetriesReached?.();
            }

            onRetryFailure?.(retryError);
            throw retryError;
        }
    }, [state, maxRetries, baseDelay, maxDelay, onRetrySuccess, onRetryFailure, onMaxRetriesReached]);

    const clearError = useCallback(() => {
        if (retryTimeoutRef.current) {
            clearTimeout(retryTimeoutRef.current);
        }

        setState({
            error: null,
            isRetrying: false,
            retryCount: 0,
            canRetry: false,
            nextRetryDelay: 0
        });
    }, []);

    const executeWithRecovery = useCallback(async (operation: () => Promise<any>, context?: string) => {
        try {
            clearError();
            return await operation();
        } catch (error) {
            handleError(error, context);
            throw error;
        }
    }, [handleError, clearError]);

    return {
        ...state,
        handleError,
        retry,
        clearError,
        executeWithRecovery,
        maxRetries,
        retriesRemaining: Math.max(0, maxRetries - state.retryCount)
    };
}
