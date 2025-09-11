// Core monitoring exports
export * from './fallbacks';
export * from './initialization';
export * from './logger';
export * from './metrics';
export * from './performance';
export * from './userActivity';

// Hook exports
export * from './hooks/useWorkoutMonitoring';

// Convenience re-exports for common use cases
export {
    measurePerformance, metricsCollector, usePerformanceTracking
} from './metrics';

export {
    createLoggingContext,
    logError, logger, withLogging
} from './logger';

export {
    DEFAULT_THRESHOLDS, monitorCache,
    monitorExternalApi, monitorPerformance, performanceMonitor, useClientPerformanceMonitoring, withPerformanceMonitoring
} from './performance';

export {
    trackExerciseFavorite, trackExerciseView, trackFilterApplication,
    trackSearchQuery, userActivityTracker
} from './userActivity';

