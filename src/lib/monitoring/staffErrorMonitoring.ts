/**
 * Staff Error Monitoring and Logging System
 * Comprehensive monitoring, alerting, and analytics for staff management errors
 */

import { logger } from '@/lib/logger';
import {
    AttendanceError,
    AttendanceErrorCode,
    PayrollError,
    PayrollErrorCode,
    PermissionError,
    StaffErrorCode,
    StaffManagementError,
    ValidationError
} from '@/types/staff-errors';

// ============================================================================
// Types and Interfaces
// ============================================================================

interface ErrorMetrics {
    errorType: string;
    errorCode: string;
    operationName: string;
    userId?: string;
    gymId?: string;
    staffId?: string;
    timestamp: Date;
    duration?: number;
    userAgent?: string;
    ip?: string;
    severity: ErrorSeverity;
    context?: Record<string, any>;
}

enum ErrorSeverity {
    LOW = 'low',
    MEDIUM = 'medium',
    HIGH = 'high',
    CRITICAL = 'critical'
}

interface ErrorPattern {
    errorType: string;
    errorCode?: string;
    threshold: number;
    timeWindow: number; // in minutes
    severity: ErrorSeverity;
}

interface AlertConfig {
    enabled: boolean;
    webhookUrl?: string;
    emailRecipients?: string[];
    slackChannel?: string;
    discordWebhook?: string;
}

// ============================================================================
// Error Monitoring Class
// ============================================================================

export class StaffErrorMonitor {
    private errorBuffer: ErrorMetrics[] = [];
    private alertPatterns: ErrorPattern[] = [];
    private alertConfig: AlertConfig;
    private bufferSize = 1000;
    private flushInterval = 60000; // 1 minute
    private flushTimer?: NodeJS.Timeout;

    constructor(alertConfig: AlertConfig = { enabled: false }) {
        this.alertConfig = alertConfig;
        this.initializeDefaultPatterns();
        this.startPeriodicFlush();
    }

    /**
     * Initialize default error patterns for monitoring
     */
    private initializeDefaultPatterns(): void {
        this.alertPatterns = [
            // Critical payroll errors
            {
                errorType: 'PayrollError',
                errorCode: PayrollErrorCode.CALCULATION_FAILED,
                threshold: 3,
                timeWindow: 15,
                severity: ErrorSeverity.CRITICAL
            },
            {
                errorType: 'PayrollError',
                errorCode: PayrollErrorCode.DEDUCTION_EXCEEDS_SALARY,
                threshold: 1,
                timeWindow: 5,
                severity: ErrorSeverity.HIGH
            },

            // High-frequency attendance errors
            {
                errorType: 'AttendanceError',
                errorCode: AttendanceErrorCode.DUPLICATE_CHECK_IN,
                threshold: 10,
                timeWindow: 30,
                severity: ErrorSeverity.MEDIUM
            },
            {
                errorType: 'AttendanceError',
                errorCode: AttendanceErrorCode.OVERLAPPING_ATTENDANCE,
                threshold: 5,
                timeWindow: 15,
                severity: ErrorSeverity.HIGH
            },

            // Staff management errors
            {
                errorType: 'StaffManagementError',
                errorCode: StaffErrorCode.INSUFFICIENT_PERMISSIONS,
                threshold: 20,
                timeWindow: 60,
                severity: ErrorSeverity.MEDIUM
            },
            {
                errorType: 'StaffManagementError',
                errorCode: StaffErrorCode.INVALID_EMPLOYMENT_DETAILS,
                threshold: 15,
                timeWindow: 30,
                severity: ErrorSeverity.MEDIUM
            },

            // Validation errors (high frequency might indicate UI issues)
            {
                errorType: 'ValidationError',
                threshold: 50,
                timeWindow: 30,
                severity: ErrorSeverity.MEDIUM
            },

            // Permission errors (potential security issues)
            {
                errorType: 'PermissionError',
                threshold: 25,
                timeWindow: 15,
                severity: ErrorSeverity.HIGH
            }
        ];
    }

    /**
     * Log an error with monitoring context
     */
    public logError(
        error: Error,
        context: {
            operationName: string;
            userId?: string;
            gymId?: string;
            staffId?: string;
            duration?: number;
            userAgent?: string;
            ip?: string;
            additionalContext?: Record<string, any>;
        }
    ): void {
        const metrics: ErrorMetrics = {
            errorType: error.constructor.name,
            errorCode: this.getErrorCode(error),
            operationName: context.operationName,
            userId: context.userId,
            gymId: context.gymId,
            staffId: context.staffId,
            timestamp: new Date(),
            duration: context.duration,
            userAgent: context.userAgent,
            ip: context.ip,
            severity: this.calculateErrorSeverity(error),
            context: {
                message: error.message,
                stack: error.stack,
                ...context.additionalContext
            }
        };

        // Add to buffer
        this.errorBuffer.push(metrics);

        // Check for alert patterns
        this.checkAlertPatterns(metrics);

        // Log to console/file
        this.logToConsole(metrics);

        // Trim buffer if needed
        if (this.errorBuffer.length > this.bufferSize) {
            this.errorBuffer = this.errorBuffer.slice(-this.bufferSize);
        }
    }

    /**
     * Get error code from error instance
     */
    private getErrorCode(error: Error): string {
        if (error instanceof StaffManagementError ||
            error instanceof AttendanceError ||
            error instanceof PayrollError ||
            error instanceof ValidationError ||
            error instanceof PermissionError) {
            return (error as any).code || 'UNKNOWN';
        }
        return 'UNKNOWN';
    }

    /**
     * Calculate error severity based on error type and code
     */
    private calculateErrorSeverity(error: Error): ErrorSeverity {
        if (error instanceof PayrollError) {
            const criticalCodes = [
                PayrollErrorCode.CALCULATION_FAILED,
                PayrollErrorCode.DEDUCTION_EXCEEDS_SALARY,
                PayrollErrorCode.PAYROLL_ALREADY_PROCESSED
            ];
            if (criticalCodes.includes((error as PayrollError).code)) {
                return ErrorSeverity.CRITICAL;
            }
            return ErrorSeverity.HIGH;
        }

        if (error instanceof PermissionError) {
            return ErrorSeverity.HIGH;
        }

        if (error instanceof AttendanceError) {
            const highSeverityCodes = [
                AttendanceErrorCode.OVERLAPPING_ATTENDANCE,
                AttendanceErrorCode.LEAVE_REQUEST_CONFLICT
            ];
            if (highSeverityCodes.includes((error as AttendanceError).code)) {
                return ErrorSeverity.HIGH;
            }
            return ErrorSeverity.MEDIUM;
        }

        if (error instanceof ValidationError) {
            return ErrorSeverity.LOW;
        }

        if (error instanceof StaffManagementError) {
            const highSeverityCodes = [
                StaffErrorCode.INSUFFICIENT_PERMISSIONS,
                StaffErrorCode.CANNOT_MODIFY_TERMINATED_STAFF
            ];
            if (highSeverityCodes.includes((error as StaffManagementError).code)) {
                return ErrorSeverity.HIGH;
            }
            return ErrorSeverity.MEDIUM;
        }

        return ErrorSeverity.MEDIUM;
    }

    /**
     * Check if error matches any alert patterns
     */
    private checkAlertPatterns(metrics: ErrorMetrics): void {
        if (!this.alertConfig.enabled) return;

        const now = new Date();
        const timeWindowMs = 60 * 1000; // Convert minutes to milliseconds

        for (const pattern of this.alertPatterns) {
            // Filter errors matching the pattern within time window
            const matchingErrors = this.errorBuffer.filter(error => {
                const timeDiff = now.getTime() - error.timestamp.getTime();
                const withinTimeWindow = timeDiff <= (pattern.timeWindow * timeWindowMs);
                const typeMatches = error.errorType === pattern.errorType;
                const codeMatches = !pattern.errorCode || error.errorCode === pattern.errorCode;

                return withinTimeWindow && typeMatches && codeMatches;
            });

            // Trigger alert if threshold exceeded
            if (matchingErrors.length >= pattern.threshold) {
                this.triggerAlert(pattern, matchingErrors);
            }
        }
    }

    /**
     * Trigger alert for error pattern
     */
    private async triggerAlert(pattern: ErrorPattern, errors: ErrorMetrics[]): Promise<void> {
        const alertMessage = this.formatAlertMessage(pattern, errors);

        logger.error('Staff Error Alert Triggered', new Error(alertMessage), {
            pattern,
            errorCount: errors.length,
            severity: pattern.severity
        });

        // Send to configured alert channels
        await Promise.allSettled([
            this.sendWebhookAlert(alertMessage),
            this.sendEmailAlert(alertMessage),
            this.sendSlackAlert(alertMessage),
            this.sendDiscordAlert(alertMessage)
        ]);
    }

    /**
     * Format alert message
     */
    private formatAlertMessage(pattern: ErrorPattern, errors: ErrorMetrics[]): string {
        const errorCode = pattern.errorCode ? ` (${pattern.errorCode})` : '';
        const timeWindow = pattern.timeWindow;
        const threshold = pattern.threshold;
        const actualCount = errors.length;
        const severity = pattern.severity.toUpperCase();

        let message = `🚨 STAFF ERROR ALERT [${severity}]\n\n`;
        message += `Error Pattern: ${pattern.errorType}${errorCode}\n`;
        message += `Threshold: ${threshold} errors in ${timeWindow} minutes\n`;
        message += `Actual Count: ${actualCount} errors\n`;
        message += `Time Window: Last ${timeWindow} minutes\n\n`;

        // Add recent error details
        const recentErrors = errors.slice(-5); // Last 5 errors
        message += `Recent Errors:\n`;
        recentErrors.forEach((error, index) => {
            message += `${index + 1}. ${error.operationName} - ${error.errorCode}\n`;
            message += `   User: ${error.userId || 'Unknown'}\n`;
            message += `   Gym: ${error.gymId || 'Unknown'}\n`;
            message += `   Time: ${error.timestamp.toISOString()}\n\n`;
        });

        return message;
    }

    /**
     * Send webhook alert
     */
    private async sendWebhookAlert(message: string): Promise<void> {
        if (!this.alertConfig.webhookUrl) return;

        try {
            await fetch(this.alertConfig.webhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message, timestamp: new Date().toISOString() })
            });
        } catch (error) {
            logger.error('Failed to send webhook alert', error);
        }
    }

    /**
     * Send email alert
     */
    private async sendEmailAlert(message: string): Promise<void> {
        if (!this.alertConfig.emailRecipients?.length) return;

        // Implementation would depend on your email service
        // This is a placeholder for email integration
        logger.info('Email alert would be sent', {
            recipients: this.alertConfig.emailRecipients,
            message
        });
    }

    /**
     * Send Slack alert
     */
    private async sendSlackAlert(message: string): Promise<void> {
        if (!this.alertConfig.slackChannel) return;

        // Implementation would depend on your Slack integration
        // This is a placeholder for Slack integration
        logger.info('Slack alert would be sent', {
            channel: this.alertConfig.slackChannel,
            message
        });
    }

    /**
     * Send Discord alert
     */
    private async sendDiscordAlert(message: string): Promise<void> {
        if (!this.alertConfig.discordWebhook) return;

        try {
            await fetch(this.alertConfig.discordWebhook, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: message })
            });
        } catch (error) {
            logger.error('Failed to send Discord alert', error);
        }
    }

    /**
     * Log error to console with formatting
     */
    private logToConsole(metrics: ErrorMetrics): void {
        const logLevel = this.getLogLevel(metrics.severity);
        const logMessage = `Staff ${metrics.errorType}: ${metrics.errorCode} in ${metrics.operationName}`;

        logger[logLevel](logMessage, {
            ...metrics,
            context: undefined // Don't log full context to avoid noise
        });
    }

    /**
     * Get appropriate log level for severity
     */
    private getLogLevel(severity: ErrorSeverity): 'debug' | 'info' | 'warn' | 'error' {
        switch (severity) {
            case ErrorSeverity.LOW:
                return 'debug';
            case ErrorSeverity.MEDIUM:
                return 'warn';
            case ErrorSeverity.HIGH:
            case ErrorSeverity.CRITICAL:
                return 'error';
            default:
                return 'warn';
        }
    }

    /**
     * Start periodic flush of error buffer
     */
    private startPeriodicFlush(): void {
        this.flushTimer = setInterval(() => {
            this.flushErrorBuffer();
        }, this.flushInterval);
    }

    /**
     * Flush error buffer to persistent storage
     */
    private flushErrorBuffer(): void {
        if (this.errorBuffer.length === 0) return;

        // Here you would send errors to your analytics/monitoring service
        // For example: DataDog, New Relic, CloudWatch, etc.

        logger.info('Flushing error buffer', {
            errorCount: this.errorBuffer.length,
            oldestError: this.errorBuffer[0]?.timestamp,
            newestError: this.errorBuffer[this.errorBuffer.length - 1]?.timestamp
        });

        // Clear buffer after flushing
        this.errorBuffer = [];
    }

    /**
     * Get error statistics
     */
    public getErrorStats(timeWindow: number = 60): {
        totalErrors: number;
        errorsByType: Record<string, number>;
        errorsByCode: Record<string, number>;
        errorsBySeverity: Record<string, number>;
        topOperations: Array<{ operation: string; count: number }>;
    } {
        const now = new Date();
        const timeWindowMs = timeWindow * 60 * 1000;

        const recentErrors = this.errorBuffer.filter(error => {
            const timeDiff = now.getTime() - error.timestamp.getTime();
            return timeDiff <= timeWindowMs;
        });

        const errorsByType: Record<string, number> = {};
        const errorsByCode: Record<string, number> = {};
        const errorsBySeverity: Record<string, number> = {};
        const operationCounts: Record<string, number> = {};

        recentErrors.forEach(error => {
            errorsByType[error.errorType] = (errorsByType[error.errorType] || 0) + 1;
            errorsByCode[error.errorCode] = (errorsByCode[error.errorCode] || 0) + 1;
            errorsBySeverity[error.severity] = (errorsBySeverity[error.severity] || 0) + 1;
            operationCounts[error.operationName] = (operationCounts[error.operationName] || 0) + 1;
        });

        const topOperations = Object.entries(operationCounts)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 10)
            .map(([operation, count]) => ({ operation, count }));

        return {
            totalErrors: recentErrors.length,
            errorsByType,
            errorsByCode,
            errorsBySeverity,
            topOperations
        };
    }

    /**
     * Add custom alert pattern
     */
    public addAlertPattern(pattern: ErrorPattern): void {
        this.alertPatterns.push(pattern);
    }

    /**
     * Update alert configuration
     */
    public updateAlertConfig(config: Partial<AlertConfig>): void {
        this.alertConfig = { ...this.alertConfig, ...config };
    }

    /**
     * Cleanup resources
     */
    public destroy(): void {
        if (this.flushTimer) {
            clearInterval(this.flushTimer);
        }
        this.flushErrorBuffer();
    }
}

// ============================================================================
// Global Error Monitor Instance
// ============================================================================

export const staffErrorMonitor = new StaffErrorMonitor({
    enabled: process.env.NODE_ENV === 'production',
    webhookUrl: process.env.ERROR_WEBHOOK_URL,
    emailRecipients: process.env.ERROR_EMAIL_RECIPIENTS?.split(','),
    slackChannel: process.env.ERROR_SLACK_CHANNEL,
    discordWebhook: process.env.ERROR_DISCORD_WEBHOOK
});

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Log staff error with monitoring
 */
export function logStaffError(
    error: Error,
    context: {
        operationName: string;
        userId?: string;
        gymId?: string;
        staffId?: string;
        duration?: number;
        userAgent?: string;
        ip?: string;
        additionalContext?: Record<string, any>;
    }
): void {
    staffErrorMonitor.logError(error, context);
}

/**
 * Get current error statistics
 */
export function getStaffErrorStats(timeWindowMinutes: number = 60) {
    return staffErrorMonitor.getErrorStats(timeWindowMinutes);
}

/**
 * Create error monitoring middleware for Express/tRPC
 */
export function createErrorMonitoringMiddleware() {
    return (req: any, res: any, next: any) => {
        const originalSend = res.send;

        res.send = function (data: any) {
            // Monitor response for errors
            if (res.statusCode >= 400) {
                const error = new Error(`HTTP ${res.statusCode}: ${req.method} ${req.path}`);
                logStaffError(error, {
                    operationName: `${req.method} ${req.path}`,
                    userId: req.user?.id,
                    userAgent: req.get('User-Agent'),
                    ip: req.ip,
                    additionalContext: {
                        statusCode: res.statusCode,
                        requestBody: req.body
                    }
                });
            }

            return originalSend.call(this, data);
        };

        next();
    };
}
