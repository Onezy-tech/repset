import {
    AppliedFilters,
    DifficultyLevel,
    ExerciseFilters,
    ExerciseListResponse,
    ExternalExercise,
    FilterOptionsResponse,
    WorkoutError,
    WorkoutErrorCode,
    WorkoutGoal
} from "../../../types/workout";
import { CACHE_CONFIGS, CacheKeyBuilder, CacheService } from "./cacheService";
import { ExternalApiClient } from "./externalApiClient";

// =====================================
// Search and Filtering Utilities
// =====================================

interface SearchOptions {
    query: string;
    threshold: number; // Fuzzy matching threshold (0-1)
    maxResults?: number;
}

interface FilterContext {
    exercises: ExternalExercise[];
    filters: ExerciseFilters;
    searchQuery?: string;
}

interface PaginationResult<T> {
    items: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        hasNext: boolean;
        hasPrevious: boolean;
    };
}

// =====================================
// Fuzzy Search Implementation
// =====================================

class FuzzyMatcher {
    /**
     * Calculate Levenshtein distance between two strings
     */
    private static levenshteinDistance(str1: string, str2: string): number {
        const len1 = str1.length;
        const len2 = str2.length;

        // Create matrix with proper initialization
        const matrix: number[][] = Array(len1 + 1).fill(null).map(() => Array(len2 + 1).fill(0));

        // Initialize first row and column
        for (let i = 0; i <= len1; i++) {
            matrix[i]![0] = i;
        }
        for (let j = 0; j <= len2; j++) {
            matrix[0]![j] = j;
        }

        // Fill matrix
        for (let i = 1; i <= len1; i++) {
            for (let j = 1; j <= len2; j++) {
                const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
                matrix[i]![j] = Math.min(
                    matrix[i - 1]![j]! + 1, // deletion
                    matrix[i]![j - 1]! + 1, // insertion
                    matrix[i - 1]![j - 1]! + cost // substitution
                );
            }
        }

        return matrix[len1]![len2]!;
    }

    /**
     * Calculate similarity score between two strings (0-1)
     */
    static calculateSimilarity(str1: string, str2: string): number {
        const normalizedStr1 = str1.toLowerCase().trim();
        const normalizedStr2 = str2.toLowerCase().trim();

        if (normalizedStr1 === normalizedStr2) return 1;
        if (normalizedStr1.length === 0 || normalizedStr2.length === 0) return 0;

        // Check for exact substring matches
        if (normalizedStr1.includes(normalizedStr2) || normalizedStr2.includes(normalizedStr1)) {
            return 0.8;
        }

        // Calculate Levenshtein-based similarity
        const maxLength = Math.max(normalizedStr1.length, normalizedStr2.length);
        const distance = this.levenshteinDistance(normalizedStr1, normalizedStr2);
        return 1 - (distance / maxLength);
    }

    /**
     * Search exercises with fuzzy matching
     */
    static searchExercises(exercises: ExternalExercise[], options: SearchOptions): ExternalExercise[] {
        const { query, threshold, maxResults } = options;
        const normalizedQuery = query.toLowerCase().trim();

        if (!normalizedQuery) return exercises;

        // Score and filter exercises
        const scoredExercises = exercises
            .map(exercise => {
                // Calculate scores for different fields
                const nameScore = this.calculateSimilarity(exercise.name, normalizedQuery);
                const bodyPartScore = this.calculateSimilarity(exercise.bodyPart, normalizedQuery);
                const targetScore = this.calculateSimilarity(exercise.target, normalizedQuery);
                const equipmentScore = this.calculateSimilarity(exercise.equipment, normalizedQuery);

                // Check secondary muscles
                const secondaryMuscleScore = Math.max(
                    ...exercise.secondaryMuscles.map(muscle =>
                        this.calculateSimilarity(muscle, normalizedQuery)
                    ),
                    0
                );

                // Check instructions
                const instructionScore = Math.max(
                    ...exercise.instructions.map(instruction =>
                        this.calculateSimilarity(instruction, normalizedQuery)
                    ),
                    0
                );

                // Weighted scoring (name is most important)
                const totalScore = Math.max(
                    nameScore * 1.0,
                    bodyPartScore * 0.8,
                    targetScore * 0.8,
                    equipmentScore * 0.6,
                    secondaryMuscleScore * 0.7,
                    instructionScore * 0.4
                );

                return { exercise, score: totalScore };
            })
            .filter(item => item.score >= threshold)
            .sort((a, b) => b.score - a.score);

        // Apply max results limit
        const results = maxResults
            ? scoredExercises.slice(0, maxResults)
            : scoredExercises;

        return results.map(item => item.exercise);
    }
}

// =====================================
// Goal-Based Exercise Filtering
// =====================================

class GoalBasedFilter {
    private static readonly GOAL_MAPPINGS = {
        [WorkoutGoal.WEIGHT_LOSS]: {
            preferredEquipment: ['body weight', 'dumbbell', 'kettlebell', 'cable'],
            preferredBodyParts: ['cardio', 'waist', 'upper legs', 'lower legs'],
            preferredTargets: ['cardiovascular system', 'abs', 'glutes', 'quadriceps', 'hamstrings', 'calves'],
            difficultyWeight: { [DifficultyLevel.BEGINNER]: 1.2, [DifficultyLevel.INTERMEDIATE]: 1.0, [DifficultyLevel.ADVANCED]: 0.8 }
        },
        [WorkoutGoal.MUSCLE_GAIN]: {
            preferredEquipment: ['barbell', 'dumbbell', 'cable', 'smith machine'],
            preferredBodyParts: ['chest', 'back', 'shoulders', 'upper arms', 'upper legs'],
            preferredTargets: ['pectorals', 'lats', 'delts', 'biceps', 'triceps', 'quadriceps', 'hamstrings'],
            difficultyWeight: { [DifficultyLevel.BEGINNER]: 0.8, [DifficultyLevel.INTERMEDIATE]: 1.2, [DifficultyLevel.ADVANCED]: 1.0 }
        },
        [WorkoutGoal.STRENGTH]: {
            preferredEquipment: ['barbell', 'dumbbell', 'smith machine', 'cable'],
            preferredBodyParts: ['chest', 'back', 'upper legs', 'shoulders'],
            preferredTargets: ['pectorals', 'lats', 'quadriceps', 'hamstrings', 'glutes', 'delts'],
            difficultyWeight: { [DifficultyLevel.BEGINNER]: 0.7, [DifficultyLevel.INTERMEDIATE]: 1.0, [DifficultyLevel.ADVANCED]: 1.3 }
        },
        [WorkoutGoal.ENDURANCE]: {
            preferredEquipment: ['body weight', 'resistance band', 'cable', 'kettlebell'],
            preferredBodyParts: ['cardio', 'upper legs', 'lower legs', 'waist'],
            preferredTargets: ['cardiovascular system', 'quadriceps', 'hamstrings', 'calves', 'abs'],
            difficultyWeight: { [DifficultyLevel.BEGINNER]: 1.1, [DifficultyLevel.INTERMEDIATE]: 1.2, [DifficultyLevel.ADVANCED]: 1.0 }
        },
        [WorkoutGoal.FLEXIBILITY]: {
            preferredEquipment: ['body weight', 'resistance band', 'stability ball'],
            preferredBodyParts: ['waist', 'upper legs', 'lower legs', 'back'],
            preferredTargets: ['abs', 'hamstrings', 'calves', 'lats', 'spine'],
            difficultyWeight: { [DifficultyLevel.BEGINNER]: 1.3, [DifficultyLevel.INTERMEDIATE]: 1.0, [DifficultyLevel.ADVANCED]: 0.8 }
        },
        [WorkoutGoal.GENERAL_FITNESS]: {
            preferredEquipment: ['body weight', 'dumbbell', 'cable', 'kettlebell'],
            preferredBodyParts: ['chest', 'back', 'upper legs', 'waist', 'shoulders'],
            preferredTargets: ['pectorals', 'lats', 'quadriceps', 'abs', 'delts'],
            difficultyWeight: { [DifficultyLevel.BEGINNER]: 1.2, [DifficultyLevel.INTERMEDIATE]: 1.1, [DifficultyLevel.ADVANCED]: 0.9 }
        }
    };

    /**
     * Filter exercises based on workout goals
     */
    static filterByGoals(exercises: ExternalExercise[], goals: WorkoutGoal[]): ExternalExercise[] {
        if (!goals || goals.length === 0) return exercises;

        return exercises.filter(exercise => {
            return goals.some(goal => this.exerciseMatchesGoal(exercise, goal));
        });
    }

    /**
     * Check if exercise matches a specific goal
     */
    private static exerciseMatchesGoal(exercise: ExternalExercise, goal: WorkoutGoal): boolean {
        const mapping = this.GOAL_MAPPINGS[goal];
        if (!mapping) return true;

        // Check equipment preference
        const equipmentMatch = mapping.preferredEquipment.some(equipment =>
            exercise.equipment.toLowerCase().includes(equipment.toLowerCase())
        );

        // Check body part preference
        const bodyPartMatch = mapping.preferredBodyParts.some(bodyPart =>
            exercise.bodyPart.toLowerCase().includes(bodyPart.toLowerCase())
        );

        // Check target muscle preference
        const targetMatch = mapping.preferredTargets.some(target =>
            exercise.target.toLowerCase().includes(target.toLowerCase()) ||
            exercise.secondaryMuscles.some(muscle =>
                muscle.toLowerCase().includes(target.toLowerCase())
            )
        );

        // Exercise matches if it satisfies any of the criteria
        return equipmentMatch || bodyPartMatch || targetMatch;
    }
}

// =====================================
// Exercise Service Implementation
// =====================================

export class ExerciseService {
    private cacheService: CacheService;
    private filterOptionsCache: CacheService;
    private exerciseDetailsCache: CacheService;

    constructor(private externalApiClient: ExternalApiClient) {
        // Initialize different cache instances for different data types
        this.cacheService = new CacheService(CACHE_CONFIGS.EXERCISE_LIST);
        this.filterOptionsCache = new CacheService(CACHE_CONFIGS.FILTER_OPTIONS);
        this.exerciseDetailsCache = new CacheService(CACHE_CONFIGS.EXERCISE_DETAILS);
    }

    /**
     * List exercises with server-side filtering and pagination
     */
    async listExercises(filters: ExerciseFilters, userId?: string): Promise<ExerciseListResponse> {
        try {
            console.log('Listing exercises with filters', {
                userId,
                filters: {
                    search: filters.search,
                    muscles: filters.muscles?.length || 0,
                    equipment: filters.equipment?.length || 0,
                    goals: filters.goals?.length || 0,
                    page: filters.page,
                    limit: filters.limit,
                },
            });

            // Generate cache key for this specific filter combination
            const cacheKey = CacheKeyBuilder.exerciseList(filters);

            // Try to get from cache first
            const cached = await this.cacheService.get<ExerciseListResponse>(cacheKey);

            if (cached) {
                console.log('Exercise list cache hit', { cacheKey });
                return cached;
            }

            console.log('Exercise list cache miss, fetching from API', { cacheKey });

            // Fetch exercises from external API
            const allExercises = await this.fetchAllExercises(userId);

            // Apply server-side filtering
            const filteredExercises = this.applyFilters(allExercises, filters);

            // Apply pagination
            const paginatedResult = this.applyPagination(filteredExercises, filters);

            // Build response
            const response: ExerciseListResponse = {
                exercises: paginatedResult.items,
                pagination: paginatedResult.pagination,
                filters: this.buildAppliedFilters(filters),
            };

            // Cache the result
            await this.cacheService.set(cacheKey, response);

            console.log('Exercise list completed successfully', {
                resultCount: response.exercises.length,
                totalCount: paginatedResult.pagination.total,
                cacheKey,
            });

            return response;
        } catch (error) {
            console.error('Error listing exercises:', error);
            throw new WorkoutError(
                WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE,
                'Failed to list exercises',
                true
            );
        }
    }

    /**
     * Get exercises with filters (alias for listExercises for compatibility)
     */
    async getExercises(filters: ExerciseFilters, userId?: string): Promise<ExerciseListResponse> {
        return this.listExercises(filters, userId);
    }

    /**
     * Search exercises with debounced fuzzy matching
     */
    async searchExercises(filters: ExerciseFilters, userId?: string): Promise<ExerciseListResponse> {
        try {
            const { search } = filters;

            console.log('Searching exercises', {
                userId,
                searchQuery: search,
                filters: {
                    muscles: filters.muscles?.length || 0,
                    equipment: filters.equipment?.length || 0,
                    goals: filters.goals?.length || 0,
                },
            });

            if (!search || search.trim().length < 2) {
                console.log('Search query too short, falling back to list', { searchQuery: search });
                // For very short queries, fall back to regular listing
                return this.listExercises({ ...filters, search: undefined }, userId);
            }

            // Generate cache key for search results
            const cacheKey = CacheKeyBuilder.searchResults(search, filters);

            // Try to get from cache first
            const cached = await this.cacheService.get<ExerciseListResponse>(cacheKey);

            if (cached) {
                console.log('Exercise search cache hit', { cacheKey, searchQuery: search });
                return cached;
            }

            console.log('Exercise search cache miss, performing search', { cacheKey, searchQuery: search });

            // Fetch all exercises
            const allExercises = await this.fetchAllExercises(userId);

            // Apply fuzzy search
            const searchResults = FuzzyMatcher.searchExercises(allExercises, {
                query: search,
                threshold: 0.3, // Adjust threshold for sensitivity
                maxResults: 1000, // Limit search results before other filtering
            });

            // Apply additional filters (excluding search)
            const filtersWithoutSearch = { ...filters, search: undefined };
            const filteredExercises = this.applyFilters(searchResults, filtersWithoutSearch);

            // Apply pagination
            const paginatedResult = this.applyPagination(filteredExercises, filters);

            // Build response
            const response: ExerciseListResponse = {
                exercises: paginatedResult.items,
                pagination: paginatedResult.pagination,
                filters: this.buildAppliedFilters(filters),
            };

            // Cache the result with shorter TTL for search results
            await this.cacheService.set(cacheKey, response, 2 * 60 * 1000); // 2 minutes

            console.log('Exercise search completed successfully', {
                searchQuery: search,
                searchResults: searchResults.length,
                filteredResults: filteredExercises.length,
                finalResults: response.exercises.length,
            });

            return response;
        } catch (error) {
            console.error('Error searching exercises:', error);
            throw new WorkoutError(
                WorkoutErrorCode.SEARCH_TIMEOUT,
                'Failed to search exercises',
                true
            );
        }
    }

    /**
     * Get exercise by ID
     */
    async getExerciseById(id: string): Promise<ExternalExercise> {
        try {
            const cacheKey = CacheKeyBuilder.exerciseById(id);

            // Try cache first
            const cached = await this.exerciseDetailsCache.get<ExternalExercise>(cacheKey);
            if (cached) {
                return cached;
            }

            // Fetch from external API
            const exercise = await this.externalApiClient.fetchExerciseById(id);

            // Cache the result
            await this.exerciseDetailsCache.set(cacheKey, exercise);

            return exercise;
        } catch (error) {
            console.error('Error getting exercise by ID:', error);
            throw new WorkoutError(
                WorkoutErrorCode.INVALID_EXERCISE_ID,
                'Failed to get exercise by ID',
                true
            );
        }
    }

    /**
     * Get filter options (muscles, equipment, body parts, etc.)
     */
    async getFilterOptions(userId?: string): Promise<FilterOptionsResponse> {
        console.log('Fetching filter options', { userId });

        const cacheKey = CacheKeyBuilder.filterOptions();

        try {
            // Try cache first
            const cached = await this.filterOptionsCache.get<FilterOptionsResponse>(cacheKey);

            if (cached) {
                console.log('Filter options cache hit', { cacheKey });
                return cached;
            }

            console.log('Filter options cache miss, fetching from external API', { cacheKey });

            // Fetch from external API in parallel
            const [muscles, equipment, bodyParts] = await Promise.all([
                this.externalApiClient.fetchMuscles(),
                this.externalApiClient.fetchEquipment(),
                this.externalApiClient.fetchBodyParts(),
            ]);

            const response: FilterOptionsResponse = {
                muscles: muscles.sort(),
                equipment: equipment.sort(),
                bodyParts: bodyParts.sort(),
                difficulties: Object.values(DifficultyLevel),
                goals: Object.values(WorkoutGoal),
            };

            // Cache with longer TTL since filter options change rarely
            await this.filterOptionsCache.set(cacheKey, response);

            console.log('Filter options fetched successfully', {
                muscleCount: muscles.length,
                equipmentCount: equipment.length,
                bodyPartCount: bodyParts.length,
            });

            return response;
        } catch (error) {
            console.error('Error getting filter options:', error);

            // Return fallback data instead of throwing error to prevent UI breakage
            const fallbackResponse: FilterOptionsResponse = {
                muscles: [
                    'biceps', 'triceps', 'chest', 'back', 'shoulders',
                    'legs', 'abs', 'glutes', 'calves', 'forearms'
                ],
                equipment: [
                    'barbell', 'dumbbell', 'body weight', 'cable', 'machine',
                    'kettlebell', 'resistance band', 'medicine ball'
                ],
                bodyParts: [
                    'chest', 'back', 'shoulders', 'arms', 'legs',
                    'abs', 'glutes', 'calves', 'cardio'
                ],
                difficulties: Object.values(DifficultyLevel),
                goals: Object.values(WorkoutGoal),
            };

            console.log('Using fallback filter options due to API error');

            // Cache the fallback data temporarily
            try {
                await this.filterOptionsCache.set(cacheKey, fallbackResponse, 300); // 5 minutes cache
            } catch (cacheError) {
                console.warn('Failed to cache fallback filter options:', cacheError);
            }

            return fallbackResponse;
        }
    }

    /**
     * Fetch all exercises from external API with caching
     */
    private async fetchAllExercises(userId?: string): Promise<ExternalExercise[]> {
        const cacheKey = 'exercises:all';

        return this.cacheService.getOrSet(
            cacheKey,
            async () => {
                console.log('Fetching all exercises from external API', { userId });

                // Fetch exercises in batches to handle large datasets
                const batchSize = 100;
                let allExercises: ExternalExercise[] = [];
                let offset = 0;
                let hasMore = true;
                let batchCount = 0;

                while (hasMore) {
                    const batch = await this.externalApiClient.fetchExercises({
                        limit: batchSize,
                        offset,
                    });

                    allExercises = allExercises.concat(batch);
                    batchCount++;

                    // Check if we got fewer results than requested (end of data)
                    hasMore = batch.length === batchSize;
                    offset += batchSize;

                    // Safety limit to prevent infinite loops
                    if (offset > 10000) {
                        console.warn('Reached safety limit for exercise fetching', {
                            offset,
                            totalFetched: allExercises.length,
                        });
                        break;
                    }
                }

                console.log('Completed fetching all exercises', {
                    totalExercises: allExercises.length,
                    batchCount,
                });

                return allExercises;
            },
            10 * 60 * 1000 // 10 minutes TTL for all exercises
        );
    }

    /**
     * Apply all filters to exercise list
     */
    private applyFilters(exercises: ExternalExercise[], filters: ExerciseFilters): ExternalExercise[] {
        let filtered = [...exercises];

        // Apply goal-based filtering first (most selective)
        if (filters.goals && filters.goals.length > 0) {
            filtered = GoalBasedFilter.filterByGoals(filtered, filters.goals);
        }

        // Apply muscle/target filtering
        if (filters.muscles && filters.muscles.length > 0) {
            filtered = filtered.filter(exercise =>
                filters.muscles!.some(muscle =>
                    exercise.target.toLowerCase().includes(muscle.toLowerCase()) ||
                    exercise.secondaryMuscles.some(secondary =>
                        secondary.toLowerCase().includes(muscle.toLowerCase())
                    )
                )
            );
        }

        // Apply equipment filtering
        if (filters.equipment && filters.equipment.length > 0) {
            filtered = filtered.filter(exercise =>
                filters.equipment!.some(equipment =>
                    exercise.equipment.toLowerCase().includes(equipment.toLowerCase())
                )
            );
        }

        // Apply body part filtering
        if (filters.bodyParts && filters.bodyParts.length > 0) {
            filtered = filtered.filter(exercise =>
                filters.bodyParts!.some(bodyPart =>
                    exercise.bodyPart.toLowerCase().includes(bodyPart.toLowerCase())
                )
            );
        }

        // Apply difficulty filtering (if we had difficulty data)
        if (filters.difficulty && filters.difficulty.length > 0) {
            // Note: External API doesn't provide difficulty, so we'd need to implement
            // our own difficulty classification logic here
            // For now, we'll skip this filter
        }

        // Apply sorting
        filtered = this.applySorting(filtered, filters);

        return filtered;
    }

    /**
     * Apply sorting to exercise list
     */
    private applySorting(exercises: ExternalExercise[], filters: ExerciseFilters): ExternalExercise[] {
        const { sortBy = 'name', sortOrder = 'asc' } = filters;

        return exercises.sort((a, b) => {
            let comparison = 0;

            switch (sortBy) {
                case 'name':
                    comparison = a.name.localeCompare(b.name);
                    break;
                case 'difficulty':
                    // Since we don't have difficulty data, sort by equipment complexity as proxy
                    const equipmentComplexity = {
                        'body weight': 1,
                        'resistance band': 2,
                        'dumbbell': 3,
                        'kettlebell': 4,
                        'cable': 5,
                        'barbell': 6,
                        'smith machine': 7,
                    };
                    const aComplexity = equipmentComplexity[a.equipment.toLowerCase() as keyof typeof equipmentComplexity] || 5;
                    const bComplexity = equipmentComplexity[b.equipment.toLowerCase() as keyof typeof equipmentComplexity] || 5;
                    comparison = aComplexity - bComplexity;
                    break;
                case 'popularity':
                    // Since we don't have popularity data, sort by name as fallback
                    comparison = a.name.localeCompare(b.name);
                    break;
                default:
                    comparison = a.name.localeCompare(b.name);
            }

            return sortOrder === 'desc' ? -comparison : comparison;
        });
    }

    /**
     * Apply pagination to exercise list
     */
    private applyPagination<T>(items: T[], filters: ExerciseFilters): PaginationResult<T> {
        const { page, limit } = filters;
        const total = items.length;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;

        const paginatedItems = items.slice(startIndex, endIndex);

        return {
            items: paginatedItems,
            pagination: {
                page,
                limit,
                total,
                hasNext: endIndex < total,
                hasPrevious: page > 1,
            },
        };
    }

    /**
     * Build applied filters object for response
     */
    private buildAppliedFilters(filters: ExerciseFilters): AppliedFilters {
        return {
            search: filters.search,
            muscles: filters.muscles || [],
            equipment: filters.equipment || [],
            difficulty: filters.difficulty || [],
            goals: filters.goals || [],
            bodyParts: filters.bodyParts || [],
        };
    }

    /**
     * Clear all caches
     */
    async clearCache(): Promise<void> {
        await Promise.all([
            this.cacheService.clear(),
            this.filterOptionsCache.clear(),
            this.exerciseDetailsCache.clear(),
        ]);
    }

    /**
     * Get cache statistics for monitoring
     */
    getCacheStats() {
        return {
            exerciseList: this.cacheService.getStats(),
            filterOptions: this.filterOptionsCache.getStats(),
            exerciseDetails: this.exerciseDetailsCache.getStats(),
        };
    }

    /**
     * Health check for the service
     */
    async healthCheck(): Promise<boolean> {
        try {
            // Test external API connectivity
            const apiHealthy = await this.externalApiClient.healthCheck();

            // Test cache functionality
            const testKey = 'health-check';
            await this.cacheService.set(testKey, 'test', 1000);
            const cached = await this.cacheService.get(testKey);
            const cacheHealthy = cached === 'test';

            return apiHealthy && cacheHealthy;
        } catch (error) {
            return false;
        }
    }
}