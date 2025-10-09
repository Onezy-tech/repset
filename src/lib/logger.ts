/**
 * Simple logger utility to replace console statements
 * In production, this could be replaced with a more sophisticated logging solution
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: any;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';
  private logLevel = process.env.LOG_LEVEL || 'info';

  private shouldLog(level: LogLevel): boolean {
    const levels = ['debug', 'info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(this.logLevel);
    const messageLevelIndex = levels.indexOf(level);
    return messageLevelIndex >= currentLevelIndex;
  }

  private formatMessage(level: LogLevel, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString();
    const contextStr = context ? ` ${JSON.stringify(context)}` : '';
    return `[${timestamp}] ${level.toUpperCase()}: ${message}${contextStr}`;
  }

  debug(message: string, context?: LogContext): void {
    if (this.isDevelopment && this.shouldLog('debug')) {
      );
    }
  }

  info(message: string, context?: LogContext): void {
    );
  }

  warn(message: string, context?: LogContext): void {
    );
  }

  error(message: string, error?: Error | unknown, context?: LogContext): void {
    const errorContext = {
      ...context,
      ...(error instanceof Error && {
        error: error.message,
        stack: error.stack,
      }),
      ...(error && typeof error === 'object' && error !== null && !(error instanceof Error) ? {
        errorDetails: error,
      } : {}),
    };
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(this.formatMessage('error', message, errorContext));
  }

  log(message: string, context?: LogContext): void {
    this.info(message, context);
  }
}

export const logger = new Logger();