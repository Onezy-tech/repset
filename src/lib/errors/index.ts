/**
 * Centralized error handling system exports
 */

// Types and constants
export * from './error-types';

// Error classes
export * from './error-classes';

// Server-side error handling
export { 
  normalizeError, 
  logError, 
  createErrorResponse, 
  generateRequestId,
  withErrorHandling as withServerErrorHandling,
  withErrorHandlingSync,
  type ErrorContext 
} from './error-handler';

export { 
  withApiErrorHandling, 
  withWebhookErrorHandling, 
  withRateLimit,
  type ApiContext 
} from './api-wrapper';

// Client-side error handling
export { 
  useErrorHandler as useClientErrorHandler,
  createQueryErrorHandler,
  useFormErrorHandler,
  useAsyncError,
  withErrorHandling as withClientErrorHandling 
} from './client-error-handler';

export { 
  ErrorBoundary,
  useErrorHandler as useErrorBoundaryHandler 
} from './error-boundary';
