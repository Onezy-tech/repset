'use client';

import { ErrorSeverity, WorkoutError, WorkoutErrorCode } from '@/types/workout';
import { useCallback, useRef, useState } from 'react';

interface ErrorState {
    error: WorkoutError | null;
    isVisible: boolean;
    retryCount: number;
    lastRetryAt?: Date;
}

interface UseInlineErrorOptions {
    maxRetries?: number;
    autoHide?: boolean;
    autoHideDelay?: number;
    onError?: (error: WorkoutError) => void;
    onRetry?: () => void;
    onDismiss?: () => void;
}

interface UseInlineErrorReturn {
    error: WorkoutError | null;
    isVisible: boolean;
    retryCount: number;
    canRetry: boolean;
    showError: (error: Error | WorkoutError | string) => void;
    hideError: () => void;
    retryAction: () => void;
    dismissError: () => void;
    clearError: () => void;
}

/**
 * Hook for managing inline error states with retry logic
 */
export function useInlineError(options: UseInlineErrorOptions = {}): UseInlineErrorReturn {
    const {
        maxRetries = 3,
        autoHide = false,
        autoHideDelay = 5000,
        onError,
        onRetry,
        onDismiss,
    } = options;

    const [errorState, setErrorState] = useState<ErrorState>({
        error: null,
        isVisible: false,
        retryCount: 0,
    });

    const autoHideTimeoutRef = useRef<NodeJS.Timeout>();

    const clearAutoHideTimeout = useCallback(() => {
        if (autoHideTimeoutRef.current) {
            clearTimeout(autoHideTimeoutRef.current);
            autoHideTimeoutRef.current = undefined;
        }
    }, []);

    const setAutoHideTimeout = useCallback(() => {
        if (autoHide && autoHideDelay > 0) {
            clearAutoHideTimeout();
            autoHideTimeoutRef.current = setTimeout(() => {
                setErrorState(prev => ({ ...prev, isVisible: false }));
            }, autoHideDelay);
        }
    }, [autoHide, autoHideDelay, clearAutoHideTimeout]);

    const createWorkoutError = useCallback((error: Error | WorkoutError | string): WorkoutError => {
        if (error instanceof WorkoutError) {
            return error;
        }

        if (typeof error === 'string') {
            return new WorkoutError(
                WorkoutErrorCode.GENERIC_ERROR,
                error,
                true,
                undefined,
                ErrorSeverity.MEDIUM
            );
        }

        // Convert generic Error to WorkoutError
        let code = WorkoutErrorCode.GENERIC_ERROR;
        let severity = ErrorSeverity.MEDIUM;
        let retryable = true;

        // Categorize based on error message/type
        const message = error.message.toLowerCase();

        if (message.includes('fetch') || message.includes('network') || message.includes('connection')) {
            code = WorkoutErrorCode.NETWORK_ERROR;
            severity = ErrorSeverity.HIGH;
        } else if (message.includes('timeout')) {
            code = WorkoutErrorCode.SEARCH_TIMEOUT;
            severity = ErrorSeverity.MEDIUM;
        } else if (message.includes('rate limit')) {
            code = WorkoutErrorCode.RATE_LIMIT_EXCEEDED;
            severity = ErrorSeverity.MEDIUM;
            retryable = false; // Don't retry rate limits immediately
        } else if (message.includes('not found') || message.includes('invalid')) {
            code = WorkoutErrorCode.INVALID_EXERCISE_ID;
            severity = ErrorSeverity.LOW;
            retryable = false;
        } else if (error.name === 'ChunkLoadError' || message.includes('chunk')) {
            code = WorkoutErrorCode.CACHE_ERROR;
            severity = ErrorSeverity.LOW;
        }

        return new WorkoutError(
            code,
            error.message,
            retryable,
            undefined,
            severity,
            {
                operation: 'inline_error_handler',
                timestamp: new Date(),
            }
        );
    }, []);

    const showError = useCallback((error: Error | WorkoutError | string) => {
        clearAutoHideTimeout();

        const workoutError = createWorkoutError(error);

        setErrorState(prev => ({
            error: workoutError,
            isVisible: true,
            retryCount: prev.error?.errorId === workoutError.errorId ? prev.retryCount : 0,
        }));

        onError?.(workoutError);
        setAutoHideTimeout();
    }, [createWorkoutError, onError, setAutoHideTimeout, clearAutoHideTimeout]);

    const hideError = useCallback(() => {
        clearAutoHideTimeout();
        setErrorState(prev => ({ ...prev, isVisible: false }));
    }, [clearAutoHideTimeout]);

    const retryAction = useCallback(() => {
        if (errorState.retryCount >= maxRetries) {
            return;
        }

        setErrorState(prev => ({
            ...prev,
            retryCount: prev.retryCount + 1,
            lastRetryAt: new Date(),
        }));

        onRetry?.();
    }, [errorState.retryCount, maxRetries, onRetry]);

    const dismissError = useCallback(() => {
        clearAutoHideTimeout();
        setErrorState(prev => ({ ...prev, isVisible: false }));
        onDismiss?.();
    }, [clearAutoHideTimeout, onDismiss]);

    const clearError = useCallback(() => {
        clearAutoHideTimeout();
        setErrorState({
            error: null,
            isVisible: false,
            retryCount: 0,
        });
    }, [clearAutoHideTimeout]);

    const canRetry = errorState.error?.retryable && errorState.retryCount < maxRetries;

    return {
        error: errorState.error,
        isVisible: errorState.isVisible,
        retryCount: errorState.retryCount,
        canRetry: canRetry ?? false,
        showError,
        hideError,
        retryAction,
        dismissError,
        clearError,
    };
}

/**
 * Hook specifically for workout-related errors with context preservation
 */
export function useWorkoutInlineError(options: UseInlineErrorOptions = {}) {
    const inlineError = useInlineError({
        maxRetries: 3,
        autoHide: false, // Don't auto-hide workout errors
        ...options,
    });

    const showWorkoutError = useCallback((
        error: Error | WorkoutError | string,
        context?: {
            operation?: string;
            filters?: Record<string, any>;
            page?: number;
        }
    ) => {
        let workoutError: WorkoutError;

        if (error instanceof WorkoutError) {
            workoutError = error;
        } else {
            const errorMessage = typeof error === 'string' ? error : error.message;
            workoutError = new WorkoutError(
                WorkoutErrorCode.GENERIC_ERROR,
                errorMessage,
                true,
                undefined,
                ErrorSeverity.MEDIUM,
                {
                    operation: context?.operation || 'workout_operation',
                    timestamp: new Date(),
                    filters: context?.filters,
                }
            );
        }

        inlineError.showError(workoutError);
    }, [inlineError]);

    return {
        ...inlineError,
        showWorkoutError,
    };
}

/**
 * Hook for managing multiple inline errors (e.g., for different sections)
 */
export function useMultipleInlineErrors() {
    const [errors, setErrors] = useState<Map<string, ErrorState>>(new Map());

    const showError = useCallback((key: string, error: Error | WorkoutError | string) => {
        const workoutError = error instanceof WorkoutError
            ? error
            : new WorkoutError(
                WorkoutErrorCode.GENERIC_ERROR,
                typeof error === 'string' ? error : error.message,
                true
            );

        setErrors(prev => new Map(prev).set(key, {
            error: workoutError,
            isVisible: true,
            retryCount: prev.get(key)?.retryCount || 0,
        }));
    }, []);

    const hideError = useCallback((key: string) => {
        setErrors(prev => {
            const newMap = new Map(prev);
            const existing = newMap.get(key);
            if (existing) {
                newMap.set(key, { ...existing, isVisible: false });
            }
            return newMap;
        });
    }, []);

    const clearError = useCallback((key: string) => {
        setErrors(prev => {
            const newMap = new Map(prev);
            newMap.delete(key);
            return newMap;
        });
    }, []);

    const clearAllErrors = useCallback(() => {
        setErrors(new Map());
    }, []);

    const getError = useCallback((key: string) => {
        return errors.get(key) || null;
    }, [errors]);

    const hasVisibleErrors = Array.from(errors.values()).some(error => error.isVisible);

    return {
        errors,
        showError,
        hideError,
        clearError,
        clearAllErrors,
        getError,
        hasVisibleErrors,
    };
}
