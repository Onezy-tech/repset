/**
 * Unit Tests for WhatsAppErrorHandler
 * 
 * Tests error handling, mapping, and retry logic
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WhatsAppErrorHandler } from '../errorHandler';
import { WhatsAppError, WhatsAppErrorCode } from '../types';

describe('WhatsAppErrorHandler', () => {
    let consoleSpy: any;

    beforeEach(() => {
        consoleSpy = {
            error: vi.spyOn(console, 'error').mockImplementation(() => { }),
            warn: vi.spyOn(console, 'warn').mockImplementation(() => { }),
            info: vi.spyOn(console, 'info').mockImplementation(() => { }),
        };
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('handleApiError', () => {
        it('should return WhatsAppError as-is if already a WhatsAppError', () => {
            // Requirement 8.1: Handle existing WhatsApp errors
            const originalError = new WhatsAppError(
                'Test error',
                WhatsAppErrorCode.AUTHENTICATION_FAILED
            );

            const result = WhatsAppErrorHandler.handleApiError(originalError);
            expect(result).toBe(originalError);
        });

        it('should map network/fetch errors to CONNECTION_FAILED', () => {
            // Requirement 8.2: Handle network errors
            const fetchError = new TypeError('fetch failed');
            const result = WhatsAppErrorHandler.handleApiError(fetchError);

            expect(result).toBeInstanceOf(WhatsAppError);
            expect(result.code).toBe(WhatsAppErrorCode.CONNECTION_FAILED);
            expect(result.message).toContain('Unable to connect to WhatsApp service');
        });

        it('should map timeout errors to CONNECTION_FAILED', () => {
            // Requirement 8.3: Handle timeout errors
            const timeoutError = new Error('Request timeout');
            const result = WhatsAppErrorHandler.handleApiError(timeoutError);

            expect(result).toBeInstanceOf(WhatsAppError);
            expect(result.code).toBe(WhatsAppErrorCode.CONNECTION_FAILED);
            expect(result.message).toContain('WhatsApp service request timed out');
        });

        it('should map authentication errors correctly', () => {
            // Requirement 8.2: Map API errors
            const authError = new Error('Invalid API Key');
            const result = WhatsAppErrorHandler.handleApiError(authError);

            expect(result.code).toBe(WhatsAppErrorCode.AUTHENTICATION_FAILED);
            expect(result.message).toContain('WhatsApp credentials are invalid');
        });

        it('should map connection status errors correctly', () => {
            const connectionError = new Error('WhatsApp not ready');
            const result = WhatsAppErrorHandler.handleApiError(connectionError);

            expect(result.code).toBe(WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED);
            expect(result.message).toContain('WhatsApp is not connected');
        });

        it('should map rate limit errors correctly', () => {
            const rateLimitError = new Error('Rate limit exceeded');
            const result = WhatsAppErrorHandler.handleApiError(rateLimitError);

            expect(result.code).toBe(WhatsAppErrorCode.RATE_LIMIT_EXCEEDED);
            expect(result.message).toContain('Rate limit exceeded');
        });

        it('should map phone number errors correctly', () => {
            const phoneError = new Error('Invalid phone number');
            const result = WhatsAppErrorHandler.handleApiError(phoneError);

            expect(result.code).toBe(WhatsAppErrorCode.INVALID_PHONE_NUMBER);
            expect(result.message).toContain('Invalid phone number format');
        });

        it('should map message send errors correctly', () => {
            const sendError = new Error('Message send failed');
            const result = WhatsAppErrorHandler.handleApiError(sendError);

            expect(result.code).toBe(WhatsAppErrorCode.MESSAGE_SEND_FAILED);
            expect(result.message).toContain('Failed to send WhatsApp message');
        });

        it('should handle unknown errors with default mapping', () => {
            const unknownError = new Error('Unknown error');
            const result = WhatsAppErrorHandler.handleApiError(unknownError);

            expect(result.code).toBe(WhatsAppErrorCode.CONNECTION_FAILED);
            expect(result.message).toContain('An unexpected error occurred');
        });
    });

    describe('getUserFriendlyMessage', () => {
        it('should return user-friendly messages for all error codes', () => {
            // Requirement 8.1, 8.6: User-friendly error messages
            const testCases = [
                {
                    code: WhatsAppErrorCode.AUTHENTICATION_FAILED,
                    expectedContains: 'credentials are invalid',
                },
                {
                    code: WhatsAppErrorCode.CREDENTIALS_NOT_FOUND,
                    expectedContains: 'not set up',
                },
                {
                    code: WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED,
                    expectedContains: 'not connected',
                },
                {
                    code: WhatsAppErrorCode.INVALID_PHONE_NUMBER,
                    expectedContains: 'Invalid phone number',
                },
                {
                    code: WhatsAppErrorCode.MESSAGE_SEND_FAILED,
                    expectedContains: 'Failed to send',
                },
                {
                    code: WhatsAppErrorCode.RATE_LIMIT_EXCEEDED,
                    expectedContains: 'Too many messages',
                },
                {
                    code: WhatsAppErrorCode.CONNECTION_FAILED,
                    expectedContains: 'Unable to connect',
                },
                {
                    code: WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR,
                    expectedContains: 'not properly configured',
                },
            ];

            testCases.forEach(({ code, expectedContains }) => {
                const error = new WhatsAppError('Test error', code);
                const message = WhatsAppErrorHandler.getUserFriendlyMessage(error);
                expect(message.toLowerCase()).toContain(expectedContains.toLowerCase());
            });
        });
    });

    describe('isRetryableError', () => {
        it('should identify retryable errors correctly', () => {
            // Requirement 8.4, 8.5: Retry logic
            const retryableErrors = [
                WhatsAppErrorCode.CONNECTION_FAILED,
                WhatsAppErrorCode.MESSAGE_SEND_FAILED,
                WhatsAppErrorCode.RATE_LIMIT_EXCEEDED,
            ];

            const nonRetryableErrors = [
                WhatsAppErrorCode.AUTHENTICATION_FAILED,
                WhatsAppErrorCode.CREDENTIALS_NOT_FOUND,
                WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED,
                WhatsAppErrorCode.INVALID_PHONE_NUMBER,
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR,
            ];

            retryableErrors.forEach(code => {
                const error = new WhatsAppError('Test error', code);
                expect(WhatsAppErrorHandler.isRetryableError(error)).toBe(true);
            });

            nonRetryableErrors.forEach(code => {
                const error = new WhatsAppError('Test error', code);
                expect(WhatsAppErrorHandler.isRetryableError(error)).toBe(false);
            });
        });
    });

    describe('getRetryDelay', () => {
        it('should return appropriate delays for different error types', () => {
            // Requirement 8.4, 8.5: Retry delays
            const rateLimitError = new WhatsAppError('Rate limit', WhatsAppErrorCode.RATE_LIMIT_EXCEEDED);
            const connectionError = new WhatsAppError('Connection', WhatsAppErrorCode.CONNECTION_FAILED);
            const messageError = new WhatsAppError('Message', WhatsAppErrorCode.MESSAGE_SEND_FAILED);

            // Test exponential backoff for rate limits
            expect(WhatsAppErrorHandler.getRetryDelay(rateLimitError, 0)).toBe(5000);
            expect(WhatsAppErrorHandler.getRetryDelay(rateLimitError, 1)).toBe(10000);
            expect(WhatsAppErrorHandler.getRetryDelay(rateLimitError, 2)).toBe(20000);

            // Test linear backoff for connection issues
            expect(WhatsAppErrorHandler.getRetryDelay(connectionError, 0)).toBe(2000);
            expect(WhatsAppErrorHandler.getRetryDelay(connectionError, 1)).toBe(4000);
            expect(WhatsAppErrorHandler.getRetryDelay(connectionError, 2)).toBe(6000);

            // Test short delays for message failures
            expect(WhatsAppErrorHandler.getRetryDelay(messageError, 0)).toBe(1000);
            expect(WhatsAppErrorHandler.getRetryDelay(messageError, 1)).toBe(2000);
            expect(WhatsAppErrorHandler.getRetryDelay(messageError, 2)).toBe(3000);
        });

        it('should cap retry delays at maximum values', () => {
            const rateLimitError = new WhatsAppError('Rate limit', WhatsAppErrorCode.RATE_LIMIT_EXCEEDED);
            const connectionError = new WhatsAppError('Connection', WhatsAppErrorCode.CONNECTION_FAILED);

            // Test maximum caps
            expect(WhatsAppErrorHandler.getRetryDelay(rateLimitError, 10)).toBe(60000); // Max 60s
            expect(WhatsAppErrorHandler.getRetryDelay(connectionError, 10)).toBe(10000); // Max 10s
        });
    });

    describe('logError', () => {
        it('should log errors with appropriate levels', () => {
            // Requirement 8.7: Error logging
            const criticalError = new WhatsAppError('Critical', WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR);
            const serviceError = new WhatsAppError('Service', WhatsAppErrorCode.CONNECTION_FAILED);
            const validationError = new WhatsAppError('Validation', WhatsAppErrorCode.INVALID_PHONE_NUMBER);

            WhatsAppErrorHandler.logError(criticalError);
            expect(consoleSpy.error).toHaveBeenCalledWith(
                'WhatsApp Critical Error:',
                expect.objectContaining({
                    error: expect.objectContaining({
                        code: WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR,
                    }),
                })
            );

            WhatsAppErrorHandler.logError(serviceError);
            expect(consoleSpy.warn).toHaveBeenCalledWith(
                'WhatsApp Service Error:',
                expect.objectContaining({
                    error: expect.objectContaining({
                        code: WhatsAppErrorCode.CONNECTION_FAILED,
                    }),
                })
            );

            WhatsAppErrorHandler.logError(validationError);
            expect(consoleSpy.info).toHaveBeenCalledWith(
                'WhatsApp Validation Error:',
                expect.objectContaining({
                    error: expect.objectContaining({
                        code: WhatsAppErrorCode.INVALID_PHONE_NUMBER,
                    }),
                })
            );
        });

        it('should include context in log data', () => {
            const error = new WhatsAppError('Test', WhatsAppErrorCode.CONNECTION_FAILED);
            const context = { userId: '123', operation: 'sendMessage' };

            WhatsAppErrorHandler.logError(error, context);

            expect(consoleSpy.warn).toHaveBeenCalledWith(
                'WhatsApp Service Error:',
                expect.objectContaining({
                    context,
                })
            );
        });
    });

    describe('createErrorResponse', () => {
        it('should create proper error response format', () => {
            // Requirement 8.6, 8.7: Error response format
            const error = new WhatsAppError('Test error', WhatsAppErrorCode.AUTHENTICATION_FAILED);
            const response = WhatsAppErrorHandler.createErrorResponse(error);

            expect(response).toEqual({
                success: false,
                error: {
                    code: WhatsAppErrorCode.AUTHENTICATION_FAILED,
                    message: 'Test error',
                    userMessage: expect.stringContaining('credentials are invalid'),
                },
            });
        });
    });

    describe('withErrorHandling', () => {
        it('should execute operation successfully', async () => {
            // Requirement 8.1, 8.7: Error wrapping
            const operation = vi.fn().mockResolvedValue('success');
            const result = await WhatsAppErrorHandler.withErrorHandling(operation);

            expect(result).toBe('success');
            expect(operation).toHaveBeenCalled();
        });

        it('should catch and handle errors', async () => {
            const operation = vi.fn().mockRejectedValue(new Error('Test error'));
            const context = { operation: 'test' };

            await expect(
                WhatsAppErrorHandler.withErrorHandling(operation, context)
            ).rejects.toThrow(WhatsAppError);

            expect(consoleSpy.error).toHaveBeenCalled();
        });
    });

    describe('withRetry', () => {
        it('should succeed on first attempt', async () => {
            // Requirement 8.4, 8.5: Retry mechanism
            const operation = vi.fn().mockResolvedValue('success');
            const result = await WhatsAppErrorHandler.withRetry(operation, 3);

            expect(result).toBe('success');
            expect(operation).toHaveBeenCalledTimes(1);
        });

        it('should retry retryable errors', async () => {
            const operation = vi.fn()
                .mockRejectedValueOnce(new Error('Connection failed'))
                .mockRejectedValueOnce(new Error('Connection failed'))
                .mockResolvedValue('success');

            const result = await WhatsAppErrorHandler.withRetry(operation, 3);

            expect(result).toBe('success');
            expect(operation).toHaveBeenCalledTimes(3);
        });

        it('should not retry non-retryable errors', async () => {
            const operation = vi.fn().mockRejectedValue(new Error('Invalid API Key'));

            await expect(
                WhatsAppErrorHandler.withRetry(operation, 3)
            ).rejects.toThrow(WhatsAppError);

            expect(operation).toHaveBeenCalledTimes(1);
        });

        it('should fail after max attempts', async () => {
            const operation = vi.fn().mockRejectedValue(new Error('Connection failed'));

            await expect(
                WhatsAppErrorHandler.withRetry(operation, 2)
            ).rejects.toThrow(WhatsAppError);

            expect(operation).toHaveBeenCalledTimes(2);
        });

        it('should wait between retry attempts', async () => {
            const operation = vi.fn()
                .mockRejectedValueOnce(new Error('Connection failed'))
                .mockResolvedValue('success');

            const startTime = Date.now();
            await WhatsAppErrorHandler.withRetry(operation, 3);
            const endTime = Date.now();

            // Should have waited at least 2 seconds (first retry delay)
            expect(endTime - startTime).toBeGreaterThanOrEqual(1900); // Allow some tolerance
            expect(operation).toHaveBeenCalledTimes(2);
        });
    });
});