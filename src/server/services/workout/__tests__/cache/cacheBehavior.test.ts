/**
 * Cache Behavior Tests Under Various Conditions
 * Tests caching functionality, invalidation, and performance characteristics
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExerciseFilters } from '../../../../../types/workout';
import { CACHE_CONFIGS, CacheKeyBuilder, CacheService } from '../../cacheService';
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

describe('Cache Behavior Tests', () => {
    let cacheService: CacheService;
    let exerciseService: ExerciseService;
    let externalApiClient: ExternalApiClient;

    const mockExercises = [
        {
            id: '1',
            name: 'Push-up',
            bodyPart: 'chest',
            equipment: 'body weight',
            gifUrl: 'https://example.com/pushup.gif',
            target: 'pectorals',
            secondaryMuscles: ['triceps'],
            instructions: ['Get into plank position', 'Lower body', 'Push up'],
        },
        {
            id: '2',
            name: 'Bench Press',
            bodyPart: 'chest',
            equipment: 'barbell',
            gifUrl: 'https://example.com/bench.gif',
            target: 'pectorals',
            secondaryMuscles: ['triceps'],
            instructions: ['Lie on bench', 'Lower barbell', 'Press up'],
        },
    ];

    beforeEach(() => {
        vi.clearAllMocks();
        Object.assign(process.env, { RAPIDAPI_KEY: 'test-api-key' });

        cacheService = new CacheService(CACHE_CONFIGS.EXERCISE_LIST);
        externalApiClient = new ExternalApiClient();
        exerciseService = new ExerciseService(externalApiClient);

        // Setup default mock responses
        mockFetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => mockExercises,
        });
    });

    describe('Basic Cache Operations', () => {
        it('should store and retrieve values correctly', async () => {
            const key = 'test-key';
            const value = { data: 'test-value', timestamp: Date.now() };

            // Store value
            await cacheService.set(key, value);

            // Retrieve value
            const retrieved = await cacheService.get(key);
            expect(retrieved).toEqual(value);
        });

        it('should return null for non-existent keys', async () => {
            const result = await cacheService.get('non-existent-key');
            expect(result).toBeNull();
        });

        it('should handle TTL expiration correctly', async () => {
            const key = 'ttl-test-key';
            const value = { data: 'expires-soon' };
            const shortTTL = 100; // 100ms

            // Store with short TTL
            await cacheService.set(key, value, shortTTL);

            // Should be available immediately
            const immediate = await cacheService.get(key);
            expect(immediate).toEqual(value);

            // Wait for expiration
            await new Promise(resolve => setTimeout(resolve, shortTTL + 50));

            // Should be expired
            const expired = await cacheService.get(key);
            expect(expired).toBeNull();
        });

        it('should handle cache invalidation patterns', async () => {
            // Store multiple related keys
            await cacheService.set('exercises:list:page1', { page: 1 });
            await cacheService.set('exercises:list:page2', { page: 2 });
            await cacheService.set('exercises:detail:1', { id: 1 });
            await cacheService.set('other:data', { other: true });

            // Invalidate exercise list pattern
            await cacheService.invalidate('exercises:list:*');

            // List items should be gone
            expect(await cacheService.get('exercises:list:page1')).toBeNull();
            expect(await cacheService.get('exercises:list:page2')).toBeNull();

            // Detail and other data should remain
            expect(await cacheService.get('exercises:detail:1')).toEqual({ id: 1 });
            expect(await cacheService.get('other:data')).toEqual({ other: true });
        });

        it('should handle getOrSet operations correctly', async () => {
            const key = 'get-or-set-test';
            let fetcherCallCount = 0;

            const fetcher = async () => {
                fetcherCallCount++;
                return { data: `fetched-${fetcherCallCount}` };
            };

            // First call should fetch
            const first = await cacheService.getOrSet(key, fetcher);
            expect(first).toEqual({ data: 'fetched-1' });
            expect(fetcherCallCount).toBe(1);

            // Second call should use cache
            const second = await cacheService.getOrSet(key, fetcher);
            expect(second).toEqual({ data: 'fetched-1' });
            expect(fetcherCallCount).toBe(1); // Should not have called fetcher again
        });
    });

    describe('Cache Key Generation', () => {
        it('should generate consistent keys for identical filters', () => {
            const filters1: ExerciseFilters = {
                page: 1,
                limit: 10,
                muscles: ['pectorals', 'biceps'],
                equipment: ['dumbbell'],
            };

            const filters2: ExerciseFilters = {
                page: 1,
                limit: 10,
                muscles: ['pectorals', 'biceps'],
                equipment: ['dumbbell'],
            };

            const key1 = CacheKeyBuilder.exerciseList(filters1);
            const key2 = CacheKeyBuilder.exerciseList(filters2);

            expect(key1).toBe(key2);
        });

        it('should generate different keys for different filters', () => {
            const filters1: ExerciseFilters = {
                page: 1,
                limit: 10,
                muscles: ['pectorals'],
            };

            const filters2: ExerciseFilters = {
                page: 1,
                limit: 10,
                muscles: ['biceps'],
            };

            const key1 = CacheKeyBuilder.exerciseList(filters1);
            const key2 = CacheKeyBuilder.exerciseList(filters2);

            expect(key1).not.toBe(key2);
        });

        it('should normalize filter order for consistent keys', () => {
            const filters1: ExerciseFilters = {
                page: 1,
                limit: 10,
                muscles: ['pectorals', 'biceps'],
                equipment: ['dumbbell', 'barbell'],
            };

            const filters2: ExerciseFilters = {
                page: 1,
                limit: 10,
                muscles: ['biceps', 'pectorals'], // Different order
                equipment: ['barbell', 'dumbbell'], // Different order
            };

            const key1 = CacheKeyBuilder.exerciseList(filters1);
            const key2 = CacheKeyBuilder.exerciseList(filters2);

            expect(key1).toBe(key2);
        });

        it('should handle search queries in cache keys', () => {
            const searchFilters: ExerciseFilters = {
                page: 1,
                limit: 10,
                search: 'push up',
            };

            const key = CacheKeyBuilder.searchResults('push up', searchFilters);
            expect(key).toContain('search');
            expect(key).toContain('push_up'); // Should normalize search query
        });
    });

    describe('Exercise Service Cache Integration', () => {
        it('should cache exercise list results', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 10,
            };

            // First request
            const firstResult = await exerciseService.listExercises(filters, 'user1');
            expect(firstResult.exercises).toHaveLength(2);

            // Verify API was called
            expect(mockFetch).toHaveBeenCalled();
            const firstCallCount = mockFetch.mock.calls.length;

            // Second identical request
            const secondResult = await exerciseService.listExercises(filters, 'user1');
            expect(secondResult).toEqual(firstResult);

            // Should not have made additional API calls
            expect(mockFetch.mock.calls.length).toBe(firstCallCount);
        });

        it('should cache filter options with longer TTL', async () => {
            mockFetch.mockImplementation((url: string) => {
                if (url.includes('/exercises/targetList')) {
                    return Promise.resolve({
                        ok: true,
                        status: 200,
                        json: async () => ['pectorals', 'biceps'],
                    });
                }
                if (url.includes('/exercises/equipmentList')) {
                    return Promise.resolve({
                        ok: true,
                        status: 200,
                        json: async () => ['dumbbell', 'barbell'],
                    });
                }
                if (url.includes('/exercises/bodyPartList')) {
                    return Promise.resolve({
                        ok: true,
                        status: 200,
                        json: async () => ['chest', 'arms'],
                    });
                }
                return Promise.resolve({
                    ok: true,
                    status: 200,
                    json: async () => mockExercises,
                });
            });

            // First request for filter options
            const firstOptions = await exerciseService.getFilterOptions('user1');
            expect(firstOptions.muscles).toEqual(['pectorals', 'biceps']);

            const firstCallCount = mockFetch.mock.calls.length;

            // Second request should use cache
            const secondOptions = await exerciseService.getFilterOptions('user1');
            expect(secondOptions).toEqual(firstOptions);

            // Should not have made additional API calls
            expect(mockFetch.mock.calls.length).toBe(firstCallCount);
        });

        it('should cache individual exercise details', async () => {
            const exerciseId = '1';

            mockFetch.mockImplementation((url: string) => {
                if (url.includes(`/exercises/exercise/${exerciseId}`)) {
                    return Promise.resolve({
                        ok: true,
                        status: 200,
                        json: async () => mockExercises[0],
                    });
                }
                return Promise.resolve({
                    ok: true,
                    status: 200,
                    json: async () => mockExercises,
                });
            });

            // First request
            const firstDetail = await exerciseService.getExerciseById(exerciseId);
            expect(firstDetail.name).toBe('Push-up');

            const firstCallCount = mockFetch.mock.calls.length;

            // Second request should use cache
            const secondDetail = await exerciseService.getExerciseById(exerciseId);
            expect(secondDetail).toEqual(firstDetail);

            // Should not have made additional API calls for the detail
            expect(mockFetch.mock.calls.length).toBe(firstCallCount);
        });
    });

    describe('Cache Performance Under Load', () => {
        it('should handle concurrent cache operations', async () => {
            const concurrentOperations = Array.from({ length: 50 }, async (_, i) => {
                const key = `concurrent-key-${i % 10}`; // Some overlap
                const value = { data: `value-${i}`, timestamp: Date.now() };

                await cacheService.set(key, value);
                return cacheService.get(key);
            });

            const results = await Promise.all(concurrentOperations);

            // All operations should complete successfully
            expect(results).toHaveLength(50);
            results.forEach(result => {
                expect(result).toBeDefined();
                expect(result).toHaveProperty('data');
            });
        });

        it('should maintain cache consistency under concurrent access', async () => {
            const key = 'consistency-test';
            let setCount = 0;

            // Multiple concurrent sets to the same key
            const setOperations = Array.from({ length: 10 }, async () => {
                const value = { data: `set-${++setCount}`, timestamp: Date.now() };
                await cacheService.set(key, value);
                return value;
            });

            await Promise.all(setOperations);

            // Final value should be one of the set values
            const finalValue = await cacheService.get<{ data: string; timestamp: number }>(key);
            expect(finalValue).toBeDefined();
            expect(finalValue).toHaveProperty('data');
            expect(finalValue!.data).toMatch(/^set-\d+$/);
        });

        it('should handle cache size limits gracefully', async () => {
            // Fill cache with many entries
            const fillOperations = Array.from({ length: 1000 }, async (i) => {
                const key = `fill-key-${i}`;
                const value = { data: `fill-value-${i}`, large: 'x'.repeat(1000) };
                await cacheService.set(key, value);
            });

            await Promise.all(fillOperations);

            // Cache should still be functional
            const testKey = 'test-after-fill';
            const testValue = { data: 'test-value' };

            await cacheService.set(testKey, testValue);
            const retrieved = await cacheService.get(testKey);

            expect(retrieved).toEqual(testValue);
        });
    });

    describe('Cache Invalidation Strategies', () => {
        it('should invalidate related caches when data changes', async () => {
            // Setup initial cached data
            const listFilters: ExerciseFilters = { page: 1, limit: 10 };
            await exerciseService.listExercises(listFilters, 'user1');

            const searchFilters: ExerciseFilters = { page: 1, limit: 10, search: 'push' };
            await exerciseService.searchExercises(searchFilters, 'user1');

            // Simulate data change by clearing cache
            await exerciseService.clearCache();

            // Mock new data
            const newMockExercises = [
                ...mockExercises,
                {
                    id: '3',
                    name: 'New Exercise',
                    bodyPart: 'legs',
                    equipment: 'body weight',
                    gifUrl: 'https://example.com/new.gif',
                    target: 'quadriceps',
                    secondaryMuscles: ['glutes'],
                    instructions: ['New instruction'],
                },
            ];

            mockFetch.mockResolvedValue({
                ok: true,
                status: 200,
                json: async () => newMockExercises,
            });

            // Next requests should fetch fresh data
            const newListResult = await exerciseService.listExercises(listFilters, 'user1');
            expect(newListResult.exercises).toHaveLength(3);

            const newSearchResult = await exerciseService.searchExercises(searchFilters, 'user1');
            expect(newSearchResult.exercises.length).toBeGreaterThan(0);
        });

        it('should handle selective cache invalidation', async () => {
            // Cache different types of data
            await exerciseService.listExercises({ page: 1, limit: 10 }, 'user1');
            await exerciseService.getFilterOptions('user1');
            await exerciseService.getExerciseById('1');

            const initialCallCount = mockFetch.mock.calls.length;

            // Invalidate only exercise lists (not filter options or details)
            const listCacheService = exerciseService['cacheService'];
            await listCacheService.invalidate('exercises:list:*');

            // List should be refetched
            await exerciseService.listExercises({ page: 1, limit: 10 }, 'user1');
            expect(mockFetch.mock.calls.length).toBeGreaterThan(initialCallCount);

            const afterListCallCount = mockFetch.mock.calls.length;

            // Filter options should still be cached
            await exerciseService.getFilterOptions('user1');
            expect(mockFetch.mock.calls.length).toBe(afterListCallCount);

            // Exercise details should still be cached
            await exerciseService.getExerciseById('1');
            expect(mockFetch.mock.calls.length).toBe(afterListCallCount);
        });
    });

    describe('Cache Error Handling', () => {
        it('should handle cache failures gracefully', async () => {
            // Mock cache failure
            const originalGet = cacheService.get;
            cacheService.get = vi.fn().mockRejectedValue(new Error('Cache failure'));

            // Service should still work by fetching from API
            const result = await exerciseService.listExercises({ page: 1, limit: 10 }, 'user1');
            expect(result.exercises).toHaveLength(2);
            expect(mockFetch).toHaveBeenCalled();

            // Restore cache
            cacheService.get = originalGet;
        });

        it('should handle cache set failures gracefully', async () => {
            // Mock cache set failure
            const originalSet = cacheService.set;
            cacheService.set = vi.fn().mockRejectedValue(new Error('Cache set failure'));

            // Service should still return data even if caching fails
            const result = await exerciseService.listExercises({ page: 1, limit: 10 }, 'user1');
            expect(result.exercises).toHaveLength(2);
            expect(mockFetch).toHaveBeenCalled();

            // Restore cache
            cacheService.set = originalSet;
        });
    });

    describe('Cache Statistics and Monitoring', () => {
        it('should track cache hit/miss statistics', async () => {
            const filters: ExerciseFilters = { page: 1, limit: 10 };

            // First request (cache miss)
            await exerciseService.listExercises(filters, 'user1');

            // Second request (cache hit)
            await exerciseService.listExercises(filters, 'user1');

            // Get cache statistics
            const stats = exerciseService.getCacheStats();

            expect(stats).toBeDefined();
            expect(stats.exerciseList).toBeDefined();
            expect(stats.exerciseList.size).toBeGreaterThan(0);
        });

        it('should provide cache performance metrics', async () => {
            const startTime = Date.now();

            // Perform various cache operations
            await exerciseService.listExercises({ page: 1, limit: 10 }, 'user1');
            await exerciseService.listExercises({ page: 1, limit: 10 }, 'user1'); // Cache hit
            await exerciseService.getFilterOptions('user1');
            await exerciseService.getFilterOptions('user1'); // Cache hit

            const endTime = Date.now();
            const stats = exerciseService.getCacheStats();

            // Cache should improve performance
            expect(endTime - startTime).toBeLessThan(5000); // Should be fast
            expect(stats.exerciseList.hitRate).toBeGreaterThan(0);
        });
    });
});