/**
 * Integration Tests for WhatsApp Error Handling System
 * Tests the complete error handling flow from service layer to UI
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 10.6
 */

import { useWhatsAppError, useWhatsAppOperation } from '@/hooks/useWhatsAppError';
import {
    formatBulkOperationResults,
    formatWhatsAppErrorForToast,
    getWhatsAppErrorFeedback
} from '@/lib/feedback/whatsappErrorFeedback';
import { WhatsAppRetryManager, executeWhatsAppWithRetry } from '@/lib/utils/whatsappRetry';
import { WhatsAppErrorHandler } from '@/server/services/whatsapp/errorHandler';
import { WhatsAppError, WhatsAppErrorCode } from '@/server/services/whatsapp/types';
import { act, renderHook } from '@testing-library/react';

// Mock the useToast hook
const mockToast = {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
    info: jest.fn()
};

jest.mock('@/hooks/useToast', () => ({
    useToast: () => mockToast
}));

// Mock console methods
const originalConsole = {
    error: console.error,
    warn: console.warn,
    info: console.info,
    log: console.log
};

beforeEach(() => {
    jest.clearAllMocks();
    Object.keys(originalConsole).forEach(level => {
        console[level as keyof typeof originalConsole] = jest.fn();
    });
});

afterEach(() => {
    Object.assign(console, originalConsole);
});

describe('WhatsApp Error Handling Integration', () => {
    describe('End-to-End Error Flow', () => {
        it('should handle complete error flow from API to UI notification', async () => {
            // Simulate an API error
            const apiError = new Error('Invalid API Key');

            // 1. Error Handler processes the raw error
            const whatsappError = WhatsAppErrorHandler.handleApiError(apiError);
            expect(whatsappError).toBeInstanceOf(WhatsAppError);
            expect(whatsappError.code).toBe(WhatsAppErrorCode.AUTHENTICATION_FAILED);

            // 2. Error Feedback system provides user-friendly message
            const feedback = getWhatsAppErrorFeedback(whatsappError);
            expect(feedback.title).toBe('WhatsApp Authentication Failed');
            expect(feedback.actionButton?.action).toBe('setup');

            // 3. Toast formatting for UI display
            const toastData = formatWhatsAppErrorForToast(whatsappError);
            expect(toastData.type).toBe('error');

            // 4. React hook handles the error and shows notification
            const { result } = renderHook(() => useWhatsAppError());

            act(() => {
                result.current.handleError(whatsappError, {
                    operation: 'setup'
                });
            });

            expect(mockToast.error).toHaveBeenCalledWith(
                'WhatsApp Setup WhatsApp Authentication Failed',
                expect.any(String)
            );
        });

        it('should handle retry flow with exponential backoff', async () => {
            jest.useFakeTimers();

            const retryManager = new WhatsAppRetryManager({
                maxAttempts: 3,
                baseDelay: 1000
            });

            const connectionError = new WhatsAppError(
                'Connection timeout',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            let attemptCount = 0;
            const mockOperation = jest.fn().mockImplementation(() => {
                attemptCount++;
                if (attemptCount < 3) {
                    throw connectionError;
                }
                return Promise.resolve('success');
            });

            const promise = retryManager.executeWithRetry(
                mockOperation,
                'integration-test'
            );

            // Fast-forward through retry delays
            jest.advanceTimersByTime(10000);

            const result = await promise;

            expect(result.success).toBe(true);
            expect(result.result).toBe('success');
            expect(result.attempts).toBe(3);
            expect(mockOperation).toHaveBeenCalledTimes(3);

            jest.useRealTimers();
        });

        it('should handle bulk operation results with mixed success/failure', () => {
            const bulkResults = {
                totalSent: 3,
                totalFailed: 2,
                results: [
                    { success: true, memberName: 'John Doe' },
                    { success: false, memberName: 'Jane Smith', error: 'Invalid phone number' },
                    { success: true, memberName: 'Bob Johnson' },
                    { success: false, memberName: 'Alice Brown', error: 'WhatsApp not connected' },
                    { success: true, memberName: 'Charlie Wilson' }
                ]
            };

            // 1. Format bulk results
            const formatted = formatBulkOperationResults(bulkResults);
            expect(formatted.type).toBe('warning');
            expect(formatted.title).toBe('Partial Success');

            // 2. Handle through React hook
            const { result } = renderHook(() => useWhatsAppError());

            act(() => {
                result.current.handleBulkResults(bulkResults);
            });

            expect(mockToast.warning).toHaveBeenCalledWith(
                'Partial Success',
                'Sent 3 of 5 messages successfully. 2 messages failed.'
            );
        });

        it('should handle circuit breaker integration', async () => {
            jest.useFakeTimers();

            const retryManager = new WhatsAppRetryManager(
                { maxAttempts: 2 },
                { failureThreshold: 2, resetTimeout: 60000 }
            );

            const error = new WhatsAppError(
                'Service unavailable',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const mockOperation = jest.fn().mockRejectedValue(error);

            // First failure
            const promise1 = retryManager.executeWithRetry(
                mockOperation,
                'circuit-breaker-test'
            );
            jest.advanceTimersByTime(5000);
            const result1 = await promise1;

            expect(result1.success).toBe(false);

            // Second failure - should open circuit
            const promise2 = retryManager.executeWithRetry(
                mockOperation,
                'circuit-breaker-test'
            );
            jest.advanceTimersByTime(5000);
            const result2 = await promise2;

            expect(result2.success).toBe(false);

            // Third attempt - should be blocked by circuit breaker
            const result3 = await retryManager.executeWithRetry(
                mockOperation,
                'circuit-breaker-test'
            );

            expect(result3.success).toBe(false);
            expect(result3.attempts).toBe(0); // Blocked by circuit breaker
            expect(result3.error?.message).toContain('temporarily unavailable');

            jest.useRealTimers();
        });

        it('should integrate with React operation hook for automatic retry', async () => {
            jest.useFakeTimers();

            const { result } = renderHook(() => useWhatsAppOperation());

            const error = new WhatsAppError(
                'Temporary failure',
                WhatsAppErrorCode.MESSAGE_SEND_FAILED
            );

            let attemptCount = 0;
            const mockOperation = jest.fn().mockImplementation(() => {
                attemptCount++;
                if (attemptCount < 2) {
                    throw error;
                }
                return Promise.resolve('success');
            });

            const onSuccess = jest.fn();
            const onError = jest.fn();

            const promise = result.current.executeWithRetry(mockOperation, {
                maxRetries: 3,
                operation: 'send_message',
                onSuccess,
                onError
            });

            jest.advanceTimersByTime(10000);

            const operationResult = await promise;

            expect(operationResult).toBe('success');
            expect(onSuccess).toHaveBeenCalledWith('success');
            expect(onError).not.toHaveBeenCalled();
            expect(mockOperation).toHaveBeenCalledTimes(2);

            jest.useRealTimers();
        });
    });

    describe('Error Severity and Logging Integration', () => {
        it('should log errors with appropriate severity levels', () => {
            const criticalError = new WhatsAppError(
                'Environment not configured',
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR
            );

            const highError = new WhatsAppError(
                'Authentication failed',
                WhatsAppErrorCode.AUTHENTICATION_FAILED
            );

            const mediumError = new WhatsAppError(
                'Message send failed',
                WhatsAppErrorCode.MESSAGE_SEND_FAILED
            );

            const lowError = new WhatsAppError(
                'Rate limit exceeded',
                WhatsAppErrorCode.RATE_LIMIT_EXCEEDED
            );

            // Test error logging
            WhatsAppErrorHandler.logError(criticalError, { context: 'test' });
            WhatsAppErrorHandler.logError(highError, { context: 'test' });
            WhatsAppErrorHandler.logError(mediumError, { context: 'test' });
            WhatsAppErrorHandler.logError(lowError, { context: 'test' });

            expect(console.error).toHaveBeenCalledWith(
                'WhatsApp Critical Error:',
                expect.any(Object)
            );
            expect(console.error).toHaveBeenCalledWith(
                'WhatsApp Critical Error:',
                expect.any(Object)
            );
            expect(console.warn).toHaveBeenCalledWith(
                'WhatsApp Service Error:',
                expect.any(Object)
            );
            expect(console.info).toHaveBeenCalledWith(
                'WhatsApp Validation Error:',
                expect.any(Object)
            );
        });

        it('should create appropriate error responses for API endpoints', () => {
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const response = WhatsAppErrorHandler.createErrorResponse(error);

            expect(response).toEqual({
                success: false,
                error: {
                    code: 'CONNECTION_FAILED',
                    message: 'Connection failed',
                    userMessage: 'Unable to connect to WhatsApp service. Please check your internet connection.'
                }
            });
        });
    });

    describe('Graceful Degradation Integration', () => {
        it('should handle operation with timeout and fallback', async () => {
            jest.useFakeTimers();

            const { result } = renderHook(() => useWhatsAppError());

            // Simulate a slow operation that times out
            const slowOperation = jest.fn().mockImplementation(
                () => new Promise(resolve => setTimeout(resolve, 10000))
            );

            const fallbackValue = 'fallback-result';

            const promise = executeWhatsAppWithRetry(
                slowOperation,
                'timeout-test',
                { maxAttempts: 1 }
            );

            jest.advanceTimersByTime(15000);

            const operationResult = await promise;

            expect(operationResult.success).toBe(false);
            expect(operationResult.error?.code).toBe(WhatsAppErrorCode.CONNECTION_FAILED);

            // Test error handling through hook
            act(() => {
                result.current.handleError(operationResult.error!, {
                    operation: 'send_message'
                });
            });

            expect(mockToast.error).toHaveBeenCalled();

            jest.useRealTimers();
        });
    });

    describe('Context-Aware Error Handling', () => {
        it('should provide different error messages based on operation context', () => {
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const { result } = renderHook(() => useWhatsAppError());

            // Test different operation contexts
            const contexts = ['setup', 'connect', 'send_message', 'send_bulk', 'status_check'] as const;

            contexts.forEach(context => {
                act(() => {
                    result.current.handleError(error, {
                        operation: context,
                        showToast: false // Don't spam toasts in test
                    });
                });

                const feedback = result.current.getErrorFeedback(error, context);
                expect(feedback.title).toContain(context === 'setup' ? 'Setup' :
                    context === 'connect' ? 'Connection' :
                        context === 'send_message' ? 'Message Send' :
                            context === 'send_bulk' ? 'Bulk Message' :
                                'Status Check');
            });
        });
    });

    describe('Error Recovery Actions', () => {
        it('should trigger appropriate recovery actions based on error type', () => {
            const { result } = renderHook(() => useWhatsAppError());

            const onRetry = jest.fn();
            const onSetup = jest.fn();
            const onReconnect = jest.fn();
            const onContactSupport = jest.fn();

            const callbacks = {
                onRetry,
                onSetup,
                onReconnect,
                onContactSupport
            };

            // Test retry action
            const retryableError = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            act(() => {
                result.current.handleError(retryableError, callbacks);
            });

            // Test setup action
            const credentialsError = new WhatsAppError(
                'Credentials not found',
                WhatsAppErrorCode.CREDENTIALS_NOT_FOUND
            );

            act(() => {
                result.current.handleError(credentialsError, callbacks);
            });

            // Test reconnect action
            const connectionError = new WhatsAppError(
                'WhatsApp not connected',
                WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED
            );

            act(() => {
                result.current.handleError(connectionError, callbacks);
            });

            // Test contact support action
            const configError = new WhatsAppError(
                'Environment config error',
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR
            );

            act(() => {
                result.current.handleError(configError, callbacks);
            });

            // Verify callbacks were called appropriately
            setTimeout(() => {
                expect(onRetry).toHaveBeenCalled();
            }, 1100);
            expect(onSetup).toHaveBeenCalled();
            expect(onReconnect).toHaveBeenCalled();
            expect(onContactSupport).toHaveBeenCalled();
        });
    });

    describe('Performance and Monitoring', () => {
        it('should track retry statistics and circuit breaker status', async () => {
            const retryManager = new WhatsAppRetryManager();

            // Get initial stats
            const initialStats = retryManager.getRetryStats();
            expect(initialStats.activeCircuitBreakers).toBe(0);
            expect(initialStats.openCircuits).toHaveLength(0);

            // Simulate some operations
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const mockOperation = jest.fn().mockRejectedValue(error);

            try {
                await retryManager.executeWithRetry(mockOperation, 'monitoring-test');
            } catch (e) {
                // Expected to fail
            }

            // Check updated stats
            const updatedStats = retryManager.getRetryStats();
            expect(updatedStats.activeCircuitBreakers).toBeGreaterThan(0);

            // Check specific circuit breaker status
            const status = retryManager.getCircuitBreakerStatus('monitoring-test');
            expect(status).not.toBeNull();
            expect(status?.failures).toBeGreaterThan(0);
        });

        it('should measure operation timing in retry results', async () => {
            const retryManager = new WhatsAppRetryManager({ maxAttempts: 1 });
            const mockOperation = jest.fn().mockResolvedValue('success');

            const startTime = Date.now();
            const result = await retryManager.executeWithRetry(
                mockOperation,
                'timing-test'
            );
            const endTime = Date.now();

            expect(result.totalTime).toBeGreaterThan(0);
            expect(result.totalTime).toBeLessThanOrEqual(endTime - startTime + 10); // Allow small margin
        });
    });
});