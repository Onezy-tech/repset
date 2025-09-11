/**
 * Error Reporting and Logging System
 * Provides comprehensive error tracking and reporting for workout applications
 */

import { logger } from '@/lib/monitoring/logger';
import type { ErrorContext } from '@/types/workout';
import { ErrorSeverity, WorkoutError, WorkoutErrorCode } from '@/types/workout';
import { ErrorInfo } from 'react';

// =====================================
// Error Reporting Configuration
// =====================================

interface ErrorReportingConfig {
    enableConsoleLogging: boolean;
    enableRemoteLogging: boolean;
    enableUserNotification: boolean;
    maxErrorsPerSession: number;
    errorCooldownMs: number;
}

const DEFAULT_CONFIG: ErrorReportingConfig = {
    enableConsoleLogging: true,
    enableRemoteLogging: process.env.NODE_ENV === 'production',
    enableUserNotification: true,
    maxErrorsPerSession: 50,
    errorCooldownMs: 5000, // 5 seconds
};

// =====================================
// Error Reporting Manager
// =====================================

class ErrorReportingManager {
    private config: ErrorReportingConfig;
    private errorCount: number = 0;
    private lastErrorTime: number = 0;
    private reportedErrors: Set<string> = new Set();

    constructor(config: Partial<ErrorReportingConfig> = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };
    }

    /**
     * Report a workout error with comprehensive logging
     */
    reportError(
        error: WorkoutError | Error,
        context?: ErrorContext,
        errorInfo?: ErrorInfo,
        component?: string
    ): void {
        const now = Date.now();

        // Check rate limiting
        if (this.shouldSkipError(error, now)) {
            return;
        }

        // Convert to WorkoutError if needed
        const workoutError = error instanceof WorkoutError ? error : this.normalizeError(error);

        // Update tracking
        this.errorCount++;
        this.lastErrorTime = now;
        this.reportedErrors.add(workoutError.errorId);

        // Log to console if enabled
        if (this.config.enableConsoleLogging) {
            this.logToConsole(workoutError, context, errorInfo, component);
        }

        // Log to structured logger
        this.logToStructuredLogger(workoutError, context, errorInfo, component);

        // Send to remote logging service if enabled
        if (this.config.enableRemoteLogging) {
            this.logToRemoteService(workoutError, context, errorInfo, component);
        }

        // Show user notification if enabled
        if (this.config.enableUserNotification) {
            this.notifyUser(workoutError);
        }
    }

    /**
     * Report a React error boundary catch
     */
    reportBoundaryError(
        error: Error,
        errorInfo: ErrorInfo,
        boundaryLevel: 'page' | 'section' | 'component',
        componentName?: string
    ): void {
        const context: ErrorContext = {
            operation: 'react_error_boundary',
            timestamp: new Date(),
        };

        this.reportError(error, context, errorInfo, `${boundaryLevel}:${componentName || 'unknown'}`);
    }

    /**
     * Get error reporting statistics
     */
    getStats(): {
        errorCount: number;
        lastErrorTime: number;
        uniqueErrors: number;
        isRateLimited: boolean;
    } {
        return {
            errorCount: this.errorCount,
            lastErrorTime: this.lastErrorTime,
            uniqueErrors: this.reportedErrors.size,
            isRateLimited: this.errorCount >= this.config.maxErrorsPerSession,
        };
    }

    /**
     * Reset error tracking (useful for new sessions)
     */
    reset(): void {
        this.errorCount = 0;
        this.lastErrorTime = 0;
        this.reportedErrors.clear();
    }

    // =====================================
    // Private Methods
    // =====================================

    private shouldSkipError(error: Error, now: number): boolean {
        // Rate limiting
        if (this.errorCount >= this.config.maxErrorsPerSession) {
            return true;
        }

        // Cooldown period
        if (now - this.lastErrorTime < this.config.errorCooldownMs) {
            return true;
        }

        return false;
    }

    private normalizeError(error: Error): WorkoutError {
        // This would typically convert a generic Error to a WorkoutError
        // For now, we'll create a basic WorkoutError wrapper
        return new WorkoutError(
            WorkoutErrorCode.GENERIC_ERROR,
            error.message || 'An unexpected error occurred',
            false, // retryable
            undefined, // retryAfter
            ErrorSeverity.MEDIUM, // severity
            undefined, // context
            [] // recoveryActions
        );
    }

    private logToConsole(
        error: WorkoutError,
        context?: ErrorContext,
        errorInfo?: ErrorInfo,
        component?: string
    ): void {
        console.group(`🚨 Workout Error: ${error.code || 'UNKNOWN'}`);
        console.error('Error:', error);
        if (context) console.log('Context:', context);
        if (errorInfo) console.log('React Error Info:', errorInfo);
        if (component) console.log('Component:', component);
        console.log('Error ID:', error.errorId);
        console.log('Timestamp:', error.timestamp);
        console.groupEnd();
    }

    private logToStructuredLogger(
        error: WorkoutError,
        context?: ErrorContext,
        errorInfo?: ErrorInfo,
        component?: string
    ): void {
        logger.error('Workout error reported', {
            operation: context?.operation || 'error_report',
            metadata: {
                errorId: error.errorId,
                code: error.code,
                severity: error.severity,
                retryable: error.retryable,
                component,
                componentStack: errorInfo?.componentStack,
                userMessage: error.getUserMessage(),
                context,
            }
        }, error as Error);
    }

    private logToRemoteService(
        error: WorkoutError,
        context?: ErrorContext,
        errorInfo?: ErrorInfo,
        component?: string
    ): void {
        // In a real application, this would send to a service like Sentry, LogRocket, etc.
        const payload = {
            errorId: error.errorId,
            timestamp: error.timestamp.toISOString(),
            code: error.code,
            message: error.message,
            severity: error.severity,
            retryable: error.retryable,
            userMessage: error.getUserMessage(),
            context,
            component,
            componentStack: errorInfo?.componentStack,
            userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : undefined,
            url: typeof window !== 'undefined' ? window.location.href : undefined,
            userId: context?.userId,
            sessionId: context?.sessionId,
        };

        // TODO: Send to remote logging service
        console.log('Would send to remote service:', payload);
    }

    private notifyUser(error: WorkoutError): void {
        // In a real application, this might show a toast notification
        if (error.severity === 'HIGH' || error.severity === 'CRITICAL') {
            console.log(`Would notify user: ${error.getUserMessage()}`);
        }
    }
}

// =====================================
// Singleton Instance and Utilities
// =====================================

export const errorReporter = new ErrorReportingManager();

/**
 * Convenience function to report errors
 */
export function reportError(
    error: WorkoutError | Error,
    context?: ErrorContext,
    errorInfo?: ErrorInfo,
    component?: string
): void {
    errorReporter.reportError(error, context, errorInfo, component);
}

/**
 * Convenience function to report boundary errors
 */
export function reportBoundaryError(
    error: Error,
    errorInfo: ErrorInfo,
    boundaryLevel: 'page' | 'section' | 'component',
    componentName?: string
): void {
    errorReporter.reportBoundaryError(error, errorInfo, boundaryLevel, componentName);
}

/**
 * Hook to get error reporting utilities
 */
export function useErrorReporting() {
    return {
        reportError: (error: WorkoutError | Error, context?: ErrorContext) =>
            errorReporter.reportError(error, context),
        getStats: () => errorReporter.getStats(),
        reset: () => errorReporter.reset(),
    };
}