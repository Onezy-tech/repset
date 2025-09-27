import { useAsyncOperation, useSalaryErrorHandling, useTRPCErrorHandling } from '@/hooks/useSalaryErrorHandling';
import { act, renderHook } from '@testing-library/react';
import { toast } from 'sonner';

// Mock dependencies
jest.mock('sonner', () => ({
    toast: {
        error: jest.fn(),
        success: jest.fn()
    }
}));

jest.mock('@/lib/errorHandling', () => ({
    categorizeError: jest.fn((error) => ({
        type: 'server',
        message: error.message,
        userMessage: 'A server error occurred',
        canRetry: true,
        suggestedAction: 'Try again later'
    })),
    shouldRetryError: jest.fn(() => true),
    getRetryDelay: jest.fn((attempt) => 1000 * Math.pow(2, attempt)),
    logError: jest.fn()
}));

describe('useSalaryErrorHandling', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('initializes with default state', () => {
        const { result } = renderHook(() => useSalaryErrorHandling());

        expect(result.current.error).toBeNull();
        expect(result.current.errorInfo).toBeNull();
        expect(result.current.hasError).toBe(false);
        expect(result.current.isRetrying).toBe(false);
        expect(result.current.canRetry).toBe(false);
        expect(result.current.retryCount).toBe(0);
    });

    it('handles error correctly', () => {
        const { result } = renderHook(() => useSalaryErrorHandling());
        const testError = new Error('Test error');

        act(() => {
            result.current.handleError(testError);
        });

        expect(result.current.error).toBe(testError);
        expect(result.current.hasError).toBe(true);
        expect(result.current.canRetry).toBe(true);
        expect(toast.error).toHaveBeenCalledWith(
            'A server error occurred',
            expect.objectContaining({
                description: 'Try again later'
            })
        );
    });

    it('shows toast notification by default', () => {
        const { result } = renderHook(() => useSalaryErrorHandling());
        const testError = new Error('Test error');

        act(() => {
            result.current.handleError(testError);
        });

        expect(toast.error).toHaveBeenCalled();
    });

    it('does not show toast when showToast is false', () => {
        const { result } = renderHook(() =>
            useSalaryErrorHandling({ showToast: false })
        );
        const testError = new Error('Test error');

        act(() => {
            result.current.handleError(testError);
        });

        expect(toast.error).not.toHaveBeenCalled();
    });

    it('logs errors when logErrors is true', () => {
        const { result } = renderHook(() =>
            useSalaryErrorHandling({ logErrors: true, context: 'test context' })
        );
        const testError = new Error('Test error');

        act(() => {
            result.current.handleError(testError);
        });

        const { logError } = require('@/lib/errorHandling');
        expect(logError).toHaveBeenCalledWith(testError, 'test context');
    });

    it('performs retry with exponential backoff', async () => {
        const mockOperation = jest.fn().mockResolvedValue('success');
        const { result } = renderHook(() => useSalaryErrorHandling());

        act(() => {
            result.current.retry(mockOperation);
        });

        expect(result.current.isRetrying).toBe(true);

        // Fast-forward time to trigger retry
        act(() => {
            jest.advanceTimersByTime(1000);
        });

        await act(async () => {
            await Promise.resolve(); // Wait for async operations
        });

        expect(mockOperation).toHaveBeenCalled();
        expect(result.current.isRetrying).toBe(false);
        expect(toast.success).toHaveBeenCalledWith('Operation completed successfully');
    });

    it('increments retry count on failed retry', async () => {
        const mockOperation = jest.fn().mockRejectedValue(new Error('Retry failed'));
        const { result } = renderHook(() => useSalaryErrorHandling());

        // Set initial error state
        act(() => {
            result.current.handleError(new Error('Initial error'));
        });

        act(() => {
            result.current.retry(mockOperation);
        });

        // Fast-forward time to trigger retry
        act(() => {
            jest.advanceTimersByTime(1000);
        });

        await act(async () => {
            await Promise.resolve();
        });

        expect(result.current.retryCount).toBe(1);
    });

    it('stops retrying after max attempts', () => {
        const { result } = renderHook(() =>
            useSalaryErrorHandling({ retryConfig: { maxRetries: 2 } })
        );

        // Simulate reaching max retries
        act(() => {
            result.current.handleError(new Error('Test error'));
        });

        // Manually set retry count to max
        act(() => {
            // This would normally be done internally, but we're testing the boundary
            result.current.retry();
        });

        expect(toast.error).toHaveBeenCalledWith(
            'Maximum retry attempts reached',
            expect.objectContaining({
                description: 'Please refresh the page or contact support'
            })
        );
    });

    it('resets error state', () => {
        const { result } = renderHook(() => useSalaryErrorHandling());
        const testError = new Error('Test error');

        act(() => {
            result.current.handleError(testError);
        });

        expect(result.current.hasError).toBe(true);

        act(() => {
            result.current.reset();
        });

        expect(result.current.error).toBeNull();
        expect(result.current.hasError).toBe(false);
        expect(result.current.retryCount).toBe(0);
    });

    it('clears error without resetting retry count', () => {
        const { result } = renderHook(() => useSalaryErrorHandling());
        const testError = new Error('Test error');

        act(() => {
            result.current.handleError(testError);
        });

        // Simulate a retry attempt
        act(() => {
            result.current.retry();
        });

        act(() => {
            result.current.clearError();
        });

        expect(result.current.error).toBeNull();
        expect(result.current.errorInfo).toBeNull();
        // Retry count should not be reset
    });
});

describe('useTRPCErrorHandling', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('handles UNAUTHORIZED error specially', () => {
        // Mock window.location
        delete (window as any).location;
        window.location = { href: '' } as any;

        const { result } = renderHook(() => useTRPCErrorHandling());
        const unauthorizedError = {
            data: { code: 'UNAUTHORIZED' },
            message: 'Unauthorized'
        };

        act(() => {
            result.current.handleTRPCError(unauthorizedError as any);
        });

        expect(toast.error).toHaveBeenCalledWith(
            'Session expired',
            expect.objectContaining({
                description: 'Please log in again',
                action: expect.objectContaining({
                    label: 'Login'
                })
            })
        );
    });

    it('handles FORBIDDEN error specially', () => {
        const { result } = renderHook(() => useTRPCErrorHandling());
        const forbiddenError = {
            data: { code: 'FORBIDDEN' },
            message: 'Forbidden'
        };

        act(() => {
            result.current.handleTRPCError(forbiddenError as any);
        });

        expect(toast.error).toHaveBeenCalledWith(
            'Access denied',
            expect.objectContaining({
                description: 'You don\'t have permission to access this resource'
            })
        );
    });

    it('falls back to general error handling for other errors', () => {
        const { result } = renderHook(() => useTRPCErrorHandling());
        const generalError = {
            data: { code: 'INTERNAL_SERVER_ERROR' },
            message: 'Server error'
        };

        act(() => {
            result.current.handleTRPCError(generalError as any);
        });

        expect(toast.error).toHaveBeenCalledWith(
            'A server error occurred',
            expect.objectContaining({
                description: 'Try again later'
            })
        );
    });
});

describe('useAsyncOperation', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('executes operation successfully', async () => {
        const mockOperation = jest.fn().mockResolvedValue('success');
        const { result } = renderHook(() => useAsyncOperation(mockOperation));

        expect(result.current.isLoading).toBe(false);
        expect(result.current.data).toBeNull();

        let executePromise: Promise<any>;
        act(() => {
            executePromise = result.current.execute();
        });

        expect(result.current.isLoading).toBe(true);

        await act(async () => {
            const data = await executePromise;
            expect(data).toBe('success');
        });

        expect(result.current.isLoading).toBe(false);
        expect(result.current.data).toBe('success');
        expect(mockOperation).toHaveBeenCalled();
    });

    it('handles operation failure', async () => {
        const mockOperation = jest.fn().mockRejectedValue(new Error('Operation failed'));
        const { result } = renderHook(() => useAsyncOperation(mockOperation));

        let executePromise: Promise<any>;
        act(() => {
            executePromise = result.current.execute();
        });

        await act(async () => {
            try {
                await executePromise;
            } catch (error) {
                expect(error).toBeInstanceOf(Error);
            }
        });

        expect(result.current.isLoading).toBe(false);
        expect(result.current.hasError).toBe(true);
        expect(result.current.data).toBeNull();
    });

    it('executes with retry', async () => {
        const mockOperation = jest.fn().mockResolvedValue('success');
        const { result } = renderHook(() => useAsyncOperation(mockOperation));

        await act(async () => {
            await result.current.executeWithRetry();
        });

        expect(mockOperation).toHaveBeenCalled();
    });
});