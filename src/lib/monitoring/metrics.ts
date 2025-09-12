// Use browser performance API or Node.js perf_hooks depending on environment
const perf = typeof window !== 'undefined'
    ? window.performance
    : typeof process !== 'undefined'
        ? require('perf_hooks').performance
        : { now: () => Date.now() };

export interface WorkoutMetrics {
    // Performance metrics
    apiResponseTime: number;
    cacheHitRate: number;
    externalApiLatency: number;

    // Usage metrics
    searchQueries: number;
    filterUsage: Record<string, number>;
    popularExercises: string[];

    // Error metrics
    errorRate: number;
    errorTypes: Record<string, number>;
}

export interface PerformanceMetric {
    operation: string;
    duration: number;
    timestamp: number;
    success: boolean;
    cacheHit?: boolean;
    userId?: string;
    metadata?: Record<string, any>;
}

class MetricsCollector {
    private metrics: PerformanceMetric[] = [];
    private readonly maxMetrics = 10000; // Keep last 10k metrics in memory

    // Track API response times
    recordApiCall(operation: string, duration: number, success: boolean, userId?: string, metadata?: Record<string, any>) {
        this.addMetric({
            operation,
            duration,
            timestamp: Date.now(),
            success,
            userId,
            metadata,
        });
    }

    // Track cache performance
    recordCacheOperation(operation: string, hit: boolean, duration: number, userId?: string) {
        this.addMetric({
            operation: `cache_${operation}`,
            duration,
            timestamp: Date.now(),
            success: true,
            cacheHit: hit,
            userId,
        });
    }

    // Track user activity
    recordUserActivity(activity: string, userId: string, metadata?: Record<string, any>) {
        this.addMetric({
            operation: `user_${activity}`,
            duration: 0,
            timestamp: Date.now(),
            success: true,
            userId,
            metadata,
        });
    }

    private addMetric(metric: PerformanceMetric) {
        this.metrics.push(metric);

        // Keep only the most recent metrics
        if (this.metrics.length > this.maxMetrics) {
            this.metrics = this.metrics.slice(-this.maxMetrics);
        }
    }

    // Get aggregated metrics for the last period
    getAggregatedMetrics(periodMs: number = 60000): WorkoutMetrics {
        const cutoff = Date.now() - periodMs;
        const recentMetrics = this.metrics.filter(m => m.timestamp > cutoff);

        const apiMetrics = recentMetrics.filter(m => !m.operation.startsWith('cache_') && !m.operation.startsWith('user_'));
        const cacheMetrics = recentMetrics.filter(m => m.operation.startsWith('cache_'));
        const userMetrics = recentMetrics.filter(m => m.operation.startsWith('user_'));

        // Calculate API response time
        const avgApiResponseTime = apiMetrics.length > 0
            ? apiMetrics.reduce((sum, m) => sum + m.duration, 0) / apiMetrics.length
            : 0;

        // Calculate cache hit rate
        const cacheHits = cacheMetrics.filter(m => m.cacheHit).length;
        const cacheHitRate = cacheMetrics.length > 0 ? cacheHits / cacheMetrics.length : 0;

        // Calculate external API latency (operations that likely hit external APIs)
        const externalApiMetrics = apiMetrics.filter(m =>
            m.operation.includes('external') || m.operation.includes('fetch')
        );
        const avgExternalApiLatency = externalApiMetrics.length > 0
            ? externalApiMetrics.reduce((sum, m) => sum + m.duration, 0) / externalApiMetrics.length
            : 0;

        // Count search queries
        const searchQueries = userMetrics.filter(m => m.operation === 'user_search').length;

        // Track filter usage
        const filterUsage: Record<string, number> = {};
        userMetrics
            .filter(m => m.operation === 'user_filter_applied')
            .forEach(m => {
                const filterType = m.metadata?.filterType as string;
                if (filterType) {
                    filterUsage[filterType] = (filterUsage[filterType] || 0) + 1;
                }
            });

        // Track popular exercises
        const exerciseViews: Record<string, number> = {};
        userMetrics
            .filter(m => m.operation === 'user_exercise_viewed')
            .forEach(m => {
                const exerciseId = m.metadata?.exerciseId as string;
                if (exerciseId) {
                    exerciseViews[exerciseId] = (exerciseViews[exerciseId] || 0) + 1;
                }
            });

        const popularExercises = Object.entries(exerciseViews)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 10)
            .map(([id]) => id);

        // Calculate error rate
        const totalOperations = apiMetrics.length;
        const failedOperations = apiMetrics.filter(m => !m.success).length;
        const errorRate = totalOperations > 0 ? failedOperations / totalOperations : 0;

        // Count error types
        const errorTypes: Record<string, number> = {};
        apiMetrics
            .filter(m => !m.success)
            .forEach(m => {
                const errorType = m.metadata?.errorType as string || 'unknown';
                errorTypes[errorType] = (errorTypes[errorType] || 0) + 1;
            });

        return {
            apiResponseTime: avgApiResponseTime,
            cacheHitRate,
            externalApiLatency: avgExternalApiLatency,
            searchQueries,
            filterUsage,
            popularExercises,
            errorRate,
            errorTypes,
        };
    }

    // Get slow queries (above threshold)
    getSlowQueries(thresholdMs: number = 1000, periodMs: number = 300000): PerformanceMetric[] {
        const cutoff = Date.now() - periodMs;
        return this.metrics
            .filter(m => m.timestamp > cutoff && m.duration > thresholdMs)
            .sort((a, b) => b.duration - a.duration);
    }

    // Clear old metrics
    cleanup(maxAgeMs: number = 3600000) { // 1 hour default
        const cutoff = Date.now() - maxAgeMs;
        this.metrics = this.metrics.filter(m => m.timestamp > cutoff);
    }
}

// Singleton instance
export const metricsCollector = new MetricsCollector();

// Performance measurement decorator
export function measurePerformance<T extends any[], R>(
    operation: string,
    fn: (...args: T) => Promise<R>
) {
    return async (...args: T): Promise<R> => {
        const start = perf.now();
        let success = true;
        let error: any;

        try {
            const result = await fn(...args);
            return result;
        } catch (err) {
            success = false;
            error = err;
            throw err;
        } finally {
            const duration = perf.now() - start;
            metricsCollector.recordApiCall(
                operation,
                duration,
                success,
                undefined,
                error ? { errorType: error.constructor.name, errorMessage: error.message } : undefined
            );
        }
    };
}

// Performance measurement hook for React components
export function usePerformanceTracking(componentName: string) {
    const trackUserAction = (action: string, metadata?: Record<string, any>) => {
        try {
            // Check if metricsCollector is available and functional
            if (!metricsCollector || typeof metricsCollector.recordUserActivity !== 'function') {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`[Monitoring] MetricsCollector not available for ${componentName}`);
                }
                return;
            }

            metricsCollector.recordUserActivity(action, 'current_user', {
                component: componentName,
                ...metadata,
            });
        } catch (error) {
            // Silently handle errors to prevent breaking the application
            if (process.env.NODE_ENV === 'development') {
                console.warn(`[Monitoring] Failed to track user action in ${componentName}:`, error);
            }
        }
    };

    return { trackUserAction };
}