/**
 * Performance Tests for Concurrent User Scenarios
 * Tests system behavior under load with multiple simultaneous users
 */

import { WorkoutGoal } from '../../../../../types/workout';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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

// Performance test configuration
const PERFORMANCE_CONFIG = {
    CONCURRENT_USERS: 50,
    REQUESTS_PER_USER: 10,
    MAX_RESPONSE_TIME: 2000, // 2 seconds
    MAX_TOTAL_TEST_TIME: 30000, // 30 seconds
    CACHE_HIT_RATE_THRESHOLD: 0.7, // 70% cache hit rate expected
};

describe('Concurrent User Performance Tests', () => {
    let exerciseService: ExerciseService;
    let externalApiClient: ExternalApiClient;

    const mockExercises = Array.from({ length: 100 }, (_, i) => ({
        id: `${i + 1}`,
        name: `Exercise ${i + 1}`,
        bodyPart: ['chest', 'back', 'legs', 'shoulders', 'arms'][i % 5]!,
        equipment: ['body weight', 'dumbbell', 'barbell', 'cable'][i % 4]!,
        gifUrl: `https://example.com/exercise${i + 1}.gif`,
        target: ['pectorals', 'lats', 'quadriceps', 'deltoids', 'biceps'][i % 5]!,
        secondaryMuscles: ['triceps', 'anterior deltoid'],
        instructions: [`Instruction 1 for exercise ${i + 1}`, `Instruction 2 for exercise ${i + 1}`],
    }));

    const mockMuscles = ['pectorals', 'lats', 'quadriceps', 'deltoids', 'biceps'];
    const mockEquipment = ['body weight', 'dumbbell', 'barbell', 'cable'];
    const mockBodyParts = ['chest', 'back', 'legs', 'shoulders', 'arms'];

    beforeAll(() => {
        Object.assign(process.env, { RAPIDAPI_KEY: 'test-api-key' });

        // Increase test timeout for performance tests
        vi.setConfig({ testTimeout: PERFORMANCE_CONFIG.MAX_TOTAL_TEST_TIME + 10000 });
    });

    beforeEach(() => {
        vi.clearAllMocks();
        externalApiClient = new ExternalApiClient();
        exerciseService = new ExerciseService(externalApiClient);

        // Setup mock responses with realistic delays
        mockFetch.mockImplementation(async (url: string) => {
            // Simulate network latency
            await new Promise(resolve => setTimeout(resolve, Math.random() * 100 + 50));

            if (url.includes('/exercises/targetList')) {
                return {
                    ok: true,
                    status: 200,
                    json: async () => mockMuscles,
                };
            }
            if (url.includes('/exercises/equipmentList')) {
                return {
                    ok: true,
                    status: 200,
                    json: async () => mockEquipment,
                };
            }
            if (url.includes('/exercises/bodyPartList')) {
                return {
                    ok: true,
                    status: 200,
                    json: async () => mockBodyParts,
                };
            }
            if (url.includes('/exercises/exercise/')) {
                const id = url.split('/').pop();
                const exercise = mockExercises.find(e => e.id === id);
                return {
                    ok: true,
                    status: 200,
                    json: async () => exercise,
                };
            }

            // Handle pagination
            const urlObj = new URL(url);
            const limit = parseInt(urlObj.searchParams.get('limit') || '20');
            const offset = parseInt(urlObj.searchParams.get('offset') || '0');

            const paginatedExercises = mockExercises.slice(offset, offset + limit);

            return {
                ok: true,
                status: 200,
                json: async () => paginatedExercises,
            };
        });
    });

    describe('High Concurrency Load Tests', () => {
        it('should handle multiple concurrent users browsing exercises', async () => {
            const startTime = Date.now();
            const userPromises: Promise<any>[] = [];
            const performanceMetrics: Array<{
                userId: string;
                requestTimes: number[];
                errors: number;
                cacheHits: number;
            }> = [];

            // Simulate concurrent users
            for (let userId = 1; userId <= PERFORMANCE_CONFIG.CONCURRENT_USERS; userId++) {
                const userPromise = simulateUserSession(`user-${userId}`, performanceMetrics);
                userPromises.push(userPromise);
            }

            // Wait for all users to complete
            const results = await Promise.allSettled(userPromises);
            const totalTime = Date.now() - startTime;

            // Analyze results
            const successfulUsers = results.filter(r => r.status === 'fulfilled').length;
            const failedUsers = results.filter(r => r.status === 'rejected').length;

            console.log(`Performance Test Results:
                Total Time: ${totalTime}ms
                Successful Users: ${successfulUsers}/${PERFORMANCE_CONFIG.CONCURRENT_USERS}
                Failed Users: ${failedUsers}
                Total API Calls: ${mockFetch.mock.calls.length}
            `);

            // Assertions
            expect(totalTime).toBeLessThan(PERFORMANCE_CONFIG.MAX_TOTAL_TEST_TIME);
            expect(successfulUsers).toBeGreaterThan(PERFORMANCE_CONFIG.CONCURRENT_USERS * 0.9); // 90% success rate
            expect(failedUsers).toBeLessThan(PERFORMANCE_CONFIG.CONCURRENT_USERS * 0.1); // Less than 10% failures

            // Analyze individual user performance
            const avgResponseTimes = performanceMetrics.map(metric => {
                const avgTime = metric.requestTimes.reduce((a, b) => a + b, 0) / metric.requestTimes.length;
                return avgTime;
            });

            const overallAvgResponseTime = avgResponseTimes.reduce((a, b) => a + b, 0) / avgResponseTimes.length;
            console.log(`Average Response Time: ${overallAvgResponseTime}ms`);

            expect(overallAvgResponseTime).toBeLessThan(PERFORMANCE_CONFIG.MAX_RESPONSE_TIME);
        });

        it('should maintain cache efficiency under load', async () => {
            const cacheMetrics = {
                hits: 0,
                misses: 0,
                totalRequests: 0,
            };

            // Track cache performance
            const originalGet = exerciseService['cacheService'].get;
            const originalSet = exerciseService['cacheService'].set;

            exerciseService['cacheService'].get = vi.fn().mockImplementation(async (key: string) => {
                cacheMetrics.totalRequests++;
                const result = await originalGet.call(exerciseService['cacheService'], key);
                if (result) {
                    cacheMetrics.hits++;
                } else {
                    cacheMetrics.misses++;
                }
                return result;
            });

            exerciseService['cacheService'].set = vi.fn().mockImplementation(async (key: string, value: any, ttl?: number) => {
                return originalSet.call(exerciseService['cacheService'], key, value, ttl);
            });

            // Simulate users with overlapping requests (should hit cache)
            const overlappingRequests = Array.from({ length: 20 }, (_, i) =>
                exerciseService.listExercises({
                    page: 1,
                    limit: 10,
                    muscles: i < 10 ? ['pectorals'] : ['lats'], // Create some overlap
                }, `user-${i}`)
            );

            await Promise.all(overlappingRequests);

            const cacheHitRate = cacheMetrics.hits / cacheMetrics.totalRequests;
            console.log(`Cache Performance:
                Total Requests: ${cacheMetrics.totalRequests}
                Cache Hits: ${cacheMetrics.hits}
                Cache Misses: ${cacheMetrics.misses}
                Hit Rate: ${(cacheHitRate * 100).toFixed(2)}%
            `);

            expect(cacheHitRate).toBeGreaterThan(PERFORMANCE_CONFIG.CACHE_HIT_RATE_THRESHOLD);
        });

        it('should handle burst traffic patterns', async () => {
            const burstSizes = [10, 25, 50, 25, 10]; // Simulate traffic spikes
            const burstResults: Array<{
                burstSize: number;
                avgResponseTime: number;
                successRate: number;
            }> = [];

            for (const burstSize of burstSizes) {
                const burstStartTime = Date.now();
                const burstPromises = Array.from({ length: burstSize }, (_, i) =>
                    exerciseService.listExercises({
                        page: Math.floor(Math.random() * 5) + 1,
                        limit: 10,
                        muscles: Math.random() > 0.5 ? ['pectorals'] : undefined,
                    }, `burst-user-${i}`)
                );

                const burstResults_inner = await Promise.allSettled(burstPromises);
                const burstTime = Date.now() - burstStartTime;

                const successful = burstResults_inner.filter(r => r.status === 'fulfilled').length;
                const successRate = successful / burstSize;
                const avgResponseTime = burstTime / burstSize;

                burstResults.push({
                    burstSize,
                    avgResponseTime,
                    successRate,
                });

                console.log(`Burst ${burstSize} users: ${avgResponseTime}ms avg, ${(successRate * 100).toFixed(1)}% success`);

                // Brief pause between bursts
                await new Promise(resolve => setTimeout(resolve, 100));
            }

            // All bursts should maintain good performance
            burstResults.forEach(result => {
                expect(result.successRate).toBeGreaterThan(0.9); // 90% success rate
                expect(result.avgResponseTime).toBeLessThan(PERFORMANCE_CONFIG.MAX_RESPONSE_TIME);
            });
        });
    });

    describe('Memory and Resource Usage', () => {
        it('should not leak memory under sustained load', async () => {
            const initialMemory = process.memoryUsage();

            // Simulate sustained load
            for (let batch = 0; batch < 10; batch++) {
                const batchPromises = Array.from({ length: 10 }, (_, i) =>
                    exerciseService.listExercises({
                        page: Math.floor(Math.random() * 5) + 1,
                        limit: 10,
                    }, `memory-test-user-${batch}-${i}`)
                );

                await Promise.all(batchPromises);

                // Force garbage collection if available
                if (global.gc) {
                    global.gc();
                }
            }

            const finalMemory = process.memoryUsage();
            const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed;

            console.log(`Memory Usage:
                Initial: ${(initialMemory.heapUsed / 1024 / 1024).toFixed(2)} MB
                Final: ${(finalMemory.heapUsed / 1024 / 1024).toFixed(2)} MB
                Increase: ${(memoryIncrease / 1024 / 1024).toFixed(2)} MB
            `);

            // Memory increase should be reasonable (less than 50MB for this test)
            expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024);
        });

        it('should handle cache size limits appropriately', async () => {
            // Fill cache with many different requests
            const cacheFillingPromises = Array.from({ length: 100 }, (_, i) =>
                exerciseService.listExercises({
                    page: i % 10 + 1,
                    limit: 10,
                    muscles: [`muscle-${i % 20}`], // Create unique cache keys
                }, `cache-test-user-${i}`)
            );

            // Some requests will fail due to invalid muscle names, but that's expected
            await Promise.allSettled(cacheFillingPromises);

            // Cache should still be functional
            const testResult = await exerciseService.listExercises({
                page: 1,
                limit: 10,
            }, 'cache-size-test-user');

            expect(testResult.exercises).toBeDefined();
        });
    });

    describe('Error Handling Under Load', () => {
        it('should gracefully handle partial API failures', async () => {
            let failureCount = 0;
            const originalFetch = mockFetch;

            // Mock intermittent failures
            mockFetch.mockImplementation(async (url: string) => {
                failureCount++;
                if (failureCount % 5 === 0) { // Fail every 5th request
                    throw new Error('Simulated network failure');
                }
                return originalFetch(url);
            });

            const requests = Array.from({ length: 20 }, (_, i) =>
                exerciseService.listExercises({
                    page: 1,
                    limit: 10,
                }, `error-test-user-${i}`)
            );

            const results = await Promise.allSettled(requests);
            const successful = results.filter(r => r.status === 'fulfilled').length;
            const failed = results.filter(r => r.status === 'rejected').length;

            console.log(`Error Handling Results:
                Successful: ${successful}
                Failed: ${failed}
                Success Rate: ${(successful / 20 * 100).toFixed(1)}%
            `);

            // Should handle some failures gracefully
            expect(successful).toBeGreaterThan(0);
            expect(failed).toBeGreaterThan(0);
        });
    });

    // Helper function to simulate a user session
    async function simulateUserSession(
        userId: string,
        performanceMetrics: Array<{
            userId: string;
            requestTimes: number[];
            errors: number;
            cacheHits: number;
        }>
    ): Promise<void> {
        const userMetrics = {
            userId,
            requestTimes: [] as number[],
            errors: 0,
            cacheHits: 0,
        };

        try {
            // Simulate typical user behavior
            const actions = [
                // Load initial page
                () => exerciseService.listExercises({ page: 1, limit: 10 }, userId),

                // Browse different pages
                () => exerciseService.listExercises({ page: 2, limit: 10 }, userId),

                // Apply muscle filter
                () => exerciseService.listExercises({
                    page: 1,
                    limit: 10,
                    muscles: ['pectorals']
                }, userId),

                // Search for exercise
                () => exerciseService.searchExercises({
                    page: 1,
                    limit: 10,
                    search: 'push'
                }, userId),

                // Get filter options
                () => exerciseService.getFilterOptions(userId),

                // View exercise details
                () => exerciseService.getExerciseById('1'),

                // Apply goal filter
                () => exerciseService.listExercises({
                    page: 1,
                    limit: 10,
                    goals: [WorkoutGoal.MUSCLE_GAIN]
                }, userId),

                // Combined filters
                () => exerciseService.listExercises({
                    page: 1,
                    limit: 10,
                    muscles: ['pectorals'],
                    equipment: ['dumbbell']
                }, userId),
            ];

            // Execute actions with random delays to simulate real user behavior
            for (let i = 0; i < PERFORMANCE_CONFIG.REQUESTS_PER_USER; i++) {
                const action = actions[i % actions.length]!;

                try {
                    const startTime = Date.now();
                    await action();
                    const responseTime = Date.now() - startTime;
                    userMetrics.requestTimes.push(responseTime);

                    // Random delay between requests (100-500ms)
                    await new Promise(resolve =>
                        setTimeout(resolve, Math.random() * 400 + 100)
                    );
                } catch (error) {
                    userMetrics.errors++;
                }
            }
        } finally {
            performanceMetrics.push(userMetrics);
        }
    }
});