/**
 * WhatsApp Retry Logic and Graceful Degradation Utilities
 * Provides retry mechanisms and fallback strategies for WhatsApp operations
 * Requirements: 8.4, 8.5, 8.7
 */

import { WhatsAppErrorHandler } from '@/server/services/whatsapp/errorHandler';
import { WhatsAppError, WhatsAppErrorCode } from '@/server/services/whatsapp/types';

// ============================================================================
// Types and Interfaces
// ============================================================================

export interface RetryConfig {
    maxAttempts: number;
    baseDelay: number;
    maxDelay: number;
    backoffMultiplier: number;
    retryableErrors: WhatsAppErrorCode[];
}

export interface RetryResult<T> {
    success: boolean;
    result?: T;
    error?: WhatsAppError;
    attempts: number;
    totalTime: number;
}

export interface CircuitBreakerConfig {
    failureThreshold: number;
    resetTimeout: number;
    monitoringWindow: number;
}

export interface CircuitBreakerState {
    state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
    failures: number;
    lastFailureTime: number;
    nextAttemptTime: number;
}

// ============================================================================
// Default Configurations
// ============================================================================

const DEFAULT_RETRY_CONFIG: RetryConfig = {
    maxAttempts: 3,
    baseDelay: 1000,
    maxDelay: 30000,
    backoffMultiplier: 2,
    retryableErrors: [
        WhatsAppErrorCode.CONNECTION_FAILED,
        WhatsAppErrorCode.MESSAGE_SEND_FAILED,
        WhatsAppErrorCode.RATE_LIMIT_EXCEEDED,
    ]
};

const DEFAULT_CIRCUIT_BREAKER_CONFIG: CircuitBreakerConfig = {
    failureThreshold: 5,
    resetTimeout: 60000, // 1 minute
    monitoringWindow: 300000, // 5 minutes
};

// ============================================================================
// Retry Logic Implementation
// ============================================================================

/**
 * Advanced retry mechanism with exponential backoff and jitter
 * Requirements: 8.4, 8.5
 */
export class WhatsAppRetryManager {
    private config: RetryConfig;
    private circuitBreaker: Map<string, CircuitBreakerState> = new Map();
    private circuitBreakerConfig: CircuitBreakerConfig;

    constructor(
        retryConfig: Partial<RetryConfig> = {},
        circuitBreakerConfig: Partial<CircuitBreakerConfig> = {}
    ) {
        this.config = { ...DEFAULT_RETRY_CONFIG, ...retryConfig };
        this.circuitBreakerConfig = { ...DEFAULT_CIRCUIT_BREAKER_CONFIG, ...circuitBreakerConfig };
    }

    /**
     * Execute operation with retry logic and circuit breaker
     * Requirements: 8.4, 8.5
     */
    async executeWithRetry<T>(
        operation: () => Promise<T>,
        operationId: string,
        context?: Record<string, any>
    ): Promise<RetryResult<T>> {
        const startTime = Date.now();
        let lastError: WhatsAppError | null = null;

        // Check circuit breaker
        if (this.isCircuitOpen(operationId)) {
            const error = new WhatsAppError(
                'Service temporarily unavailable due to repeated failures',
                WhatsAppErrorCode.CONNECTION_FAILED
            );
            return {
                success: false,
                error,
                attempts: 0,
                totalTime: Date.now() - startTime
            };
        }

        for (let attempt = 0; attempt < this.config.maxAttempts; attempt++) {
            try {
                const result = await operation();

                // Reset circuit breaker on success
                this.recordSuccess(operationId);

                return {
                    success: true,
                    result,
                    attempts: attempt + 1,
                    totalTime: Date.now() - startTime
                };
            } catch (error) {
                const whatsappError = WhatsAppErrorHandler.handleApiError(error);
                lastError = whatsappError;

                // Record failure for circuit breaker
                this.recordFailure(operationId);

                // Log the attempt
                WhatsAppErrorHandler.logError(whatsappError, {
                    ...context,
                    attempt: attempt + 1,
                    maxAttempts: this.config.maxAttempts,
                    operationId
                });

                // Check if error is retryable and we have attempts left
                if (!this.isRetryableError(whatsappError) || attempt === this.config.maxAttempts - 1) {
                    break;
                }

                // Calculate delay with exponential backoff and jitter
                const delay = this.calculateDelay(whatsappError, attempt);
                console.warn(`WhatsApp operation ${operationId} failed, retrying in ${delay}ms (attempt ${attempt + 1}/${this.config.maxAttempts}):`, whatsappError.message);

                await this.sleep(delay);
            }
        }

        return {
            success: false,
            error: lastError || new WhatsAppError('Unknown error', WhatsAppErrorCode.CONNECTION_FAILED),
            attempts: this.config.maxAttempts,
            totalTime: Date.now() - startTime
        };
    }

    /**
     * Check if error is retryable based on configuration
     * Requirements: 8.4, 8.5
     */
    private isRetryableError(error: WhatsAppError): boolean {
        return this.config.retryableErrors.includes(error.code);
    }

    /**
     * Calculate retry delay with exponential backoff and jitter
     * Requirements: 8.4, 8.5
     */
    private calculateDelay(error: WhatsAppError, attempt: number): number {
        let baseDelay = this.config.baseDelay;

        // Adjust base delay based on error type
        switch (error.code) {
            case WhatsAppErrorCode.RATE_LIMIT_EXCEEDED:
                baseDelay = 5000; // Start with 5 seconds for rate limits
                break;
            case WhatsAppErrorCode.CONNECTION_FAILED:
                baseDelay = 2000; // Start with 2 seconds for connection issues
                break;
            case WhatsAppErrorCode.MESSAGE_SEND_FAILED:
                baseDelay = 1000; // Start with 1 second for message failures
                break;
        }

        // Apply exponential backoff
        const exponentialDelay = baseDelay * Math.pow(this.config.backoffMultiplier, attempt);

        // Add jitter (±25% randomization)
        const jitter = exponentialDelay * 0.25 * (Math.random() - 0.5);
        const delayWithJitter = exponentialDelay + jitter;

        // Cap at maximum delay
        return Math.min(delayWithJitter, this.config.maxDelay);
    }

    /**
     * Circuit breaker implementation
     * Requirements: 8.5, 8.7
     */
    private isCircuitOpen(operationId: string): boolean {
        const state = this.circuitBreaker.get(operationId);
        if (!state) return false;

        const now = Date.now();

        switch (state.state) {
            case 'OPEN':
                if (now >= state.nextAttemptTime) {
                    // Transition to half-open
                    state.state = 'HALF_OPEN';
                    return false;
                }
                return true;

            case 'HALF_OPEN':
                return false;

            case 'CLOSED':
                return false;

            default:
                return false;
        }
    }

    private recordSuccess(operationId: string): void {
        const state = this.circuitBreaker.get(operationId);
        if (state) {
            // Reset to closed state
            state.state = 'CLOSED';
            state.failures = 0;
            state.lastFailureTime = 0;
            state.nextAttemptTime = 0;
        }
    }

    private recordFailure(operationId: string): void {
        const now = Date.now();
        let state = this.circuitBreaker.get(operationId);

        if (!state) {
            state = {
                state: 'CLOSED',
                failures: 0,
                lastFailureTime: 0,
                nextAttemptTime: 0
            };
            this.circuitBreaker.set(operationId, state);
        }

        state.failures++;
        state.lastFailureTime = now;

        // Check if we should open the circuit
        if (state.failures >= this.circuitBreakerConfig.failureThreshold) {
            state.state = 'OPEN';
            state.nextAttemptTime = now + this.circuitBreakerConfig.resetTimeout;
            console.warn(`Circuit breaker opened for WhatsApp operation: ${operationId}`);
        }
    }

    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Get circuit breaker status for monitoring
     * Requirements: 8.7
     */
    getCircuitBreakerStatus(operationId: string): CircuitBreakerState | null {
        return this.circuitBreaker.get(operationId) || null;
    }

    /**
     * Reset circuit breaker manually
     * Requirements: 8.5
     */
    resetCircuitBreaker(operationId: string): void {
        this.circuitBreaker.delete(operationId);
        console.info(`Circuit breaker reset for WhatsApp operation: ${operationId}`);
    }

    /**
     * Get retry statistics for monitoring
     * Requirements: 8.7
     */
    getRetryStats(): {
        activeCircuitBreakers: number;
        openCircuits: string[];
        config: RetryConfig;
    } {
        const openCircuits: string[] = [];

        for (const [operationId, state] of this.circuitBreaker.entries()) {
            if (state.state === 'OPEN') {
                openCircuits.push(operationId);
            }
        }

        return {
            activeCircuitBreakers: this.circuitBreaker.size,
            openCircuits,
            config: this.config
        };
    }
}

// ============================================================================
// Graceful Degradation Utilities
// ============================================================================

/**
 * Graceful degradation strategies for WhatsApp operations
 * Requirements: 8.5, 8.7
 */
export class WhatsAppGracefulDegradation {
    /**
     * Execute operation with fallback strategies
     * Requirements: 8.5
     */
    static async executeWithFallback<T>(
        primaryOperation: () => Promise<T>,
        fallbackStrategies: Array<{
            name: string;
            operation: () => Promise<T>;
            condition?: (error: WhatsAppError) => boolean;
        }>,
        context?: Record<string, any>
    ): Promise<{
        success: boolean;
        result?: T;
        strategy: string;
        error?: WhatsAppError;
    }> {
        // Try primary operation first
        try {
            const result = await primaryOperation();
            return {
                success: true,
                result,
                strategy: 'primary'
            };
        } catch (error) {
            const whatsappError = WhatsAppErrorHandler.handleApiError(error);

            console.warn('Primary WhatsApp operation failed, trying fallback strategies:', whatsappError.message);

            // Try fallback strategies
            for (const fallback of fallbackStrategies) {
                // Check if fallback condition is met
                if (fallback.condition && !fallback.condition(whatsappError)) {
                    continue;
                }

                try {
                    const result = await fallback.operation();
                    console.info(`WhatsApp fallback strategy '${fallback.name}' succeeded`);

                    return {
                        success: true,
                        result,
                        strategy: fallback.name
                    };
                } catch (fallbackError) {
                    const fallbackWhatsappError = WhatsAppErrorHandler.handleApiError(fallbackError);
                    console.warn(`WhatsApp fallback strategy '${fallback.name}' failed:`, fallbackWhatsappError.message);
                }
            }

            // All strategies failed
            WhatsAppErrorHandler.logError(whatsappError, {
                ...context,
                fallbackStrategies: fallbackStrategies.map(f => f.name),
                allStrategiesFailed: true
            });

            return {
                success: false,
                strategy: 'none',
                error: whatsappError
            };
        }
    }

    /**
     * Create a timeout wrapper for operations
     * Requirements: 8.5
     */
    static withTimeout<T>(
        operation: () => Promise<T>,
        timeoutMs: number,
        timeoutMessage: string = 'Operation timed out'
    ): () => Promise<T> {
        return async () => {
            const timeoutPromise = new Promise<never>((_, reject) => {
                setTimeout(() => {
                    reject(new WhatsAppError(timeoutMessage, WhatsAppErrorCode.CONNECTION_FAILED));
                }, timeoutMs);
            });

            return Promise.race([operation(), timeoutPromise]);
        };
    }

    /**
     * Create a cached operation wrapper
     * Requirements: 8.5
     */
    static withCache<T>(
        operation: () => Promise<T>,
        cacheKey: string,
        cacheTtlMs: number = 60000
    ): () => Promise<T> {
        const cache = new Map<string, { value: T; expiry: number }>();

        return async () => {
            const now = Date.now();
            const cached = cache.get(cacheKey);

            if (cached && now < cached.expiry) {
                console.debug(`Using cached result for WhatsApp operation: ${cacheKey}`);
                return cached.value;
            }

            try {
                const result = await operation();
                cache.set(cacheKey, { value: result, expiry: now + cacheTtlMs });
                return result;
            } catch (error) {
                // If we have stale cached data, use it as fallback
                if (cached) {
                    console.warn(`WhatsApp operation failed, using stale cached data: ${cacheKey}`);
                    return cached.value;
                }
                throw error;
            }
        };
    }
}

// ============================================================================
// Singleton Instance
// ============================================================================

// Global retry manager instance
export const whatsappRetryManager = new WhatsAppRetryManager();

// ============================================================================
// Convenience Functions
// ============================================================================

/**
 * Execute WhatsApp operation with retry logic
 * Requirements: 8.4, 8.5
 */
export async function executeWhatsAppWithRetry<T>(
    operation: () => Promise<T>,
    operationId: string,
    config?: Partial<RetryConfig>,
    context?: Record<string, any>
): Promise<RetryResult<T>> {
    const retryManager = config
        ? new WhatsAppRetryManager(config)
        : whatsappRetryManager;

    return retryManager.executeWithRetry(operation, operationId, context);
}

/**
 * Execute WhatsApp operation with timeout and fallback
 * Requirements: 8.5
 */
export async function executeWhatsAppWithFallback<T>(
    operation: () => Promise<T>,
    timeoutMs: number = 30000,
    fallbackValue?: T
): Promise<T> {
    const timeoutOperation = WhatsAppGracefulDegradation.withTimeout(
        operation,
        timeoutMs,
        `WhatsApp operation timed out after ${timeoutMs}ms`
    );

    if (fallbackValue !== undefined) {
        const result = await WhatsAppGracefulDegradation.executeWithFallback(
            timeoutOperation,
            [{
                name: 'fallback-value',
                operation: async () => fallbackValue
            }]
        );

        if (result.success && result.result !== undefined) {
            return result.result;
        }
    }

    return timeoutOperation();
}