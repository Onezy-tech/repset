/**
 * Client-side error handling hooks and utilities
 */

import React, { useCallback } from 'react';
import { toast } from 'sonner';
import { TRPCClientError } from '@trpc/client';
import { ErrorCode, ERROR_MESSAGES } from './error-types';

export interface ClientErrorOptions {
  showToast?: boolean;
  customMessage?: string;
  logError?: boolean;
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
    } = options;

    // Extract error information
    const errorInfo = extractErrorInfo(error);
    
    // Log error if enabled
    if (logError) {
      console.error('Client error:', {
        code: errorInfo.code,
        message: errorInfo.message,
        userMessage: errorInfo.userMessage,
        requestId: errorInfo.requestId,
        timestamp: new Date().toISOString(),
        originalError: error,
      });
    }

    // Show toast notification
    if (showToast) {
      const displayMessage = customMessage || 
                           errorInfo.userMessage || 
                           ERROR_MESSAGES[ErrorCode.INTERNAL_ERROR];
      
      // Use different toast types based on error severity
      if (errorInfo.code === ErrorCode.VALIDATION_ERROR || 
          errorInfo.code === ErrorCode.INVALID_INPUT) {
        toast.warning(displayMessage);
      } else if (errorInfo.code === ErrorCode.UNAUTHORIZED || 
                 errorInfo.code === ErrorCode.FORBIDDEN) {
        toast.error(displayMessage);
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
      console.error('Query error:', errorInfo);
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
