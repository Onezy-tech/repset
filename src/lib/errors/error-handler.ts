/**
 * Centralized error handling utilities and sanitization
 */

import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { 
  ErrorCode, 
  ErrorSeverity, 
  ERROR_MESSAGES, 
  SENSITIVE_PATTERNS, 
  ErrorResponse 
} from "./error-types";
import { BaseError } from "./error-classes";

export interface ErrorContext {
  requestId?: string;
  userId?: string;
  gymId?: string;
  path?: string;
  method?: string;
  userAgent?: string;
  ip?: string;
}

/**
 * Sanitizes error messages by removing sensitive information
 */
export function sanitizeErrorMessage(message: string): string {
  let sanitized = message;
  
  // Remove sensitive patterns
  SENSITIVE_PATTERNS.forEach(pattern => {
    sanitized = sanitized.replace(pattern, "[REDACTED]");
  });
  
  // Remove file paths that might contain sensitive info
  sanitized = sanitized.replace(/\/[^\s]+/g, "[PATH]");
  
  // Remove potential secrets in URLs
  sanitized = sanitized.replace(/([?&])(key|token|secret|password)=[^&\s]+/gi, "$1$2=[REDACTED]");
  
  return sanitized;
}

/**
 * Generates a unique request ID for error tracking
 */
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Converts various error types to our standardized BaseError
 */
export function normalizeError(
  error: unknown, 
  context?: ErrorContext
): BaseError {
  const requestId = context?.requestId || generateRequestId();
  
  // Already our custom error
  if (error instanceof BaseError) {
    return error;
  }
  
  // Zod validation errors
  if (error instanceof ZodError) {
    const fieldErrors = error.errors.map(err => 
      `${err.path.join('.')}: ${err.message}`
    ).join(', ');
    
    return new BaseError(
      ErrorCode.VALIDATION_ERROR,
      `Validation failed: ${fieldErrors}`,
      {
        severity: ErrorSeverity.LOW,
        userMessage: "Please check your input and try again.",
        context: { 
          validationErrors: error.errors,
          ...context 
        },
        requestId,
      }
    );
  }
  
  // Prisma database errors
  if (error && typeof error === 'object' && 'code' in error && 'meta' in error) {
    // Check if it's a Prisma error by duck typing instead of instanceof
    if (error.constructor?.name === 'PrismaClientKnownRequestError') {
      return handlePrismaError(error as Prisma.PrismaClientKnownRequestError, context, requestId);
    }
  }
  
  // tRPC errors
  if (error instanceof TRPCError) {
    return handleTRPCError(error, context, requestId);
  }
  
  // Standard JavaScript errors
  if (error instanceof Error) {
    return new BaseError(
      ErrorCode.INTERNAL_ERROR,
      sanitizeErrorMessage(error.message),
      {
        severity: ErrorSeverity.HIGH,
        userMessage: ERROR_MESSAGES[ErrorCode.INTERNAL_ERROR],
        cause: error,
        context,
        requestId,
      }
    );
  }
  
  // Unknown error types
  return new BaseError(
    ErrorCode.INTERNAL_ERROR,
    "An unknown error occurred",
    {
      severity: ErrorSeverity.HIGH,
      userMessage: ERROR_MESSAGES[ErrorCode.INTERNAL_ERROR],
      context: { originalError: String(error), ...context },
      requestId,
    }
  );
}

/**
 * Handles Prisma-specific database errors
 */
function handlePrismaError(
  error: Prisma.PrismaClientKnownRequestError,
  context?: ErrorContext,
  requestId?: string
): BaseError {
  switch (error.code) {
    case 'P2002': // Unique constraint violation
      return new BaseError(
        ErrorCode.CONFLICT,
        `Duplicate entry for field: ${error.meta?.target}`,
        {
          severity: ErrorSeverity.MEDIUM,
          userMessage: "A record with this information already exists.",
          context: { 
            prismaCode: error.code, 
            target: error.meta?.target,
            ...context 
          },
          cause: error,
          requestId,
        }
      );
      
    case 'P2025': // Record not found
      return new BaseError(
        ErrorCode.NOT_FOUND,
        "The requested record was not found",
        {
          severity: ErrorSeverity.LOW,
          userMessage: ERROR_MESSAGES[ErrorCode.NOT_FOUND],
          context: { 
            prismaCode: error.code,
            ...context 
          },
          cause: error,
          requestId,
        }
      );
      
    case 'P2003': // Foreign key constraint violation
      return new BaseError(
        ErrorCode.VALIDATION_ERROR,
        "Invalid reference to related record",
        {
          severity: ErrorSeverity.MEDIUM,
          userMessage: "The referenced record does not exist.",
          context: { 
            prismaCode: error.code,
            field: error.meta?.field_name,
            ...context 
          },
          cause: error,
          requestId,
        }
      );
      
    default:
      return new BaseError(
        ErrorCode.DATABASE_ERROR,
        `Database error: ${sanitizeErrorMessage(error.message)}`,
        {
          severity: ErrorSeverity.HIGH,
          userMessage: ERROR_MESSAGES[ErrorCode.DATABASE_ERROR],
          context: { 
            prismaCode: error.code,
            ...context 
          },
          cause: error,
          requestId,
        }
      );
  }
}

/**
 * Handles tRPC-specific errors
 */
function handleTRPCError(
  error: TRPCError,
  context?: ErrorContext,
  requestId?: string
): BaseError {
  const codeMap: Record<string, ErrorCode> = {
    'UNAUTHORIZED': ErrorCode.UNAUTHORIZED,
    'FORBIDDEN': ErrorCode.FORBIDDEN,
    'NOT_FOUND': ErrorCode.NOT_FOUND,
    'CONFLICT': ErrorCode.CONFLICT,
    'BAD_REQUEST': ErrorCode.VALIDATION_ERROR,
    'INTERNAL_SERVER_ERROR': ErrorCode.INTERNAL_ERROR,
    'TIMEOUT': ErrorCode.TIMEOUT,
  };
  
  const errorCode = codeMap[error.code] || ErrorCode.INTERNAL_ERROR;
  const severity = error.code === 'INTERNAL_SERVER_ERROR' ? 
    ErrorSeverity.HIGH : ErrorSeverity.MEDIUM;
  
  return new BaseError(
    errorCode,
    sanitizeErrorMessage(error.message),
    {
      severity,
      userMessage: ERROR_MESSAGES[errorCode] || error.message,
      context: { 
        trpcCode: error.code,
        ...context 
      },
      cause: error,
      requestId,
    }
  );
}

/**
 * Creates a safe error response for API endpoints
 */
export function createErrorResponse(error: BaseError): ErrorResponse {
  return {
    success: false,
    error: {
      code: error.code,
      message: error.userMessage || ERROR_MESSAGES[error.code] || "An error occurred",
      timestamp: error.timestamp.toISOString(),
      requestId: error.requestId,
    },
    ...(process.env.NODE_ENV === 'development' && {
      details: {
        originalMessage: error.message,
        stack: error.stack,
        context: error.context,
      }
    })
  };
}

/**
 * Logs errors with appropriate level and structured data
 */
export function logError(error: BaseError): void {
  const logData = {
    code: error.code,
    message: error.message,
    userMessage: error.userMessage,
    severity: error.severity,
    requestId: error.requestId,
    userId: error.userId,
    gymId: error.gymId,
    context: error.context,
    timestamp: error.timestamp.toISOString(),
    stack: error.stack,
  };
  
  // Log with appropriate level based on severity
  switch (error.severity) {
    case ErrorSeverity.CRITICAL:
      console.error("🚨 CRITICAL ERROR:", logData);
      break;
    case ErrorSeverity.HIGH:
      console.error("🔴 HIGH SEVERITY ERROR:", logData);
      break;
    case ErrorSeverity.MEDIUM:
      console.warn("🟡 MEDIUM SEVERITY ERROR:", logData);
      break;
    case ErrorSeverity.LOW:
      console.info("🔵 LOW SEVERITY ERROR:", logData);
      break;
  }
  
  // In production, you might want to send critical errors to monitoring service
  if (error.severity === ErrorSeverity.CRITICAL && process.env.NODE_ENV === 'production') {
    // Send to monitoring service (Sentry, DataDog, etc.)
    // await sendToMonitoringService(logData);
  }
}

/**
 * Async wrapper that catches and normalizes errors
 */
export async function withErrorHandling<T>(
  operation: () => Promise<T>,
  context?: ErrorContext
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    const normalizedError = normalizeError(error, context);
    logError(normalizedError);
    throw normalizedError;
  }
}

/**
 * Sync wrapper that catches and normalizes errors
 */
export function withErrorHandlingSync<T>(
  operation: () => T,
  context?: ErrorContext
): T {
  try {
    return operation();
  } catch (error) {
    const normalizedError = normalizeError(error, context);
    logError(normalizedError);
    throw normalizedError;
  }
}
