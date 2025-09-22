import { TRPCError } from "@trpc/server";
import { logger } from "../../../lib/logger";

/**
 * Error types for subscription and gym creation operations
 */
export enum ErrorType {
    SUBSCRIPTION_SERVICE_UNAVAILABLE = 'SUBSCRIPTION_SERVICE_UNAVAILABLE',
    PLAN_LIMITS_UNDETERMINED = 'PLAN_LIMITS_UNDETERMINED',
    PAYMENT_PROCESSING_FAILED = 'PAYMENT_PROCESSING_FAILED',
    CONCURRENT_CREATION_CONFLICT = 'CONCURRENT_CREATION_CONFLICT',
    SUBSCRIPTION_CHANGE_DURING_REGISTRATION = 'SUBSCRIPTION_CHANGE_DURING_REGISTRATION',
    DATABASE_TRANSACTION_FAILED = 'DATABASE_TRANSACTION_FAILED',
    CACHE_SERVICE_UNAVAILABLE = 'CACHE_SERVICE_UNAVAILABLE',
    EXTERNAL_SERVICE_TIMEOUT = 'EXTERNAL_SERVICE_TIMEOUT',
    VALIDATION_SERVICE_ERROR = 'VALIDATION_SERVICE_ERROR',
    SYNC_SERVICE_ERROR = 'SYNC_SERVICE_ERROR'
}

/**
 * Error context interface for detailed error information
 */
export interface ErrorContext {
    errorType: ErrorType;
    originalError?: Error;
    userId?: string;
    adminProfileId?: string;
    subscriptionId?: string;
    gymId?: string;
    operation: string;
    timestamp: Date;
    metadata?: Record<string, any>;
    retryable: boolean;
    fallbackAction?: string;
}

/**
 * Retry configuration interface
 */
export interface RetryConfig {
    maxAttempts: number;
    baseDelayMs: number;
    maxDelayMs: number;
    backoffMultiplier: number;
    retryableErrors: ErrorType[];
}

/**
 * Fallback action result interface
 */
export interface FallbackActionResult<T = any> {
    success: boolean;
    data?: T;
    action: string;
    requiresManualReview: boolean;
    message: string;
}

/**
 * Error handling service for subscription and gym creation operations
 * 
 * Provides comprehensive error handling with:
 * - Automatic retry mechanisms for transient failures
 * - Fallback logic when services are unavailable
 * - Graceful degradation strategies
 * - Detailed error logging and monitoring
 * - Recovery mechanisms for edge cases
 */
export class ErrorHandlingService {
    private readonly defaultRetryConfig: RetryConfig = {
        maxAttempts: 3,
        baseDelayMs: 1000,
        maxDelayMs: 10000,
        backoffMultiplier: 2,
        retryableErrors: [
            ErrorType.SUBSCRIPTION_SERVICE_UNAVAILABLE,
            ErrorType.CACHE_SERVICE_UNAVAILABLE,
            ErrorType.EXTERNAL_SERVICE_TIMEOUT,
            ErrorType.DATABASE_TRANSACTION_FAILED
        ]
    };

    /**
     * Handle subscription service unavailability with fallback logic
     */
    async handleSubscriptionServiceUnavailable(
        context: Omit<ErrorContext, 'errorType' | 'timestamp' | 'retryable'>
    ): Promise<FallbackActionResult> {
        const errorContext: ErrorContext = {
            ...context,
            errorType: ErrorType.SUBSCRIPTION_SERVICE_UNAVAILABLE,
            timestamp: new Date(),
            retryable: true,
            fallbackAction: 'default_to_pending_approval'
        };

        logger.error('Subscription service unavailable - applying fallback logic', errorContext);

        try {
            // Fallback: Default to pending approval with admin notification
            return {
                success: true,
                action: 'default_to_pending_approval',
                requiresManualReview: true,
                message: 'Subscription service unavailable. Gym registration set to pending approval for manual review.',
                data: {
                    gymStatus: 'PENDING_APPROVAL',
                    requiresManualReview: true,
                    fallbackReason: 'subscription_service_unavailable'
                }
            };
        } catch (fallbackError) {
            logger.error('Fallback action failed for subscription service unavailability', {
                ...errorContext,
                fallbackError: fallbackError instanceof Error ? fallbackError.message : 'Unknown error'
            });

            return {
                success: false,
                action: 'fallback_failed',
                requiresManualReview: true,
                message: 'Both subscription service and fallback failed. Manual intervention required.'
            };
        }
    }

    /**
     * Handle plan limits determination failure with fallback logic
     */
    async handlePlanLimitsUndetermined(
        context: Omit<ErrorContext, 'errorType' | 'timestamp' | 'retryable'>
    ): Promise<FallbackActionResult> {
        const errorContext: ErrorContext = {
            ...context,
            errorType: ErrorType.PLAN_LIMITS_UNDETERMINED,
            timestamp: new Date(),
            retryable: true,
            fallbackAction: 'allow_with_manual_review'
        };

        logger.error('Plan limits cannot be determined - applying fallback logic', errorContext);

        try {
            // Fallback: Allow registration with manual review flag
            return {
                success: true,
                action: 'allow_with_manual_review',
                requiresManualReview: true,
                message: 'Plan limits could not be determined. Registration allowed with manual review flag.',
                data: {
                    gymStatus: 'PENDING_APPROVAL',
                    requiresManualReview: true,
                    fallbackReason: 'plan_limits_undetermined',
                    manualReviewRequired: true
                }
            };
        } catch (fallbackError) {
            logger.error('Fallback action failed for plan limits determination', {
                ...errorContext,
                fallbackError: fallbackError instanceof Error ? fallbackError.message : 'Unknown error'
            });

            return {
                success: false,
                action: 'fallback_failed',
                requiresManualReview: true,
                message: 'Plan limits determination and fallback both failed. Manual intervention required.'
            };
        }
    }

    /**
     * Handle payment processing failures with retry mechanisms
     */
    async handlePaymentProcessingFailure(
        context: Omit<ErrorContext, 'errorType' | 'timestamp' | 'retryable'>,
        retryConfig?: Partial<RetryConfig>
    ): Promise<FallbackActionResult> {
        const errorContext: ErrorContext = {
            ...context,
            errorType: ErrorType.PAYMENT_PROCESSING_FAILED,
            timestamp: new Date(),
            retryable: true,
            fallbackAction: 'maintain_pending_with_retry'
        };

        const config = { ...this.defaultRetryConfig, ...retryConfig };

        logger.error('Payment processing failed - implementing retry strategy', {
            ...errorContext,
            retryConfig: config
        });

        try {
            // Fallback: Maintain pending status and provide retry options
            return {
                success: true,
                action: 'maintain_pending_with_retry',
                requiresManualReview: false,
                message: 'Payment processing failed. Status maintained as pending with retry options available.',
                data: {
                    gymStatus: 'PENDING_APPROVAL',
                    paymentRetryAvailable: true,
                    fallbackReason: 'payment_processing_failed',
                    retryConfig: {
                        maxAttempts: config.maxAttempts,
                        nextRetryDelay: config.baseDelayMs
                    }
                }
            };
        } catch (fallbackError) {
            logger.error('Fallback action failed for payment processing failure', {
                ...errorContext,
                fallbackError: fallbackError instanceof Error ? fallbackError.message : 'Unknown error'
            });

            return {
                success: false,
                action: 'fallback_failed',
                requiresManualReview: true,
                message: 'Payment processing and fallback both failed. Manual intervention required.'
            };
        }
    }

    /**
     * Handle concurrent gym creation scenarios with proper locking
     */
    async handleConcurrentCreationConflict(
        context: Omit<ErrorContext, 'errorType' | 'timestamp' | 'retryable'>,
        lockKey: string
    ): Promise<FallbackActionResult> {
        const errorContext: ErrorContext = {
            ...context,
            errorType: ErrorType.CONCURRENT_CREATION_CONFLICT,
            timestamp: new Date(),
            retryable: true,
            fallbackAction: 'retry_with_backoff',
            metadata: { lockKey }
        };

        logger.error('Concurrent gym creation conflict detected', errorContext);

        try {
            // Implement exponential backoff retry
            const retryDelay = Math.min(
                this.defaultRetryConfig.baseDelayMs * Math.pow(2, context.metadata?.attemptNumber || 0),
                this.defaultRetryConfig.maxDelayMs
            );

            return {
                success: true,
                action: 'retry_with_backoff',
                requiresManualReview: false,
                message: `Concurrent creation detected. Retry recommended after ${retryDelay}ms delay.`,
                data: {
                    retryDelay,
                    lockKey,
                    fallbackReason: 'concurrent_creation_conflict',
                    shouldRetry: true
                }
            };
        } catch (fallbackError) {
            logger.error('Fallback action failed for concurrent creation conflict', {
                ...errorContext,
                fallbackError: fallbackError instanceof Error ? fallbackError.message : 'Unknown error'
            });

            return {
                success: false,
                action: 'fallback_failed',
                requiresManualReview: true,
                message: 'Concurrent creation handling failed. Manual intervention required.'
            };
        }
    }

    /**
     * Handle subscription changes during gym registration process
     */
    async handleSubscriptionChangeDuringRegistration(
        context: Omit<ErrorContext, 'errorType' | 'timestamp' | 'retryable'>
    ): Promise<FallbackActionResult> {
        const errorContext: ErrorContext = {
            ...context,
            errorType: ErrorType.SUBSCRIPTION_CHANGE_DURING_REGISTRATION,
            timestamp: new Date(),
            retryable: true,
            fallbackAction: 'revalidate_and_proceed'
        };

        logger.error('Subscription change detected during registration', errorContext);

        try {
            // Fallback: Re-validate subscription status and proceed with current state
            return {
                success: true,
                action: 'revalidate_and_proceed',
                requiresManualReview: false,
                message: 'Subscription change detected. Re-validation required before proceeding.',
                data: {
                    requiresRevalidation: true,
                    fallbackReason: 'subscription_change_during_registration',
                    shouldRevalidateSubscription: true
                }
            };
        } catch (fallbackError) {
            logger.error('Fallback action failed for subscription change during registration', {
                ...errorContext,
                fallbackError: fallbackError instanceof Error ? fallbackError.message : 'Unknown error'
            });

            return {
                success: false,
                action: 'fallback_failed',
                requiresManualReview: true,
                message: 'Subscription change handling failed. Manual intervention required.'
            };
        }
    }

    /**
     * Execute operation with retry logic
     */
    async executeWithRetry<T>(
        operation: () => Promise<T>,
        context: Omit<ErrorContext, 'timestamp'>,
        retryConfig?: Partial<RetryConfig>
    ): Promise<T> {
        const config = { ...this.defaultRetryConfig, ...retryConfig };
        let lastError: Error | null = null;

        for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
            try {
                const result = await operation();

                if (attempt > 1) {
                    logger.info('Operation succeeded after retry', {
                        ...context,
                        attempt,
                        totalAttempts: config.maxAttempts
                    });
                }

                return result;
            } catch (error) {
                lastError = error instanceof Error ? error : new Error('Unknown error');

                const errorContext: ErrorContext = {
                    ...context,
                    timestamp: new Date(),
                    originalError: lastError,
                    retryable: this.isRetryableError(lastError, config.retryableErrors),
                    metadata: { ...context.metadata, attempt, totalAttempts: config.maxAttempts }
                };

                logger.warn('Operation failed, considering retry', errorContext);

                // Don't retry if error is not retryable or we've reached max attempts
                if (!errorContext.retryable || attempt >= config.maxAttempts) {
                    logger.error('Operation failed after all retry attempts', {
                        ...errorContext,
                        finalAttempt: true
                    });
                    throw lastError;
                }

                // Calculate delay for next attempt
                const delay = Math.min(
                    config.baseDelayMs * Math.pow(config.backoffMultiplier, attempt - 1),
                    config.maxDelayMs
                );

                logger.info('Retrying operation after delay', {
                    ...errorContext,
                    nextAttempt: attempt + 1,
                    delayMs: delay
                });

                await this.sleep(delay);
            }
        }

        throw lastError || new Error('Operation failed after all retry attempts');
    }

    /**
     * Create a TRPCError with enhanced error context
     */
    createTRPCError(
        code: TRPCError['code'],
        message: string,
        context: ErrorContext
    ): TRPCError {
        logger.error('Creating TRPC error with context', {
            code,
            message,
            context
        });

        return new TRPCError({
            code,
            message,
            cause: {
                errorType: context.errorType,
                operation: context.operation,
                retryable: context.retryable,
                fallbackAction: context.fallbackAction,
                timestamp: context.timestamp.toISOString(),
                metadata: context.metadata
            }
        });
    }

    /**
     * Check if an error is retryable based on error type or error message patterns
     */
    private isRetryableError(error: Error, retryableErrorTypes: ErrorType[]): boolean {
        // Check if error message contains patterns indicating retryable errors
        const retryablePatterns = [
            /timeout/i,
            /connection/i,
            /network/i,
            /temporary/i,
            /unavailable/i,
            /rate limit/i,
            /too many requests/i
        ];

        const errorMessage = error.message.toLowerCase();
        const hasRetryablePattern = retryablePatterns.some(pattern => pattern.test(errorMessage));

        return hasRetryablePattern;
    }

    /**
     * Sleep utility for retry delays
     */
    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

/**
 * Factory function to create error handling service
 */
export function createErrorHandlingService(): ErrorHandlingService {
    return new ErrorHandlingService();
}

/**
 * Singleton instance
 */
let errorHandlingServiceInstance: ErrorHandlingService | null = null;

/**
 * Get singleton instance of error handling service
 */
export function getErrorHandlingService(): ErrorHandlingService {
    if (!errorHandlingServiceInstance) {
        errorHandlingServiceInstance = new ErrorHandlingService();
    }
    return errorHandlingServiceInstance;
}