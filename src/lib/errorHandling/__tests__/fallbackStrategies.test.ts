/**
 * Fallback Strategies Tests
 * Tests for fallback data and recovery strategies
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    ExerciseFilters,
    ExerciseListResponse,
    FilterOptionsResponse,
    WorkoutError,
    WorkoutErrorCode
} from '../../../types/workout';
import {
    FallbackDataManager,
    exerciseByIdFallbackStrategies,
    exerciseListFallbackStrategies,
    filterOptionsFallbackStrategies
} from '../fallbackStrategies';

// Mock localStorage
const localStorageMock = {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
    key: vi.fn(),
    length: 0,
    keys: vi.fn().mockReturnValue([])
};

Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
    writable: true
});

describe('Exercise List Fallback Strategies', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('localStorage_cache strategy', () => {
        it('should return cached data when available', async () => {
            const mockCachedData = [
                {
                    id: 'cached_1',
                    name: 'Cached Exercise',
                    bodyPart: 'chest',
                    equipment: 'barbell',
                    gifUrl: 'test.gif',
                    target: 'pectorals',
                    secondaryMuscles: ['triceps'],
                    instructions: ['instruction 1']
                }
            ];

            const cacheEntry = {
                data: mockCachedData,
                timestamp: Date.now() - 1000 // 1 second ago
            };

            localStorageMock.getItem.mockReturnValue(JSON.stringify(cacheEntry));

            const strategy = exerciseListFallbackStrategies.find(s => s.name === 'localStorage_cache')!;
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: '',
                muscles: [],
                equipment: [],
                bodyParts: [],
                difficulty: [],
                goals: []
            };

            const result = await strategy.execute({ filters });

            expect(result.exercises).toEqual(mockCachedData);
            expect(result.pagination.total).toBe(mockCachedData.length);
        });

        it('should throw error when no cached data available', async () => {
            localStorageMock.getItem.mockReturnValue(null);

            const strategy = exerciseListFallbackStrategies.find(s => s.name === 'localStorage_cache')!;
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: '',
                muscles: [],
                equipment: [],
                bodyParts: [],
                difficulty: [],
                goals: []
            };

            await expect(strategy.execute({ filters })).rejects.toThrow('No cached data available');
        });

        it('should throw error when cached data is expired', async () => {
            const expiredCacheEntry = {
                data: [],
                timestamp: Date.now() - (25 * 60 * 60 * 1000) // 25 hours ago
            };

            localStorageMock.getItem.mockReturnValue(JSON.stringify(expiredCacheEntry));

            const strategy = exerciseListFallbackStrategies.find(s => s.name === 'localStorage_cache')!;
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: '',
                muscles: [],
                equipment: [],
                bodyParts: [],
                difficulty: [],
                goals: []
            };

            await expect(strategy.execute({ filters })).rejects.toThrow('No cached data available');
            expect(localStorageMock.removeItem).toHaveBeenCalled();
        });

        it('should only apply to appropriate error codes', () => {
            const strategy = exerciseListFallbackStrategies.find(s => s.name === 'localStorage_cache')!;

            const applicableErrors = [
                WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                WorkoutErrorCode.NETWORK_ERROR,
                WorkoutErrorCode.CIRCUIT_BREAKER_OPEN
            ];

            const nonApplicableErrors = [
                WorkoutErrorCode.INVALID_EXERCISE_ID,
                WorkoutErrorCode.VALIDATION_ERROR
            ];

            applicableErrors.forEach(code => {
                const error = new WorkoutError(code, 'test');
                expect(strategy.condition(error)).toBe(true);
            });

            nonApplicableErrors.forEach(code => {
                const error = new WorkoutError(code, 'test');
                expect(strategy.condition(error)).toBe(false);
            });
        });
    });

    describe('static_fallback strategy', () => {
        it('should return static fallback data', async () => {
            const strategy = exerciseListFallbackStrategies.find(s => s.name === 'static_fallback')!;
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: '',
                muscles: [],
                equipment: [],
                bodyParts: [],
                difficulty: [],
                goals: []
            };

            const result = await strategy.execute({ filters });

            expect(result.exercises).toHaveLength(5); // Static fallback has 5 exercises
            expect(result.exercises[0].name).toBe('Push-ups');
            expect(result.pagination.total).toBe(5);
        });

        it('should apply search filtering', async () => {
            const strategy = exerciseListFallbackStrategies.find(s => s.name === 'static_fallback')!;
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: 'push',
                muscles: [],
                equipment: [],
                bodyParts: [],
                difficulty: [],
                goals: []
            };

            const result = await strategy.execute({ filters });

            expect(result.exercises).toHaveLength(1);
            expect(result.exercises[0].name).toBe('Push-ups');
        });

        it('should apply body part filtering', async () => {
            const strategy = exerciseListFallbackStrategies.find(s => s.name === 'static_fallback')!;
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: '',
                muscles: [],
                equipment: [],
                bodyParts: ['lower body'],
                difficulty: [],
                goals: []
            };

            const result = await strategy.execute({ filters });

            expect(result.exercises.length).toBeGreaterThan(0);
            result.exercises.forEach(exercise => {
                expect(exercise.bodyPart.toLowerCase()).toContain('lower body');
            });
        });

        it('should apply pagination correctly', async () => {
            const strategy = exerciseListFallbackStrategies.find(s => s.name === 'static_fallback')!;
            const filters: ExerciseFilters = {
                page: 2,
                limit: 2,
                search: '',
                muscles: [],
                equipment: [],
                bodyParts: [],
                difficulty: [],
                goals: []
            };

            const result = await strategy.execute({ filters });

            expect(result.exercises).toHaveLength(2);
            expect(result.pagination.page).toBe(2);
            expect(result.pagination.limit).toBe(2);
            expect(result.pagination.hasPrevious).toBe(true);
        });

        it('should always be applicable as last resort', () => {
            const strategy = exerciseListFallbackStrategies.find(s => s.name === 'static_fallback')!;
            const anyError = new WorkoutError(WorkoutErrorCode.INVALID_EXERCISE_ID, 'test');

            expect(strategy.condition(anyError)).toBe(true);
        });
    });
});

describe('Exercise By ID Fallback Strategies', () => {
    describe('static_exercise_lookup strategy', () => {
        it('should return exercise from static data when found', async () => {
            const strategy = exerciseByIdFallbackStrategies.find(s => s.name === 'static_exercise_lookup')!;

            const result = await strategy.execute({ filters: { id: 'fallback_1' } });

            expect(result.id).toBe('fallback_1');
            expect(result.name).toBe('Push-ups');
        });

        it('should throw error when exercise not found', async () => {
            const strategy = exerciseByIdFallbackStrategies.find(s => s.name === 'static_exercise_lookup')!;

            await expect(
                strategy.execute({ filters: { id: 'nonexistent' } })
            ).rejects.toThrow('Exercise not found in fallback data');
        });

        it('should always be applicable', () => {
            const strategy = exerciseByIdFallbackStrategies.find(s => s.name === 'static_exercise_lookup')!;
            const anyError = new WorkoutError(WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE, 'test');

            expect(strategy.condition(anyError)).toBe(true);
        });
    });
});

describe('Filter Options Fallback Strategies', () => {
    describe('localStorage_filter_options strategy', () => {
        it('should return cached filter options when available', async () => {
            const mockFilterOptions: FilterOptionsResponse = {
                muscles: ['chest', 'back'],
                equipment: ['barbell', 'dumbbell'],
                bodyParts: ['upper body', 'lower body'],
                difficulties: ['BEGINNER', 'INTERMEDIATE'] as any,
                goals: ['MUSCLE_GAIN', 'STRENGTH'] as any
            };

            const cacheEntry = {
                data: mockFilterOptions,
                timestamp: Date.now() - 1000
            };

            localStorageMock.getItem.mockReturnValue(JSON.stringify(cacheEntry));

            const strategy = filterOptionsFallbackStrategies.find(s => s.name === 'localStorage_filter_options')!;

            const result = await strategy.execute({});

            expect(result).toEqual(mockFilterOptions);
        });

        it('should throw error when no cached options available', async () => {
            localStorageMock.getItem.mockReturnValue(null);

            const strategy = filterOptionsFallbackStrategies.find(s => s.name === 'localStorage_filter_options')!;

            await expect(strategy.execute({})).rejects.toThrow('No cached filter options available');
        });
    });

    describe('static_filter_options strategy', () => {
        it('should return static filter options', async () => {
            const strategy = filterOptionsFallbackStrategies.find(s => s.name === 'static_filter_options')!;

            const result = await strategy.execute({});

            expect(result.muscles).toContain('pectorals');
            expect(result.equipment).toContain('body weight');
            expect(result.bodyParts).toContain('upper body');
            expect(result.difficulties).toContain('BEGINNER');
            expect(result.goals).toContain('MUSCLE_GAIN');
        });

        it('should always be applicable', () => {
            const strategy = filterOptionsFallbackStrategies.find(s => s.name === 'static_filter_options')!;
            const anyError = new WorkoutError(WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE, 'test');

            expect(strategy.condition(anyError)).toBe(true);
        });
    });
});

describe('FallbackDataManager', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('storeExerciseListResponse', () => {
        it('should store exercise list response in localStorage', async () => {
            const filters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: 'test',
                muscles: [],
                equipment: [],
                bodyParts: [],
                difficulty: [],
                goals: []
            };

            const response: ExerciseListResponse = {
                exercises: [
                    {
                        id: 'test_1',
                        name: 'Test Exercise',
                        bodyPart: 'chest',
                        equipment: 'barbell',
                        gifUrl: 'test.gif',
                        target: 'pectorals',
                        secondaryMuscles: ['triceps'],
                        instructions: ['instruction 1']
                    }
                ],
                pagination: {
                    page: 1,
                    limit: 20,
                    total: 1,
                    hasNext: false,
                    hasPrevious: false
                },
                filters: {
                    search: 'test',
                    muscles: [],
                    equipment: [],
                    difficulty: [],
                    goals: [],
                    bodyParts: []
                }
            };

            await FallbackDataManager.storeExerciseListResponse(filters, response);

            expect(localStorageMock.setItem).toHaveBeenCalled();
            const setItemCall = localStorageMock.setItem.mock.calls[0];
            expect(setItemCall[0]).toMatch(/^workout_fallback_exercises_/);

            const storedData = JSON.parse(setItemCall[1]);
            expect(storedData.data).toEqual(response.exercises);
            expect(storedData.timestamp).toBeTypeOf('number');
        });
    });

    describe('storeFilterOptionsResponse', () => {
        it('should store filter options response in localStorage', async () => {
            const options: FilterOptionsResponse = {
                muscles: ['chest', 'back'],
                equipment: ['barbell', 'dumbbell'],
                bodyParts: ['upper body', 'lower body'],
                difficulties: ['BEGINNER', 'INTERMEDIATE'] as any,
                goals: ['MUSCLE_GAIN', 'STRENGTH'] as any
            };

            await FallbackDataManager.storeFilterOptionsResponse(options);

            expect(localStorageMock.setItem).toHaveBeenCalledWith(
                'workout_fallback_filter_options',
                expect.stringContaining('"data":')
            );
        });
    });

    describe('preloadFallbackData', () => {
        it('should preload static fallback data when cache is empty', async () => {
            localStorageMock.getItem.mockReturnValue(null);

            await FallbackDataManager.preloadFallbackData();

            expect(localStorageMock.setItem).toHaveBeenCalledTimes(2); // filter options + exercises
        });

        it('should not overwrite existing cache data', async () => {
            const existingData = {
                data: { muscles: ['existing'] },
                timestamp: Date.now()
            };
            localStorageMock.getItem.mockReturnValue(JSON.stringify(existingData));

            await FallbackDataManager.preloadFallbackData();

            // Should only set exercises data, not filter options
            expect(localStorageMock.setItem).toHaveBeenCalledTimes(1);
        });
    });

    describe('clearExpiredFallbackData', () => {
        it('should remove expired cache entries', async () => {
            const expiredTimestamp = Date.now() - (25 * 60 * 60 * 1000); // 25 hours ago
            const validTimestamp = Date.now() - (1 * 60 * 60 * 1000); // 1 hour ago

            localStorageMock.keys.mockReturnValue([
                'workout_fallback_expired_key',
                'workout_fallback_valid_key',
                'other_key'
            ]);

            Object.keys = vi.fn().mockReturnValue([
                'workout_fallback_expired_key',
                'workout_fallback_valid_key',
                'other_key'
            ]);

            localStorageMock.getItem
                .mockReturnValueOnce(JSON.stringify({ timestamp: expiredTimestamp }))
                .mockReturnValueOnce(JSON.stringify({ timestamp: validTimestamp }))
                .mockReturnValueOnce('other_data');

            await FallbackDataManager.clearExpiredFallbackData();

            expect(localStorageMock.removeItem).toHaveBeenCalledWith('workout_fallback_expired_key');
            expect(localStorageMock.removeItem).not.toHaveBeenCalledWith('workout_fallback_valid_key');
            expect(localStorageMock.removeItem).not.toHaveBeenCalledWith('other_key');
        });

        it('should remove corrupted cache entries', async () => {
            Object.keys = vi.fn().mockReturnValue(['workout_fallback_corrupted_key']);

            localStorageMock.getItem.mockReturnValue('invalid_json');

            await FallbackDataManager.clearExpiredFallbackData();

            expect(localStorageMock.removeItem).toHaveBeenCalledWith('workout_fallback_corrupted_key');
        });
    });
});