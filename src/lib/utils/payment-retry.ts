/**
 * Payment retry utilities for handling transient payment processing errors
 */

import {
    PAYMENT_RETRY_CONFIG,
    PaymentProcessingError,
    PaymentProcessingErrorCode
} from '../errors/subscription-errors';
import { PaymentOperationLogger } from './subscription-logging';

export interface RetryOptions {
    maxRetries?: number;
    delays?: number[];
    retryableErrors?: readonly PaymentProcessingErrorCode[];
    onRetry?: (error: Error, retryCount: number) => void;
    context?: {
        subscriptionId?: string;
        orderId?: string;
        paymentId?: string;
        requestId?: string;
        userId?: string;
    };
}

export interface RetryResult<T> {
    success: boolean;
    result?: T;
    error?: Error;
    retryCount: number;
    totalAttempts: number;
}

/**
 * Retry a payment operation with exponential backoff
 */
export async function retryPaymentOperation<T>(
    operation: () => Promise<T>,
    options: RetryOptions = {}
): Promise<RetryResult<T>> {
    const {
        maxRetries = PAYMENT_RETRY_CONFIG.MAX_RETRIES,
        delays = PAYMENT_RETRY_CONFIG.RETRY_DELAYS,
        retryableErrors = PAYMENT_RETRY_CONFIG.RETRYABLE_ERRORS,
        onRetry,
        context = {}
    } = options;

    let lastError: Error | undefined;
    let retryCount = 0;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            const result = await operation();
            return {
                success: true,
                result,
                retryCount,
                totalAttempts: attempt + 1
            };
        } catch (error) {
            lastError = error as Error;

            // Check if this is the last attempt
            if (attempt === maxRetries) {
                break;
            }

            // Check if error is retryable
            const isRetryable = isRetryablePaymentError(error as Error, retryableErrors);
            if (!isRetryable) {
                break;
            }

            retryCount++;
            const delay = delays[Math.min(retryCount - 1, delays.length - 1)] || 1000; // Fallback to 1 second

            // Log retry attempt
            PaymentOperationLogger.logPaymentRetry({
                operation: 'payment_retry',
                subscriptionId: context.subscriptionId,
                orderId: context.orderId,
                paymentId: context.paymentId,
                retryCount,
                maxRetries,
                nextRetryDelay: delay,
                requestId: context.requestId,
                userId: context.userId
            });

            // Call retry callback if provided
            if (onRetry) {
                onRetry(lastError, retryCount);
            }

            // Wait before retrying
            await sleep(delay);
        }
    }

    return {
        success: false,
        error: lastError,
        retryCount,
        totalAttempts: maxRetries + 1
    };
}

/**
 * Check if a payment error is retryable
 */
function isRetryablePaymentError(
    error: Error,
    retryableErrors: readonly PaymentProcessingErrorCode[]
): boolean {
    if (error instanceof PaymentProcessingError) {
        return error.retryable && retryableErrors.includes(error.paymentErrorCode);
    }

    // Check for common transient error patterns
    const errorMessage = error.message.toLowerCase();
    const transientPatterns = [
        'timeout',
        'network',
        'connection',
        'service unavailable',
        'temporary',
        'rate limit'
    ];

    return transientPatterns.some(pattern => errorMessage.includes(pattern));
}

/**
 * Sleep utility for retry delays
 */
function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Create a payment operation with automatic retry
 */
export function createRetryablePaymentOperation<T>(
    operation: () => Promise<T>,
    defaultOptions: Partial<RetryOptions> = {}
) {
    return async (overrideOptions: Partial<RetryOptions> = {}): Promise<T> => {
        const options = { ...defaultOptions, ...overrideOptions };
        const result = await retryPaymentOperation(operation, options);

        if (result.success && result.result !== undefined) {
            return result.result;
        }

        throw result.error || new Error('Payment operation failed after retries');
    };
}

/**
 * Exponential backoff delay calculator
 */
export function calculateExponentialBackoff(
    attempt: number,
    baseDelay: number = 1000,
    maxDelay: number = 30000,
    jitter: boolean = true
): number {
    const exponentialDelay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);

    if (jitter) {
        // Add random jitter to prevent thundering herd
        const jitterAmount = exponentialDelay * 0.1;
        return exponentialDelay + (Math.random() * jitterAmount * 2 - jitterAmount);
    }

    return exponentialDelay;
}

/**
 * Circuit breaker for payment operations
 */
export class PaymentCircuitBreaker {
    private failures: number = 0;
    private lastFailureTime: number = 0;
    private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';

    constructor(
        private failureThreshold: number = 5,
        private recoveryTimeout: number = 60000 // 1 minute
    ) { }

    async execute<T>(operation: () => Promise<T>): Promise<T> {
        if (this.state === 'OPEN') {
            if (Date.now() - this.lastFailureTime > this.recoveryTimeout) {
                this.state = 'HALF_OPEN';
            } else {
                throw new PaymentProcessingError(
                    'Payment service circuit breaker is open',
                    PaymentProcessingErrorCode.RAZORPAY_SERVICE_UNAVAILABLE,
                    {
                        retryable: false,
                        userMessage: 'Payment service is temporarily unavailable. Please try again later.'
                    }
                );
            }
        }

        try {
            const result = await operation();

            if (this.state === 'HALF_OPEN') {
                this.reset();
            }

            return result;
        } catch (error) {
            this.recordFailure();
            throw error;
        }
    }

    private recordFailure(): void {
        this.failures++;
        this.lastFailureTime = Date.now();

        if (this.failures >= this.failureThreshold) {
            this.state = 'OPEN';
        }
    }

    private reset(): void {
        this.failures = 0;
        this.state = 'CLOSED';
        this.lastFailureTime = 0;
    }

    getState(): { state: string; failures: number; lastFailureTime: number } {
        return {
            state: this.state,
            failures: this.failures,
            lastFailureTime: this.lastFailureTime
        };
    }
}

// Global circuit breaker instance for payment operations
export const paymentCircuitBreaker = new PaymentCircuitBreaker();