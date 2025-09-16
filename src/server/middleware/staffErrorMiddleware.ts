/**
 * Staff Management Error Middleware
 * Comprehensive error handling middleware for staff management operations
 */

import { logger } from '@/lib/logger';
import {
    AttendanceError,
    PayrollError,
    PermissionError,
    StaffErrorCode,
    StaffManagementError,
    ValidationError,
    ValidationErrorCode
} from '@/types/staff-errors';
import { TRPCError } from '@trpc/server';
import { ZodError } from 'zod';
import { protectedProcedure } from '../trpc';

// ============================================================================
// Error Context Interface
// ============================================================================

interface ErrorContext {
    operationName: string;
    userId?: string;
    gymId?: string;
    staffId?: string;
    requestId?: string;
    userAgent?: string;
    ip?: string;
    timestamp: Date;
}

// ============================================================================
// Error Logging Functions
// ============================================================================

/**
 * Logs staff management errors with appropriate context
 */
function logStaffError(error: Error, context: ErrorContext): void {
    const logContext = {
        ...context,
        errorType: error.constructor.name,
        errorCode: (error as any).code,
        errorContext: (error as any).context
    };

    if (error instanceof StaffManagementError) {
        logger.error(`Staff Management Error: ${error.message}`, logContext);
    } else if (error instanceof AttendanceError) {
        logger.error(`Attendance Error: ${error.message}`, logContext);
    } else if (error instanceof PayrollError) {
        logger.error(`Payroll Error: ${error.message}`, logContext);
    } else if (error instanceof ValidationError) {
        logger.warn(`Validation Error: ${error.message}`, logContext);
    } else if (error instanceof PermissionError) {
        logger.warn(`Permission Error: ${error.message}`, logContext);
    } else {
        logger.error(`Unexpected Staff Error: ${error.message}`, logContext);
    }
}

/**
 * Logs error metrics for monitoring
 */
function logErrorMetrics(error: Error, context: ErrorContext): void {
    // Here you would integrate with your metrics/monitoring service
    try {
        const metrics = {
            errorType: error.constructor.name,
            errorCode: (error as any).code,
            operationName: context.operationName,
            userId: context.userId,
            gymId: context.gymId,
            timestamp: context.timestamp.toISOString()
        };

        // Example integration point for metrics reporting
        if (typeof process !== 'undefined' && process.env.METRICS_ENDPOINT) {
            // Send metrics to your monitoring service
        }
    } catch (metricsError) {
        logger.error('Failed to log error metrics', { error: metricsError });
    }
}

// ============================================================================
// Error Mapping Functions
// ============================================================================

/**
 * Maps staff management errors to appropriate HTTP status codes
 */
function getStaffErrorHttpStatus(error: StaffManagementError): number {
    switch (error.code) {
        case StaffErrorCode.STAFF_NOT_FOUND:
        case StaffErrorCode.ROLE_NOT_FOUND:
            return 404;

        case StaffErrorCode.STAFF_ALREADY_EXISTS:
        case StaffErrorCode.DUPLICATE_EMPLOYEE_ID:
        case StaffErrorCode.INVALID_STATUS_TRANSITION:
        case StaffErrorCode.CANNOT_MODIFY_TERMINATED_STAFF:
            return 409;

        case StaffErrorCode.INSUFFICIENT_PERMISSIONS:
        case StaffErrorCode.ADMIN_ROLE_NOT_ALLOWED:
            return 403;

        default:
            return 400;
    }
}

/**
 * Sanitizes error messages for client consumption
 */
function sanitizeErrorMessage(error: Error, isDevelopment: boolean): string {
    // In development, show full error details
    if (isDevelopment) {
        return error.message;
    }

    // In production, sanitize sensitive information
    if (error instanceof StaffManagementError ||
        error instanceof AttendanceError ||
        error instanceof PayrollError ||
        error instanceof ValidationError ||
        error instanceof PermissionError) {
        return error.message; // These are already user-friendly
    }

    // For unexpected errors, return generic message in production
    return 'An unexpected error occurred. Please try again or contact support.';
}

// ============================================================================
// Main Error Handling Functions
// ============================================================================

/**
 * Creates a staff-aware procedure with error handling
 */
export const createStaffProcedure = (operationName: string) => {
    return protectedProcedure
        .use(async ({ next, ctx }) => {
            const startTime = Date.now();
            const context: ErrorContext = {
                operationName,
                userId: ctx.user?.id,
                requestId: ctx.requestId,
                timestamp: new Date()
            };

            try {
                const result = await next();

                // Log successful operations for monitoring
                const duration = Date.now() - startTime;
                logger.info(`Staff operation completed: ${operationName}`, {
                    ...context,
                    duration,
                    success: true
                });

                return result;
            } catch (error) {
                const duration = Date.now() - startTime;
                const enhancedContext = {
                    ...context,
                    duration,
                    success: false
                };

                // Handle Zod validation errors
                if (error instanceof ZodError) {
                    const validationError = new ValidationError(
                        'Input validation failed',
                        'input',
                        ValidationErrorCode.CUSTOM_VALIDATION,
                        { zodErrors: error.errors }
                    );

                    logStaffError(validationError, enhancedContext);
                    logErrorMetrics(validationError, enhancedContext);

                    throw new TRPCError({
                        code: 'BAD_REQUEST',
                        message: sanitizeErrorMessage(validationError, process.env.NODE_ENV === 'development'),
                        cause: validationError
                    });
                }

                // Handle staff management specific errors
                if (error instanceof StaffManagementError) {
                    logStaffError(error, enhancedContext);
                    logErrorMetrics(error, enhancedContext);

                    const statusCode = getStaffErrorHttpStatus(error);
                    const trpcCode = statusCode === 404 ? 'NOT_FOUND' :
                        statusCode === 409 ? 'CONFLICT' :
                            statusCode === 403 ? 'FORBIDDEN' : 'BAD_REQUEST';

                    throw new TRPCError({
                        code: trpcCode,
                        message: sanitizeErrorMessage(error, process.env.NODE_ENV === 'development'),
                        cause: error
                    });
                }

                // Handle other staff errors
                if (error instanceof AttendanceError ||
                    error instanceof PayrollError ||
                    error instanceof ValidationError ||
                    error instanceof PermissionError) {
                    logStaffError(error, enhancedContext);
                    logErrorMetrics(error, enhancedContext);

                    const trpcCode = error instanceof PermissionError ? 'FORBIDDEN' : 'BAD_REQUEST';

                    throw new TRPCError({
                        code: trpcCode,
                        message: sanitizeErrorMessage(error, process.env.NODE_ENV === 'development'),
                        cause: error
                    });
                }

                // Handle unexpected errors
                logStaffError(error as Error, enhancedContext);
                logErrorMetrics(error as Error, enhancedContext);

                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: sanitizeErrorMessage(error as Error, process.env.NODE_ENV === 'development'),
                    cause: error
                });
            }
        });
};

/**
 * Wraps service functions with error handling
 */
export async function withStaffErrorHandling<T>(
    operation: () => Promise<T>,
    context: Partial<ErrorContext>
): Promise<T> {
    const fullContext: ErrorContext = {
        operationName: 'unknown',
        timestamp: new Date(),
        ...context
    };

    try {
        return await operation();
    } catch (error) {
        logStaffError(error as Error, fullContext);
        logErrorMetrics(error as Error, fullContext);
        throw error;
    }
}