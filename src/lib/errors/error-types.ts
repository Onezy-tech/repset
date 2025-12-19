/**
 * Custom error types for the application
 */

export enum ErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_INPUT = 'INVALID_INPUT',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  CONFLICT = 'CONFLICT',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  DATABASE_ERROR = 'DATABASE_ERROR',
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_SERVICE_ERROR',
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  TIMEOUT = 'TIMEOUT',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

export enum ErrorSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export interface AppError extends Error {
  readonly code: ErrorCode;
  readonly userMessage?: string;
  readonly severity: ErrorSeverity;
  readonly context?: Record<string, any>;
  readonly cause?: Error;
  readonly timestamp: Date;
  readonly requestId?: string;
  readonly userId?: string;
  readonly gymId?: string;
}

export class BaseAppError extends Error implements AppError {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly code: ErrorCode;
  public readonly userMessage?: string;
  public readonly severity: ErrorSeverity;
  public readonly context?: Record<string, any>;
  public readonly cause?: Error;
  public readonly timestamp: Date;
  public readonly requestId?: string;
  public readonly userId?: string | undefined;
  public readonly gymId?: string | undefined;

  constructor(
    message: string,
    code: ErrorCode,
    statusCode = 500,
    isOperational = true,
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
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.code = code;
    this.userMessage = options.userMessage;
    this.severity = options.severity || ErrorSeverity.MEDIUM;
    this.context = options.context;
    this.cause = options.cause;
    this.timestamp = new Date();
    this.requestId = options.requestId;
    this.userId = options.userId ?? undefined;
    this.gymId = options.gymId ?? undefined;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends BaseAppError {
  constructor(
    message: string,
    options: {
      userMessage?: string;
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
    } = {}
  ) {
    super(message, ErrorCode.VALIDATION_ERROR, 400, true, {
      ...options,
      severity: ErrorSeverity.LOW,
    });
  }
}

export class AuthenticationError extends BaseAppError {
  constructor(
    message = 'Authentication required',
    options: {
      userMessage?: string;
      context?: Record<string, any>;
      requestId?: string;
    } = {}
  ) {
    super(message, ErrorCode.UNAUTHORIZED, 401, true, {
      ...options,
      severity: ErrorSeverity.HIGH,
    });
  }
}

export class AuthorizationError extends BaseAppError {
  constructor(
    message = 'Insufficient permissions',
    options: {
      userMessage?: string;
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
      gymId?: string;
    } = {}
  ) {
    super(message, ErrorCode.FORBIDDEN, 403, true, {
      ...options,
      severity: ErrorSeverity.HIGH,
    });
  }
}

export class SecurityError extends BaseAppError {
  public readonly requiredRole?: string;
  public readonly requiredPermissions?: string[];
  public readonly currentRole?: string;
  public readonly currentPermissions?: string[];
  public readonly resourceId?: string;

  constructor(
    message: string,
    code: ErrorCode,
    options: {
      statusCode?: number;
      requiredRole?: string;
      requiredPermissions?: string[];
      currentRole?: string;
      currentPermissions?: string[];
      resourceId?: string;
      userMessage?: string;
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
      gymId?: string;
    } = {}
  ) {
    super(message, code, options.statusCode || 403, true, {
      ...options,
      severity: ErrorSeverity.HIGH,
    });
    this.requiredRole = options.requiredRole;
    this.requiredPermissions = options.requiredPermissions;
    this.currentRole = options.currentRole;
    this.currentPermissions = options.currentPermissions;
    this.resourceId = options.resourceId;
  }
}

export class NotFoundError extends BaseAppError {
  constructor(
    resource = 'Resource',
    options: {
      userMessage?: string;
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
      gymId?: string;
    } = {}
  ) {
    super(`${resource} not found`, ErrorCode.NOT_FOUND, 404, true, {
      ...options,
      severity: ErrorSeverity.LOW,
    });
  }
}

export class ConflictError extends BaseAppError {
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
    super(message, ErrorCode.CONFLICT, 409, true, {
      ...options,
      severity: ErrorSeverity.MEDIUM,
    });
  }
}

export class RateLimitError extends BaseAppError {
  constructor(
    message = 'Too many requests',
    options: {
      requestId?: string;
      userId?: string;
    } = {}
  ) {
    super(message, ErrorCode.RATE_LIMIT_EXCEEDED, 429, true, {
      ...options,
      severity: ErrorSeverity.MEDIUM,
      userMessage: "Too many requests. Please wait before trying again.",
    });
  }
}

export class DatabaseError extends BaseAppError {
  constructor(
    message = 'Database operation failed',
    options: {
      cause?: Error;
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
      gymId?: string;
    } = {}
  ) {
    super(message, ErrorCode.DATABASE_ERROR, 500, true, {
      ...options,
      severity: ErrorSeverity.HIGH,
      userMessage: "A database error occurred. Please try again later.",
    });
  }
}

export class ExternalServiceError extends BaseAppError {
  constructor(
    service: string,
    message?: string,
    options: {
      cause?: Error;
      context?: Record<string, any>;
      requestId?: string;
      userId?: string;
    } = {}
  ) {
    super(message || `${service} service unavailable`, ErrorCode.EXTERNAL_SERVICE_ERROR, 503, true, {
      ...options,
      severity: ErrorSeverity.MEDIUM,
      userMessage: `${service} is temporarily unavailable. Please try again later.`,
    });
  }
}

export interface ErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: any;
    timestamp: string;
    path?: string;
  };
}

export interface ErrorContext {
  requestId?: string;
  path?: string;
  operation?: string;
  userId?: string;
  gymId?: string;
  [key: string]: any;
}

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  [ErrorCode.VALIDATION_ERROR]: 'Please check your input and try again.',
  [ErrorCode.INVALID_INPUT]: 'Invalid input provided.',
  [ErrorCode.UNAUTHORIZED]: 'You need to be logged in to perform this action.',
  [ErrorCode.FORBIDDEN]: 'You do not have permission to perform this action.',
  [ErrorCode.NOT_FOUND]: 'The requested resource was not found.',
  [ErrorCode.CONFLICT]: 'This action conflicts with existing data.',
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 'Too many requests. Please wait before trying again.',
  [ErrorCode.DATABASE_ERROR]: 'A database error occurred. Please try again later.',
  [ErrorCode.EXTERNAL_SERVICE_ERROR]: 'External service is temporarily unavailable.',
  [ErrorCode.CONNECTION_ERROR]: 'Connection error. Please check your internet connection.',
  [ErrorCode.TIMEOUT]: 'Request timed out. Please try again.',
  [ErrorCode.INTERNAL_ERROR]: 'An internal error occurred. Please try again later.',
  [ErrorCode.UNKNOWN_ERROR]: 'An unknown error occurred. Please try again later.'
};
