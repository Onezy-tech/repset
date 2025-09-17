/**
 * End-to-End Tests for Workout tRPC Router
 * Tests complete integration from tRPC endpoints through services to external API
 */

import { DifficultyLevel, WorkoutGoal } from '@/types/workout';
import { TRPCError } from '@trpc/server';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { workoutRouter } from '../workout';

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

// Mock tRPC context
const createMockContext = (userId?: string) => ({
    auth: {
        userId: userId || null,
        sessionId: userId ? 'test-session' : null,
    },
    prisma: {
        // Add minimal prisma mock if needed
    },
    user: userId ? { id: userId, clerkId: userId, platformRoles: [] } : null,
    requestId: 'test-request-id',
});

// Test data
const mockExercises = [
    {
        id: '1',
        name: 'Push-up',
        bodyPart: 'chest',
        equipment: 'body weight',
        gifUrl: 'https://example.com/pushup.gif',
        target: 'pectorals',
        secondaryMuscles: ['triceps', 'anterior deltoid'],
        instructions: ['Get into plank position', 'Lower body to ground', 'Push back up'],
    },
    {
        id: '2',
        name: 'Barbell Bench Press',
        bodyPart: 'chest',
        equipment: 'barbell',
        gifUrl: 'https://example.com/bench.gif',
        target: 'pectorals',
        secondaryMuscles: ['triceps', 'anterior deltoid'],
        instructions: ['Lie on bench', 'Lower barbell to chest', 'Press up explosively'],
    },
    {
        id: '3',
        name: 'Dumbbell Bicep Curl',
        bodyPart: 'upper arms',
        equipment: 'dumbbell',
        gifUrl: 'https://example.com/curl.gif',
        target: 'biceps',
        secondaryMuscles: ['brachialis', 'brachioradialis'],
        instructions: ['Hold dumbbells at sides', 'Curl weights up', 'Lower slowly'],
    },
    {
        id: '4',
        name: 'Bodyweight Squat',
        bodyPart: 'upper legs',
        equipment: 'body weight',
        gifUrl: 'https://example.com/squat.gif',
        target: 'quadriceps',
        secondaryMuscles: ['glutes', 'hamstrings'],
        instructions: ['Stand with feet shoulder-width apart', 'Lower into squat', 'Stand back up'],
    },
];

const mockMuscles = ['pectorals', 'biceps', 'quadriceps', 'triceps', 'glutes'];
const mockEquipment = ['body weight', 'barbell', 'dumbbell', 'cable'];
const mockBodyParts = ['chest', 'upper arms', 'upper legs', 'back'];

describe('Workout tRPC Router E2E Tests', () => {
    beforeAll(() => {
        Object.assign(process.env, { RAPIDAPI_KEY: 'test-api-key' });
    });

    beforeEach(() => {
        vi.clearAllMocks();

        // Setup default successful mock responses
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
            const urlObj = new URL(url);
            const limit = parseInt(urlObj.searchParams.get('limit') || '20');
            const offset = parseInt(urlObj.searchParams.get('offset') || '0');

            return Promise.resolve({
                ok: true,
                status: 200,
                json: async () => mockExercises.slice(offset, offset + limit),
            });
        });
    });

    describe('Exercise List Endpoint', () => {
        it('should list exercises with default filters', async () => {
            const ctx = createMockContext('test-user-1');
            const input = {
                page: 1,
                limit: 10,
            };

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.list(input);

            expect(result).toBeDefined();
            expect(result.exercises).toHaveLength(4);
            expect(result.pagination).toEqual({
                page: 1,
                limit: 10,
                total: 4,
                hasNext: false,
                hasPrevious: false,
            });
            expect(result.filters).toBeDefined();
        });

        it('should filter exercises by muscle groups', async () => {
            const ctx = createMockContext('test-user-2');
            const input = {
                page: 1,
                limit: 10,
                muscles: ['pectorals'],
            };

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.list(input);

            expect(result.exercises).toHaveLength(2); // Push-up and Bench Press
            expect(result.exercises.every(e =>
                e.target === 'pectorals' || e.secondaryMuscles.includes('pectorals')
            )).toBe(true);
        });

        it('should filter exercises by equipment', async () => {
            const ctx = createMockContext('test-user-3');
            const input = {
                page: 1,
                limit: 10,
                equipment: ['body weight'],
            };

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.list(input);

            expect(result.exercises).toHaveLength(2); // Push-up and Squat
            expect(result.exercises.every(e => e.equipment === 'body weight')).toBe(true);
        });

        it('should filter exercises by workout goals', async () => {
            const ctx = createMockContext('test-user-4');
            const input = {
                page: 1,
                limit: 10,
                goals: [WorkoutGoal.MUSCLE_GAIN],
            };

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.list(input);

            expect(result.exercises.length).toBeGreaterThan(0);
            // Should prefer equipment-based exercises for muscle gain
            expect(result.exercises.some(e =>
                e.equipment === 'barbell' || e.equipment === 'dumbbell'
            )).toBe(true);
        });

        it('should handle pagination correctly', async () => {
            // Mock larger dataset
            const largeDataset = Array.from({ length: 25 }, (_, i) => ({
                ...mockExercises[0]!,
                id: `${i + 1}`,
                name: `Exercise ${i + 1}`,
            }));

            mockFetch.mockResolvedValue({
                ok: true,
                status: 200,
                json: async () => largeDataset,
            });

            const ctx = createMockContext('test-user-5');

            // Page 1
            const page1 = await workoutRouter
                .createCaller(ctx)
                .exercises.list({ page: 1, limit: 10 });

            expect(page1.exercises).toHaveLength(10);
            expect(page1.pagination.hasNext).toBe(true);
            expect(page1.pagination.hasPrevious).toBe(false);

            // Page 2
            const page2 = await workoutRouter
                .createCaller(ctx)
                .exercises.list({ page: 2, limit: 10 });

            expect(page2.exercises).toHaveLength(10);
            expect(page2.pagination.hasNext).toBe(true);
            expect(page2.pagination.hasPrevious).toBe(true);

            // Last page
            const page3 = await workoutRouter
                .createCaller(ctx)
                .exercises.list({ page: 3, limit: 10 });

            expect(page3.exercises).toHaveLength(5);
            expect(page3.pagination.hasNext).toBe(false);
            expect(page3.pagination.hasPrevious).toBe(true);
        });

        it('should handle combined filters', async () => {
            const ctx = createMockContext('test-user-6');
            const input = {
                page: 1,
                limit: 10,
                muscles: ['pectorals'],
                equipment: ['body weight'],
                goals: [WorkoutGoal.WEIGHT_LOSS],
            };

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.list(input);

            expect(result.exercises).toHaveLength(1); // Only Push-up matches all criteria
            expect(result.exercises[0]?.name).toBe('Push-up');
        });
    });

    describe('Exercise Search Endpoint', () => {
        it('should search exercises by name', async () => {
            const ctx = createMockContext('test-user-7');
            const input = {
                page: 1,
                limit: 10,
                search: 'push',
            };

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.search(input);

            expect(result.exercises).toHaveLength(1);
            expect(result.exercises[0]?.name).toBe('Push-up');
        });

        it('should search exercises by body part', async () => {
            const ctx = createMockContext('test-user-8');
            const input = {
                page: 1,
                limit: 10,
                search: 'chest',
            };

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.search(input);

            expect(result.exercises.length).toBeGreaterThan(0);
            expect(result.exercises.every(e => e.bodyPart === 'chest')).toBe(true);
        });

        it('should search exercises by equipment', async () => {
            const ctx = createMockContext('test-user-9');
            const input = {
                page: 1,
                limit: 10,
                search: 'dumbbell',
            };

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.search(input);

            expect(result.exercises).toHaveLength(1);
            expect(result.exercises[0]?.name).toBe('Dumbbell Bicep Curl');
        });

        it('should reject short search queries', async () => {
            const ctx = createMockContext('test-user-10');
            const input = {
                page: 1,
                limit: 10,
                search: 'p', // Too short
            };

            await expect(
                workoutRouter.createCaller(ctx).exercises.search(input)
            ).rejects.toThrow(TRPCError);
        });

        it('should combine search with filters', async () => {
            const ctx = createMockContext('test-user-11');
            const input = {
                page: 1,
                limit: 10,
                search: 'curl',
                muscles: ['biceps'],
            };

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.search(input);

            expect(result.exercises).toHaveLength(1);
            expect(result.exercises[0]?.name).toBe('Dumbbell Bicep Curl');
        });
    });

    describe('Exercise Detail Endpoint', () => {
        it('should get exercise by ID', async () => {
            const ctx = createMockContext('test-user-12');
            const input = { id: '1' };

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.getById(input);

            expect(result).toEqual(mockExercises[0]);
        });

        it('should handle non-existent exercise ID', async () => {
            mockFetch.mockResolvedValue({
                ok: true,
                status: 200,
                json: async () => null,
            });

            const ctx = createMockContext('test-user-13');
            const input = { id: 'non-existent' };

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.getById(input);

            expect(result).toBeNull();
        });
    });

    describe('Filter Options Endpoint', () => {
        it('should get all filter options', async () => {
            const ctx = createMockContext('test-user-14');

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.getFilterOptions();

            expect(result).toEqual({
                muscles: mockMuscles.sort(),
                equipment: mockEquipment.sort(),
                bodyParts: mockBodyParts.sort(),
                difficulties: Object.values(DifficultyLevel),
                goals: Object.values(WorkoutGoal),
            });
        });
    });

    describe('Favorites Endpoints', () => {
        it('should list user favorites', async () => {
            const ctx = createMockContext('test-user-15');

            const result = await workoutRouter
                .createCaller(ctx)
                .favorites.list();

            expect(Array.isArray(result)).toBe(true);
            expect(result).toHaveLength(0); // Empty by default
        });

        it('should add exercise to favorites', async () => {
            const ctx = createMockContext('test-user-16');
            const input = { exerciseId: '1' };

            const result = await workoutRouter
                .createCaller(ctx)
                .favorites.add(input);

            expect(result.success).toBe(true);
            expect(result.exerciseId).toBe('1');
        });

        it('should remove exercise from favorites', async () => {
            const ctx = createMockContext('test-user-17');
            const input = { exerciseId: '1' };

            const result = await workoutRouter
                .createCaller(ctx)
                .favorites.remove(input);

            expect(result.success).toBe(true);
            expect(result.exerciseId).toBe('1');
        });
    });

    describe('Health Endpoints', () => {
        it('should check service health', async () => {
            const ctx = createMockContext('test-user-18');

            const result = await workoutRouter
                .createCaller(ctx)
                .health.check();

            expect(result.healthy).toBe(true);
            expect(result.services).toBeDefined();
            expect(result.cache).toBeDefined();
            expect(result.performance).toBeDefined();
        });

        it('should clear cache', async () => {
            const ctx = createMockContext('test-user-19');

            const result = await workoutRouter
                .createCaller(ctx)
                .health.clearCache();

            expect(result.success).toBe(true);
            expect(result.message).toContain('cleared');
        });

        it('should get performance metrics', async () => {
            const ctx = createMockContext('test-user-20');
            const input = { periodMs: 300000 };

            const result = await workoutRouter
                .createCaller(ctx)
                .health.metrics(input);

            expect(result.metrics).toBeDefined();
            expect(result.timestamp).toBeDefined();
            expect(result.periodMs).toBe(300000);
        });
    });

    describe('Error Handling', () => {
        it('should handle external API failures', async () => {
            mockFetch.mockRejectedValue(new Error('Network error'));

            const ctx = createMockContext('test-user-21');
            const input = { page: 1, limit: 10 };

            await expect(
                workoutRouter.createCaller(ctx).exercises.list(input)
            ).rejects.toThrow(TRPCError);
        });

        it('should handle rate limiting', async () => {
            mockFetch.mockResolvedValue({
                ok: false,
                status: 429,
                statusText: 'Too Many Requests',
            });

            const ctx = createMockContext('test-user-22');
            const input = { page: 1, limit: 10 };

            await expect(
                workoutRouter.createCaller(ctx).exercises.list(input)
            ).rejects.toThrow(TRPCError);
        });

        it('should handle server errors', async () => {
            mockFetch.mockResolvedValue({
                ok: false,
                status: 500,
                statusText: 'Internal Server Error',
            });

            const ctx = createMockContext('test-user-23');
            const input = { page: 1, limit: 10 };

            await expect(
                workoutRouter.createCaller(ctx).exercises.list(input)
            ).rejects.toThrow(TRPCError);
        });

        it('should handle invalid input validation', async () => {
            const ctx = createMockContext('test-user-24');
            const input = {
                page: 0, // Invalid page number
                limit: 10,
            };

            await expect(
                workoutRouter.createCaller(ctx).exercises.list(input)
            ).rejects.toThrow();
        });
    });

    describe('Performance and Caching', () => {
        it('should cache identical requests', async () => {
            const ctx = createMockContext('test-user-25');
            const input = { page: 1, limit: 10 };

            // First request
            const result1 = await workoutRouter
                .createCaller(ctx)
                .exercises.list(input);

            const firstCallCount = mockFetch.mock.calls.length;

            // Second identical request
            const result2 = await workoutRouter
                .createCaller(ctx)
                .exercises.list(input);

            expect(result2).toEqual(result1);
            // Should not have made additional API calls due to caching
            expect(mockFetch.mock.calls.length).toBe(firstCallCount);
        });

        it('should handle concurrent requests efficiently', async () => {
            const ctx = createMockContext('test-user-26');
            const input = { page: 1, limit: 10 };

            // Make multiple concurrent requests
            const requests = Array.from({ length: 5 }, () =>
                workoutRouter.createCaller(ctx).exercises.list(input)
            );

            const startTime = Date.now();
            const results = await Promise.all(requests);
            const duration = Date.now() - startTime;

            // All should return the same result
            results.forEach(result => {
                expect(result).toEqual(results[0]);
            });

            // Should complete quickly due to caching
            expect(duration).toBeLessThan(2000);
        });

        it('should invalidate cache appropriately', async () => {
            const ctx = createMockContext('test-user-27');

            // Make initial request
            await workoutRouter
                .createCaller(ctx)
                .exercises.list({ page: 1, limit: 10 });

            const initialCallCount = mockFetch.mock.calls.length;

            // Clear cache
            await workoutRouter
                .createCaller(ctx)
                .health.clearCache();

            // Next request should hit API again
            await workoutRouter
                .createCaller(ctx)
                .exercises.list({ page: 1, limit: 10 });

            expect(mockFetch.mock.calls.length).toBeGreaterThan(initialCallCount);
        });
    });

    describe('User Context Handling', () => {
        it('should work with authenticated users', async () => {
            const ctx = createMockContext('authenticated-user');
            const input = { page: 1, limit: 10 };

            const result = await workoutRouter
                .createCaller(ctx)
                .exercises.list(input);

            expect(result.exercises).toBeDefined();
        });

        it('should work with different user contexts', async () => {
            const ctx1 = createMockContext('user-1');
            const ctx2 = createMockContext('user-2');
            const input = { page: 1, limit: 10 };

            const [result1, result2] = await Promise.all([
                workoutRouter.createCaller(ctx1).exercises.list(input),
                workoutRouter.createCaller(ctx2).exercises.list(input),
            ]);

            // Results should be the same (no user-specific filtering in this implementation)
            expect(result1.exercises).toEqual(result2.exercises);
        });
    });

    describe('Integration Flow Tests', () => {
        it('should handle complete user workout browsing session', async () => {
            const ctx = createMockContext('session-user');

            // 1. Get filter options
            const filterOptions = await workoutRouter
                .createCaller(ctx)
                .exercises.getFilterOptions();

            expect(filterOptions.muscles.length).toBeGreaterThan(0);

            // 2. List exercises with default filters
            const initialList = await workoutRouter
                .createCaller(ctx)
                .exercises.list({ page: 1, limit: 10 });

            expect(initialList.exercises.length).toBeGreaterThan(0);

            // 3. Apply muscle filter
            const filteredList = await workoutRouter
                .createCaller(ctx)
                .exercises.list({
                    page: 1,
                    limit: 10,
                    muscles: ['pectorals'],
                });

            expect(filteredList.exercises.length).toBeLessThanOrEqual(initialList.exercises.length);

            // 4. Search for specific exercise
            const searchResults = await workoutRouter
                .createCaller(ctx)
                .exercises.search({
                    page: 1,
                    limit: 10,
                    search: 'push',
                });

            expect(searchResults.exercises.length).toBeGreaterThan(0);

            // 5. Get exercise details
            const exerciseId = searchResults.exercises[0]?.id;
            if (exerciseId) {
                const exerciseDetails = await workoutRouter
                    .createCaller(ctx)
                    .exercises.getById({ id: exerciseId });

                expect(exerciseDetails?.id).toBe(exerciseId);
            }

            // 6. Add to favorites
            if (exerciseId) {
                const favoriteResult = await workoutRouter
                    .createCaller(ctx)
                    .favorites.add({ exerciseId });

                expect(favoriteResult.success).toBe(true);
            }

            // 7. Check health
            const healthCheck = await workoutRouter
                .createCaller(ctx)
                .health.check();

            expect(healthCheck.healthy).toBe(true);
        });
    });
});