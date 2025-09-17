/**
 * Integration Tests for Complete Workout Browsing Flow
 * Tests the end-to-end user journey through workout browsing functionality
 */

import { DifficultyLevel, WorkoutGoal, type ExerciseFilters } from '../../../../../types/workout';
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

describe('Workout Browsing Flow Integration Tests', () => {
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
            secondaryMuscles: ['triceps', 'anterior deltoid'],
            instructions: ['Get into plank position', 'Lower body', 'Push up'],
        },
        {
            id: '2',
            name: 'Barbell Bench Press',
            bodyPart: 'chest',
            equipment: 'barbell',
            gifUrl: 'https://example.com/bench.gif',
            target: 'pectorals',
            secondaryMuscles: ['triceps', 'anterior deltoid'],
            instructions: ['Lie on bench', 'Lower barbell to chest', 'Press up'],
        },
        {
            id: '3',
            name: 'Bicep Curl',
            bodyPart: 'upper arms',
            equipment: 'dumbbell',
            gifUrl: 'https://example.com/curl.gif',
            target: 'biceps',
            secondaryMuscles: ['brachialis'],
            instructions: ['Hold dumbbells', 'Curl up', 'Lower slowly'],
        },
        {
            id: '4',
            name: 'Squat',
            bodyPart: 'upper legs',
            equipment: 'body weight',
            gifUrl: 'https://example.com/squat.gif',
            target: 'quadriceps',
            secondaryMuscles: ['glutes', 'hamstrings'],
            instructions: ['Stand with feet apart', 'Lower into squat', 'Stand up'],
        },
    ];

    const mockMuscles = ['pectorals', 'biceps', 'quadriceps', 'triceps'];
    const mockEquipment = ['body weight', 'barbell', 'dumbbell'];
    const mockBodyParts = ['chest', 'upper arms', 'upper legs'];

    beforeAll(() => {
        Object.assign(process.env, { RAPIDAPI_KEY: 'test-api-key' });
    });

    beforeEach(() => {
        vi.clearAllMocks();
        externalApiClient = new ExternalApiClient();
        exerciseService = new ExerciseService(externalApiClient);

        // Setup default successful responses
        mockFetch.mockImplementation((url: string) => {
            if (url.includes('/exercises/targetList')) {
                return Promise.resolve({
                    ok: true,
                    status: 200,
                    json: async () => mockMuscles,
                });
            }
            if (url.includes('/exercises/equipmentList')) {
                return Promise.resolve({
                    ok: true,
                    status: 200,
                    json: async () => mockEquipment,
                });
            }
            if (url.includes('/exercises/bodyPartList')) {
                return Promise.resolve({
                    ok: true,
                    status: 200,
                    json: async () => mockBodyParts,
                });
            }
            if (url.includes('/exercises/exercise/')) {
                const id = url.split('/').pop();
                const exercise = mockExercises.find(e => e.id === id);
                return Promise.resolve({
                    ok: true,
                    status: 200,
                    json: async () => exercise,
                });
            }
            // Default exercises endpoint
            return Promise.resolve({
                ok: true,
                status: 200,
                json: async () => mockExercises,
            });
        });
    });

    describe('Complete User Journey', () => {
        it('should handle complete workout browsing flow', async () => {
            const userId = 'test-user-123';

            // Step 1: User loads workout page - get filter options
            const filterOptions = await exerciseService.getFilterOptions(userId);

            expect(filterOptions).toEqual({
                muscles: mockMuscles.sort(),
                equipment: mockEquipment.sort(),
                bodyParts: mockBodyParts.sort(),
                difficulties: Object.values(DifficultyLevel),
                goals: Object.values(WorkoutGoal),
            });

            // Step 2: User browses exercises with default filters
            const defaultFilters: ExerciseFilters = {
                page: 1,
                limit: 20,
                sortBy: 'name',
                sortOrder: 'asc',
            };

            const initialResults = await exerciseService.listExercises(defaultFilters, userId);

            expect(initialResults.exercises).toHaveLength(4);
            expect(initialResults.pagination.total).toBe(4);
            expect(initialResults.pagination.hasNext).toBe(false);

            // Step 3: User applies muscle filter
            const muscleFilters: ExerciseFilters = {
                ...defaultFilters,
                muscles: ['pectorals'],
            };

            const muscleResults = await exerciseService.listExercises(muscleFilters, userId);

            expect(muscleResults.exercises).toHaveLength(2); // Push-up and Bench Press
            expect(muscleResults.exercises.every(e =>
                e.target === 'pectorals' || e.secondaryMuscles.includes('pectorals')
            )).toBe(true);

            // Step 4: User adds equipment filter
            const combinedFilters: ExerciseFilters = {
                ...muscleFilters,
                equipment: ['body weight'],
            };

            const combinedResults = await exerciseService.listExercises(combinedFilters, userId);

            expect(combinedResults.exercises).toHaveLength(1); // Only Push-up
            expect(combinedResults.exercises[0]?.name).toBe('Push-up');

            // Step 5: User searches for specific exercise
            const searchFilters: ExerciseFilters = {
                ...defaultFilters,
                search: 'curl',
            };

            const searchResults = await exerciseService.searchExercises(searchFilters, userId);

            expect(searchResults.exercises).toHaveLength(1);
            expect(searchResults.exercises[0]?.name).toBe('Bicep Curl');

            // Step 6: User views exercise details
            const exerciseDetails = await exerciseService.getExerciseById('3');

            expect(exerciseDetails.name).toBe('Bicep Curl');
            expect(exerciseDetails.instructions).toHaveLength(3);

            // Verify all API calls were made efficiently
            const fetchCalls = mockFetch.mock.calls;
            expect(fetchCalls.length).toBeGreaterThan(0);
            expect(fetchCalls.length).toBeLessThan(20); // Should be efficient with caching
        });

        it('should handle goal-based filtering workflow', async () => {
            const userId = 'test-user-456';

            // User selects weight loss goal
            const weightLossFilters: ExerciseFilters = {
                page: 1,
                limit: 20,
                goals: [WorkoutGoal.WEIGHT_LOSS],
            };

            const weightLossResults = await exerciseService.listExercises(weightLossFilters, userId);

            // Should prefer body weight exercises for weight loss
            expect(weightLossResults.exercises.some(e => e.equipment === 'body weight')).toBe(true);

            // User switches to muscle gain goal
            const muscleGainFilters: ExerciseFilters = {
                page: 1,
                limit: 20,
                goals: [WorkoutGoal.MUSCLE_GAIN],
            };

            const muscleGainResults = await exerciseService.listExercises(muscleGainFilters, userId);

            // Should prefer equipment-based exercises for muscle gain
            expect(muscleGainResults.exercises.some(e =>
                e.equipment === 'barbell' || e.equipment === 'dumbbell'
            )).toBe(true);
        });

        it('should handle pagination workflow', async () => {
            const userId = 'test-user-789';

            // Mock larger dataset for pagination testing
            const largeDataset = Array.from({ length: 50 }, (_, i) => ({
                id: `${i + 1}`,
                name: `Exercise ${i + 1}`,
                bodyPart: 'chest',
                equipment: 'body weight',
                gifUrl: `https://example.com/exercise${i + 1}.gif`,
                target: 'pectorals',
                secondaryMuscles: ['triceps'],
                instructions: [`Instruction ${i + 1}`],
            }));

            mockFetch.mockResolvedValue({
                ok: true,
                status: 200,
                json: async () => largeDataset,
            });

            // Page 1
            const page1Filters: ExerciseFilters = {
                page: 1,
                limit: 10,
            };

            const page1Results = await exerciseService.listExercises(page1Filters, userId);

            expect(page1Results.exercises).toHaveLength(10);
            expect(page1Results.pagination.page).toBe(1);
            expect(page1Results.pagination.hasNext).toBe(true);
            expect(page1Results.pagination.hasPrevious).toBe(false);

            // Page 2
            const page2Filters: ExerciseFilters = {
                page: 2,
                limit: 10,
            };

            const page2Results = await exerciseService.listExercises(page2Filters, userId);

            expect(page2Results.exercises).toHaveLength(10);
            expect(page2Results.pagination.page).toBe(2);
            expect(page2Results.pagination.hasNext).toBe(true);
            expect(page2Results.pagination.hasPrevious).toBe(true);

            // Last page
            const lastPageFilters: ExerciseFilters = {
                page: 5,
                limit: 10,
            };

            const lastPageResults = await exerciseService.listExercises(lastPageFilters, userId);

            expect(lastPageResults.exercises).toHaveLength(10);
            expect(lastPageResults.pagination.page).toBe(5);
            expect(lastPageResults.pagination.hasNext).toBe(false);
            expect(lastPageResults.pagination.hasPrevious).toBe(true);
        });
    });

    describe('Error Recovery Flow', () => {
        it('should handle external API failures gracefully', async () => {
            const userId = 'test-user-error';

            // Mock API failure
            mockFetch.mockRejectedValueOnce(new Error('Network error'));

            // Should still attempt to provide service
            await expect(exerciseService.listExercises({
                page: 1,
                limit: 10,
            }, userId)).rejects.toThrow();

            // Recovery: API comes back online
            mockFetch.mockResolvedValueOnce({
                ok: true,
                status: 200,
                json: async () => mockExercises,
            });

            const recoveryResults = await exerciseService.listExercises({
                page: 1,
                limit: 10,
            }, userId);

            expect(recoveryResults.exercises).toHaveLength(4);
        });

        it('should handle rate limiting gracefully', async () => {
            const userId = 'test-user-rate-limit';

            // Mock rate limit response
            mockFetch.mockResolvedValueOnce({
                ok: false,
                status: 429,
                statusText: 'Too Many Requests',
            });

            await expect(exerciseService.listExercises({
                page: 1,
                limit: 10,
            }, userId)).rejects.toThrow();
        });
    });

    describe('Cache Integration', () => {
        it('should cache results across multiple requests', async () => {
            const userId = 'test-user-cache';
            const filters: ExerciseFilters = {
                page: 1,
                limit: 10,
                muscles: ['pectorals'],
            };

            // First request
            const firstResults = await exerciseService.listExercises(filters, userId);
            expect(firstResults.exercises).toHaveLength(2);

            // Second identical request should use cache
            const secondResults = await exerciseService.listExercises(filters, userId);
            expect(secondResults).toEqual(firstResults);

            // Should have made minimal API calls due to caching
            const initialCallCount = mockFetch.mock.calls.length;

            // Third request with same filters
            await exerciseService.listExercises(filters, userId);

            // Should not have made additional API calls
            expect(mockFetch.mock.calls.length).toBe(initialCallCount);
        });

        it('should invalidate cache appropriately', async () => {
            const userId = 'test-user-invalidation';

            // First request
            await exerciseService.listExercises({ page: 1, limit: 10 }, userId);
            const initialCallCount = mockFetch.mock.calls.length;

            // Different filters should not use cache
            await exerciseService.listExercises({ page: 1, limit: 20 }, userId);
            expect(mockFetch.mock.calls.length).toBeGreaterThan(initialCallCount);
        });
    });

    describe('Performance Characteristics', () => {
        it('should complete requests within acceptable time limits', async () => {
            const userId = 'test-user-performance';

            const startTime = Date.now();

            await exerciseService.listExercises({
                page: 1,
                limit: 10,
            }, userId);

            const duration = Date.now() - startTime;

            // Should complete within 5 seconds (generous for integration test)
            expect(duration).toBeLessThan(5000);
        });

        it('should handle concurrent requests efficiently', async () => {
            const userId = 'test-user-concurrent';

            const requests = Array.from({ length: 5 }, (_, i) =>
                exerciseService.listExercises({
                    page: i + 1,
                    limit: 10,
                }, userId)
            );

            const startTime = Date.now();
            const results = await Promise.all(requests);
            const duration = Date.now() - startTime;

            expect(results).toHaveLength(5);
            results.forEach(result => {
                expect(result.exercises).toBeDefined();
                expect(result.pagination).toBeDefined();
            });

            // Should handle concurrent requests efficiently
            expect(duration).toBeLessThan(10000);
        });
    });
});