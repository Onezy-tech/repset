/**
 * Enhanced error logging system with categorization and context
 * Integrates with the error categorizer to provide detailed logging
 */

import { ErrorActionability, ErrorCategorizer, ErrorCategory, type CategorizedError } from './error-categorizer';
import { ErrorSeverity, type ErrorContext } from './error-types';

export interface LogEntry {
    id: string;
    timestamp: Date;
    level: LogLevel;
    categorizedError: CategorizedError;
    context?: ErrorContext;
    stackTrace?: string;
    userAgent?: string;
    url?: string;
    userId?: string;
    sessionId?: string;
    requestId?: string;
    environment: 'development' | 'production' | 'test';
}

export enum LogLevel {
    DEBUG = 'DEBUG',
    INFO = 'INFO',
    WARN = 'WARN',
    ERROR = 'ERROR',
    CRITICAL = 'CRITICAL'
}

export interface ErrorGroup {
    id: string;
    signature: string;
    count: number;
    firstSeen: Date;
    lastSeen: Date;
    errors: LogEntry[];
    category: ErrorCategory;
    severity: ErrorSeverity;
}

export interface LoggingOptions {
    includeStackTrace?: boolean;
    includeUserAgent?: boolean;
    includeUrl?: boolean;
    groupSimilarErrors?: boolean;
    maxGroupSize?: number;
    suppressInDevelopment?: boolean;
}

export class EnhancedErrorLogger {
    private static instance: EnhancedErrorLogger;
    private errorGroups: Map<string, ErrorGroup> = new Map();
    private logEntries: LogEntry[] = [];
    private maxLogEntries = 1000;
    private environment: 'development' | 'production' | 'test';

    private constructor() {
        this.environment = process.env.NODE_ENV as 'development' | 'production' | 'test' || 'development';
    }

    static getInstance(): EnhancedErrorLogger {
        if (!EnhancedErrorLogger.instance) {
            EnhancedErrorLogger.instance = new EnhancedErrorLogger();
        }
        return EnhancedErrorLogger.instance;
    }

    /**
     * Log an error with full categorization and context
     */
    logError(
        error: Error | string,
        context?: ErrorContext,
        options: LoggingOptions = {}
    ): LogEntry {
        const {
            includeStackTrace = true,
            includeUserAgent = true,
            includeUrl = true,
            groupSimilarErrors = true,
            maxGroupSize = 50,
            suppressInDevelopment = false
        } = options;

        // Categorize the error
        const categorizedError = ErrorCategorizer.categorizeError(error, context);

        // Check if we should suppress this error in development
        if (suppressInDevelopment &&
            this.environment === 'development' &&
            ErrorCategorizer.shouldSuppressInDevelopment(categorizedError)) {
            return this.createLogEntry(categorizedError, context, options);
        }

        // Create log entry
        const logEntry = this.createLogEntry(categorizedError, context, options);

        // Group similar errors if enabled
        if (groupSimilarErrors) {
            this.groupError(logEntry, maxGroupSize);
        }

        // Add to log entries
        this.addLogEntry(logEntry);

        // Log to console with appropriate level
        this.logToConsole(logEntry);

        // Log to external services in production
        if (this.environment === 'production') {
            this.logToExternalServices(logEntry);
        }

        return logEntry;
    }

    /**
     * Log tRPC-specific errors with operation context
     */
    logTRPCError(
        error: Error | string,
        operation: string,
        input?: any,
        duration?: number,
        context?: ErrorContext
    ): LogEntry {
        const enhancedContext: ErrorContext = {
            ...context,
            source: 'trpc',
            operation,
            duration,
            input: this.sanitizeInput(input)
        };

        return this.logError(error, enhancedContext, {
            includeStackTrace: true,
            groupSimilarErrors: true
        });
    }

    /**
     * Log timeout-specific errors
     */
    logTimeoutError(
        operation: string,
        duration: number,
        url?: string,
        retryAttempt?: number,
        context?: ErrorContext
    ): LogEntry {
        const timeoutError = `Operation '${operation}' timed out after ${duration}ms`;
        const enhancedContext: ErrorContext = {
            ...context,
            type: 'timeout',
            operation,
            duration,
            url,
            retryAttempt
        };

        return this.logError(timeoutError, enhancedContext);
    }

    /**
     * Log CSP violation errors
     */
    logCSPViolation(
        blockedURI: string,
        violatedDirective: string,
        originalPolicy: string,
        documentURI?: string,
        context?: ErrorContext
    ): LogEntry {
        const cspError = `CSP violation: ${violatedDirective} blocked ${blockedURI}`;
        const enhancedContext: ErrorContext = {
            ...context,
            type: 'csp-violation',
            cspViolation: {
                blockedURI,
                violatedDirective,
                originalPolicy,
                documentURI
            }
        };

        return this.logError(cspError, enhancedContext);
    }

    /**
     * Log Maps API errors
     */
    logMapsAPIError(
        error: Error | string,
        endpoint?: string,
        apiKey?: string,
        statusCode?: number,
        context?: ErrorContext
    ): LogEntry {
        const enhancedContext: ErrorContext = {
            ...context,
            source: 'maps-api',
            mapsAPI: {
                endpoint,
                apiKey: apiKey ? this.maskApiKey(apiKey) : undefined,
                statusCode
            }
        };

        return this.logError(error, enhancedContext);
    }

    /**
     * Get error statistics for monitoring
     */
    getErrorStats(): {
        totalErrors: number;
        errorsByCategory: Record<ErrorCategory, number>;
        errorsBySeverity: Record<ErrorSeverity, number>;
        errorsByActionability: Record<ErrorActionability, number>;
        topErrorGroups: ErrorGroup[];
        recentErrors: LogEntry[];
    } {
        const errorsByCategory = {} as Record<ErrorCategory, number>;
        const errorsBySeverity = {} as Record<ErrorSeverity, number>;
        const errorsByActionability = {} as Record<ErrorActionability, number>;

        // Initialize counters
        Object.values(ErrorCategory).forEach(category => {
            errorsByCategory[category] = 0;
        });
        Object.values(ErrorSeverity).forEach(severity => {
            errorsBySeverity[severity] = 0;
        });
        Object.values(ErrorActionability).forEach(actionability => {
            errorsByActionability[actionability] = 0;
        });

        // Count errors
        this.logEntries.forEach(entry => {
            errorsByCategory[entry.categorizedError.category]++;
            errorsBySeverity[entry.categorizedError.severity]++;
            errorsByActionability[entry.categorizedError.actionability]++;
        });

        // Get top error groups by count
        const topErrorGroups = Array.from(this.errorGroups.values())
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);

        // Get recent errors (last 50)
        const recentErrors = this.logEntries
            .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
            .slice(0, 50);

        return {
            totalErrors: this.logEntries.length,
            errorsByCategory,
            errorsBySeverity,
            errorsByActionability,
            topErrorGroups,
            recentErrors
        };
    }

    /**
     * Get errors by category
     */
    getErrorsByCategory(category: ErrorCategory): LogEntry[] {
        return this.logEntries.filter(entry =>
            entry.categorizedError.category === category
        );
    }

    /**
     * Get actionable errors for developers
     */
    getActionableErrors(): LogEntry[] {
        return this.logEntries.filter(entry =>
            entry.categorizedError.actionability === ErrorActionability.ACTIONABLE
        );
    }

    /**
     * Clear old log entries to prevent memory leaks
     */
    clearOldEntries(maxAge: number = 24 * 60 * 60 * 1000): void {
        const cutoff = new Date(Date.now() - maxAge);
        this.logEntries = this.logEntries.filter(entry =>
            entry.timestamp > cutoff
        );

        // Also clean up error groups
        for (const [signature, group] of this.errorGroups.entries()) {
            group.errors = group.errors.filter(error =>
                error.timestamp > cutoff
            );

            if (group.errors.length === 0) {
                this.errorGroups.delete(signature);
            } else {
                group.count = group.errors.length;
                group.lastSeen = new Date(Math.max(...group.errors.map(e => e.timestamp.getTime())));
            }
        }
    }

    /**
     * Export logs for external analysis
     */
    exportLogs(format: 'json' | 'csv' = 'json'): string {
        if (format === 'csv') {
            return this.exportAsCSV();
        }
        return JSON.stringify(this.logEntries, null, 2);
    }

    private createLogEntry(
        categorizedError: CategorizedError,
        context?: ErrorContext,
        options: LoggingOptions = {}
    ): LogEntry {
        const {
            includeStackTrace = true,
            includeUserAgent = true,
            includeUrl = true
        } = options;

        const logEntry: LogEntry = {
            id: this.generateLogId(),
            timestamp: new Date(),
            level: this.mapSeverityToLogLevel(categorizedError.severity),
            categorizedError,
            context,
            environment: this.environment
        };

        // Add stack trace if available and requested
        if (includeStackTrace && categorizedError.originalError instanceof Error) {
            logEntry.stackTrace = categorizedError.originalError.stack;
        }

        // Add browser context if available
        if (typeof window !== 'undefined') {
            if (includeUserAgent) {
                logEntry.userAgent = navigator.userAgent;
            }
            if (includeUrl) {
                logEntry.url = window.location.href;
            }
        }

        // Add context properties
        if (context) {
            logEntry.userId = context.userId;
            logEntry.requestId = context.requestId;
        }

        return logEntry;
    }

    private groupError(logEntry: LogEntry, maxGroupSize: number): void {
        const signature = this.generateErrorSignature(logEntry.categorizedError);

        let group = this.errorGroups.get(signature);
        if (!group) {
            group = {
                id: this.generateGroupId(),
                signature,
                count: 0,
                firstSeen: logEntry.timestamp,
                lastSeen: logEntry.timestamp,
                errors: [],
                category: logEntry.categorizedError.category,
                severity: logEntry.categorizedError.severity
            };
            this.errorGroups.set(signature, group);
        }

        // Add error to group (with size limit)
        if (group.errors.length < maxGroupSize) {
            group.errors.push(logEntry);
        }

        group.count++;
        group.lastSeen = logEntry.timestamp;
    }

    private generateErrorSignature(error: CategorizedError): string {
        // Create a signature based on error category, message pattern, and source
        const messagePattern = error.message
            .replace(/\d+/g, 'N') // Replace numbers with N
            .replace(/['"]/g, '') // Remove quotes
            .replace(/https?:\/\/[^\s]+/g, 'URL') // Replace URLs
            .substring(0, 100); // Limit length

        return `${error.category}:${messagePattern}:${error.source || 'unknown'}`;
    }

    private addLogEntry(logEntry: LogEntry): void {
        this.logEntries.push(logEntry);

        // Maintain max log entries limit
        if (this.logEntries.length > this.maxLogEntries) {
            this.logEntries = this.logEntries.slice(-this.maxLogEntries);
        }
    }

    private logToConsole(logEntry: LogEntry): void {
        const { categorizedError, context, stackTrace } = logEntry;
        const timestamp = logEntry.timestamp.toISOString();

        const logData = {
            category: categorizedError.category,
            severity: categorizedError.severity,
            actionability: categorizedError.actionability,
            message: categorizedError.message,
            suggestions: categorizedError.suggestions,
            context,
            stackTrace: stackTrace?.split('\n').slice(0, 10).join('\n') // Limit stack trace
        };

        switch (logEntry.level) {
            case LogLevel.DEBUG:
                console.debug(`[${timestamp}] ${categorizedError.message}`, logData);
                break;
            case LogLevel.INFO:
                console.info(`[${timestamp}] ${categorizedError.message}`, logData);
                break;
            case LogLevel.WARN:
                console.warn(`[${timestamp}] ${categorizedError.message}`, logData);
                break;
            case LogLevel.ERROR:
                console.error(`[${timestamp}] ${categorizedError.message}`, logData);
                break;
            case LogLevel.CRITICAL:
                console.error(`[${timestamp}] CRITICAL: ${categorizedError.message}`, logData);
                break;
        }
    }

    private logToExternalServices(logEntry: LogEntry): void {
        // In production, you would send logs to external services like:
        // - Sentry
        // - LogRocket
        // - DataDog
        // - Custom logging endpoint

        // For now, we'll just prepare the data structure
        const externalLogData = {
            timestamp: logEntry.timestamp.toISOString(),
            level: logEntry.level,
            category: logEntry.categorizedError.category,
            severity: logEntry.categorizedError.severity,
            message: logEntry.categorizedError.message,
            context: logEntry.context,
            stackTrace: logEntry.stackTrace,
            userAgent: logEntry.userAgent,
            url: logEntry.url,
            userId: logEntry.userId,
            requestId: logEntry.requestId,
            environment: logEntry.environment
        };

        // TODO: Implement actual external logging
        // Example: sendToSentry(externalLogData);
    }

    private mapSeverityToLogLevel(severity: ErrorSeverity): LogLevel {
        switch (severity) {
            case ErrorSeverity.LOW:
                return LogLevel.INFO;
            case ErrorSeverity.MEDIUM:
                return LogLevel.WARN;
            case ErrorSeverity.HIGH:
                return LogLevel.ERROR;
            case ErrorSeverity.CRITICAL:
                return LogLevel.CRITICAL;
            default:
                return LogLevel.ERROR;
        }
    }

    private sanitizeInput(input: any): any {
        if (!input) return input;

        // Remove sensitive data from input
        const sanitized = { ...input };
        const sensitiveFields = ['password', 'token', 'apiKey', 'secret', 'key'];

        for (const field of sensitiveFields) {
            if (sanitized[field]) {
                sanitized[field] = '[REDACTED]';
            }
        }

        return sanitized;
    }

    private maskApiKey(apiKey: string): string {
        if (apiKey.length <= 8) return '[REDACTED]';
        return apiKey.substring(0, 4) + '...' + apiKey.substring(apiKey.length - 4);
    }

    private generateLogId(): string {
        return `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    private generateGroupId(): string {
        return `group_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    private exportAsCSV(): string {
        const headers = [
            'timestamp',
            'level',
            'category',
            'severity',
            'actionability',
            'message',
            'source',
            'userId',
            'requestId',
            'url'
        ];

        const rows = this.logEntries.map(entry => [
            entry.timestamp.toISOString(),
            entry.level,
            entry.categorizedError.category,
            entry.categorizedError.severity,
            entry.categorizedError.actionability,
            `"${entry.categorizedError.message.replace(/"/g, '""')}"`,
            entry.categorizedError.source || '',
            entry.userId || '',
            entry.requestId || '',
            entry.url || ''
        ]);

        return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    }
}

// Singleton instance
export const errorLogger = EnhancedErrorLogger.getInstance();

// Convenience functions
export function logError(
    error: Error | string,
    context?: ErrorContext,
    options?: LoggingOptions
): LogEntry {
    return errorLogger.logError(error, context, options);
}

export function logTRPCError(
    error: Error | string,
    operation: string,
    input?: any,
    duration?: number,
    context?: ErrorContext
): LogEntry {
    return errorLogger.logTRPCError(error, operation, input, duration, context);
}

export function logTimeoutError(
    operation: string,
    duration: number,
    url?: string,
    retryAttempt?: number,
    context?: ErrorContext
): LogEntry {
    return errorLogger.logTimeoutError(operation, duration, url, retryAttempt, context);
}

export function logCSPViolation(
    blockedURI: string,
    violatedDirective: string,
    originalPolicy: string,
    documentURI?: string,
    context?: ErrorContext
): LogEntry {
    return errorLogger.logCSPViolation(
        blockedURI,
        violatedDirective,
        originalPolicy,
        documentURI,
        context
    );
}

export function logMapsAPIError(
    error: Error | string,
    endpoint?: string,
    apiKey?: string,
    statusCode?: number,
    context?: ErrorContext
): LogEntry {
    return errorLogger.logMapsAPIError(error, endpoint, apiKey, statusCode, context);
}