import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import {
    DifficultyLevel,
    ExerciseFilters,
    ExternalExercise,
    WorkoutError,
    WorkoutErrorCode,
    WorkoutGoal,
} from '../../../../types/workout';
import { ExerciseService } from '../exerciseService';
import { ExternalApiClient } from '../externalApiClient';

// Mock the external API client
vi.mock('../externalApiClient');

// Mock data
const mockExercises: ExternalExercise[] = [
    {
        id: '1',
        name: 'Push Up',
        bodyPart: 'chest',
        equipment: 'body weight',
        gifUrl: 'https://example.com/pushup.gif',
        target: 'pectorals',
        secondaryMuscles: ['triceps', 'anterior deltoid'],
        instructions: ['Start in plank position', 'Lower body to ground', 'Push back up'],
    },
    {
        id: '2',
        name: 'Barbell Squat',
        bodyPart: 'upper legs',
        equipment: 'barbell',
        gifUrl: 'https://example.com/squat.gif',
        target: 'quadriceps',
        secondaryMuscles: ['glutes', 'hamstrings'],
        instructions: ['Stand with feet shoulder-width apart', 'Lower into squat', 'Return to standing'],
    },
    {
        id: '3',
        name: 'Dumbbell Bicep Curl',
        bodyPart: 'upper arms',
        equipment: 'dumbbell',
        gifUrl: 'https://example.com/curl.gif',
        target: 'biceps',
        secondaryMuscles: ['forearms'],
        instructions: ['Hold dumbbells at sides', 'Curl weights up', 'Lower slowly'],
    },
    {
        id: '4',
        name: 'Plank',
        bodyPart: 'waist',
        equipment: 'body weight',
        gifUrl: 'https://example.com/plank.gif',
        target: 'abs',
        secondaryMuscles: ['shoulders', 'back'],
        instructions: ['Start in push-up position', 'Hold position', 'Keep body straight'],
    },
    {
        id: '5',
        name: 'Deadlift',
        bodyPart: 'back',
        equipment: 'barbell',
        gifUrl: 'https://example.com/deadlift.gif',
        target: 'lats',
        secondaryMuscles: ['hamstrings', 'glutes', 'traps'],
        instructions: ['Stand with feet hip-width apart', 'Bend at hips and knees', 'Lift bar to standing'],
    },
];

const mockMuscles = ['pectorals', 'quadriceps', 'biceps', 'abs', 'lats', 'triceps', 'glutes', 'hamstrings'];
const mockEquipment = ['body weight', 'barbell', 'dumbbell', 'cable', 'kettlebell'];
const mockBodyParts = ['chest', 'upper legs', 'upper arms', 'waist', 'back'];

describe('ExerciseService', () => {
    let exerciseService: ExerciseService;
    let mockExternalApiClient: Mock;

    beforeEach(() => {
        // Reset all mocks
        vi.clearAllMocks();

        // Create mock external API client
        mockExternalApiClient = vi.mocked(ExternalApiClient);
        mockExternalApiClient.prototype.fetchExercises = vi.fn().mockResolvedValue(mockExercises);
        mockExternalApiClient.prototype.fetchMuscles = vi.fn().mockResolvedValue(mockMuscles);
        mockExternalApiClient.prototype.fetchEquipment = vi.fn().mockResolvedValue(mockEquipment);
        mockExternalApiClient.prototype.fetchBodyParts = vi.fn().mockResolvedValue(mockBodyParts);
        mockExternalApiClient.prototype.fetchExerciseById = vi.fn();
        mockExternalApiClient.prototype.healthCheck = vi.fn().mockResolvedValue(true);

        // Create service instance
        const apiClient = new ExternalApiClient();
        exerciseService = new ExerciseService(apiClient);
    });

    afterEach(async () => {
        // Clean up cache
        await exerciseService.clearCache();
    });

    describe('listExercises', () => {
        it('should return paginated exercise list with default filters', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
            };

            const result = await exerciseService.listExercises(filters);

            expect(result).toMatchObject({
                exercises: expect.arrayContaining([
                    expect.objectContaining({
                        id: expect.any(String),
                        name: expect.any(String),
                        bodyPart: expect.any(String),
                    }),
                ]),
                pagination: {
                    page: 1,
                    limit: 20,
                    total: mockExercises.length,
                    hasNext: false,
                    hasPrevious: false,
                },
                filters: {
                    muscles: [],
                    equipment: [],
                    difficulty: [],
                    goals: [],
                    bodyParts: [],
                },
            });
        });

        it('should filter exercises by muscle groups', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                muscles: ['pectorals'],
            };

            const result = await exerciseService.listExercises(filters);

            expect(result.exercises).toHaveLength(1);
            expect(result.exercises[0].target).toBe('pectorals');
            expect(result.filters.muscles).toEqual(['pectorals']);
        });

        it('should filter exercises by equipment', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                equipment: ['barbell'],
            };

            const result = await exerciseService.listExercises(filters);

            expect(result.exercises).toHaveLength(2);
            expect(result.exercises.every(ex => ex.equipment === 'barbell')).toBe(true);
        });

        it('should filter exercises by body parts', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                bodyParts: ['chest'],
            };

            const result = await exerciseService.listExercises(filters);

            expect(result.exercises).toHaveLength(1);
            expect(result.exercises[0].bodyPart).toBe('chest');
        });

        it('should filter exercises by workout goals', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                goals: [WorkoutGoal.MUSCLE_GAIN],
            };

            const result = await exerciseService.listExercises(filters);

            // Should return exercises that match muscle gain goals
            expect(result.exercises.length).toBeGreaterThan(0);
            expect(result.filters.goals).toEqual([WorkoutGoal.MUSCLE_GAIN]);
        });

        it('should apply multiple filters simultaneously', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                muscles: ['quadriceps'],
                equipment: ['barbell'],
                bodyParts: ['upper legs'],
            };

            const result = await exerciseService.listExercises(filters);

            expect(result.exercises).toHaveLength(1);
            expect(result.exercises[0].name).toBe('Barbell Squat');
        });

        it('should handle pagination correctly', async () => {
            const filters: ExerciseFilters = {
                page: 2,
                limit: 2,
            };

            const result = await exerciseService.listExercises(filters);

            expect(result.pagination).toMatchObject({
                page: 2,
                limit: 2,
                total: mockExercises.length,
                hasNext: true,
                hasPrevious: true,
            });
            expect(result.exercises).toHaveLength(2);
        });

        it('should sort exercises by name in ascending order by default', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                sortBy: 'name',
                sortOrder: 'asc',
            };

            const result = await exerciseService.listExercises(filters);

            const names = result.exercises.map(ex => ex.name);
            const sortedNames = [...names].sort();
            expect(names).toEqual(sortedNames);
        });

        it('should sort exercises by name in descending order', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                sortBy: 'name',
                sortOrder: 'desc',
            };

            const result = await exerciseService.listExercises(filters);

            const names = result.exercises.map(ex => ex.name);
            const sortedNames = [...names].sort().reverse();
            expect(names).toEqual(sortedNames);
        });

        it('should use cache for repeated requests', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
            };

            // First request
            await exerciseService.listExercises(filters);

            // Second request (should use cache)
            await exerciseService.listExercises(filters);

            // External API should only be called once for fetching exercises
            expect(mockExternalApiClient.prototype.fetchExercises).toHaveBeenCalledTimes(1);
        });

        it('should handle external API errors gracefully', async () => {
            mockExternalApiClient.prototype.fetchExercises.mockRejectedValueOnce(
                new Error('API unavailable')
            );

            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
            };

            await expect(exerciseService.listExercises(filters)).rejects.toThrow(WorkoutError);
        });
    });

    describe('searchExercises', () => {
        it('should perform fuzzy search on exercise names', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: 'push',
            };

            const result = await exerciseService.searchExercises(filters);

            expect(result.exercises.length).toBeGreaterThan(0);
            expect(result.exercises.some(ex => ex.name === 'Push Up')).toBe(true);
        });

        it('should search in multiple fields (name, bodyPart, target)', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: 'chest',
            };

            const result = await exerciseService.searchExercises(filters);

            expect(result.exercises.length).toBeGreaterThan(0);
            expect(
                result.exercises.some(ex =>
                    ex.bodyPart.includes('chest') ||
                    ex.target.includes('chest') ||
                    ex.name.toLowerCase().includes('chest')
                )
            ).toBe(true);
        });

        it('should handle partial matches with fuzzy matching', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: 'sqat', // Misspelled "squat"
            };

            const result = await exerciseService.searchExercises(filters);

            // Should still find "Barbell Squat" due to fuzzy matching
            expect(result.exercises.some(ex => ex.name.includes('Squat'))).toBe(true);
        });

        it('should combine search with other filters', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: 'barbell',
                bodyParts: ['upper legs'],
            };

            const result = await exerciseService.searchExercises(filters);

            expect(result.exercises).toHaveLength(1);
            expect(result.exercises[0].name).toBe('Barbell Squat');
        });

        it('should fall back to regular listing for very short queries', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: 'a', // Single character
            };

            const result = await exerciseService.searchExercises(filters);

            // Should return all exercises (no search applied)
            expect(result.exercises).toHaveLength(mockExercises.length);
        });

        it('should cache search results', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: 'push',
            };

            // First search
            await exerciseService.searchExercises(filters);

            // Second search (should use cache)
            await exerciseService.searchExercises(filters);

            // External API should only be called once
            expect(mockExternalApiClient.prototype.fetchExercises).toHaveBeenCalledTimes(1);
        });
    });

    describe('getExerciseById', () => {
        it('should fetch exercise by ID', async () => {
            const mockExercise = mockExercises[0];
            mockExternalApiClient.prototype.fetchExerciseById.mockResolvedValueOnce(mockExercise);

            const result = await exerciseService.getExerciseById('1');

            expect(result).toEqual(mockExercise);
            expect(mockExternalApiClient.prototype.fetchExerciseById).toHaveBeenCalledWith('1');
        });

        it('should cache exercise details', async () => {
            const mockExercise = mockExercises[0];
            mockExternalApiClient.prototype.fetchExerciseById.mockResolvedValueOnce(mockExercise);

            // First request
            await exerciseService.getExerciseById('1');

            // Second request (should use cache)
            await exerciseService.getExerciseById('1');

            expect(mockExternalApiClient.prototype.fetchExerciseById).toHaveBeenCalledTimes(1);
        });

        it('should handle invalid exercise ID', async () => {
            mockExternalApiClient.prototype.fetchExerciseById.mockRejectedValueOnce(
                new Error('Exercise not found')
            );

            await expect(exerciseService.getExerciseById('invalid')).rejects.toThrow(WorkoutError);
        });
    });

    describe('getFilterOptions', () => {
        it('should fetch and return all filter options', async () => {
            const result = await exerciseService.getFilterOptions();

            expect(result).toMatchObject({
                muscles: expect.arrayContaining(mockMuscles),
                equipment: expect.arrayContaining(mockEquipment),
                bodyParts: expect.arrayContaining(mockBodyParts),
                difficulties: Object.values(DifficultyLevel),
                goals: Object.values(WorkoutGoal),
            });
        });

        it('should sort filter options alphabetically', async () => {
            const result = await exerciseService.getFilterOptions();

            // Check if arrays are sorted
            expect(result.muscles).toEqual([...result.muscles].sort());
            expect(result.equipment).toEqual([...result.equipment].sort());
            expect(result.bodyParts).toEqual([...result.bodyParts].sort());
        });

        it('should cache filter options', async () => {
            // First request
            await exerciseService.getFilterOptions();

            // Second request (should use cache)
            await exerciseService.getFilterOptions();

            expect(mockExternalApiClient.prototype.fetchMuscles).toHaveBeenCalledTimes(1);
            expect(mockExternalApiClient.prototype.fetchEquipment).toHaveBeenCalledTimes(1);
            expect(mockExternalApiClient.prototype.fetchBodyParts).toHaveBeenCalledTimes(1);
        });

        it('should handle external API errors', async () => {
            mockExternalApiClient.prototype.fetchMuscles.mockRejectedValueOnce(
                new Error('API error')
            );

            await expect(exerciseService.getFilterOptions()).rejects.toThrow(WorkoutError);
        });
    });

    describe('Goal-based filtering', () => {
        it('should filter exercises for weight loss goals', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                goals: [WorkoutGoal.WEIGHT_LOSS],
            };

            const result = await exerciseService.listExercises(filters);

            // Should prefer body weight and cardio exercises
            expect(result.exercises.length).toBeGreaterThan(0);
            expect(
                result.exercises.some(ex =>
                    ex.equipment === 'body weight' ||
                    ex.bodyPart === 'waist' ||
                    ex.target === 'abs'
                )
            ).toBe(true);
        });

        it('should filter exercises for muscle gain goals', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                goals: [WorkoutGoal.MUSCLE_GAIN],
            };

            const result = await exerciseService.listExercises(filters);

            // Should prefer barbell and dumbbell exercises
            expect(result.exercises.length).toBeGreaterThan(0);
            expect(
                result.exercises.some(ex =>
                    ex.equipment === 'barbell' ||
                    ex.equipment === 'dumbbell' ||
                    ['chest', 'back', 'upper arms'].includes(ex.bodyPart)
                )
            ).toBe(true);
        });

        it('should filter exercises for strength goals', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                goals: [WorkoutGoal.STRENGTH],
            };

            const result = await exerciseService.listExercises(filters);

            // Should prefer compound movements with barbells
            expect(result.exercises.length).toBeGreaterThan(0);
            expect(
                result.exercises.some(ex =>
                    ex.equipment === 'barbell' ||
                    ['chest', 'back', 'upper legs'].includes(ex.bodyPart)
                )
            ).toBe(true);
        });

        it('should handle multiple workout goals', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                goals: [WorkoutGoal.MUSCLE_GAIN, WorkoutGoal.STRENGTH],
            };

            const result = await exerciseService.listExercises(filters);

            expect(result.exercises.length).toBeGreaterThan(0);
            expect(result.filters.goals).toEqual([WorkoutGoal.MUSCLE_GAIN, WorkoutGoal.STRENGTH]);
        });
    });

    describe('Cache management', () => {
        it('should clear all caches', async () => {
            // Populate caches
            await exerciseService.listExercises({ page: 1, limit: 20 });
            await exerciseService.getFilterOptions();

            // Clear caches
            await exerciseService.clearCache();

            // Next requests should hit external API again
            await exerciseService.listExercises({ page: 1, limit: 20 });

            expect(mockExternalApiClient.prototype.fetchExercises).toHaveBeenCalledTimes(2);
        });

        it('should provide cache statistics', async () => {
            await exerciseService.listExercises({ page: 1, limit: 20 });

            const stats = exerciseService.getCacheStats();

            expect(stats).toHaveProperty('exerciseList');
            expect(stats).toHaveProperty('filterOptions');
            expect(stats).toHaveProperty('exerciseDetails');
            expect(stats.exerciseList.hits).toBeGreaterThanOrEqual(0);
        });
    });

    describe('Health check', () => {
        it('should return true when service is healthy', async () => {
            const isHealthy = await exerciseService.healthCheck();

            expect(isHealthy).toBe(true);
            expect(mockExternalApiClient.prototype.healthCheck).toHaveBeenCalled();
        });

        it('should return false when external API is unhealthy', async () => {
            mockExternalApiClient.prototype.healthCheck.mockResolvedValueOnce(false);

            const isHealthy = await exerciseService.healthCheck();

            expect(isHealthy).toBe(false);
        });

        it('should return false when cache operations fail', async () => {
            // Mock cache failure by throwing error in health check
            vi.spyOn(exerciseService, 'healthCheck').mockImplementationOnce(async () => {
                throw new Error('Cache error');
            });

            const isHealthy = await exerciseService.healthCheck();

            expect(isHealthy).toBe(false);
        });
    });

    describe('Error handling', () => {
        it('should wrap external API errors in WorkoutError', async () => {
            mockExternalApiClient.prototype.fetchExercises.mockRejectedValueOnce(
                new Error('Network error')
            );

            const filters: ExerciseFilters = { page: 1, limit: 20 };

            await expect(exerciseService.listExercises(filters)).rejects.toMatchObject({
                code: WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                retryable: true,
            });
        });

        it('should preserve WorkoutError instances from external API', async () => {
            const workoutError = new WorkoutError(
                WorkoutErrorCode.RATE_LIMIT_EXCEEDED,
                'Rate limit exceeded',
                true,
                60000
            );

            mockExternalApiClient.prototype.fetchExercises.mockRejectedValueOnce(workoutError);

            const filters: ExerciseFilters = { page: 1, limit: 20 };

            await expect(exerciseService.listExercises(filters)).rejects.toBe(workoutError);
        });

        it('should handle search timeout errors', async () => {
            mockExternalApiClient.prototype.fetchExercises.mockRejectedValueOnce(
                new Error('Timeout')
            );

            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: 'test query'
            };

            await expect(exerciseService.searchExercises(filters)).rejects.toMatchObject({
                code: WorkoutErrorCode.SEARCH_TIMEOUT,
                retryable: true,
            });
        });
    });
});