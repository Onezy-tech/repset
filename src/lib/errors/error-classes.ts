/**
 * Custom error classes for different types of application errors
 */

import { ErrorCode, ErrorSeverity, AppError } from "./error-types";

export class BaseError extends Error implements AppError {
  public readonly code: ErrorCode;
  public readonly userMessage?: string;
  public readonly severity: ErrorSeverity;
  public readonly context?: Record<string, any>;
  public readonly cause?: Error;
  public readonly timestamp: Date;
  public readonly requestId?: string;
  public readonly userId?: string;
  public readonly gymId?: string;

  constructor(
    code: ErrorCode,
    message: string,
    options: {
      userMessage?: string;
      severity?: ErrorSeverity;
      context?: Record<string, any>;
      cause?: Error;
      requestId?: string;
      userId?: string;
      gymId?: string;
    } = {}
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.userMessage = options.userMessage;
    this.severity = options.severity || ErrorSeverity.MEDIUM;
    this.context = options.context;
    this.cause = options.cause;
    this.timestamp = new Date();
    this.requestId = options.requestId;
    this.userId = options.userId;
    this.gymId = options.gymId;

    // Maintains proper stack trace for where our error was thrown
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export class ValidationError extends BaseError {
  constructor(
    message: string,
    options: {
      userMessage?: string;
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
    } = {}
  ) {
    super(ErrorCode.VALIDATION_ERROR, message, {
      ...options,
      severity: ErrorSeverity.LOW,
    });
  }
}

export class AuthenticationError extends BaseError {
  constructor(
    message: string,
    options: {
      userMessage?: string;
      context?: Record<string, any>;
      requestId?: string;
    } = {}
  ) {
    super(ErrorCode.UNAUTHORIZED, message, {
      ...options,
      severity: ErrorSeverity.HIGH,
    });
  }
}

export class AuthorizationError extends BaseError {
  constructor(
    message: string,
    options: {
      userMessage?: string;
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
      gymId?: string;
    } = {}
  ) {
    super(ErrorCode.FORBIDDEN, message, {
      ...options,
      severity: ErrorSeverity.HIGH,
    });
  }
}

export class NotFoundError extends BaseError {
  constructor(
    resource: string,
    options: {
      userMessage?: string;
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
      gymId?: string;
    } = {}
  ) {
    super(ErrorCode.NOT_FOUND, `${resource} not found`, {
      ...options,
      severity: ErrorSeverity.LOW,
    });
  }
}

export class ConflictError extends BaseError {
  constructor(
    message: string,
    options: {
      userMessage?: string;
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
      gymId?: string;
    } = {}
  ) {
    super(ErrorCode.CONFLICT, message, {
      ...options,
      severity: ErrorSeverity.MEDIUM,
    });
  }
}

export class DatabaseError extends BaseError {
  constructor(
    message: string,
    options: {
      cause?: Error;
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
      gymId?: string;
    } = {}
  ) {
    super(ErrorCode.DATABASE_ERROR, message, {
      ...options,
      severity: ErrorSeverity.HIGH,
      userMessage: "A database error occurred. Please try again later.",
    });
  }
}

export class ExternalServiceError extends BaseError {
  constructor(
    service: string,
    message: string,
    options: {
      cause?: Error;
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
    } = {}
  ) {
    super(ErrorCode.EXTERNAL_SERVICE_ERROR, `${service}: ${message}`, {
      ...options,
      severity: ErrorSeverity.MEDIUM,
      userMessage: `${service} is temporarily unavailable. Please try again later.`,
    });
  }
}

export class RateLimitError extends BaseError {
  constructor(
    limit: number,
    windowMs: number,
    options: {
      requestId?: string;
      userId?: string;
    } = {}
  ) {
    super(
      ErrorCode.RATE_LIMIT_EXCEEDED,
      `Rate limit exceeded: ${limit} requests per ${windowMs}ms`,
      {
        ...options,
        severity: ErrorSeverity.MEDIUM,
        userMessage: "Too many requests. Please wait before trying again.",
        context: { limit, windowMs },
      }
    );
  }
}

export class TimeoutError extends BaseError {
  constructor(
    operation: string,
    timeoutMs: number,
    options: {
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
    } = {}
  ) {
    super(ErrorCode.TIMEOUT, `${operation} timed out after ${timeoutMs}ms`, {
      ...options,
      severity: ErrorSeverity.MEDIUM,
      userMessage: "The operation timed out. Please try again.",
      context: { operation, timeoutMs, ...options.context },
    });
  }
}
