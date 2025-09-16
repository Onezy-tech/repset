/**
 * Utility functions for handling timeout errors in tRPC operations
 */

export interface TimeoutErrorContext {
    operation: string;
    timeout: number;
    duration: number;
    attemptNumber: number;
}

/**
 * Generate user-friendly timeout error message
 */
export function generateTimeoutErrorMessage(context: TimeoutErrorContext): string {
    const { operation, timeout, duration, attemptNumber } = context;

    const timeoutSeconds = Math.round(timeout / 1000);
    const durationSeconds = Math.round(duration / 1000);

    if (attemptNumber > 1) {
        return `Operation "${operation}" timed out after ${durationSeconds}s (attempt ${attemptNumber}). We're still trying to complete your request.`;
    }

    // Provide operation-specific messages
    if (operation.includes('gym.search') || operation.includes('exercise.search')) {
        return `Search is taking longer than expected (${timeoutSeconds}s). This might be due to a large number of results. Please try refining your search or check your connection.`;
    }

    if (operation.includes('analytics')) {
        return `Analytics data is taking longer to load (${timeoutSeconds}s). Large datasets can take more time to process. Please wait or try again later.`;
    }

    if (operation.includes('gym.')) {
        return `Gym data is taking longer to load (${timeoutSeconds}s). This might be due to external gym API delays. Please check your connection and try again.`;
    }

    return `Operation timed out after ${timeoutSeconds} seconds. Please check your connection and try again.`;
}

/**
 * Check if an error is a timeout error
 */
export function isTimeoutError(error: any): boolean {
    return error?.name === 'TimeoutError' ||
        error?.message?.includes('timeout') ||
        error?.message?.includes('AbortError');
}

/**
 * Extract timeout context from error
 */
export function extractTimeoutContext(error: any): TimeoutErrorContext | null {
    if (!isTimeoutError(error)) {
        return null;
    }

    return {
        operation: error.operation || 'unknown',
        timeout: error.timeout || 0,
        duration: error.duration || 0,
        attemptNumber: error.attemptNumber || 1,
    };
}

/**
 * Calculate next retry delay with exponential backoff
 */
export function calculateRetryDelay(attemptNumber: number, baseDelay: number = 1000, maxDelay: number = 30000): number {
    const delay = baseDelay * Math.pow(2, attemptNumber - 1);
    return Math.min(delay, maxDelay);
}