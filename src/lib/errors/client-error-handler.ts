/**
 * Client-side error handling hooks and utilities
 */

import { TRPCClientError } from '@trpc/client';
import React, { useCallback } from 'react';
import { toast } from 'sonner';
import { errorLogger } from '.';
import { handleAuthError } from './auth-error-handler';
import { ERROR_MESSAGES, ErrorCode, ErrorContext } from './error-types';

export interface ClientErrorOptions {
  showToast?: boolean;
  customMessage?: string;
  logError?: boolean;
  context?: ErrorContext;
  operation?: string;
}

/**
 * Hook for handling errors in React components
 */
export function useErrorHandler() {
  const handleError = useCallback((
    error: unknown,
    options: ClientErrorOptions = {}
  ) => {
    const {
      showToast = true,
      customMessage,
      logError = true,
      context,
      operation
    } = options;

    // Check if this is an authentication error and handle it specially
    if (error instanceof TRPCClientError) {
      const errorCode = error.data?.code;
      if (errorCode === 'UNAUTHORIZED' || errorCode === 'FORBIDDEN') {
        // Use specialized auth error handling
        const authErrorInfo = handleAuthError(error, {
          operation,
          showToast,
          logError,
        });

        // Return compatible error info structure
        return {
          code: authErrorInfo.code,
          message: authErrorInfo.message,
          userMessage: authErrorInfo.userMessage,
          requestId: authErrorInfo.requestId,
        };
      }
    }

    // Extract error information for non-auth errors
    const errorInfo = extractErrorInfo(error);

    // Log error with enhanced logging if enabled
    if (logError) {
      const errorContext: ErrorContext = {
        ...context,
        source: 'client',
        operation,
        requestId: errorInfo.requestId
      };

      if (operation && error instanceof TRPCClientError) {
        // Log as tRPC error with operation context
        errorLogger.logTRPCError(
          error,
          operation,
          undefined, // Input not available on client side
          undefined, // Duration not available
          errorContext
        );
      } else {
        // Log as general client error
        errorLogger.logError(
          error instanceof Error ? error : String(error),
          errorContext,
          {
            includeStackTrace: true,
            includeUserAgent: true,
            includeUrl: true,
            groupSimilarErrors: true
          }
        );
      }
    }

    // Show toast notification for non-auth errors
    if (showToast) {
      const displayMessage = customMessage ||
        errorInfo.userMessage ||
        ERROR_MESSAGES[ErrorCode.INTERNAL_ERROR];

      // Use different toast types based on error severity
      if (errorInfo.code === ErrorCode.VALIDATION_ERROR ||
        errorInfo.code === ErrorCode.INVALID_INPUT) {
        toast.warning(displayMessage);
      } else {
        toast.error(displayMessage);
      }
    }

    return errorInfo;
  }, []);

  return { handleError };
}

/**
 * Extract standardized error information from various error types
 */
function extractErrorInfo(error: unknown): {
  code: ErrorCode;
  message: string;
  userMessage?: string;
  requestId?: string;
} {
  // tRPC errors
  if (error instanceof TRPCClientError) {
    return {
      code: (error.data?.code as ErrorCode) || ErrorCode.INTERNAL_ERROR,
      message: error.message,
      userMessage: error.data?.userMessage,
      requestId: error.data?.requestId,
    };
  }

  // Fetch/Network errors
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return {
      code: ErrorCode.CONNECTION_ERROR,
      message: error.message,
      userMessage: ERROR_MESSAGES[ErrorCode.CONNECTION_ERROR],
    };
  }

  // Standard JavaScript errors
  if (error instanceof Error) {
    return {
      code: ErrorCode.INTERNAL_ERROR,
      message: error.message,
      userMessage: ERROR_MESSAGES[ErrorCode.INTERNAL_ERROR],
    };
  }

  // Unknown error types
  return {
    code: ErrorCode.INTERNAL_ERROR,
    message: String(error),
    userMessage: ERROR_MESSAGES[ErrorCode.INTERNAL_ERROR],
  };
}

/**
 * React Query error handler
 */
export function createQueryErrorHandler(options: ClientErrorOptions = {}) {
  return (error: unknown) => {
    const errorInfo = extractErrorInfo(error);

    if (options.logError !== false) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Query error:', errorInfo);
    }

    if (options.showToast !== false) {
      const message = options.customMessage ||
        errorInfo.userMessage ||
        ERROR_MESSAGES[ErrorCode.INTERNAL_ERROR];
      toast.error(message);
    }
  };
}

/**
 * Form error handler for consistent form error display
 */
export function useFormErrorHandler() {
  const { handleError } = useErrorHandler();

  const handleFormError = useCallback((
    error: unknown,
    setError?: (field: string, error: { message: string }) => void
  ) => {
    const errorInfo = handleError(error, { showToast: false });

    // Handle validation errors specially for forms
    if (errorInfo.code === ErrorCode.VALIDATION_ERROR && setError) {
      // Try to extract field-specific errors
      if (error instanceof TRPCClientError && error.data?.zodError) {
        const zodError = error.data.zodError;

        // Set field-specific errors
        Object.entries(zodError.fieldErrors || {}).forEach(([field, messages]) => {
          if (Array.isArray(messages) && messages.length > 0) {
            setError(field, { message: messages[0] });
          }
        });

        // Don't show toast for field-specific validation errors
        return errorInfo;
      }
    }

    // Show toast for non-field-specific errors
    toast.error(errorInfo.userMessage || ERROR_MESSAGES[ErrorCode.INTERNAL_ERROR]);

    return errorInfo;
  }, [handleError]);

  return { handleFormError };
}

/**
 * Async operation wrapper with error handling
 */
export function useAsyncError() {
  const { handleError } = useErrorHandler();

  const executeAsync = useCallback(async <T>(
    operation: () => Promise<T>,
    options: ClientErrorOptions & {
      onSuccess?: (result: T) => void;
      onError?: (error: unknown) => void;
    } = {}
  ): Promise<T | null> => {
    try {
      const result = await operation();
      options.onSuccess?.(result);
      return result;
    } catch (error) {
      const errorInfo = handleError(error, options);
      options.onError?.(error);
      return null;
    }
  }, [handleError]);

  return { executeAsync };
}

/**
 * Higher-order component for wrapping components with error handling
 */
export function withErrorHandling<P extends object>(
  Component: React.ComponentType<P>,
  errorOptions: ClientErrorOptions = {}
) {
  return function WrappedComponent(props: P) {
    const { handleError } = useErrorHandler();

    const componentProps = {
      ...props,
      onError: (error: unknown) => handleError(error, errorOptions),
    } as P & { onError: (error: unknown) => void };

    return React.createElement(Component, componentProps);
  };
}
