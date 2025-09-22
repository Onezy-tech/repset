/**
 * Centralized error exports for the application
 * This file provides standardized error handling across the entire codebase
 */

// Export all error types and classes
export * from './error-types';

// Export error categorization system
export * from './error-categorizer';

// Export enhanced logging system
export {
    EnhancedErrorLogger, LogLevel, logError as enhancedLogError, errorLogger, logCSPViolation,
    logMapsAPIError, logTRPCError,
    logTimeoutError, type ErrorGroup, type LogEntry, type LoggingOptions
} from './enhanced-logger';

// Export error handler utilities
export {
    ErrorHandler, generateRequestId, logError, normalizeError, safeAsync,
    safeSync, withServerErrorHandling,
    withWebhookErrorHandling
} from './error-handler';

// Export error boundary component
export { ErrorBoundary, useErrorHandler, withErrorBoundary } from './error-boundary';

// Export authentication error handling
export {
    AuthErrorBoundary, useAuthErrorHandler, withAuthErrorBoundary
} from './auth-error-boundary';
export { createAuthAwareQueryErrorHandler, extractAuthErrorInfo, getAuthErrorMessage, handleAuthError, shouldRetryAuthError, type AuthErrorInfo } from './auth-error-handler';

// Export client error handling
export {
    createQueryErrorHandler, useAsyncError, useErrorHandler as useClientErrorHandler, useFormErrorHandler, withErrorHandling,
    type ClientErrorOptions
} from './client-error-handler';

// Export client initialization
export { initializeClientErrorHandling } from './client-init';

// Export infrastructure error handlers
export {
    CSPViolationHandler,
    ConfigurationErrorHandler,
    RedisErrorHandler,
    infrastructureConfigurationErrorHandler as configurationErrorHandler,
    infrastructureCspViolationHandler as cspViolationHandler, getInfrastructureErrorHandlers,
    initializeInfrastructureErrorHandlers, infrastructureRedisErrorHandler as redisErrorHandler
} from './infrastructure-error-handlers';

