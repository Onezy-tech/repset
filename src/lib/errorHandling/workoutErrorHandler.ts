/**
 * Comprehensive error handling utilities for workout components
 * Provides centralized error categorization, logging, and recovery actions
 */

import { ErrorSeverity, WorkoutError, WorkoutErrorCode } from '@/types/workout';

export interface ErrorContext {
    operation?: string;
    component?: string;
    userId?: string;
    gymId?: string;
    exerciseId?: string;
    filters?: Record<string, any>;
    page?: number;
    timestamp?: Date;
    userAgent?: string;
    url?: string;
}

export interface RecoveryAction {
    type: 'retry' | 'fallback' | 'cache' | 'redirect' | 'manual';
    label: string;
    description?: string;
    action: () => void | Promise<void>;
    priority: number;
    preserveState?: boolean;
}

/**
 * Enhanced error categorization for workout-specific errors
 */
export function categorizeWorkoutError(error: Error | WorkoutError): {
    category: 'network' | 'timeout' | 'api' | 'validation' | 'cache' | 'generic';
    severity: ErrorSeverity;
    retryable: boolean;
    code: WorkoutErrorCode;
} {
    if (error instanceof WorkoutError) {
        return {
            category: getCategoryFromCode(error.code),
            severity: error.severity,
            retryable: error.retryable,
            code: error.code,
        };
    }

    const message = error.message.toLowerCase();
    const name = error.name.toLowerCase();

    // Network-related errors
    if (
        message.includes('fetch') ||
        message.includes('network') ||
        message.includes('connection') ||
        message.includes('cors') ||
        name.includes('networkerror')
    ) {
        return {
            category: 'network',
            severity: ErrorSeverity.HIGH,
            retryable: true,
            code: WorkoutErrorCode.NETWORK_ERROR,
        };
    }

    // Timeout errors
    if (
        message.includes('timeout') ||
        message.includes('timed out') ||
        message.includes('aborted')
    ) {
        return {
            category: 'timeout',
            severity: ErrorSeverity.MEDIUM,
            retryable: true,
            code: WorkoutErrorCode.SEARCH_TIMEOUT,
        };
    }

    // API errors
    if (
        message.includes('api') ||
        message.includes('server') ||
        message.includes('service') ||
        message.includes('unavailable') ||
        message.includes('rate limit')
    ) {
        const isRateLimit = message.includes('rate limit');
        return {
            category: 'api',
            severity: isRateLimit ? ErrorSeverity.MEDIUM : ErrorSeverity.HIGH,
            retryable: !isRateLimit,
            code: isRateLimit ? WorkoutErrorCode.RATE_LIMIT_EXCEEDED : WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
        };
    }

    // Validation errors
    if (
        message.includes('invalid') ||
        message.includes('not found') ||
        message.includes('validation') ||
        message.includes('bad request')
    ) {
        return {
            category: 'validation',
            severity: ErrorSeverity.LOW,
            retryable: false,
            code: WorkoutErrorCode.INVALID_EXERCISE_ID,
        };
    }

    // Cache/chunk loading errors
    if (
        name.includes('chunkloaderror') ||
        message.includes('chunk') ||
        message.includes('loading css chunk') ||
        message.includes('loading js chunk')
    ) {
        return {
            category: 'cache',
            severity: ErrorSeverity.LOW,
            retryable: true,
            code: WorkoutErrorCode.CACHE_ERROR,
        };
    }

    // Generic fallback
    return {
        category: 'generic',
        severity: ErrorSeverity.MEDIUM,
        retryable: true,
        code: WorkoutErrorCode.GENERIC_ERROR,
    };
}

function getCategoryFromCode(code: WorkoutErrorCode): 'network' | 'timeout' | 'api' | 'validation' | 'cache' | 'generic' {
    switch (code) {
        case WorkoutErrorCode.NETWORK_ERROR:
            return 'network';
        case WorkoutErrorCode.SEARCH_TIMEOUT:
            return 'timeout';
        case WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE:
        case WorkoutErrorCode.RATE_LIMIT_EXCEEDED:
        case WorkoutErrorCode.CIRCUIT_BREAKER_OPEN:
        case WorkoutErrorCode.SERVICE_DEGRADED:
            return 'api';
        case WorkoutErrorCode.INVALID_EXERCISE_ID:
        case WorkoutErrorCode.VALIDATION_ERROR:
            return 'validation';
        case WorkoutErrorCode.CACHE_ERROR:
            return 'cache';
        default:
            return 'generic';
    }
}

/**
 * Create a WorkoutError from a generic error with enhanced context
 */
export function createWorkoutError(
    error: Error | string,
    context?: ErrorContext
): WorkoutError {
    if (error instanceof WorkoutError) {
        return error;
    }

    const errorMessage = typeof error === 'string' ? error : error.message;
    const originalError = typeof error === 'string' ? new Error(error) : error;

    const { category, severity, retryable, code } = categorizeWorkoutError(originalError);

    return new WorkoutError(
        code,
        errorMessage,
        retryable,
        getRetryDelay(code),
        severity,
        {
            operation: context?.operation || 'unknown',
            timestamp: new Date(),
            url: typeof window !== 'undefined' ? window.location.href : undefined,
            userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
            ...context,
        },
        generateRecoveryActions(code, context)
    );
}

/**
 * Get appropriate retry delay based on error code
 */
function getRetryDelay(code: WorkoutErrorCode): number | undefined {
    switch (code) {
        case WorkoutErrorCode.RATE_LIMIT_EXCEEDED:
            return 5000; // 5 seconds
        case WorkoutErrorCode.SEARCH_TIMEOUT:
            return 2000; // 2 seconds
        case WorkoutErrorCode.NETWORK_ERROR:
            return 1000; // 1 second
        default:
            return undefined;
    }
}

/**
 * Generate context-aware recovery actions
 */
function generateRecoveryActions(
    code: WorkoutErrorCode,
    context?: ErrorContext
): RecoveryAction[] {
    const actions: RecoveryAction[] = [];

    // Always add retry for retryable errors
    if (isRetryable(code)) {
        actions.push({
            type: 'retry',
            label: 'Try Again',
            description: 'Retry the last action',
            action: () => {
                if (typeof window !== 'undefined') {
                    window.location.reload();
                }
            },
            priority: 1,
            preserveState: true,
        });
    }

    // Error-specific actions
    switch (code) {
        case WorkoutErrorCode.NETWORK_ERROR:
            actions.push({
                type: 'manual',
                label: 'Check Connection',
                description: 'Verify your internet connection',
                action: () => {
                    if (typeof navigator !== 'undefined' && !navigator.onLine) {
                        alert('Please check your internet connection and try again.');
                    } else {
                        window.location.reload();
                    }
                },
                priority: 1,
            });
            break;

        case WorkoutErrorCode.SEARCH_TIMEOUT:
            actions.push({
                type: 'fallback',
                label: 'Clear Search',
                description: 'Remove search filters and try again',
                action: () => {
                    if (typeof window !== 'undefined') {
                        const url = new URL(window.location.href);
                        url.searchParams.delete('search');
                        url.searchParams.set('page', '1');
                        window.location.href = url.toString();
                    }
                },
                priority: 2,
                preserveState: false,
            });
            break;

        case WorkoutErrorCode.CACHE_ERROR:
            actions.push({
                type: 'cache',
                label: 'Clear Cache',
                description: 'Clear browser cache and reload',
                action: () => {
                    if (typeof window !== 'undefined') {
                        localStorage.clear();
                        sessionStorage.clear();
                        window.location.reload();
                    }
                },
                priority: 2,
            });
            break;

        case WorkoutErrorCode.INVALID_EXERCISE_ID:
            actions.push({
                type: 'redirect',
                label: 'Browse Exercises',
                description: 'Go back to exercise list',
                action: () => {
                    if (typeof window !== 'undefined' && context?.gymId) {
                        window.location.href = `/${context.gymId}/member/me/workouts`;
                    }
                },
                priority: 1,
            });
            break;

        case WorkoutErrorCode.RATE_LIMIT_EXCEEDED:
            // No additional actions for rate limiting - just wait
            break;

        default:
            actions.push({
                type: 'manual',
                label: 'Refresh Page',
                description: 'Reload the current page',
                action: () => {
                    if (typeof window !== 'undefined') {
                        window.location.reload();
                    }
                },
                priority: 3,
            });
            break;
    }

    return actions.sort((a, b) => {
        // Sort by priority (lower numbers = higher priority)
        if (a.priority !== b.priority) return a.priority - b.priority;
        // Secondary sort: prioritize state-preserving actions
        if (a.preserveState && !b.preserveState) return -1;
        if (!a.preserveState && b.preserveState) return 1;
        return 0;
    });
}

function isRetryable(code: WorkoutErrorCode): boolean {
    const nonRetryableCodes = [
        WorkoutErrorCode.INVALID_EXERCISE_ID,
        WorkoutErrorCode.VALIDATION_ERROR,
        WorkoutErrorCode.RATE_LIMIT_EXCEEDED,
    ];
    return !nonRetryableCodes.includes(code);
}

/**
 * Enhanced error logging with context preservation
 */
export function logWorkoutError(
    error: WorkoutError,
    additionalContext?: Record<string, any>
) {
    const logData = {
        errorId: error.errorId,
        code: error.code,
        message: error.message,
        severity: error.severity,
        retryable: error.retryable,
        timestamp: error.timestamp,
        context: error.context,
        stack: error.stack,
        ...additionalContext,
    };

    // Console logging with appropriate level
    switch (error.severity) {
        case ErrorSeverity.CRITICAL:
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('[CRITICAL] Workout Error:', logData);
            break;
        case ErrorSeverity.HIGH:
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('[HIGH] Workout Error:', logData);
            break;
        case ErrorSeverity.MEDIUM:
            break;
        case ErrorSeverity.LOW:
            break;
        default:
            }

    // In production, send to error reporting service
    if (process.env.NODE_ENV === 'production') {
        // Example: Send to error reporting service
        // errorReporter.captureException(error, { contexts: { workout: logData } });
    }
}

/**
 * Preserve current page state in URL parameters
 */
export function preservePageState(): Record<string, string> {
    if (typeof window === 'undefined') return {};

    try {
        const url = new URL(window.location.href);
        return {
            search: url.searchParams.get('search') || '',
            page: url.searchParams.get('page') || '1',
            muscles: url.searchParams.getAll('muscles').join(','),
            equipment: url.searchParams.getAll('equipment').join(','),
            bodyParts: url.searchParams.getAll('bodyParts').join(','),
            difficulty: url.searchParams.getAll('difficulty').join(','),
        };
    } catch {
        return {};
    }
}

/**
 * Restore page state from preserved parameters
 */
export function restorePageState(state: Record<string, string>) {
    if (typeof window === 'undefined') return;

    try {
        const url = new URL(window.location.href);

        // Clear existing parameters
        url.searchParams.delete('search');
        url.searchParams.delete('page');
        url.searchParams.delete('muscles');
        url.searchParams.delete('equipment');
        url.searchParams.delete('bodyParts');
        url.searchParams.delete('difficulty');

        // Restore state
        Object.entries(state).forEach(([key, value]) => {
            if (value) {
                if (key === 'muscles' || key === 'equipment' || key === 'bodyParts' || key === 'difficulty') {
                    // Handle array parameters
                    const values = value.split(',').filter(Boolean);
                    values.forEach(v => url.searchParams.append(key, v));
                } else {
                    url.searchParams.set(key, value);
                }
            }
        });

        window.history.replaceState({}, '', url.toString());
    } catch (error) {
        }
}
