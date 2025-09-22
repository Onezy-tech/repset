/**
 * Tests for WhatsApp Error Handling Hooks
 * Requirements: 8.1, 8.2, 8.4, 8.5, 8.6, 10.6
 */

import { useWhatsAppConnectionError, useWhatsAppError, useWhatsAppOperation } from '@/hooks/useWhatsAppError';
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
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;
const originalConsoleLog = console.log;

beforeEach(() => {
    jest.clearAllMocks();
    console.error = jest.fn();
    console.warn = jest.fn();
    console.log = jest.fn();
});

afterEach(() => {
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
    console.log = originalConsoleLog;
});

describe('useWhatsAppError', () => {
    describe('handleError', () => {
        it('should show error toast for authentication failed error', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const error = new WhatsAppError(
                'Authentication failed',
                WhatsAppErrorCode.AUTHENTICATION_FAILED
            );

            act(() => {
                result.current.handleError(error);
            });

            expect(mockToast.error).toHaveBeenCalledWith(
                'WhatsApp Authentication Failed',
                'Your WhatsApp credentials are invalid or have expired.'
            );
        });

        it('should show warning toast for rate limit error', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const error = new WhatsAppError(
                'Rate limit exceeded',
                WhatsAppErrorCode.RATE_LIMIT_EXCEEDED
            );

            act(() => {
                result.current.handleError(error);
            });

            expect(mockToast.warning).toHaveBeenCalledWith(
                'Too Many Messages',
                'You have sent too many messages. Please wait before sending more.'
            );
        });

        it('should call onRetry callback for retryable errors', (done) => {
            const { result } = renderHook(() => useWhatsAppError());
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const onRetry = jest.fn();

            act(() => {
                result.current.handleError(error, { onRetry });
            });

            // onRetry should be called after a delay
            setTimeout(() => {
                expect(onRetry).toHaveBeenCalled();
                done();
            }, 1100);
        });

        it('should call onSetup callback for credential errors', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const error = new WhatsAppError(
                'Credentials not found',
                WhatsAppErrorCode.CREDENTIALS_NOT_FOUND
            );

            const onSetup = jest.fn();

            act(() => {
                result.current.handleError(error, { onSetup });
            });

            expect(onSetup).toHaveBeenCalled();
        });

        it('should call onReconnect callback for connection errors', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const error = new WhatsAppError(
                'WhatsApp not connected',
                WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED
            );

            const onReconnect = jest.fn();

            act(() => {
                result.current.handleError(error, { onReconnect });
            });

            expect(onReconnect).toHaveBeenCalled();
        });

        it('should call onContactSupport callback for config errors', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const error = new WhatsAppError(
                'Environment config error',
                WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR
            );

            const onContactSupport = jest.fn();

            act(() => {
                result.current.handleError(error, { onContactSupport });
            });

            expect(onContactSupport).toHaveBeenCalled();
        });

        it('should not show toast when showToast is false', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            act(() => {
                result.current.handleError(error, { showToast: false });
            });

            expect(mockToast.error).not.toHaveBeenCalled();
            expect(mockToast.warning).not.toHaveBeenCalled();
            expect(mockToast.info).not.toHaveBeenCalled();
        });

        it('should provide contextual error messages based on operation', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            act(() => {
                result.current.handleError(error, { operation: 'setup' });
            });

            expect(mockToast.error).toHaveBeenCalledWith(
                'WhatsApp Setup Connection Failed',
                expect.any(String)
            );
        });

        it('should log error information', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const error = new WhatsAppError(
                'Test error',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            act(() => {
                result.current.handleError(error, { operation: 'send_message' });
            });

            expect(console.error).toHaveBeenCalledWith(
                'WhatsApp Error:',
                expect.objectContaining({
                    error: 'Test error',
                    code: 'CONNECTION_FAILED',
                    operation: 'send_message'
                })
            );
        });
    });

    describe('handleBulkResults', () => {
        it('should show success toast for all successful messages', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const results = {
                totalSent: 3,
                totalFailed: 0,
                results: [
                    { success: true, memberName: 'John' },
                    { success: true, memberName: 'Jane' },
                    { success: true, memberName: 'Bob' }
                ]
            };

            act(() => {
                result.current.handleBulkResults(results);
            });

            expect(mockToast.success).toHaveBeenCalledWith(
                'All Messages Sent Successfully',
                'Successfully sent 3 WhatsApp messages.'
            );
        });

        it('should show warning toast for partial success', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const results = {
                totalSent: 2,
                totalFailed: 1,
                results: [
                    { success: true, memberName: 'John' },
                    { success: true, memberName: 'Jane' },
                    { success: false, memberName: 'Bob', error: 'Invalid phone' }
                ]
            };

            act(() => {
                result.current.handleBulkResults(results);
            });

            expect(mockToast.warning).toHaveBeenCalledWith(
                'Partial Success',
                'Sent 2 of 3 messages successfully. 1 message failed.'
            );
        });

        it('should show error toast for all failed messages', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const results = {
                totalSent: 0,
                totalFailed: 2,
                results: [
                    { success: false, memberName: 'John', error: 'Invalid phone' },
                    { success: false, memberName: 'Jane', error: 'Not connected' }
                ]
            };

            act(() => {
                result.current.handleBulkResults(results);
            });

            expect(mockToast.error).toHaveBeenCalledWith(
                'All Messages Failed',
                'Failed to send 2 WhatsApp messages.'
            );
        });

        it('should log bulk operation results', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const results = {
                totalSent: 1,
                totalFailed: 1,
                results: [
                    { success: true, memberName: 'John' },
                    { success: false, memberName: 'Jane', error: 'Error' }
                ]
            };

            act(() => {
                result.current.handleBulkResults(results);
            });

            expect(console.log).toHaveBeenCalledWith(
                'WhatsApp Bulk Operation Results:',
                expect.objectContaining({
                    totalSent: 1,
                    totalFailed: 1
                })
            );
        });
    });

    describe('showErrorToast', () => {
        it('should show error toast with operation context', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const error = new WhatsAppError(
                'Message failed',
                WhatsAppErrorCode.MESSAGE_SEND_FAILED
            );

            act(() => {
                result.current.showErrorToast(error, 'send_message');
            });

            expect(mockToast.error).toHaveBeenCalledWith(
                'Message Send Message Send Failed',
                expect.any(String)
            );
        });
    });

    describe('showSuccessToast', () => {
        it('should show success toast with WhatsApp prefix', () => {
            const { result } = renderHook(() => useWhatsAppError());

            act(() => {
                result.current.showSuccessToast('Message sent successfully');
            });

            expect(mockToast.success).toHaveBeenCalledWith(
                'WhatsApp Success',
                'Message sent successfully'
            );
        });

        it('should show success toast with details', () => {
            const { result } = renderHook(() => useWhatsAppError());

            act(() => {
                result.current.showSuccessToast('Operation completed', 'All messages delivered');
            });

            expect(mockToast.success).toHaveBeenCalledWith(
                'WhatsApp Success',
                'All messages delivered'
            );
        });
    });

    describe('getErrorFeedback', () => {
        it('should return error feedback without operation context', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const feedback = result.current.getErrorFeedback(error);

            expect(feedback.title).toBe('Connection Failed');
        });

        it('should return contextual error feedback with operation', () => {
            const { result } = renderHook(() => useWhatsAppError());
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const feedback = result.current.getErrorFeedback(error, 'setup');

            expect(feedback.title).toBe('WhatsApp Setup Connection Failed');
        });
    });
});

describe('useWhatsAppOperation', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe('executeWithRetry', () => {
        it('should execute operation successfully on first attempt', async () => {
            const { result } = renderHook(() => useWhatsAppOperation());
            const mockOperation = jest.fn().mockResolvedValue('success');
            const onSuccess = jest.fn();

            const promise = result.current.executeWithRetry(mockOperation, {
                onSuccess
            });

            const operationResult = await promise;

            expect(operationResult).toBe('success');
            expect(mockOperation).toHaveBeenCalledTimes(1);
            expect(onSuccess).toHaveBeenCalledWith('success');
        });

        it('should retry retryable errors', async () => {
            const { result } = renderHook(() => useWhatsAppOperation());
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );
            const mockOperation = jest.fn()
                .mockRejectedValueOnce(error)
                .mockRejectedValueOnce(error)
                .mockResolvedValue('success');

            const promise = result.current.executeWithRetry(mockOperation, {
                maxRetries: 3
            });

            // Fast-forward timers to handle delays
            jest.advanceTimersByTime(10000);

            const operationResult = await promise;

            expect(operationResult).toBe('success');
            expect(mockOperation).toHaveBeenCalledTimes(3);
        });

        it('should not retry non-retryable errors', async () => {
            const { result } = renderHook(() => useWhatsAppOperation());
            const error = new WhatsAppError(
                'Invalid phone number',
                WhatsAppErrorCode.INVALID_PHONE_NUMBER
            );
            const mockOperation = jest.fn().mockRejectedValue(error);
            const onError = jest.fn();

            const operationResult = await result.current.executeWithRetry(mockOperation, {
                onError
            });

            expect(operationResult).toBeNull();
            expect(mockOperation).toHaveBeenCalledTimes(1);
            expect(onError).toHaveBeenCalledWith(error);
        });

        it('should stop retrying after max attempts', async () => {
            const { result } = renderHook(() => useWhatsAppOperation());
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );
            const mockOperation = jest.fn().mockRejectedValue(error);
            const onError = jest.fn();

            const promise = result.current.executeWithRetry(mockOperation, {
                maxRetries: 2,
                onError
            });

            // Fast-forward timers
            jest.advanceTimersByTime(10000);

            const operationResult = await promise;

            expect(operationResult).toBeNull();
            expect(mockOperation).toHaveBeenCalledTimes(2);
            expect(onError).toHaveBeenCalledWith(error);
        });

        it('should handle operation context in error messages', async () => {
            const { result } = renderHook(() => useWhatsAppOperation());
            const error = new WhatsAppError(
                'Message failed',
                WhatsAppErrorCode.MESSAGE_SEND_FAILED
            );
            const mockOperation = jest.fn().mockRejectedValue(error);

            await result.current.executeWithRetry(mockOperation, {
                operation: 'send_message'
            });

            expect(mockToast.error).toHaveBeenCalledWith(
                'Message Send Message Send Failed',
                expect.any(String)
            );
        });

        it('should not show toast when showToast is false', async () => {
            const { result } = renderHook(() => useWhatsAppOperation());
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );
            const mockOperation = jest.fn().mockRejectedValue(error);

            await result.current.executeWithRetry(mockOperation, {
                showToast: false
            });

            expect(mockToast.error).not.toHaveBeenCalled();
        });
    });
});

describe('useWhatsAppConnectionError', () => {
    describe('handleConnectionError', () => {
        it('should handle connection error with reconnect callback', () => {
            const { result } = renderHook(() => useWhatsAppConnectionError());
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );
            const onReconnect = jest.fn();

            act(() => {
                result.current.handleConnectionError(error, onReconnect);
            });

            expect(mockToast.error).toHaveBeenCalledWith(
                'WhatsApp Connection Connection Failed',
                expect.any(String)
            );
        });
    });

    describe('handleSetupError', () => {
        it('should handle setup error with setup callback', () => {
            const { result } = renderHook(() => useWhatsAppConnectionError());
            const error = new WhatsAppError(
                'Authentication failed',
                WhatsAppErrorCode.AUTHENTICATION_FAILED
            );
            const onSetup = jest.fn();

            act(() => {
                result.current.handleSetupError(error, onSetup);
            });

            expect(onSetup).toHaveBeenCalled();
        });
    });

    describe('handleStatusError', () => {
        it('should handle status error without showing toast', () => {
            const { result } = renderHook(() => useWhatsAppConnectionError());
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            act(() => {
                result.current.handleStatusError(error);
            });

            // Status errors should not show toast
            expect(mockToast.error).not.toHaveBeenCalled();
            expect(mockToast.warning).not.toHaveBeenCalled();
        });
    });
});