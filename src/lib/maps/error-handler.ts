/**
 * Maps API Error Handler
 * 
 * Provides centralized error handling and fallback behavior for Google Maps API failures.
 * Handles CSP violations, network errors, API quota issues, and provides graceful degradation.
 */

export interface MapsError {
    type: 'csp_violation' | 'network_error' | 'api_error' | 'quota_exceeded' | 'unknown';
    message: string;
    originalError?: Error;
    endpoint?: string;
    timestamp: Date;
}

export interface MapsErrorContext {
    operation: string;
    component?: string;
    userAgent?: string;
    url?: string;
}

export interface FallbackOptions {
    showFallbackUI?: boolean;
    retryable?: boolean;
    userMessage?: string;
}

class MapsErrorHandler {
    private errorLog: MapsError[] = [];
    private readonly maxLogSize = 100;

    /**
     * Categorizes and handles Maps API errors
     */
    handleError(error: Error | string, context: MapsErrorContext): MapsError {
        const mapsError = this.categorizeError(error, context);
        this.logError(mapsError, context);

        return mapsError;
    }

    /**
     * Categorizes errors based on error message and context
     */
    private categorizeError(error: Error | string, context: MapsErrorContext): MapsError {
        const errorMessage = typeof error === 'string' ? error : error.message;
        const timestamp = new Date();

        // CSP Violation Detection
        if (this.isCSPViolation(errorMessage)) {
            return {
                type: 'csp_violation',
                message: 'Maps API blocked by Content Security Policy',
                originalError: typeof error === 'object' ? error : undefined,
                endpoint: context.url,
                timestamp
            };
        }

        // Network Error Detection
        if (this.isNetworkError(errorMessage)) {
            return {
                type: 'network_error',
                message: 'Network error accessing Maps API',
                originalError: typeof error === 'object' ? error : undefined,
                endpoint: context.url,
                timestamp
            };
        }

        // API Quota/Rate Limit Detection
        if (this.isQuotaError(errorMessage)) {
            return {
                type: 'quota_exceeded',
                message: 'Maps API quota or rate limit exceeded',
                originalError: typeof error === 'object' ? error : undefined,
                endpoint: context.url,
                timestamp
            };
        }

        // API-specific errors
        if (this.isAPIError(errorMessage)) {
            return {
                type: 'api_error',
                message: 'Maps API returned an error',
                originalError: typeof error === 'object' ? error : undefined,
                endpoint: context.url,
                timestamp
            };
        }

        // Unknown error
        return {
            type: 'unknown',
            message: errorMessage || 'Unknown Maps API error',
            originalError: typeof error === 'object' ? error : undefined,
            endpoint: context.url,
            timestamp
        };
    }

    /**
     * Determines fallback options based on error type
     */
    getFallbackOptions(mapsError: MapsError): FallbackOptions {
        switch (mapsError.type) {
            case 'csp_violation':
                return {
                    showFallbackUI: true,
                    retryable: false,
                    userMessage: 'Map loading is restricted. Please enter your address manually.'
                };

            case 'network_error':
                return {
                    showFallbackUI: true,
                    retryable: true,
                    userMessage: 'Unable to load map. Please check your connection and try again.'
                };

            case 'quota_exceeded':
                return {
                    showFallbackUI: true,
                    retryable: false,
                    userMessage: 'Map service temporarily unavailable. Please enter your address manually.'
                };

            case 'api_error':
                return {
                    showFallbackUI: true,
                    retryable: true,
                    userMessage: 'Map service error. Please try again or enter your address manually.'
                };

            default:
                return {
                    showFallbackUI: true,
                    retryable: true,
                    userMessage: 'Unable to load map. Please enter your address manually.'
                };
        }
    }

    /**
     * Logs error with context for debugging and monitoring
     */
    private logError(mapsError: MapsError, context: MapsErrorContext): void {
        // Add to internal log
        this.errorLog.push(mapsError);

        // Maintain log size
        if (this.errorLog.length > this.maxLogSize) {
            this.errorLog.shift();
        }

        // Console logging with context
        const logData = {
            error: mapsError,
            context,
            userAgent: navigator?.userAgent,
            timestamp: mapsError.timestamp.toISOString()
        };

        if (process.env.NODE_ENV === 'development') {
            console.group(`🗺️ Maps API Error - ${mapsError.type}`);
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error Details:', mapsError);
            console.groupEnd();
        } else {
            // In production, log structured data for monitoring
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Maps API Error:', JSON.stringify(logData));
        }
    }

    /**
     * Error detection helpers
     */
    private isCSPViolation(message: string): boolean {
        return /blocked.*client|csp|content.security.policy/i.test(message) ||
            message.includes('ERR_BLOCKED_BY_CLIENT');
    }

    private isNetworkError(message: string): boolean {
        return /network|fetch|connection|timeout|offline/i.test(message) ||
            message.includes('ERR_NETWORK') ||
            message.includes('ERR_INTERNET_DISCONNECTED');
    }

    private isQuotaError(message: string): boolean {
        return /quota|rate.limit|over.query.limit|request.denied/i.test(message) ||
            message.includes('OVER_QUERY_LIMIT') ||
            message.includes('REQUEST_DENIED');
    }

    private isAPIError(message: string): boolean {
        return /invalid.request|zero.results|not.found|invalid.key/i.test(message) ||
            message.includes('INVALID_REQUEST') ||
            message.includes('ZERO_RESULTS') ||
            message.includes('NOT_FOUND');
    }

    /**
     * Get recent error statistics for monitoring
     */
    getErrorStats(): { total: number; byType: Record<string, number>; recent: MapsError[] } {
        const byType = this.errorLog.reduce((acc, error) => {
            acc[error.type] = (acc[error.type] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        return {
            total: this.errorLog.length,
            byType,
            recent: this.errorLog.slice(-10) // Last 10 errors
        };
    }

    /**
     * Clear error log (useful for testing)
     */
    clearErrorLog(): void {
        this.errorLog = [];
    }
}

// Singleton instance
export const mapsErrorHandler = new MapsErrorHandler();

/**
 * Utility function for handling Maps API errors with automatic fallback determination
 */
export function handleMapsError(
    error: Error | string,
    context: MapsErrorContext
): { error: MapsError; fallback: FallbackOptions } {
    const mapsError = mapsErrorHandler.handleError(error, context);
    const fallback = mapsErrorHandler.getFallbackOptions(mapsError);

    return { error: mapsError, fallback };
}

/**
 * Utility function for wrapping Maps API calls with error handling
 */
export async function withMapsErrorHandling<T>(
    operation: () => Promise<T>,
    context: MapsErrorContext
): Promise<{ data?: T; error?: MapsError; fallback?: FallbackOptions }> {
    try {
        const data = await operation();
        return { data };
    } catch (error) {
        const { error: mapsError, fallback } = handleMapsError(
            error instanceof Error ? error : String(error),
            context
        );
        return { error: mapsError, fallback };
    }
}