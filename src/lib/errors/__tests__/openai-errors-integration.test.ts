/**
 * Integration tests for OpenAI error handling with the service layer
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createOpenAIError, handleOpenAIError } from '../openai-errors';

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

describe('OpenAI Error Integration', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Error handling with service context', () => {
        it('should handle OpenAI SDK authentication error with proper logging', () => {
            const sdkError = {
                error: {
                    message: 'Incorrect API key provided',
                    type: 'authentication_error',
                    code: 'invalid_api_key',
                },
            };

            const error = handleOpenAIError(
                sdkError,
                'chatCompletion',
                'req_123',
                'user_456',
                { model: 'gpt-4', tokens: 100 }
            );

            // Verify error properties
            expect(error.errorType).toBe('authentication');
            expect(error.message).toBe('Incorrect API key provided');
            expect(error.statusCode).toBe(401);

            // Verify logging was called
            expect(logger.debug).toHaveBeenCalledWith(
                'OpenAI operation failed',
                expect.objectContaining({
                    operation: 'chatCompletion',
                    errorType: 'authentication',
                    requestId: 'req_123',
                    userId: 'user_456',
                    model: 'gpt-4',
                    tokens: 100,
                })
            );

            // Verify error-specific logging
            expect(logger.error).toHaveBeenCalledWith(
                'OpenAI authentication failure - security alert',
                expect.objectContaining({
                    alertType: 'authentication_failure',
                    securityEvent: true,
                    operation: 'chatCompletion',
                })
            );
        });

        it('should handle rate limit error with retry information', () => {
            const rateLimitError = {
                error: {
                    message: 'Rate limit reached for requests',
                    type: 'rate_limit_error',
                },
                headers: {
                    'retry-after': '30',
                },
            };

            const error = handleOpenAIError(
                rateLimitError,
                'streamChatCompletion',
                'req_789',
                'user_123'
            );

            expect(error.errorType).toBe('rate_limit');
            expect(error.retryAfter).toBe(30);

            // Verify rate limit monitoring alert
            expect(logger.warn).toHaveBeenCalledWith(
                'OpenAI rate limit exceeded - monitoring alert',
                expect.objectContaining({
                    alertType: 'rate_limit_exceeded',
                    retryAfter: 30,
                    operation: 'streamChatCompletion',
                })
            );
        });

        it('should handle quota exceeded error with billing alert', () => {
            const quotaError = {
                error: {
                    message: 'You exceeded your current quota',
                    type: 'insufficient_quota',
                },
            };

            const error = handleOpenAIError(
                quotaError,
                'chatCompletion',
                'req_456'
            );

            expect(error.errorType).toBe('insufficient_quota');

            // Verify billing alert
            expect(logger.error).toHaveBeenCalledWith(
                'OpenAI quota exceeded - billing alert',
                expect.objectContaining({
                    alertType: 'quota_exceeded',
                    billingEvent: true,
                    operation: 'chatCompletion',
                })
            );
        });

        it('should handle network timeout with performance monitoring', () => {
            const timeoutError = {
                code: 'ECONNABORTED',
                message: 'Request timeout of 30000ms exceeded',
            };

            const error = handleOpenAIError(
                timeoutError,
                'getModels',
                'req_999',
                'user_888',
                { timeout: 30000 }
            );

            expect(error.errorType).toBe('timeout');

            // Verify performance alert
            expect(logger.warn).toHaveBeenCalledWith(
                'OpenAI request timeout - performance alert',
                expect.objectContaining({
                    alertType: 'request_timeout',
                    performanceEvent: true,
                    operation: 'getModels',
                    timeout: 30000,
                })
            );
        });

        it('should handle content policy violation with content monitoring', () => {
            const contentError = {
                error: {
                    message: 'Your request was rejected as a result of our safety system',
                    type: 'invalid_request_error',
                    code: 'content_policy_violation',
                },
            };

            const error = handleOpenAIError(
                contentError,
                'chatCompletion',
                'req_111',
                'user_222',
                { content: '[REDACTED]' }
            );

            expect(error.errorType).toBe('content_policy');

            // Verify content monitoring alert
            expect(logger.info).toHaveBeenCalledWith(
                'OpenAI content policy violation - content alert',
                expect.objectContaining({
                    alertType: 'content_policy_violation',
                    contentEvent: true,
                    operation: 'chatCompletion',
                    content: '[REDACTED]',
                })
            );
        });
    });

    describe('Error context and debugging', () => {
        it('should include comprehensive context for debugging', () => {
            const complexError = {
                error: {
                    message: 'Model not found',
                    type: 'invalid_request_error',
                    param: 'model',
                },
                status: 404,
            };

            createOpenAIError(complexError, 'req_debug', 'user_debug');

            // Verify debug logging includes raw error details
            expect(logger.debug).toHaveBeenCalledWith(
                'Creating OpenAI error from raw error',
                expect.objectContaining({
                    rawError: complexError,
                    requestId: 'req_debug',
                    userId: 'user_debug',
                    errorType: 'object',
                    hasErrorProperty: true,
                })
            );
        });

        it('should handle unknown errors gracefully', () => {
            const unknownError = new Error('Something went wrong');

            const error = createOpenAIError(unknownError, 'req_unknown');

            expect(error.errorType).toBe('api_error');
            expect(error.message).toBe('Something went wrong');
            expect(error.context?.errorSource).toBe('openai-api');
        });
    });
});