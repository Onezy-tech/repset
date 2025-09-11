/**
 * Error Handler Tests
 * Tests for comprehensive error handling functionality
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    ErrorSeverity,
    WorkoutError,
    WorkoutErrorCode
} from '../../../types/workout';
import {
    DEFAULT_RETRY_CONFIG,
    ErrorHandler,
    withErrorHandling
} from '../errorHandler';

describe('ErrorHandler', () => {
    let errorHandler: ErrorHandler;
    let mockOperation: vi.MockedFunction<() => Promise<string>>;
    let consoleErrorSpy: vi.SpyInstance;

    beforeEach(() => {
        errorHandler = new ErrorHandler();
        mockOperation = vi.fn();
        consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
    });

    afterEach(() => {
        vi.clearAllMocks();
        consoleErrorSpy.mockRestore();
    });

    describe('executeWithErrorHandling', () => {
        it('should execute operation successfully without retries', async () => {
            const expectedResult = 'success';
            mockOperation.mockResolvedValueOnce(expectedResult);

            const result = await errorHandler.executeWithErrorHandling(
                mockOperation,
                { operation: 'test' }
            );

            expect(result).toBe(expectedResult);
            expect(mockOperation).toHaveBeenCalledTimes(1);
        });

        it('should retry retryable errors with exponential backoff', async () => {
            const retryableError = new WorkoutError(
                WorkoutErrorCode.NETWORK_ERROR,
                'Network failed',
                true
            );

            mockOperation
                .mockRejectedValueOnce(retryableError)
                .mockRejectedValueOnce(retryableError)
                .mockResolvedValueOnce('success');

            const result = await errorHandler.executeWithErrorHandling(
                mockOperation,
                { operation: 'test' }
            );

            expect(result).toBe('success');
            expect(mockOperation).toHaveBeenCalledTimes(3);
        });

        it('should not retry non-retryable errors', async () => {
            const nonRetryableError = new WorkoutError(
                WorkoutErrorCode.INVALID_EXERCISE_ID,
                'Exercise not found',
                false
            );

            mockOperation.mockRejectedValueOnce(nonRetryableError);

            await expect(
                errorHandler.executeWithErrorHandling(
                    mockOperation,
                    { operation: 'test' }
                )
            ).rejects.toThrow(nonRetryableError);

            expect(mockOperation).toHaveBeenCalledTimes(1);
        });

        it('should exhaust retries and throw RETRY_EXHAUSTED error', async () => {
            const retryableError = new WorkoutError(
                WorkoutErrorCode.NETWORK_ERROR,
                'Network failed',
                true
            );

            mockOperation.mockRejectedValue(retryableError);

            await expect(
                errorHandler.executeWithErrorHandling(
                    mockOperation,
                    { operation: 'test' }
                )
            ).rejects.toThrow(expect.objectContaining({
                code: WorkoutErrorCode.RETRY_EXHAUSTED
            }));

            expect(mockOperation).toHaveBeenCalledTimes(DEFAULT_RETRY_CONFIG.maxRetries + 1);
        });

        it('should try fallback strategies when main operation fails', async () => {
            const mainError = new WorkoutError(
                WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                'API unavailable',
                true
            );

            const fallbackResult = 'fallback_success';
            const fallbackStrategy = {
                name: 'test_fallback',
                priority: 1,
                condition: (error: WorkoutError) => error.code === WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                execute: vi.fn().mockResolvedValue(fallbackResult),
            };

            mockOperation.mockRejectedValue(mainError);

            const result = await errorHandler.executeWithErrorHandling(
                mockOperation,
                { operation: 'test' },
                [fallbackStrategy]
            );

            expect(result).toBe(fallbackResult);
            expect(fallbackStrategy.execute).toHaveBeenCalledWith({ operation: 'test' });
        });

        it('should normalize unknown errors to WorkoutError', async () => {
            const unknownError = new Error('Unknown error');
            mockOperation.mockRejectedValue(unknownError);

            await expect(
                errorHandler.executeWithErrorHandling(
                    mockOperation,
                    { operation: 'test' }
                )
            ).rejects.toThrow(expect.objectContaining({
                code: WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                message: 'Unknown error'
            }));
        });
    });

    describe('error normalization', () => {
        it('should detect timeout errors', async () => {
            const timeoutError = new Error('Request timeout');
            mockOperation.mockRejectedValue(timeoutError);

            await expect(
                errorHandler.executeWithErrorHandling(
                    mockOperation,
                    { operation: 'test' }
                )
            ).rejects.toThrow(expect.objectContaining({
                code: WorkoutErrorCode.SEARCH_TIMEOUT
            }));
        });

        it('should detect network errors', async () => {
            const networkError = new Error('fetch failed');
            mockOperation.mockRejectedValue(networkError);

            await expect(
                errorHandler.executeWithErrorHandling(
                    mockOperation,
                    { operation: 'test' }
                )
            ).rejects.toThrow(expect.objectContaining({
                code: WorkoutErrorCode.NETWORK_ERROR
            }));
        });
    });

    describe('fallback strategies', () => {
        it('should execute fallback strategies in priority order', async () => {
            const mainError = new WorkoutError(
                WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                'API unavailable',
                true
            );

            const lowPriorityStrategy = {
                name: 'low_priority',
                priority: 2,
                condition: () => true,
                execute: vi.fn().mockRejectedValue(new Error('Low priority failed')),
            };

            const highPriorityStrategy = {
                name: 'high_priority',
                priority: 1,
                condition: () => true,
                execute: vi.fn().mockResolvedValue('high_priority_success'),
            };

            mockOperation.mockRejectedValue(mainError);

            const result = await errorHandler.executeWithErrorHandling(
                mockOperation,
                { operation: 'test' },
                [lowPriorityStrategy, highPriorityStrategy]
            );

            expect(result).toBe('high_priority_success');
            expect(highPriorityStrategy.execute).toHaveBeenCalled();
            expect(lowPriorityStrategy.execute).not.toHaveBeenCalled();
        });

        it('should try next fallback strategy if current one fails', async () => {
            const mainError = new WorkoutError(
                WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                'API unavailable',
                true
            );

            const firstStrategy = {
                name: 'first',
                priority: 1,
                condition: () => true,
                execute: vi.fn().mockRejectedValue(new Error('First failed')),
            };

            const secondStrategy = {
                name: 'second',
                priority: 2,
                condition: () => true,
                execute: vi.fn().mockResolvedValue('second_success'),
            };

            mockOperation.mockRejectedValue(mainError);

            const result = await errorHandler.executeWithErrorHandling(
                mockOperation,
                { operation: 'test' },
                [firstStrategy, secondStrategy]
            );

            expect(result).toBe('second_success');
            expect(firstStrategy.execute).toHaveBeenCalled();
            expect(secondStrategy.execute).toHaveBeenCalled();
        });
    });

    describe('error metrics', () => {
        it('should track error metrics', async () => {
            const error = new WorkoutError(
                WorkoutErrorCode.NETWORK_ERROR,
                'Network failed',
                false,
                undefined,
                ErrorSeverity.HIGH
            );

            mockOperation.mockRejectedValue(error);

            try {
                await errorHandler.executeWithErrorHandling(
                    mockOperation,
                    { operation: 'test' }
                );
            } catch (e) {
                // Expected to throw
            }

            const metrics = errorHandler.getErrorMetrics();
            expect(metrics[`${WorkoutErrorCode.NETWORK_ERROR}_${ErrorSeverity.HIGH}`]).toBe(1);
        });

        it('should clear error metrics', () => {
            const error = new WorkoutError(
                WorkoutErrorCode.NETWORK_ERROR,
                'Network failed',
                false
            );

            // Simulate error to populate metrics
            errorHandler['updateErrorMetrics'](error);

            expect(Object.keys(errorHandler.getErrorMetrics())).toHaveLength(1);

            errorHandler.clearErrorMetrics();
            expect(Object.keys(errorHandler.getErrorMetrics())).toHaveLength(0);
        });
    });
});

describe('withErrorHandling HOF', () => {
    it('should wrap function with error handling', async () => {
        const originalFn = vi.fn().mockResolvedValue('success');
        const wrappedFn = withErrorHandling(originalFn, { operation: 'test' });

        const result = await wrappedFn('arg1', 'arg2');

        expect(result).toBe('success');
        expect(originalFn).toHaveBeenCalledWith('arg1', 'arg2');
    });

    it('should handle errors in wrapped function', async () => {
        const error = new WorkoutError(
            WorkoutErrorCode.NETWORK_ERROR,
            'Network failed',
            false
        );

        const originalFn = vi.fn().mockRejectedValue(error);
        const wrappedFn = withErrorHandling(originalFn, { operation: 'test' });

        await expect(wrappedFn()).rejects.toThrow(error);
    });
});

describe('WorkoutError', () => {
    describe('getUserMessage', () => {
        it('should return user-friendly messages for different error codes', () => {
            const testCases = [
                {
                    code: WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                    expected: 'Exercise data is temporarily unavailable. Please try again in a few minutes.'
                },
                {
                    code: WorkoutErrorCode.RATE_LIMIT_EXCEEDED,
                    expected: 'Too many requests. Please wait a moment before trying again.'
                },
                {
                    code: WorkoutErrorCode.NETWORK_ERROR,
                    expected: 'Connection issue detected. Please check your internet connection.'
                },
                {
                    code: WorkoutErrorCode.SEARCH_TIMEOUT,
                    expected: 'Search is taking longer than expected. Try a more specific search term.'
                }
            ];

            testCases.forEach(({ code, expected }) => {
                const error = new WorkoutError(code, 'Technical message');
                expect(error.getUserMessage()).toBe(expected);
            });
        });
    });

    describe('getRecoveryActions', () => {
        it('should return retry action for retryable errors', () => {
            const error = new WorkoutError(
                WorkoutErrorCode.NETWORK_ERROR,
                'Network failed',
                true
            );

            const actions = error.getRecoveryActions();
            expect(actions).toHaveLength(2); // retry + check connection
            expect(actions[0].type).toBe('retry');
            expect(actions[0].label).toBe('Try Again');
        });

        it('should return context-specific actions', () => {
            const error = new WorkoutError(
                WorkoutErrorCode.SEARCH_TIMEOUT,
                'Search timeout',
                true,
                undefined,
                ErrorSeverity.MEDIUM,
                { filters: { search: 'test query' } }
            );

            const actions = error.getRecoveryActions();
            const fallbackAction = actions.find(a => a.type === 'fallback');
            expect(fallbackAction).toBeDefined();
            expect(fallbackAction?.label).toBe('Clear Search');
        });

        it('should not return retry action for non-retryable errors', () => {
            const error = new WorkoutError(
                WorkoutErrorCode.INVALID_EXERCISE_ID,
                'Exercise not found',
                false
            );

            const actions = error.getRecoveryActions();
            const retryAction = actions.find(a => a.type === 'retry');
            expect(retryAction).toBeUndefined();
        });
    });
});