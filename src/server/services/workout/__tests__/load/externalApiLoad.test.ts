/**
 * Load Testing for External API Integration
 * Tests system behavior under various load conditions with external API
 */

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkoutErrorCode } from '../../../../../types/workout';
import { ExerciseService } from '../../exerciseService';
import { ExternalApiClient } from '../../externalApiClient';

// Mock external dependencies
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock AbortSignal.timeout
Object.defineProperty(AbortSignal, 'timeout', {
    value: vi.fn(() => ({
        aborted: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    })),
    writable: true,
});

// Load test configuration
const LOAD_TEST_CONFIG = {
    LIGHT_LOAD: 10,
    MEDIUM_LOAD: 50,
    HEAVY_LOAD: 100,
    STRESS_LOAD: 200,
    MAX_RESPONSE_TIME: 5000, // 5 seconds
    RATE_LIMIT_THRESHOLD: 100, // requests per minute
    CIRCUIT_BREAKER_THRESHOLD: 5, // failures before opening
};

describe('External API Load Testing', () => {
    let externalApiClient: ExternalApiClient;
    let exerciseService: ExerciseService;

    const mockExercises = Array.from({ length: 1000 }, (_, i) => ({
        id: `${i + 1}`,
        name: `Exercise ${i + 1}`,
        bodyPart: ['chest', 'back', 'legs', 'shoulders', 'arms'][i % 5]!,
        equipment: ['body weight', 'dumbbell', 'barbell', 'cable'][i % 4]!,
        gifUrl: `https://example.com/exercise${i + 1}.gif`,
        target: ['pectorals', 'lats', 'quadriceps', 'deltoids', 'biceps'][i % 5]!,
        secondaryMuscles: ['triceps', 'anterior deltoid'],
        instructions: [`Instruction 1 for exercise ${i + 1}`, `Instruction 2 for exercise ${i + 1}`],
    }));

    beforeAll(() => {
        Object.assign(process.env, { RAPIDAPI_KEY: 'test-api-key' });

        // Increase test timeout for load tests
        vi.setConfig({ testTimeout: 60000 }); // 60 seconds
    });

    beforeEach(() => {
        vi.clearAllMocks();
        externalApiClient = new ExternalApiClient();
        exerciseService = new ExerciseService(externalApiClient);
    });

    describe('API Response Time Under Load', () => {
        it('should maintain acceptable response times under light load', async () => {
            setupMockWithLatency(100); // 100ms base latency

            const requests = Array.from({ length: LOAD_TEST_CONFIG.LIGHT_LOAD }, (_, i) =>
                measureResponseTime(() => externalApiClient.fetchExercises({ limit: 10, offset: i * 10 }))
            );

            const results = await Promise.all(requests);
            const avgResponseTime = results.reduce((sum, time) => sum + time, 0) / results.length;
            const maxResponseTime = Math.max(...results);

            console.log(`Light Load Results:
                Requests: ${LOAD_TEST_CONFIG.LIGHT_LOAD}
                Average Response Time: ${avgResponseTime.toFixed(2)}ms
                Max Response Time: ${maxResponseTime}ms
            `);

            expect(avgResponseTime).toBeLessThan(500); // 500ms average
            expect(maxResponseTime).toBeLessThan(LOAD_TEST_CONFIG.MAX_RESPONSE_TIME);
        });

        it('should handle medium load with reasonable performance', async () => {
            setupMockWithLatency(200); // 200ms base latency

            const requests = Array.from({ length: LOAD_TEST_CONFIG.MEDIUM_LOAD }, (_, i) =>
                measureResponseTime(() => externalApiClient.fetchExercises({ limit: 10, offset: i * 10 }))
            );

            const results = await Promise.all(requests);
            const avgResponseTime = results.reduce((sum, time) => sum + time, 0) / results.length;
            const maxResponseTime = Math.max(...results);
            const p95ResponseTime = results.sort((a, b) => a - b)[Math.floor(results.length * 0.95)]!;

            console.log(`Medium Load Results:
                Requests: ${LOAD_TEST_CONFIG.MEDIUM_LOAD}
                Average Response Time: ${avgResponseTime.toFixed(2)}ms
                95th Percentile: ${p95ResponseTime}ms
                Max Response Time: ${maxResponseTime}ms
            `);

            expect(avgResponseTime).toBeLessThan(1000); // 1 second average
            expect(p95ResponseTime).toBeLessThan(2000); // 2 seconds for 95th percentile
            expect(maxResponseTime).toBeLessThan(LOAD_TEST_CONFIG.MAX_RESPONSE_TIME);
        });

        it('should handle heavy load with degraded but acceptable performance', async () => {
            setupMockWithLatency(300, 0.1); // 300ms base latency, 10% failure rate

            const startTime = Date.now();
            const requests = Array.from({ length: LOAD_TEST_CONFIG.HEAVY_LOAD }, (_, i) =>
                measureResponseTime(() => externalApiClient.fetchExercises({ limit: 10, offset: i * 10 }))
                    .catch(() => -1) // Mark failures as -1
            );

            const results = await Promise.all(requests);
            const totalTime = Date.now() - startTime;

            const successfulResults = results.filter(time => time > 0);
            const failureCount = results.filter(time => time === -1).length;
            const successRate = successfulResults.length / results.length;

            if (successfulResults.length > 0) {
                const avgResponseTime = successfulResults.reduce((sum, time) => sum + time, 0) / successfulResults.length;
                const maxResponseTime = Math.max(...successfulResults);

                console.log(`Heavy Load Results:
                    Requests: ${LOAD_TEST_CONFIG.HEAVY_LOAD}
                    Success Rate: ${(successRate * 100).toFixed(1)}%
                    Failures: ${failureCount}
                    Average Response Time: ${avgResponseTime.toFixed(2)}ms
                    Max Response Time: ${maxResponseTime}ms
                    Total Test Time: ${totalTime}ms
                `);

                expect(successRate).toBeGreaterThan(0.8); // 80% success rate minimum
                expect(avgResponseTime).toBeLessThan(2000); // 2 seconds average for successful requests
            }
        });
    });

    describe('Rate Limiting Behavior', () => {
        it('should enforce rate limits correctly', async () => {
            setupMockWithRateLimit(LOAD_TEST_CONFIG.RATE_LIMIT_THRESHOLD);

            const rapidRequests = Array.from({ length: LOAD_TEST_CONFIG.RATE_LIMIT_THRESHOLD + 10 }, () =>
                externalApiClient.fetchExercises().catch(error => error)
            );

            const results = await Promise.all(rapidRequests);

            const successful = results.filter(result => Array.isArray(result)).length;
            const rateLimited = results.filter(result =>
                result instanceof Error && result.message.includes('rate limit')
            ).length;

            console.log(`Rate Limiting Results:
                Total Requests: ${rapidRequests.length}
                Successful: ${successful}
                Rate Limited: ${rateLimited}
            `);

            expect(rateLimited).toBeGreaterThan(0); // Should have some rate limited requests
            expect(successful).toBeLessThanOrEqual(LOAD_TEST_CONFIG.RATE_LIMIT_THRESHOLD);
        });

        it('should handle rate limit recovery', async () => {
            setupMockWithRateLimit(10); // Low rate limit for testing

            // Trigger rate limiting
            const initialRequests = Array.from({ length: 15 }, () =>
                externalApiClient.fetchExercises().catch(() => null)
            );
            await Promise.all(initialRequests);

            // Wait for rate limit window to reset
            await new Promise(resolve => setTimeout(resolve, 1100)); // Wait 1.1 seconds

            // Should be able to make requests again
            const recoveryResult = await externalApiClient.fetchExercises();
            expect(Array.isArray(recoveryResult)).toBe(true);
        });
    });

    describe('Circuit Breaker Behavior', () => {
        it('should open circuit breaker after consecutive failures', async () => {
            setupMockWithFailures(1.0); // 100% failure rate

            const failurePromises: Promise<any>[] = [];

            // Generate enough failures to trigger circuit breaker
            for (let i = 0; i < LOAD_TEST_CONFIG.CIRCUIT_BREAKER_THRESHOLD + 2; i++) {
                failurePromises.push(
                    externalApiClient.fetchExercises().catch(error => error)
                );
            }

            const results = await Promise.all(failurePromises);

            // Should have circuit breaker errors in the later requests
            const circuitBreakerErrors = results.filter(result =>
                result instanceof Error &&
                result.message.includes('circuit breaker') ||
                (result as any)?.code === WorkoutErrorCode.CIRCUIT_BREAKER_OPEN
            );

            expect(circuitBreakerErrors.length).toBeGreaterThan(0);
        });

        it('should allow circuit breaker recovery', async () => {
            // First, trigger circuit breaker
            setupMockWithFailures(1.0);

            for (let i = 0; i < LOAD_TEST_CONFIG.CIRCUIT_BREAKER_THRESHOLD + 1; i++) {
                try {
                    await externalApiClient.fetchExercises();
                } catch (error) {
                    // Expected failures
                }
            }

            // Verify circuit breaker is open
            const state = externalApiClient.getCircuitBreakerState();
            expect(state).toBe('OPEN');

            // Wait for circuit breaker timeout (if implemented)
            await new Promise(resolve => setTimeout(resolve, 2000));

            // Setup successful responses
            setupMockWithLatency(100);

            // Circuit breaker should eventually allow requests through
            // This might require multiple attempts depending on implementation
            let recovered = false;
            for (let attempt = 0; attempt < 5; attempt++) {
                try {
                    const result = await externalApiClient.fetchExercises();
                    if (Array.isArray(result)) {
                        recovered = true;
                        break;
                    }
                } catch (error) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }

            expect(recovered).toBe(true);
        });
    });

    describe('Retry Logic Under Load', () => {
        it('should retry failed requests with exponential backoff', async () => {
            let attemptCount = 0;

            mockFetch.mockImplementation(async () => {
                attemptCount++;
                if (attemptCount <= 2) {
                    throw new Error('Temporary failure');
                }
                return {
                    ok: true,
                    status: 200,
                    json: async () => mockExercises.slice(0, 10),
                };
            });

            const startTime = Date.now();
            const result = await externalApiClient.fetchExercises();
            const duration = Date.now() - startTime;

            expect(Array.isArray(result)).toBe(true);
            expect(attemptCount).toBe(3); // Initial + 2 retries
            expect(duration).toBeGreaterThan(100); // Should have some delay from backoff
        });

        it('should respect maximum retry attempts', async () => {
            mockFetch.mockRejectedValue(new Error('Persistent failure'));

            await expect(externalApiClient.fetchExercises()).rejects.toThrow();

            // Should have made initial request + max retries
            expect(mockFetch.mock.calls.length).toBe(4); // 1 initial + 3 retries
        });
    });

    describe('Concurrent Request Handling', () => {
        it('should handle concurrent requests to different endpoints', async () => {
            setupMockWithLatency(200);

            const concurrentRequests = [
                ...Array.from({ length: 10 }, () => externalApiClient.fetchExercises()),
                ...Array.from({ length: 5 }, () => externalApiClient.fetchMuscles()),
                ...Array.from({ length: 5 }, () => externalApiClient.fetchEquipment()),
                ...Array.from({ length: 5 }, () => externalApiClient.fetchBodyParts()),
            ];

            const startTime = Date.now();
            const results = await Promise.all(concurrentRequests);
            const duration = Date.now() - startTime;

            expect(results).toHaveLength(25);
            results.forEach(result => {
                expect(Array.isArray(result)).toBe(true);
            });

            // Should complete in reasonable time despite concurrency
            expect(duration).toBeLessThan(5000);
        });

        it('should handle mixed success/failure scenarios', async () => {
            let requestCount = 0;

            mockFetch.mockImplementation(async () => {
                requestCount++;

                // Simulate intermittent failures
                if (requestCount % 3 === 0) {
                    throw new Error('Intermittent failure');
                }

                await new Promise(resolve => setTimeout(resolve, Math.random() * 200 + 100));

                return {
                    ok: true,
                    status: 200,
                    json: async () => mockExercises.slice(0, 10),
                };
            });

            const mixedRequests = Array.from({ length: 30 }, () =>
                externalApiClient.fetchExercises().catch(error => error)
            );

            const results = await Promise.all(mixedRequests);

            const successful = results.filter(result => Array.isArray(result)).length;
            const failed = results.filter(result => result instanceof Error).length;

            console.log(`Mixed Scenario Results:
                Total Requests: ${results.length}
                Successful: ${successful}
                Failed: ${failed}
                Success Rate: ${(successful / results.length * 100).toFixed(1)}%
            `);

            expect(successful).toBeGreaterThan(0);
            expect(failed).toBeGreaterThan(0);
            expect(successful + failed).toBe(results.length);
        });
    });

    describe('Service-Level Load Testing', () => {
        it('should handle high-level service operations under load', async () => {
            setupMockWithLatency(150);

            const serviceRequests = [
                // List exercises with various filters
                ...Array.from({ length: 20 }, (_, i) =>
                    exerciseService.listExercises({
                        page: (i % 5) + 1,
                        limit: 10,
                        muscles: i % 2 === 0 ? ['pectorals'] : undefined,
                    }, `load-test-user-${i}`)
                ),

                // Search exercises
                ...Array.from({ length: 10 }, (_, i) =>
                    exerciseService.searchExercises({
                        page: 1,
                        limit: 10,
                        search: ['push', 'pull', 'squat', 'curl', 'press'][i % 5]!,
                    }, `search-user-${i}`)
                ),

                // Get filter options
                ...Array.from({ length: 5 }, (_, i) =>
                    exerciseService.getFilterOptions(`filter-user-${i}`)
                ),

                // Get exercise details
                ...Array.from({ length: 15 }, (_, i) =>
                    exerciseService.getExerciseById(`${(i % 10) + 1}`)
                ),
            ];

            const startTime = Date.now();
            const results = await Promise.allSettled(serviceRequests);
            const duration = Date.now() - startTime;

            const successful = results.filter(r => r.status === 'fulfilled').length;
            const failed = results.filter(r => r.status === 'rejected').length;

            console.log(`Service Load Test Results:
                Total Operations: ${results.length}
                Successful: ${successful}
                Failed: ${failed}
                Success Rate: ${(successful / results.length * 100).toFixed(1)}%
                Total Duration: ${duration}ms
                Average per Operation: ${(duration / results.length).toFixed(2)}ms
            `);

            expect(successful).toBeGreaterThan(results.length * 0.9); // 90% success rate
            expect(duration).toBeLessThan(15000); // Should complete within 15 seconds
        });
    });

    // Helper functions
    function setupMockWithLatency(baseLatencyMs: number, failureRate: number = 0) {
        mockFetch.mockImplementation(async (url: string) => {
            // Simulate network latency
            const latency = baseLatencyMs + Math.random() * baseLatencyMs * 0.5;
            await new Promise(resolve => setTimeout(resolve, latency));

            // Simulate failures
            if (Math.random() < failureRate) {
                throw new Error('Simulated network failure');
            }

            // Return appropriate mock data based on URL
            if (url.includes('/exercises/targetList')) {
                return {
                    ok: true,
                    status: 200,
                    json: async () => ['pectorals', 'biceps', 'quadriceps'],
                };
            }
            if (url.includes('/exercises/equipmentList')) {
                return {
                    ok: true,
                    status: 200,
                    json: async () => ['dumbbell', 'barbell', 'body weight'],
                };
            }
            if (url.includes('/exercises/bodyPartList')) {
                return {
                    ok: true,
                    status: 200,
                    json: async () => ['chest', 'arms', 'legs'],
                };
            }
            if (url.includes('/exercises/exercise/')) {
                const id = url.split('/').pop();
                const exercise = mockExercises.find(e => e.id === id);
                return {
                    ok: true,
                    status: 200,
                    json: async () => exercise || mockExercises[0],
                };
            }

            // Default exercises endpoint with pagination
            const urlObj = new URL(url);
            const limit = parseInt(urlObj.searchParams.get('limit') || '20');
            const offset = parseInt(urlObj.searchParams.get('offset') || '0');

            return {
                ok: true,
                status: 200,
                json: async () => mockExercises.slice(offset, offset + limit),
            };
        });
    }

    function setupMockWithRateLimit(requestsPerMinute: number) {
        let requestCount = 0;
        let windowStart = Date.now();

        mockFetch.mockImplementation(async () => {
            const now = Date.now();

            // Reset window if a minute has passed
            if (now - windowStart > 60000) {
                requestCount = 0;
                windowStart = now;
            }

            requestCount++;

            if (requestCount > requestsPerMinute) {
                const error = new Error('Rate limit exceeded');
                (error as any).code = WorkoutErrorCode.RATE_LIMIT_EXCEEDED;
                throw error;
            }

            return {
                ok: true,
                status: 200,
                json: async () => mockExercises.slice(0, 10),
            };
        });
    }

    function setupMockWithFailures(failureRate: number) {
        mockFetch.mockImplementation(async () => {
            if (Math.random() < failureRate) {
                throw new Error('Simulated API failure');
            }

            return {
                ok: true,
                status: 200,
                json: async () => mockExercises.slice(0, 10),
            };
        });
    }

    async function measureResponseTime<T>(operation: () => Promise<T>): Promise<number> {
        const startTime = Date.now();
        await operation();
        return Date.now() - startTime;
    }
});