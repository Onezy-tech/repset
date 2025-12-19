/**
 * Fallback Strategies for Workout API
 * Provides alternative data sources when primary services fail
 */

import { logger } from '@/lib/monitoring/logger';
import {
    ExerciseFilters,
    ExerciseListResponse,
    ExternalExercise,
    FilterOptionsResponse,
    WorkoutErrorCode
} from '@/types/workout';
import { FallbackStrategy } from './errorHandler';

// =====================================
// Static Fallback Data
// =====================================

const FALLBACK_EXERCISES: ExternalExercise[] = [
    {
        id: 'fallback_1',
        name: 'Push-ups',
        bodyPart: 'upper body',
        equipment: 'body weight',
        gifUrl: '/images/fallback/pushups.gif',
        target: 'pectorals',
        secondaryMuscles: ['triceps', 'anterior deltoid'],
        instructions: [
            'Start in a plank position with hands slightly wider than shoulders',
            'Lower your body until chest nearly touches the floor',
            'Push back up to starting position',
            'Keep your body in a straight line throughout the movement'
        ]
    },
    {
        id: 'fallback_2',
        name: 'Squats',
        bodyPart: 'lower body',
        equipment: 'body weight',
        gifUrl: '/images/fallback/squats.gif',
        target: 'quadriceps',
        secondaryMuscles: ['glutes', 'hamstrings', 'calves'],
        instructions: [
            'Stand with feet shoulder-width apart',
            'Lower your body as if sitting back into a chair',
            'Keep your chest up and knees behind toes',
            'Return to standing position'
        ]
    },
    {
        id: 'fallback_3',
        name: 'Plank',
        bodyPart: 'core',
        equipment: 'body weight',
        gifUrl: '/images/fallback/plank.gif',
        target: 'abs',
        secondaryMuscles: ['shoulders', 'back'],
        instructions: [
            'Start in a push-up position',
            'Lower to forearms, keeping body straight',
            'Hold position, engaging core muscles',
            'Breathe normally throughout the hold'
        ]
    },
    {
        id: 'fallback_4',
        name: 'Jumping Jacks',
        bodyPart: 'cardio',
        equipment: 'body weight',
        gifUrl: '/images/fallback/jumping-jacks.gif',
        target: 'cardiovascular system',
        secondaryMuscles: ['legs', 'arms'],
        instructions: [
            'Start standing with feet together, arms at sides',
            'Jump while spreading legs shoulder-width apart',
            'Simultaneously raise arms overhead',
            'Jump back to starting position'
        ]
    },
    {
        id: 'fallback_5',
        name: 'Lunges',
        bodyPart: 'lower body',
        equipment: 'body weight',
        gifUrl: '/images/fallback/lunges.gif',
        target: 'quadriceps',
        secondaryMuscles: ['glutes', 'hamstrings', 'calves'],
        instructions: [
            'Stand with feet hip-width apart',
            'Step forward with one leg, lowering hips',
            'Lower until both knees are bent at 90 degrees',
            'Push back to starting position and repeat'
        ]
    }
];

const FALLBACK_FILTER_OPTIONS: FilterOptionsResponse = {
    muscles: ['pectorals', 'quadriceps', 'abs', 'cardiovascular system'],
    equipment: ['body weight', 'dumbbells', 'barbell', 'resistance bands'],
    bodyParts: ['upper body', 'lower body', 'core', 'cardio'],
    difficulties: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as any,
    goals: ['WEIGHT_LOSS', 'MUSCLE_GAIN', 'STRENGTH', 'ENDURANCE', 'FLEXIBILITY', 'GENERAL_FITNESS'] as any
};

// =====================================
// Local Storage Cache Fallback
// =====================================

class LocalStorageFallback {
    private static readonly CACHE_KEY_PREFIX = 'workout_fallback_';
    private static readonly CACHE_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

    static async getExercises(filters: ExerciseFilters): Promise<ExternalExercise[] | null> {
        try {
            const cacheKey = this.generateCacheKey('exercises', filters);
            const cached = localStorage.getItem(cacheKey);

            if (!cached) return null;

            const { data, timestamp } = JSON.parse(cached);

            // Check if cache is expired
            if (Date.now() - timestamp > this.CACHE_EXPIRY_MS) {
                localStorage.removeItem(cacheKey);
                return null;
            }

            return data;
        } catch (error) {
            logger.warn('Failed to retrieve from localStorage fallback', {}, error as Error);
            return null;
        }
    }

    static async setExercises(filters: ExerciseFilters, exercises: ExternalExercise[]): Promise<void> {
        try {
            const cacheKey = this.generateCacheKey('exercises', filters);
            const cacheData = {
                data: exercises,
                timestamp: Date.now()
            };

            localStorage.setItem(cacheKey, JSON.stringify(cacheData));
        } catch (error) {
            logger.warn('Failed to store in localStorage fallback', {}, error as Error);
        }
    }

    static async getFilterOptions(): Promise<FilterOptionsResponse | null> {
        try {
            const cached = localStorage.getItem(`${this.CACHE_KEY_PREFIX}filter_options`);

            if (!cached) return null;

            const { data, timestamp } = JSON.parse(cached);

            if (Date.now() - timestamp > this.CACHE_EXPIRY_MS) {
                localStorage.removeItem(`${this.CACHE_KEY_PREFIX}filter_options`);
                return null;
            }

            return data;
        } catch (error) {
            logger.warn('Failed to retrieve filter options from localStorage', {}, error as Error);
            return null;
        }
    }

    static async setFilterOptions(options: FilterOptionsResponse): Promise<void> {
        try {
            const cacheData = {
                data: options,
                timestamp: Date.now()
            };

            localStorage.setItem(
                `${this.CACHE_KEY_PREFIX}filter_options`,
                JSON.stringify(cacheData)
            );
        } catch (error) {
            logger.warn('Failed to store filter options in localStorage', {}, error as Error);
        }
    }

    private static generateCacheKey(type: string, filters: ExerciseFilters): string {
        const filterHash = JSON.stringify({
            search: filters.search || '',
            muscles: filters.muscles?.sort() || [],
            equipment: filters.equipment?.sort() || [],
            bodyParts: filters.bodyParts?.sort() || [],
            page: filters.page,
            limit: filters.limit
        });

        return `${this.CACHE_KEY_PREFIX}${type}_${btoa(filterHash).slice(0, 20)}`;
    }
}

// =====================================
// Fallback Strategy Implementations
// =====================================

/**
 * Exercise list fallback strategies
 */
export const exerciseListFallbackStrategies: FallbackStrategy<ExerciseListResponse>[] = [
    // Strategy 1: Use localStorage cache
    {
        name: 'localStorage_cache',
        priority: 1,
        condition: (error) => [
            WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
            WorkoutErrorCode.NETWORK_ERROR,
            WorkoutErrorCode.CIRCUIT_BREAKER_OPEN
        ].includes(error.code),
        execute: async (context) => {
            const filters = context.filters as ExerciseFilters;
            const cachedExercises = await LocalStorageFallback.getExercises(filters);

            if (!cachedExercises) {
                throw new Error('No cached data available');
            }

            logger.info('Using localStorage fallback for exercise list', {
                metadata: {
                    count: cachedExercises.length,
                    filters
                }
            });

            return {
                exercises: cachedExercises,
                pagination: {
                    page: filters.page,
                    limit: filters.limit,
                    total: cachedExercises.length,
                    hasNext: false,
                    hasPrevious: filters.page > 1
                },
                filters: {
                    search: filters.search,
                    muscles: filters.muscles || [],
                    equipment: filters.equipment || [],
                    difficulty: filters.difficulty || [],
                    goals: filters.goals || [],
                    bodyParts: filters.bodyParts || []
                }
            };
        },
        timeout: 5000
    },

    // Strategy 2: Use static fallback data
    {
        name: 'static_fallback',
        priority: 2,
        condition: () => true, // Always applicable as last resort
        execute: async (context) => {
            const filters = context.filters as ExerciseFilters;
            let exercises = [...FALLBACK_EXERCISES];

            // Apply basic filtering
            if (filters.search) {
                const searchTerm = filters.search.toLowerCase();
                exercises = exercises.filter(ex =>
                    ex.name.toLowerCase().includes(searchTerm) ||
                    ex.bodyPart.toLowerCase().includes(searchTerm) ||
                    ex.target.toLowerCase().includes(searchTerm)
                );
            }

            if (filters.bodyParts?.length) {
                exercises = exercises.filter(ex =>
                    filters.bodyParts!.some(bp =>
                        ex.bodyPart.toLowerCase().includes(bp.toLowerCase())
                    )
                );
            }

            if (filters.equipment?.length) {
                exercises = exercises.filter(ex =>
                    filters.equipment!.some(eq =>
                        ex.equipment.toLowerCase().includes(eq.toLowerCase())
                    )
                );
            }

            // Apply pagination
            const startIndex = (filters.page - 1) * filters.limit;
            const endIndex = startIndex + filters.limit;
            const paginatedExercises = exercises.slice(startIndex, endIndex);

            logger.info('Using static fallback for exercise list', {
                metadata: {
                    totalAvailable: exercises.length,
                    returned: paginatedExercises.length,
                    filters
                }
            });

            return {
                exercises: paginatedExercises,
                pagination: {
                    page: filters.page,
                    limit: filters.limit,
                    total: exercises.length,
                    hasNext: endIndex < exercises.length,
                    hasPrevious: filters.page > 1
                },
                filters: {
                    search: filters.search,
                    muscles: filters.muscles || [],
                    equipment: filters.equipment || [],
                    difficulty: filters.difficulty || [],
                    goals: filters.goals || [],
                    bodyParts: filters.bodyParts || []
                }
            };
        },
        timeout: 1000
    }
];

/**
 * Exercise by ID fallback strategies
 */
export const exerciseByIdFallbackStrategies: FallbackStrategy<ExternalExercise>[] = [
    // Strategy 1: Check static fallback data
    {
        name: 'static_exercise_lookup',
        priority: 1,
        condition: () => true,
        execute: async (context) => {
            const exerciseId = context.filters?.id as string;
            const exercise = FALLBACK_EXERCISES.find(ex => ex.id === exerciseId);

            if (!exercise) {
                throw new Error('Exercise not found in fallback data');
            }

            logger.info('Using static fallback for exercise detail', {
                metadata: {
                    exerciseId,
                    exerciseName: exercise.name
                }
            });

            return exercise;
        },
        timeout: 1000
    }
];

/**
 * Filter options fallback strategies
 */
export const filterOptionsFallbackStrategies: FallbackStrategy<FilterOptionsResponse>[] = [
    // Strategy 1: Use localStorage cache
    {
        name: 'localStorage_filter_options',
        priority: 1,
        condition: (error) => [
            WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
            WorkoutErrorCode.NETWORK_ERROR,
            WorkoutErrorCode.CIRCUIT_BREAKER_OPEN
        ].includes(error.code),
        execute: async () => {
            const cachedOptions = await LocalStorageFallback.getFilterOptions();

            if (!cachedOptions) {
                throw new Error('No cached filter options available');
            }

            logger.info('Using localStorage fallback for filter options');
            return cachedOptions;
        },
        timeout: 2000
    },

    // Strategy 2: Use static fallback data
    {
        name: 'static_filter_options',
        priority: 2,
        condition: () => true,
        execute: async () => {
            logger.info('Using static fallback for filter options');
            return FALLBACK_FILTER_OPTIONS;
        },
        timeout: 500
    }
];

// =====================================
// Fallback Data Management
// =====================================

/**
 * Store successful API responses for future fallback use
 */
export class FallbackDataManager {
    static async storeExerciseListResponse(
        filters: ExerciseFilters,
        response: ExerciseListResponse
    ): Promise<void> {
        try {
            await LocalStorageFallback.setExercises(filters, response.exercises);
        } catch (error) {
            logger.warn('Failed to store exercise list for fallback', {}, error as Error);
        }
    }

    static async storeFilterOptionsResponse(
        options: FilterOptionsResponse
    ): Promise<void> {
        try {
            await LocalStorageFallback.setFilterOptions(options);
        } catch (error) {
            logger.warn('Failed to store filter options for fallback', {}, error as Error);
        }
    }

    /**
     * Preload fallback data during app initialization
     */
    static async preloadFallbackData(): Promise<void> {
        try {
            // Store static fallback data if not already cached
            const cachedOptions = await LocalStorageFallback.getFilterOptions();
            if (!cachedOptions) {
                await LocalStorageFallback.setFilterOptions(FALLBACK_FILTER_OPTIONS);
            }

            // Store basic exercise set
            const basicFilters: ExerciseFilters = {
                page: 1,
                limit: 20,
                search: '',
                muscles: [],
                equipment: [],
                bodyParts: [],
                difficulty: [],
                goals: []
            };

            const cachedExercises = await LocalStorageFallback.getExercises(basicFilters);
            if (!cachedExercises) {
                await LocalStorageFallback.setExercises(basicFilters, FALLBACK_EXERCISES);
            }

            logger.info('Fallback data preloaded successfully');
        } catch (error) {
            logger.warn('Failed to preload fallback data', {}, error as Error);
        }
    }

    /**
     * Clear expired fallback data
     */
    static async clearExpiredFallbackData(): Promise<void> {
        try {
            const keys = Object.keys(localStorage);
            const fallbackKeys = keys.filter(key =>
                key.startsWith(LocalStorageFallback['CACHE_KEY_PREFIX'])
            );

            let clearedCount = 0;

            for (const key of fallbackKeys) {
                try {
                    const cached = localStorage.getItem(key);
                    if (cached) {
                        const { timestamp } = JSON.parse(cached);
                        if (Date.now() - timestamp > LocalStorageFallback['CACHE_EXPIRY_MS']) {
                            localStorage.removeItem(key);
                            clearedCount++;
                        }
                    }
                } catch (error) {
                    // Remove corrupted entries
                    localStorage.removeItem(key);
                    clearedCount++;
                }
            }

            if (clearedCount > 0) {
                logger.info('Cleared expired fallback data', { metadata: { clearedCount } });
            }
        } catch (error) {
            logger.warn('Failed to clear expired fallback data', {}, error as Error);
        }
    }
}

// =====================================
// Initialization
// =====================================

// Preload fallback data when module loads
if (typeof window !== 'undefined') {
    FallbackDataManager.preloadFallbackData();

    // Clear expired data periodically
    setInterval(() => {
        FallbackDataManager.clearExpiredFallbackData();
    }, 60 * 60 * 1000); // Every hour
}
