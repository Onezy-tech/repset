/**
 * OpenAI-specific error classes that extend the existing error handling system
 */

import type { OpenAIErrorType } from '../../types/openai';
import { logger } from '../logger';
import { BaseAppError, ErrorCode, ErrorSeverity } from './error-types';

export class OpenAIAPIError extends BaseAppError {
    public readonly errorType: OpenAIErrorType;
    public readonly retryAfter?: number;

    constructor(
        message: string,
        errorType: OpenAIErrorType,
        statusCode = 500,
        options: {
            userMessage?: string;
            context?: Record<string, any>;
            cause?: Error;
            requestId?: string;
            userId?: string;
            retryAfter?: number;
        } = {}
    ) {
        const errorCodeMap: Record<OpenAIErrorType, ErrorCode> = {
            authentication: ErrorCode.UNAUTHORIZED,
            rate_limit: ErrorCode.RATE_LIMIT_EXCEEDED,
            api_error: ErrorCode.EXTERNAL_SERVICE_ERROR,
            network_error: ErrorCode.CONNECTION_ERROR,
            timeout: ErrorCode.TIMEOUT,
            invalid_request: ErrorCode.VALIDATION_ERROR,
            content_policy: ErrorCode.VALIDATION_ERROR,
            insufficient_quota: ErrorCode.RATE_LIMIT_EXCEEDED,
        };

        const severityMap: Record<OpenAIErrorType, ErrorSeverity> = {
            authentication: ErrorSeverity.HIGH,
            rate_limit: ErrorSeverity.MEDIUM,
            api_error: ErrorSeverity.HIGH,
            network_error: ErrorSeverity.MEDIUM,
            timeout: ErrorSeverity.MEDIUM,
            invalid_request: ErrorSeverity.LOW,
            content_policy: ErrorSeverity.MEDIUM,
            insufficient_quota: ErrorSeverity.HIGH,
        };

        super(message, errorCodeMap[errorType], statusCode, true, {
            ...options,
            severity: severityMap[errorType],
        });

        this.errorType = errorType;
        this.retryAfter = options.retryAfter;

        // Log error for monitoring and debugging
        this.logError();
    }

    /**
     * Log error with appropriate level based on severity and error type
     */
    private logError(): void {
        const logContext = {
            errorType: this.errorType,
            errorCode: this.code,
            statusCode: this.statusCode,
            severity: this.severity,
            requestId: this.requestId,
            userId: this.userId,
            retryAfter: this.retryAfter,
            context: this.context,
            timestamp: this.timestamp.toISOString(),
        };

        // Log based on severity level
        switch (this.severity) {
            case ErrorSeverity.CRITICAL:
            case ErrorSeverity.HIGH:
                logger.error(`OpenAI ${this.errorType} error: ${this.message}`, this.cause, logContext);
                break;
            case ErrorSeverity.MEDIUM:
                logger.warn(`OpenAI ${this.errorType} error: ${this.message}`, logContext);
                break;
            case ErrorSeverity.LOW:
                logger.info(`OpenAI ${this.errorType} error: ${this.message}`, logContext);
                break;
            default:
                logger.error(`OpenAI ${this.errorType} error: ${this.message}`, this.cause, logContext);
        }
    }
}

export class OpenAIAuthenticationError extends OpenAIAPIError {
    constructor(
        message = 'OpenAI API authentication failed',
        options: {
            context?: Record<string, any>;
            requestId?: string;
        } = {}
    ) {
        super(message, 'authentication', 401, {
            ...options,
            userMessage: 'AI service authentication failed. Please contact support.',
        });
    }
}

export class OpenAIRateLimitError extends OpenAIAPIError {
    constructor(
        message = 'OpenAI API rate limit exceeded',
        retryAfter?: number,
        options: {
            context?: Record<string, any>;
            requestId?: string;
            userId?: string;
        } = {}
    ) {
        super(message, 'rate_limit', 429, {
            ...options,
            userMessage: retryAfter
                ? `AI service is busy. Please try again in ${retryAfter} seconds.`
                : 'AI service is busy. Please try again in a moment.',
            retryAfter,
        });
    }
}

export class OpenAITimeoutError extends OpenAIAPIError {
    constructor(
        message = 'OpenAI API request timed out',
        options: {
            context?: Record<string, any>;
            requestId?: string;
            userId?: string;
        } = {}
    ) {
        super(message, 'timeout', 408, {
            ...options,
            userMessage: 'AI service request timed out. Please try again.',
        });
    }
}

export class OpenAIContentPolicyError extends OpenAIAPIError {
    constructor(
        message = 'Content violates OpenAI usage policies',
        options: {
            context?: Record<string, any>;
            requestId?: string;
            userId?: string;
        } = {}
    ) {
        super(message, 'content_policy', 400, {
            ...options,
            userMessage: 'Your request contains content that violates our usage policies. Please modify your request.',
        });
    }
}

export class OpenAIInsufficientQuotaError extends OpenAIAPIError {
    constructor(
        message = 'OpenAI API quota exceeded',
        options: {
            context?: Record<string, any>;
            requestId?: string;
        } = {}
    ) {
        super(message, 'insufficient_quota', 429, {
            ...options,
            userMessage: 'AI service quota exceeded. Please contact support.',
        });
    }
}

/**
 * Utility function to create appropriate OpenAI error from API response
 * Includes comprehensive logging for monitoring and debugging
 */
export function createOpenAIError(
    error: any,
    requestId?: string,
    userId?: string
): OpenAIAPIError {
    // Log the raw error for debugging purposes
    logger.debug('Creating OpenAI error from raw error', {
        rawError: error,
        requestId,
        userId,
        errorType: typeof error,
        hasErrorProperty: !!error?.error,
        errorCode: error?.code,
        errorMessage: error?.message,
    });

    const context = {
        originalError: error?.message || 'Unknown error',
        requestId,
        userId,
        rawErrorType: typeof error,
        errorSource: 'openai-api',
    };

    // Handle OpenAI SDK errors
    if (error?.error) {
        const apiError = error.error;
        const message = apiError.message || 'OpenAI API error';
        const type = apiError.type || 'api_error';
        const code = apiError.code;

        // Map OpenAI error types to our error classes
        switch (type) {
            case 'invalid_request_error':
                if (code === 'content_policy_violation') {
                    return new OpenAIContentPolicyError(message, { context, requestId, userId });
                }
                return new OpenAIAPIError(message, 'invalid_request', 400, {
                    context,
                    requestId,
                    userId,
                    userMessage: 'Invalid request to AI service. Please check your input.',
                });

            case 'authentication_error':
                return new OpenAIAuthenticationError(message, { context, requestId });

            case 'permission_error':
                return new OpenAIAuthenticationError(message, { context, requestId });

            case 'rate_limit_error':
                const retryAfter = error.headers?.['retry-after']
                    ? parseInt(error.headers['retry-after'])
                    : undefined;
                return new OpenAIRateLimitError(message, retryAfter, { context, requestId, userId });

            case 'tokens':
            case 'billing_not_active':
            case 'insufficient_quota':
                return new OpenAIInsufficientQuotaError(message, { context, requestId });

            default:
                return new OpenAIAPIError(message, 'api_error', 500, {
                    context,
                    requestId,
                    userId,
                    userMessage: 'AI service error. Please try again later.',
                });
        }
    }

    // Handle network/timeout errors
    if (error?.code === 'ECONNABORTED' || error?.message?.includes('timeout')) {
        return new OpenAITimeoutError(error.message, { context, requestId, userId });
    }

    if (error?.code === 'ENOTFOUND' || error?.code === 'ECONNREFUSED') {
        return new OpenAIAPIError(
            'Network error connecting to OpenAI',
            'network_error',
            503,
            {
                context,
                requestId,
                userId,
                userMessage: 'Unable to connect to AI service. Please try again later.',
            }
        );
    }

    // Default error
    return new OpenAIAPIError(
        error?.message || 'Unknown OpenAI error',
        'api_error',
        500,
        {
            context,
            requestId,
            userId,
            userMessage: 'AI service error. Please try again later.',
        }
    );
}

/**
 * Log OpenAI error metrics for monitoring and alerting
 */
export function logOpenAIErrorMetrics(
    error: OpenAIAPIError,
    additionalContext?: Record<string, any>
): void {
    const metrics = {
        errorType: error.errorType,
        errorCode: error.code,
        statusCode: error.statusCode,
        severity: error.severity,
        retryAfter: error.retryAfter,
        requestId: error.requestId,
        userId: error.userId,
        timestamp: error.timestamp.toISOString(),
        ...additionalContext,
    };

    // Log metrics based on error type for monitoring
    switch (error.errorType) {
        case 'rate_limit':
            logger.warn('OpenAI rate limit exceeded - monitoring alert', {
                ...metrics,
                alertType: 'rate_limit_exceeded',
                retryAfter: error.retryAfter,
            });
            break;

        case 'authentication':
            logger.error('OpenAI authentication failure - security alert', {
                ...metrics,
                alertType: 'authentication_failure',
                securityEvent: true,
            });
            break;

        case 'insufficient_quota':
            logger.error('OpenAI quota exceeded - billing alert', {
                ...metrics,
                alertType: 'quota_exceeded',
                billingEvent: true,
            });
            break;

        case 'timeout':
            logger.warn('OpenAI request timeout - performance alert', {
                ...metrics,
                alertType: 'request_timeout',
                performanceEvent: true,
            });
            break;

        case 'network_error':
            logger.warn('OpenAI network error - connectivity alert', {
                ...metrics,
                alertType: 'network_error',
                connectivityEvent: true,
            });
            break;

        case 'content_policy':
            logger.info('OpenAI content policy violation - content alert', {
                ...metrics,
                alertType: 'content_policy_violation',
                contentEvent: true,
            });
            break;

        default:
            logger.error('OpenAI API error - general alert', {
                ...metrics,
                alertType: 'api_error',
            });
    }
}

/**
 * Enhanced error handler for OpenAI operations with comprehensive logging
 */
export function handleOpenAIError(
    error: unknown,
    operation: string,
    requestId?: string,
    userId?: string,
    additionalContext?: Record<string, any>
): OpenAIAPIError {
    const openaiError = createOpenAIError(error, requestId, userId);

    // Log operation context for debugging
    logger.debug('OpenAI operation failed', {
        operation,
        errorType: openaiError.errorType,
        requestId,
        userId,
        ...additionalContext,
    });

    // Log metrics for monitoring
    logOpenAIErrorMetrics(openaiError, {
        operation,
        ...additionalContext,
    });

    return openaiError;
}
