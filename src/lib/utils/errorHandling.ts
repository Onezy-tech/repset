/**
 * Enhanced Error Handling and Monitoring
 * Provides comprehensive error classification, logging, and monitoring for payment failures
 * Requirements: 1.3, 4.3, 5.4, 7.4 - Error logging and monitoring for payment failures
 */

import { logger } from '../logger';

export enum ErrorSeverity {
    LOW = 'LOW',
    MEDIUM = 'MEDIUM',
    HIGH = 'HIGH',
    CRITICAL = 'CRITICAL',
}

export enum ErrorCategory {
    NETWORK = 'NETWORK',
    AUTHENTICATION = 'AUTHENTICATION',
    AUTHORIZATION = 'AUTHORIZATION',
    VALIDATION = 'VALIDATION',
    BUSINESS_LOGIC = 'BUSINESS_LOGIC',
    EXTERNAL_SERVICE = 'EXTERNAL_SERVICE',
    DATABASE = 'DATABASE',
    TIMEOUT = 'TIMEOUT',
    RATE_LIMIT = 'RATE_LIMIT',
    CONFIGURATION = 'CONFIGURATION',
    UNKNOWN = 'UNKNOWN',
}

export interface ErrorContext {
    userId?: string;
    subscriptionId?: string;
    paymentId?: string;
    orderId?: string;
    planId?: string;
    operation: string;
    component: string;
    timestamp: Date;
    requestId?: string;
    userAgent?: string;
    ipAddress?: string;
    metadata?: Record<string, any>;
}

export interface ErrorMetrics {
    errorId: string;
    category: ErrorCategory;
    severity: ErrorSeverity;
    retryable: boolean;
    count: number;
    firstOccurrence: Date;
    lastOccurrence: Date;
    affectedUsers: Set<string>;
    context: ErrorContext;
}

/**
 * Enhanced error class for payment and subscription operations
 */
export class PaymentError extends Error {
    public readonly errorId: string;
    public readonly timestamp: Date;

    constructor(
        message: string,
        public readonly category: ErrorCategory,
        public readonly severity: ErrorSeverity,
        public readonly retryable: boolean = false,
        public readonly context: Partial<ErrorContext> = {},
        public readonly originalError?: any
    ) {
        super(message);
        this.name = 'PaymentError';
        this.errorId = this.generateErrorId();
        this.timestamp = new Date();
    }

    private generateErrorId(): string {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2, 8);
        return `err_${timestamp}_${random}`;
    }

    toJSON() {
        return {
            errorId: this.errorId,
            name: this.name,
            message: this.message,
            category: this.category,
            severity: this.severity,
            retryable: this.retryable,
            timestamp: this.timestamp,
            context: this.context,
            stack: this.stack,
            originalError: this.originalError instanceof Error ? {
                name: this.originalError.name,
                message: this.originalError.message,
                stack: this.originalError.stack,
            } : this.originalError,
        };
    }
}

/**
 * Error classifier for Razorpay and payment-related errors
 */
export class ErrorClassifier {
    /**
     * Classify a Razorpay error
     */
    static classifyRazorpayError(error: any): {
        category: ErrorCategory;
        severity: ErrorSeverity;
        retryable: boolean;
    } {
        // Network and connection errors
        if (error?.code === 'ECONNRESET' || error?.code === 'ETIMEDOUT' || error?.code === 'ENOTFOUND') {
            return {
                category: ErrorCategory.NETWORK,
                severity: ErrorSeverity.MEDIUM,
                retryable: true,
            };
        }

        // Razorpay API errors
        if (error?.error) {
            const razorpayError = error.error;

            switch (razorpayError.code) {
                case 'BAD_REQUEST_ERROR':
                    return {
                        category: ErrorCategory.VALIDATION,
                        severity: ErrorSeverity.LOW,
                        retryable: false,
                    };

                case 'UNAUTHORIZED':
                    return {
                        category: ErrorCategory.AUTHENTICATION,
                        severity: ErrorSeverity.HIGH,
                        retryable: false,
                    };

                case 'FORBIDDEN':
                    return {
                        category: ErrorCategory.AUTHORIZATION,
                        severity: ErrorSeverity.HIGH,
                        retryable: false,
                    };

                case 'NOT_FOUND':
                    return {
                        category: ErrorCategory.BUSINESS_LOGIC,
                        severity: ErrorSeverity.MEDIUM,
                        retryable: false,
                    };

                case 'METHOD_NOT_ALLOWED':
                    return {
                        category: ErrorCategory.CONFIGURATION,
                        severity: ErrorSeverity.HIGH,
                        retryable: false,
                    };

                case 'TOO_MANY_REQUESTS':
                    return {
                        category: ErrorCategory.RATE_LIMIT,
                        severity: ErrorSeverity.MEDIUM,
                        retryable: true,
                    };

                case 'INTERNAL_SERVER_ERROR':
                case 'BAD_GATEWAY':
                case 'SERVICE_UNAVAILABLE':
                case 'GATEWAY_TIMEOUT':
                    return {
                        category: ErrorCategory.EXTERNAL_SERVICE,
                        severity: ErrorSeverity.HIGH,
                        retryable: true,
                    };

                default:
                    return {
                        category: ErrorCategory.EXTERNAL_SERVICE,
                        severity: ErrorSeverity.MEDIUM,
                        retryable: true,
                    };
            }
        }

        // HTTP status code errors
        if (error?.response?.status) {
            const status = error.response.status;

            if (status >= 400 && status < 500) {
                return {
                    category: status === 401 ? ErrorCategory.AUTHENTICATION :
                        status === 403 ? ErrorCategory.AUTHORIZATION :
                            status === 404 ? ErrorCategory.BUSINESS_LOGIC :
                                status === 429 ? ErrorCategory.RATE_LIMIT :
                                    ErrorCategory.VALIDATION,
                    severity: status === 401 || status === 403 ? ErrorSeverity.HIGH : ErrorSeverity.MEDIUM,
                    retryable: status === 429,
                };
            }

            if (status >= 500) {
                return {
                    category: ErrorCategory.EXTERNAL_SERVICE,
                    severity: ErrorSeverity.HIGH,
                    retryable: true,
                };
            }
        }

        // Database errors
        if (error?.code?.startsWith('P')) { // Prisma error codes
            return {
                category: ErrorCategory.DATABASE,
                severity: ErrorSeverity.HIGH,
                retryable: error.code === 'P1001' || error.code === 'P1008', // Connection/timeout errors
            };
        }

        // Default classification
        return {
            category: ErrorCategory.UNKNOWN,
            severity: ErrorSeverity.MEDIUM,
            retryable: false,
        };
    }

    /**
     * Classify a webhook processing error
     */
    static classifyWebhookError(error: any): {
        category: ErrorCategory;
        severity: ErrorSeverity;
        retryable: boolean;
    } {
        if (error?.message?.includes('signature')) {
            return {
                category: ErrorCategory.AUTHENTICATION,
                severity: ErrorSeverity.HIGH,
                retryable: false,
            };
        }

        if (error?.message?.includes('validation') || error?.message?.includes('invalid')) {
            return {
                category: ErrorCategory.VALIDATION,
                severity: ErrorSeverity.MEDIUM,
                retryable: false,
            };
        }

        if (error?.message?.includes('not found')) {
            return {
                category: ErrorCategory.BUSINESS_LOGIC,
                severity: ErrorSeverity.MEDIUM,
                retryable: false,
            };
        }

        // Default to retryable for webhook processing
        return {
            category: ErrorCategory.BUSINESS_LOGIC,
            severity: ErrorSeverity.MEDIUM,
            retryable: true,
        };
    }

    /**
     * Extract error message from various error formats
     */
    public static extractErrorMessage(error: any): string {
        if (typeof error === 'string') {
            return error;
        }

        if (error && typeof error === 'object') {
            // Razorpay error structure
            if (error.error && typeof error.error === 'object') {
                const razorpayError = error.error;
                return razorpayError.description || razorpayError.message || razorpayError.code || 'Razorpay API error';
            }

            // Standard Error object
            if (error.message && typeof error.message === 'string') {
                return error.message;
            }

            // Try to stringify the error
            try {
                return JSON.stringify(error);
            } catch {
                return String(error);
            }
        }

        return 'Unknown error';
    }

    /**
     * Check if error indicates customer already exists
     */
    public static isCustomerExistsError(errorMessage: string): boolean {
        const lowerMessage = errorMessage.toLowerCase();
        return lowerMessage.includes('customer already exists') ||
            lowerMessage.includes('customer with the given email already exists') ||
            lowerMessage.includes('duplicate customer') ||
            (lowerMessage.includes('already exists') && lowerMessage.includes('customer'));
    }
}

/**
 * Error monitoring and metrics collection
 */
export class ErrorMonitor {
    private static instance: ErrorMonitor;
    private errorMetrics = new Map<string, ErrorMetrics>();
    private alertThresholds = {
        errorRate: 0.1, // 10% error rate
        criticalErrors: 5, // 5 critical errors in window
        timeWindowMs: 300000, // 5 minutes
    };

    static getInstance(): ErrorMonitor {
        if (!ErrorMonitor.instance) {
            ErrorMonitor.instance = new ErrorMonitor();
        }
        return ErrorMonitor.instance;
    }

    /**
     * Record an error occurrence
     */
    recordError(error: PaymentError): void {
        const key = `${error.category}_${error.message}`;
        const now = new Date();

        if (this.errorMetrics.has(key)) {
            const metrics = this.errorMetrics.get(key)!;
            metrics.count++;
            metrics.lastOccurrence = now;
            if (error.context.userId) {
                metrics.affectedUsers.add(error.context.userId);
            }
        } else {
            this.errorMetrics.set(key, {
                errorId: error.errorId,
                category: error.category,
                severity: error.severity,
                retryable: error.retryable,
                count: 1,
                firstOccurrence: now,
                lastOccurrence: now,
                affectedUsers: new Set(error.context.userId ? [error.context.userId] : []),
                context: error.context as ErrorContext,
            });
        }

        // Log the error with full context
        this.logError(error);

        // Check if we need to trigger alerts
        this.checkAlertThresholds();
    }

    /**
     * Log error with appropriate level based on severity
     */
    private logError(error: PaymentError): void {
        const logContext = {
            errorId: error.errorId,
            category: error.category,
            severity: error.severity,
            retryable: error.retryable,
            context: error.context,
            originalError: error.originalError,
        };

        switch (error.severity) {
            case ErrorSeverity.CRITICAL:
                logger.error(`CRITICAL: ${error.message}`, error.originalError, logContext);
                break;
            case ErrorSeverity.HIGH:
                logger.error(`HIGH: ${error.message}`, error.originalError, logContext);
                break;
            case ErrorSeverity.MEDIUM:
                logger.warn(`MEDIUM: ${error.message}`, logContext);
                break;
            case ErrorSeverity.LOW:
                logger.info(`LOW: ${error.message}`, logContext);
                break;
        }
    }

    /**
     * Check if error thresholds are exceeded and trigger alerts
     */
    private checkAlertThresholds(): void {
        const now = Date.now();
        const windowStart = now - this.alertThresholds.timeWindowMs;

        // Count recent critical errors
        const recentCriticalErrors = Array.from(this.errorMetrics.values()).filter(
            (metrics) =>
                metrics.severity === ErrorSeverity.CRITICAL &&
                metrics.lastOccurrence.getTime() > windowStart
        );

        if (recentCriticalErrors.length >= this.alertThresholds.criticalErrors) {
            this.triggerAlert('CRITICAL_ERROR_THRESHOLD_EXCEEDED', {
                criticalErrors: recentCriticalErrors.length,
                threshold: this.alertThresholds.criticalErrors,
                timeWindowMs: this.alertThresholds.timeWindowMs,
            });
        }

        // Calculate error rate (this would need total request count in a real implementation)
        const totalErrors = Array.from(this.errorMetrics.values()).reduce(
            (sum, metrics) => sum + metrics.count,
            0
        );

        // In a real implementation, you'd track total requests to calculate error rate
        logger.info('Error monitoring check completed', {
            totalErrors,
            criticalErrors: recentCriticalErrors.length,
            uniqueErrorTypes: this.errorMetrics.size,
        });
    }

    /**
     * Trigger an alert (in production, this would integrate with monitoring systems)
     */
    private triggerAlert(alertType: string, context: any): void {
        logger.error(`ALERT: ${alertType}`, undefined, context);

        // In production, you would:
        // - Send to monitoring systems (DataDog, New Relic, etc.)
        // - Send notifications (Slack, PagerDuty, etc.)
        // - Update health check endpoints
    }

    /**
     * Get error metrics for monitoring dashboards
     */
    getMetrics(): {
        totalErrors: number;
        errorsByCategory: Record<ErrorCategory, number>;
        errorsBySeverity: Record<ErrorSeverity, number>;
        topErrors: Array<{ message: string; count: number; category: ErrorCategory }>;
    } {
        const metrics = Array.from(this.errorMetrics.values());

        const errorsByCategory = Object.values(ErrorCategory).reduce(
            (acc, category) => {
                acc[category] = metrics.filter(m => m.category === category).length;
                return acc;
            },
            {} as Record<ErrorCategory, number>
        );

        const errorsBySeverity = Object.values(ErrorSeverity).reduce(
            (acc, severity) => {
                acc[severity] = metrics.filter(m => m.severity === severity).length;
                return acc;
            },
            {} as Record<ErrorSeverity, number>
        );

        const topErrors = Array.from(this.errorMetrics.entries())
            .map(([message, metrics]) => ({
                message,
                count: metrics.count,
                category: metrics.category,
            }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);

        return {
            totalErrors: metrics.reduce((sum, m) => sum + m.count, 0),
            errorsByCategory,
            errorsBySeverity,
            topErrors,
        };
    }

    /**
     * Clear old error metrics (should be called periodically)
     */
    clearOldMetrics(maxAgeMs: number = 24 * 60 * 60 * 1000): void {
        const cutoff = new Date(Date.now() - maxAgeMs);

        for (const [key, metrics] of this.errorMetrics.entries()) {
            if (metrics.lastOccurrence < cutoff) {
                this.errorMetrics.delete(key);
            }
        }
    }
}

/**
 * Graceful degradation utilities
 */
export class GracefulDegradation {
    /**
     * Execute operation with fallback
     */
    static async withFallback<T>(
        primaryOperation: () => Promise<T>,
        fallbackOperation: () => Promise<T>,
        operationName: string
    ): Promise<T> {
        try {
            return await primaryOperation();
        } catch (error) {
            logger.warn(`Primary operation failed, using fallback for ${operationName}`, {
                error: error instanceof Error ? error.message : String(error),
            });

            try {
                return await fallbackOperation();
            } catch (fallbackError) {
                logger.error(`Both primary and fallback operations failed for ${operationName}`, {
                    primaryError: error instanceof Error ? error.message : String(error),
                    fallbackError: fallbackError instanceof Error ? fallbackError.message : String(fallbackError),
                });
                throw fallbackError;
            }
        }
    }

    /**
     * Execute operation with timeout and fallback
     */
    static async withTimeoutAndFallback<T>(
        operation: () => Promise<T>,
        timeoutMs: number,
        fallback: T,
        operationName: string
    ): Promise<T> {
        try {
            return await Promise.race([
                operation(),
                new Promise<never>((_, reject) =>
                    setTimeout(() => reject(new Error('Operation timeout')), timeoutMs)
                ),
            ]);
        } catch (error) {
            logger.warn(`Operation timed out or failed, using fallback for ${operationName}`, {
                error: error instanceof Error ? error.message : String(error),
                timeoutMs,
            });
            return fallback;
        }
    }
}

/**
 * Health check utilities
 */
export class HealthChecker {
    private static checks = new Map<string, () => Promise<boolean>>();

    static registerCheck(name: string, check: () => Promise<boolean>): void {
        this.checks.set(name, check);
    }

    static async runHealthChecks(): Promise<{
        healthy: boolean;
        checks: Record<string, { healthy: boolean; error?: string }>;
    }> {
        const results: Record<string, { healthy: boolean; error?: string }> = {};
        let overallHealthy = true;

        for (const [name, check] of this.checks.entries()) {
            try {
                const healthy = await check();
                results[name] = { healthy };
                if (!healthy) overallHealthy = false;
            } catch (error) {
                results[name] = {
                    healthy: false,
                    error: error instanceof Error ? error.message : String(error),
                };
                overallHealthy = false;
            }
        }

        return { healthy: overallHealthy, checks: results };
    }
}