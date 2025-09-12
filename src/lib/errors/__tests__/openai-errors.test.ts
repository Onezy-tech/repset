/**
 * Unit tests for OpenAI-specific error handling classes
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode, ErrorSeverity } from '../error-types';
import {
    OpenAIAPIError,
    OpenAIAuthenticationError,
    OpenAIContentPolicyError,
    OpenAIInsufficientQuotaError,
    OpenAIRateLimitError,
    OpenAITimeoutError,
    createOpenAIError,
    handleOpenAIError,
    logOpenAIErrorMetrics,
} from '../openai-errors';

// Mock the logger
vi.mock('../../logger', () => ({
    logger: {
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

import { logger } from '../../logger';

describe('OpenAI Error Classes', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('OpenAIAPIError', () => {
        it('should create error with correct properties', () => {
            const error = new OpenAIAPIError(
                'Test error',
                'api_error',
                500,
                {
                    requestId: 'req_123',
                    userId: 'user_456',
                    context: { test: 'data' },
                }
            );

            expect(error.message).toBe('Test error');
            expect(error.errorType).toBe('api_error');
            expect(error.statusCode).toBe(500);
            expect(error.code).toBe(ErrorCode.EXTERNAL_SERVICE_ERROR);
            expect(error.severity).toBe(ErrorSeverity.HIGH);
            expect(error.requestId).toBe('req_123');
            expect(error.userId).toBe('user_456');
            expect(error.context).toEqual({ test: 'data' });
        });

        it('should log error on creation', () => {
            new OpenAIAPIError('Test error', 'api_error');

            expect(logger.error).toHaveBeenCalledWith(
                expect.stringContaining('OpenAI api_error error: Test error'),
                undefined,
                expect.objectContaining({
                    errorType: 'api_error',
                    errorCode: ErrorCode.EXTERNAL_SERVICE_ERROR,
                    severity: ErrorSeverity.HIGH,
                })
            );
        });

        it('should log with appropriate level based on severity', () => {
            // Test low severity
            new OpenAIAPIError('Low severity error', 'invalid_request');
            expect(logger.info).toHaveBeenCalled();

            // Test medium severity
            new OpenAIAPIError('Medium severity error', 'rate_limit');
            expect(logger.warn).toHaveBeenCalled();

            // Test high severity
            new OpenAIAPIError('High severity error', 'authentication');
            expect(logger.error).toHaveBeenCalled();
        });
    });

    describe('OpenAIAuthenticationError', () => {
        it('should create authentication error with correct properties', () => {
            const error = new OpenAIAuthenticationError('Auth failed', {
                requestId: 'req_123',
            });

            expect(error.message).toBe('Auth failed');
            expect(error.errorType).toBe('authentication');
            expect(error.statusCode).toBe(401);
            expect(error.code).toBe(ErrorCode.UNAUTHORIZED);
            expect(error.severity).toBe(ErrorSeverity.HIGH);
            expect(error.userMessage).toBe('AI service authentication failed. Please contact support.');
        });

        it('should use default message when none provided', () => {
            const error = new OpenAIAuthenticationError();
            expect(error.message).toBe('OpenAI API authentication failed');
        });
    });

    describe('OpenAIRateLimitError', () => {
        it('should create rate limit error with retry after', () => {
            const error = new OpenAIRateLimitError('Rate limited', 60, {
                requestId: 'req_123',
                userId: 'user_456',
            });

            expect(error.message).toBe('Rate limited');
            expect(error.errorType).toBe('rate_limit');
            expect(error.statusCode).toBe(429);
            expect(error.retryAfter).toBe(60);
            expect(error.userMessage).toBe('AI service is busy. Please try again in 60 seconds.');
        });

        it('should handle missing retry after', () => {
            const error = new OpenAIRateLimitError('Rate limited');
            expect(error.userMessage).toBe('AI service is busy. Please try again in a moment.');
        });
    });

    describe('OpenAITimeoutError', () => {
        it('should create timeout error with correct properties', () => {
            const error = new OpenAITimeoutError('Request timed out', {
                requestId: 'req_123',
            });

            expect(error.message).toBe('Request timed out');
            expect(error.errorType).toBe('timeout');
            expect(error.statusCode).toBe(408);
            expect(error.userMessage).toBe('AI service request timed out. Please try again.');
        });
    });

    describe('OpenAIContentPolicyError', () => {
        it('should create content policy error with correct properties', () => {
            const error = new OpenAIContentPolicyError('Policy violation', {
                requestId: 'req_123',
                userId: 'user_456',
            });

            expect(error.message).toBe('Policy violation');
            expect(error.errorType).toBe('content_policy');
            expect(error.statusCode).toBe(400);
            expect(error.userMessage).toBe('Your request contains content that violates our usage policies. Please modify your request.');
        });
    });

    describe('OpenAIInsufficientQuotaError', () => {
        it('should create quota error with correct properties', () => {
            const error = new OpenAIInsufficientQuotaError('Quota exceeded', {
                requestId: 'req_123',
            });

            expect(error.message).toBe('Quota exceeded');
            expect(error.errorType).toBe('insufficient_quota');
            expect(error.statusCode).toBe(429);
            expect(error.userMessage).toBe('AI service quota exceeded. Please contact support.');
        });
    });

    describe('createOpenAIError', () => {
        it('should create authentication error from OpenAI SDK error', () => {
            const sdkError = {
                error: {
                    message: 'Invalid API key',
                    type: 'authentication_error',
                },
            };

            const error = createOpenAIError(sdkError, 'req_123', 'user_456');

            expect(error).toBeInstanceOf(OpenAIAuthenticationError);
            expect(error.message).toBe('Invalid API key');
            expect(error.requestId).toBe('req_123');
        });

        it('should create rate limit error with retry after', () => {
            const sdkError = {
                error: {
                    message: 'Rate limit exceeded',
                    type: 'rate_limit_error',
                },
                headers: {
                    'retry-after': '60',
                },
            };

            const error = createOpenAIError(sdkError, 'req_123', 'user_456');

            expect(error).toBeInstanceOf(OpenAIRateLimitError);
            expect(error.retryAfter).toBe(60);
        });

        it('should create content policy error', () => {
            const sdkError = {
                error: {
                    message: 'Content policy violation',
                    type: 'invalid_request_error',
                    code: 'content_policy_violation',
                },
            };

            const error = createOpenAIError(sdkError, 'req_123', 'user_456');

            expect(error).toBeInstanceOf(OpenAIContentPolicyError);
        });

        it('should create timeout error from network error', () => {
            const networkError = {
                code: 'ECONNABORTED',
                message: 'Request timeout',
            };

            const error = createOpenAIError(networkError, 'req_123', 'user_456');

            expect(error).toBeInstanceOf(OpenAITimeoutError);
        });

        it('should create network error', () => {
            const networkError = {
                code: 'ENOTFOUND',
                message: 'Network error',
            };

            const error = createOpenAIError(networkError, 'req_123', 'user_456');

            expect(error.errorType).toBe('network_error');
        });

        it('should create default error for unknown errors', () => {
            const unknownError = {
                message: 'Unknown error',
            };

            const error = createOpenAIError(unknownError, 'req_123', 'user_456');

            expect(error.errorType).toBe('api_error');
            expect(error.message).toBe('Unknown error');
        });

        it('should log debug information when creating error', () => {
            const sdkError = {
                error: {
                    message: 'Test error',
                    type: 'api_error',
                },
            };

            createOpenAIError(sdkError, 'req_123', 'user_456');

            expect(logger.debug).toHaveBeenCalledWith(
                'Creating OpenAI error from raw error',
                expect.objectContaining({
                    rawError: sdkError,
                    requestId: 'req_123',
                    userId: 'user_456',
                    hasErrorProperty: true,
                })
            );
        });
    });

    describe('logOpenAIErrorMetrics', () => {
        it('should log rate limit metrics with alert', () => {
            const error = new OpenAIRateLimitError('Rate limited', 60);

            logOpenAIErrorMetrics(error, { operation: 'chatCompletion' });

            expect(logger.warn).toHaveBeenCalledWith(
                'OpenAI rate limit exceeded - monitoring alert',
                expect.objectContaining({
                    alertType: 'rate_limit_exceeded',
                    retryAfter: 60,
                    operation: 'chatCompletion',
                })
            );
        });

        it('should log authentication metrics with security alert', () => {
            const error = new OpenAIAuthenticationError('Auth failed');

            logOpenAIErrorMetrics(error);

            expect(logger.error).toHaveBeenCalledWith(
                'OpenAI authentication failure - security alert',
                expect.objectContaining({
                    alertType: 'authentication_failure',
                    securityEvent: true,
                })
            );
        });

        it('should log quota metrics with billing alert', () => {
            const error = new OpenAIInsufficientQuotaError('Quota exceeded');

            logOpenAIErrorMetrics(error);

            expect(logger.error).toHaveBeenCalledWith(
                'OpenAI quota exceeded - billing alert',
                expect.objectContaining({
                    alertType: 'quota_exceeded',
                    billingEvent: true,
                })
            );
        });

        it('should log timeout metrics with performance alert', () => {
            const error = new OpenAITimeoutError('Timeout');

            logOpenAIErrorMetrics(error);

            expect(logger.warn).toHaveBeenCalledWith(
                'OpenAI request timeout - performance alert',
                expect.objectContaining({
                    alertType: 'request_timeout',
                    performanceEvent: true,
                })
            );
        });

        it('should log content policy metrics', () => {
            const error = new OpenAIContentPolicyError('Policy violation');

            logOpenAIErrorMetrics(error);

            expect(logger.info).toHaveBeenCalledWith(
                'OpenAI content policy violation - content alert',
                expect.objectContaining({
                    alertType: 'content_policy_violation',
                    contentEvent: true,
                })
            );
        });
    });

    describe('handleOpenAIError', () => {
        it('should create error and log metrics', () => {
            const rawError = {
                error: {
                    message: 'API error',
                    type: 'api_error',
                },
            };

            const error = handleOpenAIError(
                rawError,
                'chatCompletion',
                'req_123',
                'user_456',
                { model: 'gpt-4' }
            );

            expect(error).toBeInstanceOf(OpenAIAPIError);
            expect(error.message).toBe('API error');

            expect(logger.debug).toHaveBeenCalledWith(
                'OpenAI operation failed',
                expect.objectContaining({
                    operation: 'chatCompletion',
                    errorType: 'api_error',
                    requestId: 'req_123',
                    userId: 'user_456',
                    model: 'gpt-4',
                })
            );
        });
    });
});