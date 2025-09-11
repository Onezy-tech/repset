/**
 * Timeout handling utilities for better user experience
 */

export interface TimeoutConfig {
    timeout: number;
    retries: number;
    retryDelay: number;
}

export const DEFAULT_TIMEOUT_CONFIG: TimeoutConfig = {
    timeout: 10000, // 10 seconds
    retries: 2,
    retryDelay: 1000, // 1 second
};

/**
 * Wraps a promise with timeout and retry logic
 */
export async function withTimeout<T>(
    promiseFactory: () => Promise<T>,
    config: Partial<TimeoutConfig> = {}
): Promise<T> {
    const { timeout, retries, retryDelay } = { ...DEFAULT_TIMEOUT_CONFIG, ...config };

    let lastError: Error = new Error('Unknown error');

    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const timeoutPromise = new Promise<never>((_, reject) => {
                setTimeout(() => reject(new Error('Request timed out')), timeout);
            });

            const result = await Promise.race([
                promiseFactory(),
                timeoutPromise
            ]);

            return result;
        } catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));

            // Don't retry on the last attempt
            if (attempt === retries) {
                break;
            }

            // Don't retry on non-timeout errors
            if (!lastError.message.includes('timeout') && !lastError.message.includes('timed out')) {
                break;
            }

            // Wait before retrying
            if (retryDelay > 0) {
                await new Promise(resolve => setTimeout(resolve, retryDelay * (attempt + 1)));
            }
        }
    }

    throw lastError;
}

/**
 * Creates a user-friendly error message for timeout errors
 */
export function formatTimeoutError(error: Error): string {
    if (error.message.includes('timeout') || error.message.includes('timed out')) {
        return 'Request timed out. Please check your connection and try again.';
    }

    return error.message || 'An unexpected error occurred.';
}

/**
 * Checks if an error is a timeout error
 */
export function isTimeoutError(error: Error | unknown): boolean {
    if (!(error instanceof Error)) return false;

    return error.message.includes('timeout') ||
        error.message.includes('timed out') ||
        error.name === 'TimeoutError';
}

/**
 * Creates a timeout recovery action
 */
export function createTimeoutRecovery(
    retryFn: () => Promise<void> | void,
    refreshFn?: () => void
) {
    return {
        retry: retryFn,
        refresh: refreshFn || (() => {
            if (typeof window !== 'undefined') {
                window.location.reload();
            }
        }),
    };
}