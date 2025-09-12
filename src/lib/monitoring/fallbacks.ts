/**
 * Fallback implementations for monitoring functions when the main monitoring system fails
 * These no-op functions ensure the application continues to work even if monitoring is unavailable
 */

export interface MonitoringFallbacks {
    trackUserAction: (action: string, metadata?: Record<string, any>) => void;
    trackPageLoad: (pageName: string, loadTime: number) => void;
    trackUserInteraction: (interaction: string, duration?: number) => void;
    trackExerciseInteraction: (exerciseId: string, exerciseName: string, action: string) => void;
    trackFilter: (filterType: string, filterValue: string, resultCount?: number) => void;
    trackSearch: (query: string, resultCount: number, duration?: number) => void;
}

/**
 * No-op fallback functions that do nothing but prevent errors
 */
export const createNoOpFallbacks = (): MonitoringFallbacks => ({
    trackUserAction: () => {
        // No-op: silently ignore tracking calls
    },

    trackPageLoad: () => {
        // No-op: silently ignore page load tracking
    },

    trackUserInteraction: () => {
        // No-op: silently ignore user interaction tracking
    },

    trackExerciseInteraction: () => {
        // No-op: silently ignore exercise interaction tracking
    },

    trackFilter: () => {
        // No-op: silently ignore filter tracking
    },

    trackSearch: () => {
        // No-op: silently ignore search tracking
    },
});

/**
 * Console-based fallback functions for development debugging
 */
export const createConsoleFallbacks = (): MonitoringFallbacks => ({
    trackUserAction: (action: string, metadata?: Record<string, any>) => {
        if (process.env.NODE_ENV === 'development') {
            console.debug('[Monitoring Fallback] User Action:', { action, metadata });
        }
    },

    trackPageLoad: (pageName: string, loadTime: number) => {
        if (process.env.NODE_ENV === 'development') {
            console.debug('[Monitoring Fallback] Page Load:', { pageName, loadTime });
        }
    },

    trackUserInteraction: (interaction: string, duration?: number) => {
        if (process.env.NODE_ENV === 'development') {
            console.debug('[Monitoring Fallback] User Interaction:', { interaction, duration });
        }
    },

    trackExerciseInteraction: (exerciseId: string, exerciseName: string, action: string) => {
        if (process.env.NODE_ENV === 'development') {
            console.debug('[Monitoring Fallback] Exercise Interaction:', { exerciseId, exerciseName, action });
        }
    },

    trackFilter: (filterType: string, filterValue: string, resultCount?: number) => {
        if (process.env.NODE_ENV === 'development') {
            console.debug('[Monitoring Fallback] Filter:', { filterType, filterValue, resultCount });
        }
    },

    trackSearch: (query: string, resultCount: number, duration?: number) => {
        if (process.env.NODE_ENV === 'development') {
            console.debug('[Monitoring Fallback] Search:', { query, resultCount, duration });
        }
    },
});

/**
 * Safe wrapper that catches errors and falls back to no-op functions
 */
export function createSafeMonitoringWrapper<T extends MonitoringFallbacks>(
    monitoringFunctions: T,
    fallbackFunctions: MonitoringFallbacks = createNoOpFallbacks()
): T {
    const safeWrapper = {} as T;

    for (const [key, fn] of Object.entries(monitoringFunctions)) {
        if (typeof fn === 'function') {
            safeWrapper[key as keyof T] = ((...args: any[]) => {
                try {
                    return fn(...args);
                } catch (error) {
                    // Log the error in development but don't throw
                    if (process.env.NODE_ENV === 'development') {
                        console.warn(`[Monitoring] Failed to execute ${key}:`, error);
                    }

                    // Fall back to the safe fallback function
                    const fallbackFn = fallbackFunctions[key as keyof MonitoringFallbacks];
                    if (fallbackFn && typeof fallbackFn === 'function') {
                        try {
                            return (fallbackFn as any)(...args);
                        } catch (fallbackError) {
                            // Even fallback failed, just ignore silently
                            if (process.env.NODE_ENV === 'development') {
                                console.warn(`[Monitoring] Fallback also failed for ${key}:`, fallbackError);
                            }
                        }
                    }
                }
            }) as T[keyof T];
        }
    }

    return safeWrapper;
}

/**
 * Initialize monitoring with graceful degradation
 * Returns either the full monitoring system or fallback functions
 */
export async function initializeMonitoringWithFallback<T>(
    initializerFn: () => Promise<T> | T,
    fallbackValue: T,
    componentName?: string
): Promise<T> {
    try {
        const result = await Promise.resolve(initializerFn());

        // Validate that the result has the expected structure
        if (result && typeof result === 'object') {
            return result;
        } else {
            throw new Error('Monitoring initialization returned invalid result');
        }
    } catch (error) {
        // Log initialization failure but don't throw
        if (process.env.NODE_ENV === 'development') {
            console.warn(
                `[Monitoring] Failed to initialize monitoring${componentName ? ` for ${componentName}` : ''}:`,
                error
            );
            console.info('[Monitoring] Falling back to safe no-op functions');
        }

        return fallbackValue;
    }
}

/**
 * Check if monitoring dependencies are available
 */
export function checkMonitoringDependencies(): {
    available: boolean;
    missing: string[];
    warnings: string[];
} {
    const missing: string[] = [];
    const warnings: string[] = [];

    // Check for performance API
    if (typeof performance === 'undefined' || !performance.now) {
        missing.push('Performance API');
    }

    // Check for console (should always be available but let's be safe)
    if (typeof console === 'undefined') {
        missing.push('Console API');
    }

    // Check for basic browser APIs in browser environment
    if (typeof window !== 'undefined') {
        if (!window.localStorage) {
            warnings.push('localStorage not available - some features may be limited');
        }

        if (!window.sessionStorage) {
            warnings.push('sessionStorage not available - some features may be limited');
        }
    }

    return {
        available: missing.length === 0,
        missing,
        warnings,
    };
}

/**
 * Monitoring health check that can be called periodically
 */
export function performMonitoringHealthCheck(): {
    healthy: boolean;
    issues: string[];
    timestamp: number;
} {
    const issues: string[] = [];
    const timestamp = Date.now();

    try {
        // Test basic functionality
        const testStart = performance.now();
        const testDuration = performance.now() - testStart;

        if (testDuration < 0 || testDuration > 100) {
            issues.push('Performance timing appears unreliable');
        }

        // Test console availability
        if (typeof console.log !== 'function') {
            issues.push('Console logging not available');
        }

        // Test JSON serialization (needed for logging)
        try {
            JSON.stringify({ test: 'value', timestamp });
        } catch {
            issues.push('JSON serialization not working');
        }

    } catch (error) {
        issues.push(`Health check failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return {
        healthy: issues.length === 0,
        issues,
        timestamp,
    };
}