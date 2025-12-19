import { Prisma } from "@/lib/prisma/generated/client";
import { TRPCError } from '@trpc/server';
import { NextResponse } from 'next/server';
import { enhancedLogError, errorLogger } from '.';
import { AppError, BaseAppError, ErrorCode, ErrorContext, ErrorResponse } from './error-types';

/**
 * Handles errors and returns appropriate responses
 */
export class ErrorHandler {
  /**
   * Handles API route errors
   */
  static handleApiError(error: unknown, path?: string): NextResponse<ErrorResponse> {
    const errorResponse = this.createErrorResponse(error, path);
    return NextResponse.json(errorResponse, { status: errorResponse.error.code === 'VALIDATION_ERROR' ? 400 : 500 });
  }

  /**
   * Handles tRPC errors with enhanced logging
   */
  static handleTRPCError(error: unknown, operation?: string, input?: any, duration?: number): TRPCError {
    // Log the error with enhanced logging
    if (operation) {
      errorLogger.logTRPCError(
        error instanceof Error ? error : String(error),
        operation,
        input,
        duration
      );
    } else {
      enhancedLogError(error instanceof Error ? error : String(error), {
        source: 'trpc'
      });
    }

    if (error instanceof TRPCError) {
      return error;
    }

    if (error instanceof BaseAppError) {
      return new TRPCError({
        code: this.mapStatusCodeToTRPCCode(error.statusCode),
        message: error.message,
        cause: error,
      });
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return this.handlePrismaError(error);
    }

    // Unknown error
    return new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    });
  }

  /**
   * Creates a standardized error response
   */
  private static createErrorResponse(error: unknown, path?: string): ErrorResponse {
    if (error instanceof BaseAppError) {
      return {
        success: false,
        error: {
          code: error.code || ErrorCode.UNKNOWN_ERROR,
          message: error.message,
          timestamp: new Date().toISOString(),
          path,
        },
      };
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const { code, message } = this.parsePrismaError(error);
      return {
        success: false,
        error: {
          code,
          message,
          timestamp: new Date().toISOString(),
          path,
        },
      };
    }

    // Unknown error
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Unknown error:', error);
    return {
      success: false,
      error: {
        code: ErrorCode.UNKNOWN_ERROR,
        message: 'An unexpected error occurred',
        timestamp: new Date().toISOString(),
        path,
      },
    };
  }

  /**
   * Maps HTTP status codes to tRPC error codes
   */
  private static mapStatusCodeToTRPCCode(statusCode: number): TRPCError['code'] {
    switch (statusCode) {
      case 400:
        return 'BAD_REQUEST';
      case 401:
        return 'UNAUTHORIZED';
      case 403:
        return 'FORBIDDEN';
      case 404:
        return 'NOT_FOUND';
      case 409:
        return 'CONFLICT';
      case 429:
        return 'TOO_MANY_REQUESTS';
      default:
        return 'INTERNAL_SERVER_ERROR';
    }
  }

  /**
   * Handles Prisma-specific errors
   */
  private static handlePrismaError(error: Prisma.PrismaClientKnownRequestError): TRPCError {
    const { code, message } = this.parsePrismaError(error);

    switch (code) {
      case ErrorCode.VALIDATION_ERROR:
        return new TRPCError({ code: 'BAD_REQUEST', message });
      case ErrorCode.NOT_FOUND:
        return new TRPCError({ code: 'NOT_FOUND', message });
      case ErrorCode.CONFLICT:
        return new TRPCError({ code: 'CONFLICT', message });
      default:
        return new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message });
    }
  }

  /**
   * Parses Prisma errors into standardized format
   */
  private static parsePrismaError(error: Prisma.PrismaClientKnownRequestError): {
    code: ErrorCode;
    message: string;
  } {
    switch (error.code) {
      case 'P2002':
        return {
          code: ErrorCode.CONFLICT,
          message: 'A record with this information already exists',
        };
      case 'P2025':
        return {
          code: ErrorCode.NOT_FOUND,
          message: 'Record not found',
        };
      case 'P2003':
        return {
          code: ErrorCode.VALIDATION_ERROR,
          message: 'Invalid reference to related record',
        };
      case 'P2004':
        return {
          code: ErrorCode.VALIDATION_ERROR,
          message: 'A constraint failed on the database',
        };
      default:
        return {
          code: ErrorCode.DATABASE_ERROR,
          message: 'Database operation failed',
        };
    }
  }

  /**
   * Logs errors with enhanced categorization and context
   */
  static logError(error: unknown, context?: string | ErrorContext): void {
    // Convert string context to ErrorContext
    const errorContext: ErrorContext = typeof context === 'string'
      ? { operation: context }
      : context || {};

    // Use enhanced logger for better categorization
    enhancedLogError(
      error instanceof Error ? error : String(error),
      errorContext,
      {
        includeStackTrace: true,
        groupSimilarErrors: true
      }
    );
  }
}

/**
 * Utility function to safely execute async operations
 */
export async function safeAsync<T>(
  operation: () => Promise<T>,
  context?: string
): Promise<[T | null, Error | null]> {
  try {
    const result = await operation();
    return [result, null];
  } catch (error) {
    ErrorHandler.logError(error, context);
    return [null, error instanceof Error ? error : new Error('Unknown error')];
  }
}

/**
 * Utility function to safely execute sync operations
 */
export function safeSync<T>(
  operation: () => T,
  context?: string
): [T | null, Error | null] {
  try {
    const result = operation();
    return [result, null];
  } catch (error) {
    ErrorHandler.logError(error, context);
    return [null, error instanceof Error ? error : new Error('Unknown error')];
  }
}

/**
 * Generate a unique request ID
 */
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Normalize error to a standard format
 */
export function normalizeError(error: unknown, context?: ErrorContext): AppError {
  if (error instanceof BaseAppError) {
    // Add context properties to existing AppError
    if (context) {
      (error as any).requestId = context.requestId;
      (error as any).context = { ...error.context, ...context };
      (error as any).userMessage = error.userMessage || error.message;
    }
    return error;
  }

  if (error instanceof Error) {
    const appError = new BaseAppError(error.message, ErrorCode.UNKNOWN_ERROR, 500, true, {
      requestId: context?.requestId,
      context,
      userMessage: error.message,
    });
    return appError;
  }

  const appError = new BaseAppError('An unknown error occurred', ErrorCode.UNKNOWN_ERROR, 500, true, {
    requestId: context?.requestId,
    context,
    userMessage: 'An unknown error occurred',
  });
  return appError;
}

/**
 * Log error with context
 */
export function logError(error: unknown, context?: string): void {
  ErrorHandler.logError(error, context);
}

/**
 * Higher-order function for server error handling with operation tracking
 */
export function withServerErrorHandling<T extends any[], R>(
  fn: (...args: T) => Promise<R>,
  operation?: string
) {
  return async (...args: T): Promise<R> => {
    const startTime = Date.now();
    try {
      return await fn(...args);
    } catch (error) {
      const duration = Date.now() - startTime;

      if (operation) {
        errorLogger.logTRPCError(
          error instanceof Error ? error : String(error),
          operation,
          args[0], // First argument is usually the input
          duration
        );
      } else {
        ErrorHandler.logError(error, { source: 'server', duration });
      }

      throw ErrorHandler.handleTRPCError(error, operation, args[0], duration);
    }
  };
}

/**
 * Higher-order function for webhook error handling
 */
export function withWebhookErrorHandling<T extends any[], R>(
  fn: (...args: T) => Promise<R>
) {
  return async (...args: T): Promise<R> => {
    try {
      return await fn(...args);
    } catch (error) {
      logError(error, 'WebhookHandler');
      throw normalizeError(error);
    }
  };
}

