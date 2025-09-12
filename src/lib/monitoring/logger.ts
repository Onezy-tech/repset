export enum LogLevel {
    DEBUG = 'debug',
    INFO = 'info',
    WARN = 'warn',
    ERROR = 'error',
}

export interface LogContext {
    userId?: string;
    sessionId?: string;
    requestId?: string;
    operation?: string;
    duration?: number;
    metadata?: Record<string, any>;
    // Additional monitoring-specific properties
    cacheOperation?: string;
    cacheKey?: string;
    cacheHit?: boolean;
    activity?: string;
    method?: string;
    endpoint?: string;
    statusCode?: number;
    service?: string;
    success?: boolean;
    threshold?: number;
    pageName?: string;
    loadTime?: number;
    exerciseId?: string;
    exerciseName?: string;
    filterType?: string;
    filterValue?: string;
    resultCount?: number;
    query?: string;
    slowQueryAlert?: boolean;
    context?: any;
}

export interface LogEntry {
    timestamp: string;
    level: LogLevel;
    message: string;
    context: LogContext;
    error?: {
        name: string;
        message: string;
        stack?: string;
    };
}

class StructuredLogger {
    private readonly isDevelopment = process.env.NODE_ENV === 'development';

    private createLogEntry(
        level: LogLevel,
        message: string,
        context: LogContext = {},
        error?: Error
    ): LogEntry {
        return {
            timestamp: new Date().toISOString(),
            level,
            message,
            context,
            error: error ? {
                name: error.name,
                message: error.message,
                stack: error.stack,
            } : undefined,
        };
    }

    private output(entry: LogEntry) {
        if (this.isDevelopment) {
            // Pretty print for development
            const contextStr = Object.keys(entry.context).length > 0
                ? ` | Context: ${JSON.stringify(entry.context, null, 2)}`
                : '';

            const errorStr = entry.error
                ? ` | Error: ${entry.error.name}: ${entry.error.message}`
                : '';

            console.log(`[${entry.timestamp}] ${entry.level.toUpperCase()}: ${entry.message}${contextStr}${errorStr}`);

            if (entry.error?.stack) {
                console.log(entry.error.stack);
            }
        } else {
            // JSON format for production
            console.log(JSON.stringify(entry));
        }
    }

    debug(message: string, context?: LogContext) {
        this.output(this.createLogEntry(LogLevel.DEBUG, message, context));
    }

    info(message: string, context?: LogContext) {
        this.output(this.createLogEntry(LogLevel.INFO, message, context));
    }

    warn(message: string, context?: LogContext, error?: Error) {
        this.output(this.createLogEntry(LogLevel.WARN, message, context, error));
    }

    error(message: string, context?: LogContext, error?: Error) {
        this.output(this.createLogEntry(LogLevel.ERROR, message, context, error));
    }

    // Performance logging
    logPerformance(operation: string, duration: number, context?: LogContext) {
        const level = duration > 1000 ? LogLevel.WARN : LogLevel.INFO;
        const message = `Performance: ${operation} completed in ${duration.toFixed(2)}ms`;

        this.output(this.createLogEntry(level, message, {
            ...context,
            operation,
            duration,
        }));
    }

    // Cache logging
    logCacheOperation(operation: 'hit' | 'miss' | 'set' | 'invalidate', key: string, context?: LogContext) {
        this.debug(`Cache ${operation}: ${key}`, {
            ...context,
            cacheOperation: operation,
            cacheKey: key,
        });
    }

    // User activity logging
    logUserActivity(activity: string, userId: string, context?: LogContext) {
        this.info(`User activity: ${activity}`, {
            ...context,
            userId,
            activity,
        });
    }

    // API call logging
    logApiCall(
        method: string,
        endpoint: string,
        statusCode: number,
        duration: number,
        context?: LogContext
    ) {
        const level = statusCode >= 400 ? LogLevel.ERROR :
            statusCode >= 300 ? LogLevel.WARN :
                duration > 1000 ? LogLevel.WARN : LogLevel.INFO;

        const message = `API ${method} ${endpoint} - ${statusCode} (${duration.toFixed(2)}ms)`;

        this.output(this.createLogEntry(level, message, {
            ...context,
            method,
            endpoint,
            statusCode,
            duration,
        }));
    }

    // External API logging
    logExternalApiCall(
        service: string,
        endpoint: string,
        success: boolean,
        duration: number,
        context?: LogContext,
        error?: Error
    ) {
        const level = success ? LogLevel.INFO : LogLevel.ERROR;
        const status = success ? 'SUCCESS' : 'FAILED';
        const message = `External API ${service}${endpoint} - ${status} (${duration.toFixed(2)}ms)`;

        this.output(this.createLogEntry(level, message, {
            ...context,
            service,
            endpoint,
            duration,
            success,
        }, error));
    }
}

// Singleton instance
export const logger = new StructuredLogger();

// Logging middleware for tRPC
export function createLoggingContext(userId?: string, sessionId?: string, requestId?: string): LogContext {
    return {
        userId,
        sessionId,
        requestId: requestId || generateRequestId(),
    };
}

function generateRequestId(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// Error logging helper
export function logError(error: Error, context?: LogContext, message?: string) {
    logger.error(message || `Unhandled error: ${error.message}`, context, error);
}

// Performance logging decorator
export function withLogging<T extends any[], R>(
    operation: string,
    fn: (...args: T) => Promise<R>
) {
    return async (...args: T): Promise<R> => {
        const start = performance.now();
        const requestId = generateRequestId();

        logger.debug(`Starting operation: ${operation}`, { operation, requestId });

        try {
            const result = await fn(...args);
            const duration = performance.now() - start;

            logger.logPerformance(operation, duration, { requestId });

            return result;
        } catch (error) {
            const duration = performance.now() - start;

            logger.error(`Operation failed: ${operation}`, {
                operation,
                requestId,
                duration,
            }, error as Error);

            throw error;
        }
    };
}