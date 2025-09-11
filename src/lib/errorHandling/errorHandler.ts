/**
 * Comprehensive Error Handling Service
 * Provides retry logic, fallback strategies, and user-friendly error recovery
 */

import { logger } from '@/lib/monitoring/logger';
import {
    ErrorContext,
    ErrorSeverity,
    RecoveryAction,
    WorkoutError,
    WorkoutErrorCode
} from '@/types/workout';
import React from 'react';

// =====================================
// Retry Configuration
// =====================================

export interface RetryConfig {
    maxRetries: number;
    baseDelay: number;
    maxDelay: number;
    backoffFactor: number;
    jitterMax: number;
    retryableErrors: WorkoutErrorCode[];
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
    maxRetries: 3,
    baseDelay: 1000, // 1 second
    maxDelay: 10000, // 10 seconds
    backoffFactor: 2,
    jitterMax: 1000, // 1 second jitter
    retryableErrors: [
        WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
        WorkoutErrorCode.NETWORK_ERROR,
        WorkoutErrorCode.SEARCH_TIMEOUT,
        WorkoutErrorCode.CACHE_ERROR,
    ],
};

// =====================================
// Fallback Strategy Configuration
// =====================================

export interface FallbackStrategy<T> {
    name: string;
    priority: number;
    condition: (error: WorkoutError) => boolean;
    execute: (context: ErrorContext) => Promise<T>;
    timeout?: number;
}

// =====================================
// Error Handler Class
// =====================================

export class ErrorHandler {
    private retryConfig: RetryConfig;
    private fallbackStrategies: Map<string, FallbackStrategy<any>[]> = new Map();
    private errorMetrics: Map<string, number> = new Map();

    constructor(retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG) {
        this.retryConfig = retryConfig;
    }

    /**
     * Execute operation with comprehensive error handling
     */
    async executeWithErrorHandling<T>(
        operation: () => Promise<T>,
        context: ErrorContext,
        fallbackStrategies?: FallbackStrategy<T>[]
    ): Promise<T> {
        const operationName = context.operation || 'unknown';

        try {
            // Try the main operation with retry logic
            return await this.executeWithRetry(operation, context);
        } catch (error) {
            const workoutError = this.normalizeError(error, context);

            // Log the error
            this.logError(workoutError, context);

            // Update error metrics
            this.updateErrorMetrics(workoutError);

            // Try fallback strategies
            if (fallbackStrategies?.length) {
                const fallbackResult = await this.tryFallbackStrategies(
                    workoutError,
                    fallbackStrategies,
                    context
                );

                if (fallbackResult !== null) {
                    return fallbackResult;
                }
            }

            // If all else fails, throw enhanced error
            throw this.enhanceError(workoutError, context);
        }
    }

    /**
     * Execute operation with exponential backoff retry
     */
    private async executeWithRetry<T>(
        operation: () => Promise<T>,
        context: ErrorContext
    ): Promise<T> {
        let lastError: Error | undefined;

        for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
            try {
                return await operation();
            } catch (error) {
                lastError = error as Error;
                const workoutError = this.normalizeError(error, context);

                // Don't retry non-retryable errors
                if (!this.isRetryable(workoutError)) {
                    throw workoutError;
                }

                // Don't retry on the last attempt
                if (attempt === this.retryConfig.maxRetries) {
                    break;
                }

                // Calculate delay with exponential backoff and jitter
                const delay = this.calculateRetryDelay(attempt);

                logger.warn(`Operation failed, retrying (attempt ${attempt + 1}/${this.retryConfig.maxRetries}, delay ${delay}ms)`, {
                    operation: context.operation || 'unknown',
                    metadata: {
                        error: workoutError.message,
                        retryAttempt: attempt + 1,
                        maxRetries: this.retryConfig.maxRetries,
                        retryDelay: delay,
                        context
                    }
                });

                await this.sleep(delay);
            }
        }

        // All retries exhausted
        const exhaustedError = new WorkoutError(
            WorkoutErrorCode.RETRY_EXHAUSTED,
            `Operation failed after ${this.retryConfig.maxRetries} retries: ${lastError?.message || 'Unknown error'}`,
            false,
            undefined,
            ErrorSeverity.HIGH,
            context
        );

        throw exhaustedError;
    }

    /**
     * Try fallback strategies in priority order
     */
    private async tryFallbackStrategies<T>(
        error: WorkoutError,
        strategies: FallbackStrategy<T>[],
        context: ErrorContext
    ): Promise<T | null> {
        const applicableStrategies = strategies
            .filter(strategy => strategy.condition(error))
            .sort((a, b) => a.priority - b.priority);

        for (const strategy of applicableStrategies) {
            try {
                logger.info('Attempting fallback strategy', {
                    operation: context.operation || 'unknown',
                    metadata: {
                        strategy: strategy.name,
                        error: error.code,
                        context
                    }
                });

                const result = strategy.timeout
                    ? await this.withTimeout(strategy.execute(context), strategy.timeout)
                    : await strategy.execute(context);

                logger.info('Fallback strategy succeeded', {
                    operation: context.operation || 'unknown',
                    metadata: {
                        strategy: strategy.name,
                        context
                    }
                });

                // Mark that fallback was used
                const fallbackError = new WorkoutError(
                    WorkoutErrorCode.FALLBACK_ACTIVATED,
                    `Using fallback strategy: ${strategy.name}`,
                    false,
                    undefined,
                    ErrorSeverity.LOW,
                    context
                );

                this.logError(fallbackError, context);

                return result;
            } catch (fallbackError) {
                logger.warn('Fallback strategy failed', {
                    operation: context.operation || 'unknown',
                    metadata: {
                        strategy: strategy.name,
                        error: fallbackError,
                        context
                    }
                });
                continue;
            }
        }

        return null;
    }

    /**
     * Normalize any error to WorkoutError
     */
    private normalizeError(error: unknown, context: ErrorContext): WorkoutError {
        if (error instanceof WorkoutError) {
            return error;
        }

        if (error instanceof Error) {
            // Try to map common error types
            if (error.name === 'AbortError' || error.message.includes('timeout')) {
                return new WorkoutError(
                    WorkoutErrorCode.SEARCH_TIMEOUT,
                    error.message,
                    true,
                    undefined,
                    ErrorSeverity.MEDIUM,
                    context
                );
            }

            if (error.message.includes('fetch') || error.message.includes('network')) {
                return new WorkoutError(
                    WorkoutErrorCode.NETWORK_ERROR,
                    error.message,
                    true,
                    undefined,
                    ErrorSeverity.MEDIUM,
                    context
                );
            }

            return new WorkoutError(
                WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                error.message,
                true,
                undefined,
                ErrorSeverity.MEDIUM,
                context
            );
        }

        return new WorkoutError(
            WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
            'Unknown error occurred',
            true,
            undefined,
            ErrorSeverity.MEDIUM,
            context
        );
    }

    /**
     * Enhance error with recovery actions and context
     */
    private enhanceError(error: WorkoutError, context: ErrorContext): WorkoutError {
        const recoveryActions = this.generateRecoveryActions(error, context);

        return new WorkoutError(
            error.code,
            error.message,
            error.retryable,
            error.retryAfter,
            error.severity,
            { ...error.context, ...context },
            recoveryActions
        );
    }

    /**
     * Generate context-aware recovery actions
     */
    private generateRecoveryActions(error: WorkoutError, context: ErrorContext): RecoveryAction[] {
        const actions: RecoveryAction[] = [];

        // Add retry action for retryable errors
        if (error.retryable) {
            actions.push({
                type: 'retry',
                label: 'Try Again',
                action: async () => {
                    window.location.reload();
                },
                priority: 1,
            });
        }

        // Add context-specific actions
        switch (error.code) {
            case WorkoutErrorCode.NETWORK_ERROR:
                actions.push({
                    type: 'manual',
                    label: 'Check Connection',
                    action: async () => {
                        if (!navigator.onLine) {
                            alert('Please check your internet connection and try again.');
                        } else {
                            window.location.reload();
                        }
                    },
                    priority: 1,
                });
                break;

            case WorkoutErrorCode.SEARCH_TIMEOUT:
                if (context.filters?.search) {
                    actions.push({
                        type: 'fallback',
                        label: 'Clear Search',
                        action: async () => {
                            const url = new URL(window.location.href);
                            url.searchParams.delete('search');
                            window.location.href = url.toString();
                        },
                        priority: 2,
                    });
                }
                break;

            case WorkoutErrorCode.CACHE_ERROR:
                actions.push({
                    type: 'cache',
                    label: 'Clear Cache',
                    action: async () => {
                        try {
                            localStorage.clear();
                            sessionStorage.clear();
                            if ('caches' in window) {
                                const cacheNames = await caches.keys();
                                await Promise.all(
                                    cacheNames.map(name => caches.delete(name))
                                );
                            }
                        } catch (e) {
                            console.warn('Failed to clear caches:', e);
                        }
                        window.location.reload();
                    },
                    priority: 2,
                });
                break;
        }

        return actions.sort((a, b) => a.priority - b.priority);
    }

    /**
     * Check if error is retryable
     */
    private isRetryable(error: WorkoutError): boolean {
        return error.retryable && this.retryConfig.retryableErrors.includes(error.code);
    }

    /**
     * Calculate retry delay with exponential backoff and jitter
     */
    private calculateRetryDelay(attempt: number): number {
        const exponentialDelay = Math.min(
            this.retryConfig.baseDelay * Math.pow(this.retryConfig.backoffFactor, attempt),
            this.retryConfig.maxDelay
        );

        // Add jitter to prevent thundering herd
        const jitter = Math.random() * this.retryConfig.jitterMax;

        return exponentialDelay + jitter;
    }

    /**
     * Sleep for specified milliseconds
     */
    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Execute operation with timeout
     */
    private async withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
        const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error('Operation timeout')), timeoutMs);
        });

        return Promise.race([promise, timeoutPromise]);
    }

    /**
     * Log error with appropriate level
     */
    private logError(error: WorkoutError, context: ErrorContext): void {
        const logContext = {
            operation: context.operation,
            metadata: {
                errorId: error.errorId,
                code: error.code,
                message: error.message,
                severity: error.severity,
                retryable: error.retryable,
                context,
                timestamp: error.timestamp,
            }
        };

        switch (error.severity) {
            case ErrorSeverity.CRITICAL:
                logger.error('Critical workout error', logContext);
                break;
            case ErrorSeverity.HIGH:
                logger.error('High severity workout error', logContext);
                break;
            case ErrorSeverity.MEDIUM:
                logger.warn('Medium severity workout error', logContext);
                break;
            case ErrorSeverity.LOW:
                logger.info('Low severity workout error', logContext);
                break;
        }
    }

    /**
     * Update error metrics for monitoring
     */
    private updateErrorMetrics(error: WorkoutError): void {
        const key = `${error.code}_${error.severity}`;
        const current = this.errorMetrics.get(key) || 0;
        this.errorMetrics.set(key, current + 1);
    }

    /**
     * Get error metrics for monitoring
     */
    getErrorMetrics(): Record<string, number> {
        return Object.fromEntries(this.errorMetrics);
    }

    /**
     * Clear error metrics
     */
    clearErrorMetrics(): void {
        this.errorMetrics.clear();
    }

    /**
     * Register fallback strategy for specific operation
     */
    registerFallbackStrategy<T>(
        operationType: string,
        strategy: FallbackStrategy<T>
    ): void {
        const existing = this.fallbackStrategies.get(operationType) || [];
        existing.push(strategy);
        this.fallbackStrategies.set(operationType, existing);
    }
}

// =====================================
// Global Error Handler Instance
// =====================================

export const globalErrorHandler = new ErrorHandler();

// =====================================
// Utility Functions
// =====================================

/**
 * Create error boundary for React components
 */
export function createErrorBoundary(
    fallbackComponent: React.ComponentType<{ error: WorkoutError; retry: () => void }>
) {
    return class ErrorBoundary extends React.Component<
        { children: React.ReactNode },
        { error: WorkoutError | null }
    > {
        constructor(props: { children: React.ReactNode }) {
            super(props);
            this.state = { error: null };
        }

        static getDerivedStateFromError(error: Error): { error: WorkoutError } {
            return {
                error: globalErrorHandler['normalizeError'](error, {
                    operation: 'component_render',
                    timestamp: new Date(),
                }),
            };
        }

        componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
            globalErrorHandler['logError'](
                this.state.error!,
                {
                    operation: 'component_render',
                    timestamp: new Date(),
                }
            );
        }

        render() {
            if (this.state.error) {
                return React.createElement(fallbackComponent, {
                    error: this.state.error,
                    retry: () => this.setState({ error: null })
                });
            }

            return this.props.children;
        }
    };
}

/**
 * Wrap async function with error handling
 */
export function withErrorHandling<T extends any[], R>(
    fn: (...args: T) => Promise<R>,
    context: Partial<ErrorContext> = {}
): (...args: T) => Promise<R> {
    return async (...args: T): Promise<R> => {
        return globalErrorHandler.executeWithErrorHandling(
            () => fn(...args),
            {
                operation: fn.name || 'anonymous',
                timestamp: new Date(),
                ...context,
            }
        );
    };
}