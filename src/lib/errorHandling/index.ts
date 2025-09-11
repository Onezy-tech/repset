/**
 * Error Handling Module
 * Comprehensive error handling for workout API operations
 */

// Export main error handler
export {
    DEFAULT_RETRY_CONFIG, ErrorHandler, createErrorBoundary, globalErrorHandler,
    withErrorHandling
} from './errorHandler';

// Export fallback strategies
export {
    FallbackDataManager, exerciseByIdFallbackStrategies, exerciseListFallbackStrategies, filterOptionsFallbackStrategies
} from './fallbackStrategies';

// Export React error boundaries
export {
    ErrorBoundary, WorkoutComponentErrorBoundary, WorkoutPageErrorBoundary,
    WorkoutSectionErrorBoundary, withErrorBoundary
} from '../../components/common/ErrorBoundary';

// Export enhanced error boundaries with specialized fallbacks
export { EnhancedWorkoutSectionErrorBoundary, ExerciseCardErrorBoundary, ExerciseListErrorBoundary, WorkoutFiltersErrorBoundary, WorkoutStatsErrorBoundary } from '../../components/common/EnhancedWorkoutErrorBoundaries';

// Export error fallback components
export { ExerciseCardErrorFallback, ExerciseListErrorFallback, WorkoutFiltersErrorFallback, WorkoutSectionGenericErrorFallback, WorkoutStatsErrorFallback } from '../../components/common/WorkoutErrorFallbacks';

// Export error reporting system
export {
    errorReporter, reportBoundaryError, reportError, useErrorReporting
} from './errorReporting';

// Export error boundary utilities
export { createErrorBoundaryProps, handleBoundaryError, testErrorBoundary, validateErrorBoundarySetup } from './errorBoundaryUtils';

// Re-export types from workout types
export type {
    ErrorContext, ErrorSeverity, RecoveryAction, WorkoutError,
    WorkoutErrorCode
} from '../../types/workout';

