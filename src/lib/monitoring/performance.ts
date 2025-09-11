// Use browser performance API or Node.js perf_hooks depending on environment
const perf = typeof window !== 'undefined'
    ? window.performance
    : typeof process !== 'undefined'
        ? require('perf_hooks').performance
        : { now: () => Date.now() };
import { logger } from './logger';
import { metricsCollector } from './metrics';

export interface SlowQueryAlert {
    operation: string;
    duration: number;
    threshold: number;
    timestamp: number;
    context?: Record<string, any>;
}

export interface PerformanceThresholds {
    // API operation thresholds (ms)
    apiCall: number;
    databaseQuery: number;
    externalApiCall: number;
    cacheOperation: number;

    // User experience thresholds (ms)
    pageLoad: number;
    searchQuery: number;
    filterApplication: number;
}

export const DEFAULT_THRESHOLDS: PerformanceThresholds = {
    apiCall: 1000,           // 1 second
    databaseQuery: 500,      // 500ms
    externalApiCall: 2000,   // 2 seconds
    cacheOperation: 50,      // 50ms
    pageLoad: 3000,          // 3 seconds
    searchQuery: 800,        // 800ms
    filterApplication: 300,  // 300ms
};

class PerformanceMonitor {
    private thresholds: PerformanceThresholds;
    private slowQueries: SlowQueryAlert[] = [];
    private readonly maxSlowQueries = 1000;

    constructor(thresholds: PerformanceThresholds = DEFAULT_THRESHOLDS) {
        this.thresholds = thresholds;
    }

    // Monitor a function's performance
    async monitor<T>(
        operation: string,
        fn: () => Promise<T>,
        threshold?: number,
        context?: Record<string, any>
    ): Promise<T> {
        const start = perf.now();
        const operationType = this.getOperationType(operation);
        const effectiveThreshold = threshold || this.thresholds[operationType] || this.thresholds.apiCall;

        try {
            const result = await fn();
            const duration = perf.now() - start;

            // Record metrics
            metricsCollector.recordApiCall(operation, duration, true, context?.userId, context);

            // Check if it's a slow query
            if (duration > effectiveThreshold) {
                this.recordSlowQuery(operation, duration, effectiveThreshold, context);
            }

            // Log performance
            logger.logPerformance(operation, duration, context);

            return result;
        } catch (error) {
            const duration = perf.now() - start;

            // Record failed operation
            metricsCollector.recordApiCall(operation, duration, false, context?.userId, {
                ...context,
                errorType: (error as Error).constructor.name,
                errorMessage: (error as Error).message,
            });

            logger.error(`Operation failed: ${operation}`, {
                ...context,
                operation,
                duration,
            }, error as Error);

            throw error;
        }
    }

    // Monitor cache operations
    async monitorCache<T>(
        operation: string,
        fn: () => Promise<T>,
        hit: boolean,
        context?: Record<string, any>
    ): Promise<T> {
        const start = perf.now();

        try {
            const result = await fn();
            const duration = perf.now() - start;

            // Record cache metrics
            metricsCollector.recordCacheOperation(operation, hit, duration, context?.userId);

            // Check if cache operation is slow
            if (duration > this.thresholds.cacheOperation) {
                logger.warn(`Slow cache operation: ${operation}`, {
                    ...context,
                    duration,
                    cacheHit: hit,
                });
            }

            logger.logCacheOperation(hit ? 'hit' : 'miss', operation, context);

            return result;
        } catch (error) {
            const duration = perf.now() - start;

            logger.error(`Cache operation failed: ${operation}`, {
                ...context,
                operation,
                duration,
                cacheHit: hit,
            }, error as Error);

            throw error;
        }
    }

    // Monitor external API calls
    async monitorExternalApi<T>(
        service: string,
        endpoint: string,
        fn: () => Promise<T>,
        context?: Record<string, any>
    ): Promise<T> {
        const start = perf.now();
        const operation = `external_${service}_${endpoint}`;

        try {
            const result = await fn();
            const duration = perf.now() - start;

            // Record metrics
            metricsCollector.recordApiCall(operation, duration, true, context?.userId, {
                ...context,
                service,
                endpoint,
            });

            // Check if external API is slow
            if (duration > this.thresholds.externalApiCall) {
                this.recordSlowQuery(operation, duration, this.thresholds.externalApiCall, {
                    ...context,
                    service,
                    endpoint,
                });
            }

            logger.logExternalApiCall(service, endpoint, true, duration, context);

            return result;
        } catch (error) {
            const duration = perf.now() - start;

            metricsCollector.recordApiCall(operation, duration, false, context?.userId, {
                ...context,
                service,
                endpoint,
                errorType: (error as Error).constructor.name,
                errorMessage: (error as Error).message,
            });

            logger.logExternalApiCall(service, endpoint, false, duration, context, error as Error);

            throw error;
        }
    }

    private recordSlowQuery(
        operation: string,
        duration: number,
        threshold: number,
        context?: Record<string, any>
    ) {
        const alert: SlowQueryAlert = {
            operation,
            duration,
            threshold,
            timestamp: Date.now(),
            context,
        };

        this.slowQueries.push(alert);

        // Keep only recent slow queries
        if (this.slowQueries.length > this.maxSlowQueries) {
            this.slowQueries = this.slowQueries.slice(-this.maxSlowQueries);
        }

        // Log slow query warning
        logger.warn(`Slow query detected: ${operation}`, {
            ...context,
            duration,
            threshold,
            slowQueryAlert: true,
        });
    }

    private getOperationType(operation: string): keyof PerformanceThresholds {
        if (operation.includes('database') || operation.includes('db')) {
            return 'databaseQuery';
        }
        if (operation.includes('external') || operation.includes('api')) {
            return 'externalApiCall';
        }
        if (operation.includes('cache')) {
            return 'cacheOperation';
        }
        if (operation.includes('search')) {
            return 'searchQuery';
        }
        if (operation.includes('filter')) {
            return 'filterApplication';
        }
        if (operation.includes('page') || operation.includes('load')) {
            return 'pageLoad';
        }

        return 'apiCall';
    }

    // Get recent slow queries
    getSlowQueries(periodMs: number = 300000): SlowQueryAlert[] {
        const cutoff = Date.now() - periodMs;
        return this.slowQueries
            .filter(q => q.timestamp > cutoff)
            .sort((a, b) => b.duration - a.duration);
    }

    // Update performance thresholds
    updateThresholds(newThresholds: Partial<PerformanceThresholds>) {
        this.thresholds = { ...this.thresholds, ...newThresholds };
    }

    // Get performance summary
    getPerformanceSummary(periodMs: number = 300000) {
        const slowQueries = this.getSlowQueries(periodMs);
        const metrics = metricsCollector.getAggregatedMetrics(periodMs);

        return {
            slowQueries: slowQueries.length,
            avgResponseTime: metrics.apiResponseTime,
            cacheHitRate: metrics.cacheHitRate,
            errorRate: metrics.errorRate,
            topSlowOperations: slowQueries
                .slice(0, 10)
                .map(q => ({
                    operation: q.operation,
                    duration: q.duration,
                    threshold: q.threshold,
                })),
        };
    }

    // Cleanup old data
    cleanup(maxAgeMs: number = 3600000) {
        const cutoff = Date.now() - maxAgeMs;
        this.slowQueries = this.slowQueries.filter(q => q.timestamp > cutoff);
        metricsCollector.cleanup(maxAgeMs);
    }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor();

// Convenience functions
export const monitorPerformance = performanceMonitor.monitor.bind(performanceMonitor);
export const monitorCache = performanceMonitor.monitorCache.bind(performanceMonitor);
export const monitorExternalApi = performanceMonitor.monitorExternalApi.bind(performanceMonitor);

// Performance monitoring middleware for tRPC procedures
export function withPerformanceMonitoring<T extends any[], R>(
    operation: string,
    fn: (...args: T) => Promise<R>
) {
    return async (...args: T): Promise<R> => {
        return performanceMonitor.monitor(operation, () => fn(...args));
    };
}

// React hook for client-side performance monitoring
export function useClientPerformanceMonitoring() {
    const trackPageLoad = (pageName: string, loadTime: number) => {
        try {
            // Check if dependencies are available
            if (!metricsCollector || typeof metricsCollector.recordUserActivity !== 'function') {
                if (process.env.NODE_ENV === 'development') {
                    console.warn('[Monitoring] MetricsCollector not available for page load tracking');
                }
                return;
            }

            if (loadTime > DEFAULT_THRESHOLDS.pageLoad) {
                try {
                    logger.warn(`Slow page load: ${pageName}`, {
                        pageName,
                        loadTime,
                        threshold: DEFAULT_THRESHOLDS.pageLoad,
                    });
                } catch (logError) {
                    // Logger failed, but don't break the tracking
                    if (process.env.NODE_ENV === 'development') {
                        console.warn('[Monitoring] Logger failed for slow page load warning:', logError);
                    }
                }
            }

            metricsCollector.recordUserActivity('page_load', 'current_user', {
                pageName,
                loadTime,
            });
        } catch (error) {
            // Silently handle errors to prevent breaking the application
            if (process.env.NODE_ENV === 'development') {
                console.warn('[Monitoring] Failed to track page load:', error);
            }
        }
    };

    const trackUserInteraction = (interaction: string, duration?: number) => {
        try {
            // Check if dependencies are available
            if (!metricsCollector || typeof metricsCollector.recordUserActivity !== 'function') {
                if (process.env.NODE_ENV === 'development') {
                    console.warn('[Monitoring] MetricsCollector not available for user interaction tracking');
                }
                return;
            }

            metricsCollector.recordUserActivity(interaction, 'current_user', {
                duration,
                timestamp: Date.now(),
            });
        } catch (error) {
            // Silently handle errors to prevent breaking the application
            if (process.env.NODE_ENV === 'development') {
                console.warn('[Monitoring] Failed to track user interaction:', error);
            }
        }
    };

    return {
        trackPageLoad,
        trackUserInteraction,
    };
}