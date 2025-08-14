/**
 * Centralized error types and codes for consistent error handling
 */

export enum ErrorCode {
  // Authentication & Authorization
  UNAUTHORIZED = "UNAUTHORIZED",
  FORBIDDEN = "FORBIDDEN",
  INVALID_TOKEN = "INVALID_TOKEN",
  SESSION_EXPIRED = "SESSION_EXPIRED",
  
  // Validation
  VALIDATION_ERROR = "VALIDATION_ERROR",
  INVALID_INPUT = "INVALID_INPUT",
  MISSING_REQUIRED_FIELD = "MISSING_REQUIRED_FIELD",
  
  // Resource Management
  NOT_FOUND = "NOT_FOUND",
  ALREADY_EXISTS = "ALREADY_EXISTS",
  CONFLICT = "CONFLICT",
  
  // Database
  DATABASE_ERROR = "DATABASE_ERROR",
  CONNECTION_ERROR = "CONNECTION_ERROR",
  CONSTRAINT_VIOLATION = "CONSTRAINT_VIOLATION",
  
  // External Services
  EXTERNAL_SERVICE_ERROR = "EXTERNAL_SERVICE_ERROR",
  WEBHOOK_ERROR = "WEBHOOK_ERROR",
  EMAIL_SERVICE_ERROR = "EMAIL_SERVICE_ERROR",
  
  // Rate Limiting & Security
  RATE_LIMIT_EXCEEDED = "RATE_LIMIT_EXCEEDED",
  SUSPICIOUS_ACTIVITY = "SUSPICIOUS_ACTIVITY",
  
  // General
  INTERNAL_ERROR = "INTERNAL_ERROR",
  TIMEOUT = "TIMEOUT",
  MAINTENANCE_MODE = "MAINTENANCE_MODE",
}

export enum ErrorSeverity {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  CRITICAL = "CRITICAL",
}

export interface AppError {
  code: ErrorCode;
  message: string;
  userMessage?: string; // Safe message for end users
  severity: ErrorSeverity;
  context?: Record<string, any>;
  cause?: Error;
  timestamp: Date;
  requestId?: string;
  userId?: string;
  gymId?: string;
}

export interface ErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    timestamp: string;
    requestId?: string;
  };
  details?: Record<string, any>;
}

// Common error messages - safe for end users
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  [ErrorCode.UNAUTHORIZED]: "You must be logged in to access this resource.",
  [ErrorCode.FORBIDDEN]: "You don't have permission to perform this action.",
  [ErrorCode.INVALID_TOKEN]: "Your session has expired. Please log in again.",
  [ErrorCode.SESSION_EXPIRED]: "Your session has expired. Please log in again.",
  [ErrorCode.VALIDATION_ERROR]: "Please check your input and try again.",
  [ErrorCode.INVALID_INPUT]: "The provided input is invalid.",
  [ErrorCode.MISSING_REQUIRED_FIELD]: "Please fill in all required fields.",
  [ErrorCode.NOT_FOUND]: "The requested resource was not found.",
  [ErrorCode.ALREADY_EXISTS]: "This resource already exists.",
  [ErrorCode.CONFLICT]: "There was a conflict with the current state of the resource.",
  [ErrorCode.DATABASE_ERROR]: "We're experiencing technical difficulties. Please try again later.",
  [ErrorCode.CONNECTION_ERROR]: "Connection error. Please check your internet connection.",
  [ErrorCode.CONSTRAINT_VIOLATION]: "The operation violates data constraints.",
  [ErrorCode.EXTERNAL_SERVICE_ERROR]: "External service is temporarily unavailable.",
  [ErrorCode.WEBHOOK_ERROR]: "Webhook processing failed.",
  [ErrorCode.EMAIL_SERVICE_ERROR]: "Email could not be sent at this time.",
  [ErrorCode.RATE_LIMIT_EXCEEDED]: "Too many requests. Please wait before trying again.",
  [ErrorCode.SUSPICIOUS_ACTIVITY]: "Suspicious activity detected. Please contact support.",
  [ErrorCode.INTERNAL_ERROR]: "Something went wrong. Please try again later.",
  [ErrorCode.TIMEOUT]: "Request timed out. Please try again.",
  [ErrorCode.MAINTENANCE_MODE]: "The system is currently under maintenance.",
};

// Sensitive patterns that should never be exposed to users
export const SENSITIVE_PATTERNS = [
  /password/i,
  /secret/i,
  /token/i,
  /key/i,
  /credential/i,
  /auth/i,
  /session/i,
  /database/i,
  /connection/i,
  /environment/i,
  /config/i,
];
