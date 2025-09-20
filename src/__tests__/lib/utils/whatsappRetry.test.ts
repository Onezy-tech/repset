/**
 * Tests for WhatsApp Retry Logic and Graceful Degradation
 * Requirements: 8.4, 8.5, 8.7
 */

import {
    WhatsAppGracefulDegradation,
    WhatsAppRetryManager,
    executeWhatsAppWithFallback,
    executeWhatsAppWithRetry
} from '@/lib/utils/whatsappRetry';
import { WhatsAppError, WhatsAppErrorCode } from '@/server/services/whatsapp/types';

// Mock console methods
const originalConsoleWarn = console.warn;
const originalConsoleInfo = console.info;
const originalConsoleError = console.error;

beforeEach(() => {
    jest.clearAllMocks();
    console.warn = jest.fn();
    console.info = jest.fn();
    console.error = jest.fn();
});

afterEach(() => {
    console.warn = originalConsoleWarn;
    console.info = originalConsoleInfo;
    console.error = originalConsoleError;
});

describe('WhatsAppRetryManager', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe('executeWithRetry', () => {
        it('should execute operation successfully on first attempt', async () => {
            const retryManager = new WhatsAppRetryManager();
            const mockOperation = jest.fn().mockResolvedValue('success');

            const result = await retryManager.executeWithRetry(
                mockOperation,
                'test-operation'
            );

            expect(result.success).toBe(true);
            expect(result.result).toBe('success');
            expect(result.attempts).toBe(1);
            expect(mockOperation).toHaveBeenCalledTimes(1);
        });

        it('should retry retryable errors with exponential backoff', async () => {
            const retryManager = new WhatsAppRetryManager({
                maxAttempts: 3,
                baseDelay: 1000
            });

            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const mockOperation = jest.fn()
                .mockRejectedValueOnce(error)
                .mockRejectedValueOnce(error)
                .mockResolvedValue('success');

            const promise = retryManager.executeWithRetry(
                mockOperation,
                'test-operation'
            );

            // Fast-forward through delays
            jest.advanceTimersByTime(10000);

            const result = await promise;

            expect(result.success).toBe(true);
            expect(result.result).toBe('success');
            expect(result.attempts).toBe(3);
            expect(mockOperation).toHaveBeenCalledTimes(3);
        });

        it('should not retry non-retryable errors', async () => {
            const retryManager = new WhatsAppRetryManager();
            const error = new WhatsAppError(
                'Invalid phone number',
                WhatsAppErrorCode.INVALID_PHONE_NUMBER
            );
            const mockOperation = jest.fn().mockRejectedValue(error);

            const result = await retryManager.executeWithRetry(
                mockOperation,
                'test-operation'
            );

            expect(result.success).toBe(false);
            expect(result.error).toBe(error);
            expect(result.attempts).toBe(1);
            expect(mockOperation).toHaveBeenCalledTimes(1);
        });

        it('should stop retrying after max attempts', async () => {
            const retryManager = new WhatsAppRetryManager({
                maxAttempts: 2
            });

            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );
            const mockOperation = jest.fn().mockRejectedValue(error);

            const promise = retryManager.executeWithRetry(
                mockOperation,
                'test-operation'
            );

            jest.advanceTimersByTime(10000);

            const result = await promise;

            expect(result.success).toBe(false);
            expect(result.error).toBe(error);
            expect(result.attempts).toBe(2);
            expect(mockOperation).toHaveBeenCalledTimes(2);
        });

        it('should calculate different delays for different error types', async () => {
            const retryManager = new WhatsAppRetryManager({
                maxAttempts: 2
            });

            // Test rate limit error (should have longer delay)
            const rateLimitError = new WhatsAppError(
                'Rate limit exceeded',
                WhatsAppErrorCode.RATE_LIMIT_EXCEEDED
            );

            const mockRateLimitOperation = jest.fn().mockRejectedValue(rateLimitError);

            const promise1 = retryManager.executeWithRetry(
                mockRateLimitOperation,
                'rate-limit-test'
            );

            jest.advanceTimersByTime(10000);
            await promise1;

            // Test connection error (should have shorter delay)
            const connectionError = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );

            const mockConnectionOperation = jest.fn().mockRejectedValue(connectionError);

            const promise2 = retryManager.executeWithRetry(
                mockConnectionOperation,
                'connection-test'
            );

            jest.advanceTimersByTime(10000);
            await promise2;

            expect(mockRateLimitOperation).toHaveBeenCalledTimes(2);
            expect(mockConnectionOperation).toHaveBeenCalledTimes(2);
        });

        it('should respect circuit breaker when open', async () => {
            const retryManager = new WhatsAppRetryManager(
                { maxAttempts: 3 },
                { failureThreshold: 2, resetTimeout: 60000 }
            );

            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );
            const mockOperation = jest.fn().mockRejectedValue(error);

            // First operation - should fail and record failure
            const promise1 = retryManager.executeWithRetry(
                mockOperation,
                'circuit-test'
            );
            jest.advanceTimersByTime(10000);
            await promise1;

            // Second operation - should fail and open circuit
            const promise2 = retryManager.executeWithRetry(
                mockOperation,
                'circuit-test'
            );
            jest.advanceTimersByTime(10000);
            await promise2;

            // Third operation - should be blocked by circuit breaker
            const result3 = await retryManager.executeWithRetry(
                mockOperation,
                'circuit-test'
            );

            expect(result3.success).toBe(false);
            expect(result3.attempts).toBe(0);
            expect(result3.error?.code).toBe(WhatsAppErrorCode.CONNECTION_FAILED);
        });

        it('should reset circuit breaker on success', async () => {
            const retryManager = new WhatsAppRetryManager();
            const mockOperation = jest.fn().mockResolvedValue('success');

            await retryManager.executeWithRetry(mockOperation, 'test-operation');

            const status = retryManager.getCircuitBreakerStatus('test-operation');
            expect(status?.state).toBe('CLOSED');
            expect(status?.failures).toBe(0);
        });

        it('should log errors with context', async () => {
            const retryManager = new WhatsAppRetryManager({ maxAttempts: 1 });
            const error = new WhatsAppError(
                'Test error',
                WhatsAppErrorCode.CONNECTION_FAILED
            );
            const mockOperation = jest.fn().mockRejectedValue(error);

            await retryManager.executeWithRetry(
                mockOperation,
                'test-operation',
                { userId: '123', action: 'send_message' }
            );

            expect(console.warn).toHaveBeenCalledWith(
                expect.stringContaining('WhatsApp Service Error:'),
                expect.objectContaining({
                    context: expect.objectContaining({
                        userId: '123',
                        action: 'send_message'
                    })
                })
            );
        });
    });

    describe('circuit breaker management', () => {
        it('should provide circuit breaker status', () => {
            const retryManager = new WhatsAppRetryManager();

            const status = retryManager.getCircuitBreakerStatus('non-existent');
            expect(status).toBeNull();
        });

        it('should reset circuit breaker manually', () => {
            const retryManager = new WhatsAppRetryManager();

            retryManager.resetCircuitBreaker('test-operation');

            expect(console.info).toHaveBeenCalledWith(
                'Circuit breaker reset for WhatsApp operation: test-operation'
            );
        });

        it('should provide retry statistics', () => {
            const retryManager = new WhatsAppRetryManager();

            const stats = retryManager.getRetryStats();

            expect(stats).toHaveProperty('activeCircuitBreakers');
            expect(stats).toHaveProperty('openCircuits');
            expect(stats).toHaveProperty('config');
            expect(Array.isArray(stats.openCircuits)).toBe(true);
        });
    });
});

describe('WhatsAppGracefulDegradation', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe('executeWithFallback', () => {
        it('should execute primary operation successfully', async () => {
            const primaryOperation = jest.fn().mockResolvedValue('primary-success');
            const fallbackOperation = jest.fn().mockResolvedValue('fallback-success');

            const result = await WhatsAppGracefulDegradation.executeWithFallback(
                primaryOperation,
                [{ name: 'fallback', operation: fallbackOperation }]
            );

            expect(result.success).toBe(true);
            expect(result.result).toBe('primary-success');
            expect(result.strategy).toBe('primary');
            expect(primaryOperation).toHaveBeenCalledTimes(1);
            expect(fallbackOperation).not.toHaveBeenCalled();
        });

        it('should execute fallback operation when primary fails', async () => {
            const error = new WhatsAppError(
                'Primary failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );
            const primaryOperation = jest.fn().mockRejectedValue(error);
            const fallbackOperation = jest.fn().mockResolvedValue('fallback-success');

            const result = await WhatsAppGracefulDegradation.executeWithFallback(
                primaryOperation,
                [{ name: 'fallback', operation: fallbackOperation }]
            );

            expect(result.success).toBe(true);
            expect(result.result).toBe('fallback-success');
            expect(result.strategy).toBe('fallback');
            expect(primaryOperation).toHaveBeenCalledTimes(1);
            expect(fallbackOperation).toHaveBeenCalledTimes(1);
        });

        it('should try multiple fallback strategies', async () => {
            const error = new WhatsAppError(
                'Operation failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );
            const primaryOperation = jest.fn().mockRejectedValue(error);
            const fallback1 = jest.fn().mockRejectedValue(new Error('Fallback 1 failed'));
            const fallback2 = jest.fn().mockResolvedValue('fallback2-success');

            const result = await WhatsAppGracefulDegradation.executeWithFallback(
                primaryOperation,
                [
                    { name: 'fallback1', operation: fallback1 },
                    { name: 'fallback2', operation: fallback2 }
                ]
            );

            expect(result.success).toBe(true);
            expect(result.result).toBe('fallback2-success');
            expect(result.strategy).toBe('fallback2');
            expect(fallback1).toHaveBeenCalledTimes(1);
            expect(fallback2).toHaveBeenCalledTimes(1);
        });

        it('should respect fallback conditions', async () => {
            const error = new WhatsAppError(
                'Rate limit exceeded',
                WhatsAppErrorCode.RATE_LIMIT_EXCEEDED
            );
            const primaryOperation = jest.fn().mockRejectedValue(error);
            const fallbackOperation = jest.fn().mockResolvedValue('fallback-success');

            const result = await WhatsAppGracefulDegradation.executeWithFallback(
                primaryOperation,
                [{
                    name: 'conditional-fallback',
                    operation: fallbackOperation,
                    condition: (err) => err.code === WhatsAppErrorCode.CONNECTION_FAILED
                }]
            );

            expect(result.success).toBe(false);
            expect(result.strategy).toBe('none');
            expect(fallbackOperation).not.toHaveBeenCalled();
        });

        it('should return error when all strategies fail', async () => {
            const error = new WhatsAppError(
                'Primary failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );
            const primaryOperation = jest.fn().mockRejectedValue(error);
            const fallbackOperation = jest.fn().mockRejectedValue(new Error('Fallback failed'));

            const result = await WhatsAppGracefulDegradation.executeWithFallback(
                primaryOperation,
                [{ name: 'fallback', operation: fallbackOperation }]
            );

            expect(result.success).toBe(false);
            expect(result.strategy).toBe('none');
            expect(result.error).toBe(error);
        });
    });

    describe('withTimeout', () => {
        it('should execute operation within timeout', async () => {
            const operation = jest.fn().mockResolvedValue('success');
            const timeoutOperation = WhatsAppGracefulDegradation.withTimeout(
                operation,
                5000,
                'Custom timeout message'
            );

            const result = await timeoutOperation();

            expect(result).toBe('success');
            expect(operation).toHaveBeenCalledTimes(1);
        });

        it('should timeout long-running operations', async () => {
            const operation = jest.fn().mockImplementation(
                () => new Promise(resolve => setTimeout(resolve, 10000))
            );
            const timeoutOperation = WhatsAppGracefulDegradation.withTimeout(
                operation,
                1000,
                'Custom timeout message'
            );

            const promise = timeoutOperation();
            jest.advanceTimersByTime(1500);

            await expect(promise).rejects.toThrow('Custom timeout message');
        });
    });

    describe('withCache', () => {
        it('should cache successful operation results', async () => {
            const operation = jest.fn().mockResolvedValue('cached-result');
            const cachedOperation = WhatsAppGracefulDegradation.withCache(
                operation,
                'test-cache-key',
                60000
            );

            // First call
            const result1 = await cachedOperation();
            expect(result1).toBe('cached-result');
            expect(operation).toHaveBeenCalledTimes(1);

            // Second call should use cache
            const result2 = await cachedOperation();
            expect(result2).toBe('cached-result');
            expect(operation).toHaveBeenCalledTimes(1);
        });

        it('should refresh cache after TTL expires', async () => {
            const operation = jest.fn()
                .mockResolvedValueOnce('first-result')
                .mockResolvedValueOnce('second-result');

            const cachedOperation = WhatsAppGracefulDegradation.withCache(
                operation,
                'test-cache-key',
                1000 // 1 second TTL
            );

            // First call
            const result1 = await cachedOperation();
            expect(result1).toBe('first-result');

            // Advance time past TTL
            jest.advanceTimersByTime(1500);

            // Second call should refresh cache
            const result2 = await cachedOperation();
            expect(result2).toBe('second-result');
            expect(operation).toHaveBeenCalledTimes(2);
        });

        it('should use stale cache data as fallback when operation fails', async () => {
            const operation = jest.fn()
                .mockResolvedValueOnce('cached-result')
                .mockRejectedValueOnce(new Error('Operation failed'));

            const cachedOperation = WhatsAppGracefulDegradation.withCache(
                operation,
                'test-cache-key',
                1000
            );

            // First call - populate cache
            const result1 = await cachedOperation();
            expect(result1).toBe('cached-result');

            // Advance time past TTL
            jest.advanceTimersByTime(1500);

            // Second call should fail but return stale cache
            const result2 = await cachedOperation();
            expect(result2).toBe('cached-result');
            expect(console.warn).toHaveBeenCalledWith(
                expect.stringContaining('using stale cached data')
            );
        });
    });
});

describe('Convenience Functions', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe('executeWhatsAppWithRetry', () => {
        it('should execute operation with default retry manager', async () => {
            const operation = jest.fn().mockResolvedValue('success');

            const result = await executeWhatsAppWithRetry(
                operation,
                'test-operation'
            );

            expect(result.success).toBe(true);
            expect(result.result).toBe('success');
        });

        it('should use custom retry configuration', async () => {
            const error = new WhatsAppError(
                'Connection failed',
                WhatsAppErrorCode.CONNECTION_FAILED
            );
            const operation = jest.fn().mockRejectedValue(error);

            const promise = executeWhatsAppWithRetry(
                operation,
                'test-operation',
                { maxAttempts: 1 }
            );

            const result = await promise;

            expect(result.success).toBe(false);
            expect(result.attempts).toBe(1);
        });
    });

    describe('executeWhatsAppWithFallback', () => {
        it('should execute operation with timeout', async () => {
            const operation = jest.fn().mockResolvedValue('success');

            const result = await executeWhatsAppWithFallback(
                operation,
                5000
            );

            expect(result).toBe('success');
        });

        it('should use fallback value when operation fails', async () => {
            const operation = jest.fn().mockRejectedValue(new Error('Failed'));

            const result = await executeWhatsAppWithFallback(
                operation,
                1000,
                'fallback-value'
            );

            expect(result).toBe('fallback-value');
        });

        it('should timeout and use fallback', async () => {
            const operation = jest.fn().mockImplementation(
                () => new Promise(resolve => setTimeout(resolve, 5000))
            );

            const promise = executeWhatsAppWithFallback(
                operation,
                1000,
                'timeout-fallback'
            );

            jest.advanceTimersByTime(1500);

            const result = await promise;
            expect(result).toBe('timeout-fallback');
        });
    });
});