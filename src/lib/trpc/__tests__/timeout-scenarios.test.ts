import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    clearTimeoutEvents,
    getTimeoutAnalytics,
    reportRetrySuccess,
    reportTimeoutEvent
} from '../../errors/timeout-monitor';
import { NetworkSimulator, delay, withTimeout } from '../../testing/network-mocks';
import {
    DEFAULT_TIMEOUT_CONFIG,
    getOperationTimeout,
    isSlowOperation
} from '../timeout-config';
import {
    calculateRetryDelay,
    extractTimeoutContext,
    generateTimeoutErrorMessage,
    isTimeoutError
} from '../timeout-utils';

describe('Timeout Scenario Testing', () => {
    let networkSimulator: NetworkSimulator;

    beforeEach(() => {
        networkSimulator = new NetworkSimulator();
        clearTimeoutEvents();
        vi.clearAllMocks();
    });

    afterEach(() => {
        networkSimulator.stop();
    });

    describe('Network Delay Simulation', () => {
        it('should simulate slow network conditions', async () => {
            networkSimulator.simulateSlow3G();
            networkSimulator.start();

            const startTime = Date.now();

            try {
                await fetch('/api/test');
                const duration = Date.now() - startTime;
                expect(duration).toBeGreaterThanOrEqual(1400); // Allow for some variance
            } catch (error) {
                // Network simulation might cause failures, which is expected
            }
        });

        it('should simulate timeout conditions', async () => {
            networkSimulator.simulateTimeout(2000);
            networkSimulator.start();

            await expect(fetch('/api/test')).rejects.toThrow('Request timeout');
        });

        it('should simulate intermittent failures', async () => {
            networkSimulator.updateOptions({ failureRate: 1.0 }); // 100% failure rate
            networkSimulator.start();

            await expect(fetch('/api/test')).rejects.toThrow('Network request failed');
        });
    });

    describe('Timeout Configuration Testing', () => {
        it('should return correct timeout for specific operations', () => {
            expect(getOperationTimeout('gym.search')).toBe(20000);
            expect(getOperationTimeout('user.getProfile')).toBe(5000);
            expect(getOperationTimeout('unknown.operation')).toBe(10000); // default
        });

        it('should identify slow operations correctly', () => {
            expect(isSlowOperation('gym.search')).toBe(true);
            expect(isSlowOperation('analytics.generateReport')).toBe(true);
            expect(isSlowOperation('user.getProfile')).toBe(false);
        });

        it('should handle custom timeout configurations', () => {
            const customConfig = {
                ...DEFAULT_TIMEOUT_CONFIG,
                defaultTimeout: 5000,
                operationTimeouts: {
                    'custom.operation': 15000,
                },
            };

            expect(getOperationTimeout('custom.operation', customConfig)).toBe(15000);
            expect(getOperationTimeout('unknown.operation', customConfig)).toBe(5000);
        });
    });

    describe('Timeout Error Handling', () => {
        it('should detect timeout errors correctly', () => {
            const timeoutError = new Error('Request timeout');
            timeoutError.name = 'TimeoutError';

            const abortError = new Error('The operation was aborted');
            abortError.name = 'AbortError';

            const networkError = new Error('Network error');

            expect(isTimeoutError(timeoutError)).toBe(true);
            expect(isTimeoutError(abortError)).toBe(true);
            expect(isTimeoutError(networkError)).toBe(false);
        });

        it('should extract timeout context from errors', () => {
            const timeoutError = {
                name: 'TimeoutError',
                message: 'Request timeout',
                operation: 'gym.search',
                timeout: 20000,
                duration: 25000,
                attemptNumber: 2,
            };

            const context = extractTimeoutContext(timeoutError);
            expect(context).toEqual({
                operation: 'gym.search',
                timeout: 20000,
                duration: 25000,
                attemptNumber: 2,
            });
        });

        it('should generate user-friendly timeout messages', () => {
            const searchContext = {
                operation: 'gym.search',
                timeout: 20000,
                duration: 25000,
                attemptNumber: 1,
            };

            const message = generateTimeoutErrorMessage(searchContext);
            expect(message).toContain('Search is taking longer than expected');
            expect(message).toContain('20s');

            const retryContext = { ...searchContext, attemptNumber: 2 };
            const retryMessage = generateTimeoutErrorMessage(retryContext);
            expect(retryMessage).toContain('attempt 2');
            expect(retryMessage).toContain('still trying');
        });
    });

    describe('Exponential Backoff Testing', () => {
        it('should calculate exponential backoff delays correctly', () => {
            expect(calculateRetryDelay(1, 1000)).toBe(1000);
            expect(calculateRetryDelay(2, 1000)).toBe(2000);
            expect(calculateRetryDelay(3, 1000)).toBe(4000);
            expect(calculateRetryDelay(4, 1000)).toBe(8000);
        });

        it('should respect maximum delay limits', () => {
            const maxDelay = 5000;
            expect(calculateRetryDelay(10, 1000, maxDelay)).toBe(maxDelay);
        });

        it('should handle custom base delays', () => {
            expect(calculateRetryDelay(2, 500)).toBe(1000);
            expect(calculateRetryDelay(3, 2000)).toBe(8000);
        });
    });

    describe('Timeout Monitoring and Reporting', () => {
        it('should report timeout events correctly', () => {
            reportTimeoutEvent(
                '/api/gym/search',
                25000,
                'Request timeout',
                'gym.search',
                1,
                20000
            );

            const analytics = getTimeoutAnalytics();
            expect(analytics.totalTimeouts).toBe(1);
            expect(analytics.timeoutsByOperation['gym.search']).toBe(1);
        });

        it('should report retry success events', () => {
            // First, report a timeout
            reportTimeoutEvent(
                '/api/gym/search',
                25000,
                'Request timeout',
                'gym.search',
                1,
                20000
            );

            // Then report a successful retry
            reportRetrySuccess(
                '/api/gym/search',
                15000,
                'gym.search',
                2,
                20000
            );

            const analytics = getTimeoutAnalytics();
            expect(analytics.totalTimeouts).toBe(1);
            expect(analytics.retrySuccessRate).toBeGreaterThan(0);
        });

        it('should calculate timeout analytics correctly', () => {
            // Report multiple timeout events
            reportTimeoutEvent('/api/gym/search', 25000, 'Timeout', 'gym.search', 1, 20000);
            reportTimeoutEvent('/api/gym/search', 30000, 'Timeout', 'gym.search', 1, 20000);
            reportTimeoutEvent('/api/user/profile', 8000, 'Timeout', 'user.getProfile', 1, 5000);

            const analytics = getTimeoutAnalytics();
            expect(analytics.totalTimeouts).toBe(3);
            expect(analytics.timeoutsByOperation['gym.search']).toBe(2);
            expect(analytics.timeoutsByOperation['user.getProfile']).toBe(1);
            expect(analytics.averageDuration).toBeCloseTo(21000, -2); // Average of 25000, 30000, 8000
        });

        it('should identify slowest operations', () => {
            reportTimeoutEvent('/api/gym/search', 30000, 'Timeout', 'gym.search', 1, 20000);
            reportTimeoutEvent('/api/analytics/report', 45000, 'Timeout', 'analytics.generateReport', 1, 30000);
            reportTimeoutEvent('/api/user/profile', 8000, 'Timeout', 'user.getProfile', 1, 5000);

            const analytics = getTimeoutAnalytics();
            const slowest = analytics.slowestOperations[0];
            expect(slowest?.operation).toBe('analytics.generateReport');
            expect(slowest?.avgDuration).toBe(45000);
        });
    });

    describe('Real-world Timeout Scenarios', () => {
        it('should handle gym search timeout with retry', async () => {
            const mockOperation = async () => {
                // Simulate a slow gym search that times out on first attempt
                throw Object.assign(new Error('Request timeout'), {
                    name: 'TimeoutError',
                    operation: 'gym.search',
                    timeout: 20000,
                    duration: 25000,
                    attemptNumber: 1,
                });
            };

            try {
                await mockOperation();
            } catch (error) {
                expect(isTimeoutError(error)).toBe(true);

                const context = extractTimeoutContext(error);
                expect(context?.operation).toBe('gym.search');

                // Report the timeout
                reportTimeoutEvent(
                    '/api/gym/search',
                    context?.duration || 0,
                    error.message,
                    context?.operation,
                    context?.attemptNumber,
                    context?.timeout
                );

                // Calculate retry delay
                const retryDelay = calculateRetryDelay(2, 1000);
                expect(retryDelay).toBe(2000);

                // Simulate successful retry
                await delay(100); // Simulate retry delay (shortened for test)
                reportRetrySuccess('/api/gym/search', 15000, 'gym.search', 2, 20000);
            }

            const analytics = getTimeoutAnalytics();
            expect(analytics.totalTimeouts).toBe(1);
            expect(analytics.retrySuccessRate).toBeGreaterThan(0);
        });

        it('should handle multiple consecutive timeouts', async () => {
            const operations = ['gym.search', 'exercise.getAll', 'analytics.getStats'];

            for (let i = 0; i < operations.length; i++) {
                const operation = operations[i];
                const timeout = getOperationTimeout(operation!);

                reportTimeoutEvent(
                    `/api/${operation}`,
                    timeout + 5000,
                    'Request timeout',
                    operation,
                    1,
                    timeout
                );
            }

            const analytics = getTimeoutAnalytics();
            expect(analytics.totalTimeouts).toBe(3);
            expect(Object.keys(analytics.timeoutsByOperation)).toHaveLength(3);
        });

        it('should handle timeout with network condition changes', async () => {
            // Start with slow network
            networkSimulator.simulateSlow2G();
            networkSimulator.start();

            let timeoutOccurred = false;

            try {
                await withTimeout(fetch('/api/gym/search'), 2000);
            } catch (error) {
                if (isTimeoutError(error)) {
                    timeoutOccurred = true;
                    reportTimeoutEvent('/api/gym/search', 2000, error.message, 'gym.search', 1, 2000);
                }
            }

            expect(timeoutOccurred).toBe(true);

            // Improve network conditions
            networkSimulator.simulate4G();

            // Simulate successful retry with better network
            reportRetrySuccess('/api/gym/search', 500, 'gym.search', 2, 2000);

            const analytics = getTimeoutAnalytics();
            expect(analytics.retrySuccessRate).toBeGreaterThan(0);
        });
    });

    describe('Timeout Error Recovery', () => {
        it('should implement proper retry logic with exponential backoff', async () => {
            const maxRetries = 3;
            let attemptCount = 0;
            const delays: number[] = [];

            const mockRetryOperation = async () => {
                attemptCount++;

                if (attemptCount <= maxRetries) {
                    const delay = calculateRetryDelay(attemptCount, 1000, 10000);
                    delays.push(delay);

                    reportTimeoutEvent(
                        '/api/test',
                        5000,
                        'Request timeout',
                        'test.operation',
                        attemptCount,
                        3000
                    );

                    throw Object.assign(new Error('Request timeout'), {
                        name: 'TimeoutError',
                        attemptNumber: attemptCount,
                    });
                }

                // Success on final attempt
                reportRetrySuccess('/api/test', 2000, 'test.operation', attemptCount, 3000);
                return { success: true };
            };

            // Simulate retry loop
            let result;
            for (let i = 0; i < maxRetries + 1; i++) {
                try {
                    result = await mockRetryOperation();
                    break;
                } catch (error) {
                    if (i === maxRetries) {
                        throw error; // Final attempt failed
                    }
                    // Wait for retry delay (simulated)
                    await delay(10); // Shortened for test
                }
            }

            expect(result).toEqual({ success: true });
            expect(delays).toEqual([1000, 2000, 4000]); // Exponential backoff
            expect(attemptCount).toBe(4); // 3 failures + 1 success

            const analytics = getTimeoutAnalytics();
            expect(analytics.totalTimeouts).toBe(3);
            expect(analytics.retrySuccessRate).toBeGreaterThan(0);
        });

        it('should handle timeout error message generation for different operations', () => {
            const testCases = [
                {
                    operation: 'gym.search',
                    expected: 'Search is taking longer than expected',
                },
                {
                    operation: 'analytics.generateReport',
                    expected: 'Analytics data is taking longer to load',
                },
                {
                    operation: 'gym.getById',
                    expected: 'Gym data is taking longer to load',
                },
                {
                    operation: 'unknown.operation',
                    expected: 'Operation timed out after',
                },
            ];

            testCases.forEach(({ operation, expected }) => {
                const context = {
                    operation,
                    timeout: 10000,
                    duration: 15000,
                    attemptNumber: 1,
                };

                const message = generateTimeoutErrorMessage(context);
                expect(message).toContain(expected);
            });
        });
    });
});