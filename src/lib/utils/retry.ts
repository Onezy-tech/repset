/**
 * Retry Utility with Exponential Backoff
 * Implements comprehensive retry logic for API calls and webhook processing
 * Requirements: 1.3, 4.3, 5.4, 7.4 - Exponential backoff for failed API calls and retry mechanisms
 */

import { logger } from '../logger';

export interface RetryOptions {
    maxAttempts: number;
    baseDelayMs: number;
    maxDelayMs: number;
    backoffMultiplier: number;
    jitterMs?: number;
    retryCondition?: (error: any) => boolean;
    onRetry?: (attempt: number, error: any) => void;
    timeoutMs?: number;
}

export interface RetryResult<T> {
    success: boolean;
    result?: T;
    error?: any;
    attempts: number;
    totalDurationMs: number;
}

export class RetryError extends Error {
    constructor(
        message: string,
        public readonly attempts: number,
        public readonly lastError: any,
        public readonly allErrors: any[]
    ) {
        super(message);
        this.name = 'RetryError';
    }
}

/**
 * Default retry options for different scenarios
 */
export const DEFAULT_RETRY_OPTIONS: Record<string, RetryOptions> = {
    // For Razorpay API calls
    razorpayApi: {
        maxAttempts: 3,
        baseDelayMs: 1000,
        maxDelayMs: 10000,
        backoffMultiplier: 2,
        jitterMs: 100,
        retryCondition: (error) => {
            // Retry on network errors, timeouts, and 5xx server errors
            if (error?.code === 'ECONNRESET' || error?.code === 'ETIMEDOUT') return true;
            if (error?.response?.status >= 500) return true;
            if (error?.error?.code === 'BAD_REQUEST_ERROR') return false; // Don't retry client errors
            return true;
        },
    },

    // For webhook processing
    webhookProcessing: {
        maxAttempts: 5,
        baseDelayMs: 2000,
        maxDelayMs: 30000,
        backoffMultiplier: 2,
        jitterMs: 500,
        retryCondition: (error) => {
            // Retry on most errors except validation errors
            if (error?.message?.includes('validation')) return false;
            if (error?.message?.includes('not found')) return false;
            return true;
        },
    },

    // For payment verification
    paymentVerification: {
        maxAttempts: 2,
        baseDelayMs: 500,
        maxDelayMs: 2000,
        backoffMultiplier: 2,
        jitterMs: 50,
        retryCondition: (error) => {
            // Only retry on network/timeout errors for payment verification
            return error?.code === 'ECONNRESET' || error?.code === 'ETIMEDOUT';
        },
    },

    // For database operations
    database: {
        maxAttempts: 3,
        baseDelayMs: 500,
        maxDelayMs: 5000,
        backoffMultiplier: 2,
        jitterMs: 100,
        retryCondition: (error) => {
            // Retry on connection errors and timeouts
            if (error?.code === 'P1001') return true; // Prisma connection error
            if (error?.code === 'P1008') return true; // Prisma timeout
            if (error?.message?.includes('timeout')) return true;
            return false;
        },
    },
};

/**
 * Execute an operation with retry logic and exponential backoff
 */
export async function withRetry<T>(
    operation: () => Promise<T>,
    options: Partial<RetryOptions> = {},
    operationName: string = 'operation'
): Promise<T> {
    const config: RetryOptions = {
        maxAttempts: 3,
        baseDelayMs: 1000,
        maxDelayMs: 10000,
        backoffMultiplier: 2,
        jitterMs: 100,
        retryCondition: () => true,
        ...options,
    };

    const startTime = Date.now();
    const errors: any[] = [];
    let lastError: any;

    for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
        try {
            logger.debug(`Executing ${operationName}`, { attempt, maxAttempts: config.maxAttempts });

            // Add timeout if specified
            let result: T;
            if (config.timeoutMs) {
                result = await Promise.race([
                    operation(),
                    new Promise<never>((_, reject) =>
                        setTimeout(() => reject(new Error('Operation timeout')), config.timeoutMs)
                    ),
                ]);
            } else {
                result = await operation();
            }

            const totalDuration = Date.now() - startTime;
            logger.info(`${operationName} succeeded`, {
                attempt,
                totalDurationMs: totalDuration,
                retriesUsed: attempt - 1,
            });

            return result;
        } catch (error) {
            lastError = error;
            errors.push(error);

            logger.warn(`${operationName} failed on attempt ${attempt}`, {
                attempt,
                maxAttempts: config.maxAttempts,
                error: error instanceof Error ? error.message : String(error),
                errorCode: (error as any)?.code,
                errorStatus: (error as any)?.response?.status,
            });

            // Check if we should retry this error
            if (!config.retryCondition!(error)) {
                logger.info(`${operationName} failed with non-retryable error`, {
                    error: error instanceof Error ? error.message : String(error),
                    attempt,
                });
                throw error;
            }

            // Don't wait after the last attempt
            if (attempt === config.maxAttempts) {
                break;
            }

            // Calculate delay with exponential backoff and jitter
            const baseDelay = Math.min(
                config.baseDelayMs * Math.pow(config.backoffMultiplier, attempt - 1),
                config.maxDelayMs
            );
            const jitter = config.jitterMs ? Math.random() * config.jitterMs : 0;
            const delay = baseDelay + jitter;

            logger.debug(`Waiting before retry`, {
                operationName,
                attempt,
                delayMs: Math.round(delay),
                nextAttempt: attempt + 1,
            });

            // Call onRetry callback if provided
            if (config.onRetry) {
                try {
                    config.onRetry(attempt, error);
                } catch (callbackError) {
                    logger.warn('Retry callback failed', { callbackError });
                }
            }

            await new Promise((resolve) => setTimeout(resolve, delay));
        }
    }

    const totalDuration = Date.now() - startTime;
    const retryError = new RetryError(
        `${operationName} failed after ${config.maxAttempts} attempts: ${lastError instanceof Error ? lastError.message : String(lastError)
        }`,
        config.maxAttempts,
        lastError,
        errors
    );

    logger.error(`${operationName} exhausted all retry attempts`, {
        maxAttempts: config.maxAttempts,
        totalDurationMs: totalDuration,
        finalError: lastError instanceof Error ? lastError.message : String(lastError),
        allErrorCodes: errors.map((e) => (e as any)?.code || 'unknown'),
    });

    throw retryError;
}

/**
 * Execute multiple operations with retry logic in parallel
 */
export async function withRetryBatch<T>(
    operations: Array<{
        operation: () => Promise<T>;
        name: string;
        options?: Partial<RetryOptions>;
    }>,
    failFast: boolean = false
): Promise<Array<RetryResult<T>>> {
    const promises = operations.map(async ({ operation, name, options }) => {
        const startTime = Date.now();
        try {
            const result = await withRetry(operation, options, name);
            return {
                success: true,
                result,
                attempts: 1, // This would need to be tracked properly
                totalDurationMs: Date.now() - startTime,
            };
        } catch (error) {
            return {
                success: false,
                error,
                attempts: options?.maxAttempts || 3,
                totalDurationMs: Date.now() - startTime,
            };
        }
    });

    if (failFast) {
        return Promise.all(promises);
    } else {
        return Promise.allSettled(promises).then((results) =>
            results.map((result) =>
                result.status === 'fulfilled' ? result.value : result.reason
            )
        );
    }
}

/**
 * Circuit breaker pattern implementation
 */
export class CircuitBreaker {
    private failures = 0;
    private lastFailureTime = 0;
    private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';

    constructor(
        private readonly failureThreshold: number = 5,
        private readonly recoveryTimeoutMs: number = 60000,
        private readonly name: string = 'circuit-breaker'
    ) { }

    async execute<T>(operation: () => Promise<T>): Promise<T> {
        if (this.state === 'OPEN') {
            if (Date.now() - this.lastFailureTime > this.recoveryTimeoutMs) {
                this.state = 'HALF_OPEN';
                logger.info(`Circuit breaker ${this.name} transitioning to HALF_OPEN`);
            } else {
                throw new Error(`Circuit breaker ${this.name} is OPEN`);
            }
        }

        try {
            const result = await operation();
            this.onSuccess();
            return result;
        } catch (error) {
            this.onFailure();
            throw error;
        }
    }

    private onSuccess(): void {
        this.failures = 0;
        if (this.state === 'HALF_OPEN') {
            this.state = 'CLOSED';
            logger.info(`Circuit breaker ${this.name} recovered to CLOSED`);
        }
    }

    private onFailure(): void {
        this.failures++;
        this.lastFailureTime = Date.now();

        if (this.failures >= this.failureThreshold) {
            this.state = 'OPEN';
            logger.error(`Circuit breaker ${this.name} opened due to failures`, {
                failures: this.failures,
                threshold: this.failureThreshold,
            });
        }
    }

    getState(): { state: string; failures: number; lastFailureTime: number } {
        return {
            state: this.state,
            failures: this.failures,
            lastFailureTime: this.lastFailureTime,
        };
    }
}

/**
 * Rate limiter implementation
 */
export class RateLimiter {
    private requests: number[] = [];

    constructor(
        private readonly maxRequests: number,
        private readonly windowMs: number,
        private readonly name: string = 'rate-limiter'
    ) { }

    async execute<T>(operation: () => Promise<T>): Promise<T> {
        const now = Date.now();

        // Remove old requests outside the window
        this.requests = this.requests.filter(time => now - time < this.windowMs);

        if (this.requests.length >= this.maxRequests) {
            const oldestRequest = Math.min(...this.requests);
            const waitTime = this.windowMs - (now - oldestRequest);

            logger.warn(`Rate limit exceeded for ${this.name}`, {
                currentRequests: this.requests.length,
                maxRequests: this.maxRequests,
                waitTimeMs: waitTime,
            });

            throw new Error(`Rate limit exceeded. Try again in ${Math.ceil(waitTime / 1000)} seconds`);
        }

        this.requests.push(now);
        return operation();
    }
}