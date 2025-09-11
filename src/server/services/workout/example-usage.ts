/**
 * Example usage of the CacheService for workout API optimization
 * This demonstrates how the cache service integrates with the external API client
 */

import type { ExerciseFilters, ExternalExercise, FilterOptionsResponse } from '../../../types/workout';
import { CACHE_CONFIGS, CacheKeyBuilder, CacheService } from './cacheService';
import { ExternalApiClient } from './externalApiClient';

// =====================================
// Example Service Integration
// =====================================

export class WorkoutCacheExample {
    private exerciseCache: CacheService;
    private filterCache: CacheService;
    private apiClient: ExternalApiClient;

    constructor() {
        // Initialize different cache instances for different data types
        this.exerciseCache = new CacheService(CACHE_CONFIGS.EXERCISE_LIST);
        this.filterCache = new CacheService(CACHE_CONFIGS.FILTER_OPTIONS);
        this.apiClient = new ExternalApiClient();
    }

    /**
     * Example: Get exercises with caching
     */
    async getExercises(filters: ExerciseFilters): Promise<ExternalExercise[]> {
        const cacheKey = CacheKeyBuilder.exerciseList(filters);

        return this.exerciseCache.getOrSet(
            cacheKey,
            async () => {
                console.log('Cache miss - fetching from external API');
                return this.apiClient.fetchExercises({
                    limit: filters.limit,
                    offset: (filters.page - 1) * filters.limit,
                    bodyPart: filters.bodyParts?.[0],
                    equipment: filters.equipment?.[0],
                    target: filters.muscles?.[0],
                });
            },
            5 * 60 * 1000 // 5 minutes TTL
        );
    }

    /**
     * Example: Get exercise by ID with caching
     */
    async getExerciseById(id: string): Promise<ExternalExercise> {
        const cacheKey = CacheKeyBuilder.exerciseById(id);

        return this.exerciseCache.getOrSet(
            cacheKey,
            async () => {
                console.log(`Cache miss - fetching exercise ${id} from external API`);
                return this.apiClient.fetchExerciseById(id);
            },
            24 * 60 * 60 * 1000 // 24 hours TTL for individual exercises
        );
    }

    /**
     * Example: Get filter options with caching
     */
    async getFilterOptions(): Promise<FilterOptionsResponse> {
        const cacheKey = CacheKeyBuilder.filterOptions();

        return this.filterCache.getOrSet(
            cacheKey,
            async () => {
                console.log('Cache miss - fetching filter options from external API');
                const [muscles, equipment, bodyParts] = await Promise.all([
                    this.apiClient.fetchMuscles(),
                    this.apiClient.fetchEquipment(),
                    this.apiClient.fetchBodyParts(),
                ]);

                return {
                    muscles,
                    equipment,
                    bodyParts,
                    difficulties: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
                    goals: ['WEIGHT_LOSS', 'MUSCLE_GAIN', 'STRENGTH', 'ENDURANCE', 'FLEXIBILITY', 'GENERAL_FITNESS'],
                } as FilterOptionsResponse;
            },
            60 * 60 * 1000 // 1 hour TTL for filter options
        );
    }

    /**
     * Example: Search exercises with caching
     */
    async searchExercises(query: string, filters: ExerciseFilters): Promise<ExternalExercise[]> {
        const cacheKey = CacheKeyBuilder.searchResults(query, filters);

        return this.exerciseCache.getOrSet(
            cacheKey,
            async () => {
                console.log(`Cache miss - searching for "${query}" with filters`);
                // In a real implementation, this would include search logic
                const exercises = await this.apiClient.fetchExercises({
                    limit: filters.limit,
                    offset: (filters.page - 1) * filters.limit,
                });

                // Filter exercises by search query (simple example)
                return exercises.filter(exercise =>
                    exercise.name.toLowerCase().includes(query.toLowerCase()) ||
                    exercise.bodyPart.toLowerCase().includes(query.toLowerCase()) ||
                    exercise.target.toLowerCase().includes(query.toLowerCase())
                );
            },
            2 * 60 * 1000 // 2 minutes TTL for search results
        );
    }

    /**
     * Example: Invalidate cache when data changes
     */
    async invalidateExerciseCache(): Promise<void> {
        console.log('Invalidating exercise cache...');

        // Invalidate all exercise-related cache entries
        const exerciseCount = await this.exerciseCache.invalidate('exercises:*');
        console.log(`Invalidated ${exerciseCount} exercise cache entries`);
    }

    /**
     * Example: Get cache statistics for monitoring
     */
    getCacheStats() {
        return {
            exerciseCache: this.exerciseCache.getStats(),
            filterCache: this.filterCache.getStats(),
        };
    }

    /**
     * Example: Warm up cache with popular data
     */
    async warmUpCache(): Promise<void> {
        console.log('Warming up cache with popular data...');

        try {
            // Pre-load filter options
            await this.getFilterOptions();

            // Pre-load popular exercise combinations
            const popularFilters = [
                { page: 1, limit: 20, bodyParts: ['chest'] },
                { page: 1, limit: 20, bodyParts: ['back'] },
                { page: 1, limit: 20, equipment: ['dumbbell'] },
            ];

            await Promise.all(
                popularFilters.map(filters => this.getExercises(filters))
            );

            console.log('Cache warm-up completed');
        } catch (error) {
            console.error('Cache warm-up failed:', error);
        }
    }

    /**
     * Cleanup resources
     */
    destroy(): void {
        this.exerciseCache.destroy();
        this.filterCache.destroy();
    }
}

// =====================================
// Usage Examples
// =====================================

export async function demonstrateCacheUsage() {
    const workoutCache = new WorkoutCacheExample();

    try {
        console.log('=== Cache Service Demonstration ===\n');

        // 1. First request (cache miss)
        console.log('1. First request for chest exercises:');
        const filters = { page: 1, limit: 10, bodyParts: ['chest'] };
        const exercises1 = await workoutCache.getExercises(filters);
        console.log(`Fetched ${exercises1.length} exercises\n`);

        // 2. Second request (cache hit)
        console.log('2. Second request for same chest exercises:');
        const exercises2 = await workoutCache.getExercises(filters);
        console.log(`Fetched ${exercises2.length} exercises (should be from cache)\n`);

        // 3. Get filter options
        console.log('3. Getting filter options:');
        const filterOptions = await workoutCache.getFilterOptions();
        console.log(`Got ${filterOptions.muscles.length} muscles, ${filterOptions.equipment.length} equipment types\n`);

        // 4. Search exercises
        console.log('4. Searching for "push" exercises:');
        const searchResults = await workoutCache.searchExercises('push', { page: 1, limit: 5 });
        console.log(`Found ${searchResults.length} exercises matching "push"\n`);

        // 5. Show cache statistics
        console.log('5. Cache statistics:');
        const stats = workoutCache.getCacheStats();
        console.log('Exercise cache:', stats.exerciseCache);
        console.log('Filter cache:', stats.filterCache);
        console.log();

        // 6. Warm up cache
        console.log('6. Warming up cache:');
        await workoutCache.warmUpCache();
        console.log();

        // 7. Final statistics
        console.log('7. Final cache statistics:');
        const finalStats = workoutCache.getCacheStats();
        console.log('Exercise cache:', finalStats.exerciseCache);
        console.log('Filter cache:', finalStats.filterCache);

    } catch (error) {
        console.error('Demonstration failed:', error);
    } finally {
        workoutCache.destroy();
    }
}

// =====================================
// Cache Key Examples
// =====================================

export function demonstrateCacheKeys() {
    console.log('\n=== Cache Key Generation Examples ===\n');

    // Exercise list keys
    const filters1 = { page: 1, limit: 20, muscles: ['chest', 'triceps'] };
    const filters2 = { page: 1, limit: 20, muscles: ['triceps', 'chest'] }; // Different order
    const key1 = CacheKeyBuilder.exerciseList(filters1);
    const key2 = CacheKeyBuilder.exerciseList(filters2);

    console.log('Exercise list key 1:', key1);
    console.log('Exercise list key 2:', key2);
    console.log('Keys are identical:', key1 === key2, '\n');

    // Other key types
    console.log('Exercise by ID key:', CacheKeyBuilder.exerciseById('123'));
    console.log('Filter options key:', CacheKeyBuilder.filterOptions());
    console.log('User favorites key:', CacheKeyBuilder.userFavorites('user-456'));
    console.log('Search results key:', CacheKeyBuilder.searchResults('push up', { muscles: ['chest'] }));
}

// Run demonstrations if this file is executed directly
if (require.main === module) {
    demonstrateCacheKeys();
    demonstrateCacheUsage().catch(console.error);
}