import type { ExerciseFilters } from '@/types/workout';
import type { QueryClient, UseQueryOptions } from '@tanstack/react-query';

// =====================================
// Cache Configuration Types
// =====================================

export interface CacheStrategy {
    staleTime: number;
    cacheTime: number;
    refetchOnWindowFocus: boolean;
    refetchOnReconnect: boolean;
    refetchOnMount: boolean;
    retry: number | ((failureCount: number, error: any) => boolean);
    retryDelay: number | ((attemptIndex: number) => number);
    keepPreviousData?: boolean;
}

export interface DataTypeConfig {
    exercises: CacheStrategy;
    exerciseDetails: CacheStrategy;
    filterOptions: CacheStrategy;
    searchResults: CacheStrategy;
    userFavorites: CacheStrategy;
    userWorkouts: CacheStrategy;
}

// =====================================
// Cache Strategies
// =====================================

/**
 * Cache strategy for exercise lists - frequently changing, needs balance
 */
export const EXERCISE_LIST_STRATEGY: CacheStrategy = {
    staleTime: 5 * 60 * 1000, // 5 minutes - fresh for reasonable time
    cacheTime: 30 * 60 * 1000, // 30 minutes - keep in memory longer
    refetchOnWindowFocus: false, // Don't refetch on focus (UX)
    refetchOnReconnect: true, // Refetch when network reconnects
    refetchOnMount: false, // Don't refetch if data is fresh
    keepPreviousData: true, // Smooth pagination experience
    retry: (failureCount, error) => {
        // Don't retry client errors (4xx)
        const httpStatus = error?.data?.httpStatus;
        if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
            return false;
        }
        // Retry server errors up to 2 times
        return failureCount < 2;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 5000),
};

/**
 * Cache strategy for exercise details - rarely changing, cache aggressively
 */
export const EXERCISE_DETAILS_STRATEGY: CacheStrategy = {
    staleTime: 60 * 60 * 1000, // 1 hour - exercise details don't change often
    cacheTime: 4 * 60 * 60 * 1000, // 4 hours - keep in memory very long
    refetchOnWindowFocus: false,
    refetchOnReconnect: false, // Don't refetch on reconnect
    refetchOnMount: false,
    retry: 2, // Simple retry count
    retryDelay: 1000,
};

/**
 * Cache strategy for filter options - very stable, cache very aggressively
 */
export const FILTER_OPTIONS_STRATEGY: CacheStrategy = {
    staleTime: 24 * 60 * 60 * 1000, // 24 hours - filter options are very stable
    cacheTime: 7 * 24 * 60 * 60 * 1000, // 7 days - keep in memory for a week
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    retry: 1, // Minimal retry
    retryDelay: 2000,
};

/**
 * Cache strategy for search results - short-lived, user-specific
 */
export const SEARCH_RESULTS_STRATEGY: CacheStrategy = {
    staleTime: 2 * 60 * 1000, // 2 minutes - search results get stale quickly
    cacheTime: 10 * 60 * 1000, // 10 minutes - don't keep too long
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    keepPreviousData: true, // Smooth search experience
    retry: 1, // Quick retry for search
    retryDelay: 500,
};

/**
 * Cache strategy for user favorites - user-specific, medium freshness
 */
export const USER_FAVORITES_STRATEGY: CacheStrategy = {
    staleTime: 10 * 60 * 1000, // 10 minutes - user data changes moderately
    cacheTime: 60 * 60 * 1000, // 1 hour - keep user data reasonably long
    refetchOnWindowFocus: true, // Refetch user data on focus
    refetchOnReconnect: true,
    refetchOnMount: true, // Always fresh user data
    retry: 2,
    retryDelay: 1000,
};

/**
 * Cache strategy for user workouts - user-specific, needs freshness
 */
export const USER_WORKOUTS_STRATEGY: CacheStrategy = {
    staleTime: 5 * 60 * 1000, // 5 minutes - workout data changes frequently
    cacheTime: 30 * 60 * 1000, // 30 minutes - reasonable cache time
    refetchOnWindowFocus: true, // Important to have fresh workout data
    refetchOnReconnect: true,
    refetchOnMount: true,
    retry: 2,
    retryDelay: 1000,
};

// =====================================
// Data Type Configuration
// =====================================

export const DATA_TYPE_CONFIG: DataTypeConfig = {
    exercises: EXERCISE_LIST_STRATEGY,
    exerciseDetails: EXERCISE_DETAILS_STRATEGY,
    filterOptions: FILTER_OPTIONS_STRATEGY,
    searchResults: SEARCH_RESULTS_STRATEGY,
    userFavorites: USER_FAVORITES_STRATEGY,
    userWorkouts: USER_WORKOUTS_STRATEGY,
};

// =====================================
// Query Configuration Factory
// =====================================

export class QueryConfigFactory {
    /**
     * Get optimized query options for exercise lists
     */
    static getExerciseListOptions(filters: ExerciseFilters): UseQueryOptions {
        const baseStrategy = DATA_TYPE_CONFIG.exercises;

        return {
            ...baseStrategy,
            // Enable query only when filters are valid
            enabled: filters.page > 0 && filters.limit > 0,

            // Dynamic stale time based on filter complexity
            staleTime: this.calculateDynamicStaleTime(filters, baseStrategy.staleTime),

            // Query key for proper caching
            queryKey: ['exercises', 'list', this.normalizeFilters(filters)],
        };
    }

    /**
     * Get optimized query options for exercise details
     */
    static getExerciseDetailsOptions(exerciseId: string): UseQueryOptions {
        const strategy = DATA_TYPE_CONFIG.exerciseDetails;

        return {
            ...strategy,
            enabled: !!exerciseId,
            queryKey: ['exercises', 'details', exerciseId],
        };
    }

    /**
     * Get optimized query options for filter options
     */
    static getFilterOptionsOptions(): UseQueryOptions {
        const strategy = DATA_TYPE_CONFIG.filterOptions;

        return {
            ...strategy,
            queryKey: ['exercises', 'filterOptions'],
        };
    }

    /**
     * Get optimized query options for search results
     */
    static getSearchOptions(searchQuery: string, filters: Partial<ExerciseFilters>): UseQueryOptions {
        const strategy = DATA_TYPE_CONFIG.searchResults;

        return {
            ...strategy,
            enabled: searchQuery.length >= 2, // Only search with minimum query length
            queryKey: ['exercises', 'search', searchQuery, this.normalizeFilters(filters)],
        };
    }

    /**
     * Get optimized query options for user favorites
     */
    static getUserFavoritesOptions(userId: string): UseQueryOptions {
        const strategy = DATA_TYPE_CONFIG.userFavorites;

        return {
            ...strategy,
            enabled: !!userId,
            queryKey: ['user', userId, 'favorites'],
        };
    }

    /**
     * Get optimized query options for user workouts
     */
    static getUserWorkoutsOptions(userId: string, filters?: Partial<ExerciseFilters>): UseQueryOptions {
        const strategy = DATA_TYPE_CONFIG.userWorkouts;

        return {
            ...strategy,
            enabled: !!userId,
            queryKey: ['user', userId, 'workouts', filters ? this.normalizeFilters(filters) : null],
        };
    }

    /**
     * Calculate dynamic stale time based on filter complexity
     */
    private static calculateDynamicStaleTime(filters: ExerciseFilters, baseStaleTime: number): number {
        let complexity = 0;

        // More complex filters = longer stale time (they're accessed less frequently)
        if (filters.search) complexity += 2;
        if (filters.muscles && filters.muscles.length > 0) complexity += 1;
        if (filters.equipment && filters.equipment.length > 0) complexity += 1;
        if (filters.difficulty && filters.difficulty.length > 0) complexity += 1;
        if (filters.goals && filters.goals.length > 0) complexity += 1;
        if (filters.bodyParts && filters.bodyParts.length > 0) complexity += 1;

        // Increase stale time for more complex queries (up to 2x)
        const multiplier = 1 + (complexity * 0.2);
        return Math.min(baseStaleTime * multiplier, baseStaleTime * 2);
    }

    /**
     * Normalize filters for consistent cache keys
     */
    private static normalizeFilters(filters: Partial<ExerciseFilters>): Record<string, any> {
        const normalized: Record<string, any> = {};

        // Sort arrays for consistent cache keys
        if (filters.muscles) normalized.muscles = [...filters.muscles].sort();
        if (filters.equipment) normalized.equipment = [...filters.equipment].sort();
        if (filters.difficulty) normalized.difficulty = [...filters.difficulty].sort();
        if (filters.goals) normalized.goals = [...filters.goals].sort();
        if (filters.bodyParts) normalized.bodyParts = [...filters.bodyParts].sort();

        // Include other filter properties
        if (filters.search) normalized.search = filters.search.toLowerCase().trim();
        if (filters.page) normalized.page = filters.page;
        if (filters.limit) normalized.limit = filters.limit;
        if (filters.sortBy) normalized.sortBy = filters.sortBy;
        if (filters.sortOrder) normalized.sortOrder = filters.sortOrder;

        return normalized;
    }
}

// =====================================
// Cache Invalidation Strategies
// =====================================

export class CacheInvalidationService {
    constructor(private queryClient: QueryClient) { }

    /**
     * Invalidate exercise-related caches
     */
    async invalidateExercises(): Promise<void> {
        await Promise.all([
            this.queryClient.invalidateQueries({ queryKey: ['exercises', 'list'] }),
            this.queryClient.invalidateQueries({ queryKey: ['exercises', 'search'] }),
        ]);
    }

    /**
     * Invalidate exercise details cache
     */
    async invalidateExerciseDetails(exerciseId?: string): Promise<void> {
        if (exerciseId) {
            await this.queryClient.invalidateQueries({
                queryKey: ['exercises', 'details', exerciseId]
            });
        } else {
            await this.queryClient.invalidateQueries({
                queryKey: ['exercises', 'details']
            });
        }
    }

    /**
     * Invalidate filter options cache
     */
    async invalidateFilterOptions(): Promise<void> {
        await this.queryClient.invalidateQueries({
            queryKey: ['exercises', 'filterOptions']
        });
    }

    /**
     * Invalidate user-specific caches
     */
    async invalidateUserData(userId: string): Promise<void> {
        await Promise.all([
            this.queryClient.invalidateQueries({ queryKey: ['user', userId, 'favorites'] }),
            this.queryClient.invalidateQueries({ queryKey: ['user', userId, 'workouts'] }),
        ]);
    }

    /**
     * Smart invalidation based on data freshness
     */
    async smartInvalidation(): Promise<void> {
        const now = Date.now();

        // Get all cached queries
        const queryCache = this.queryClient.getQueryCache();
        const queries = queryCache.getAll();

        for (const query of queries) {
            const queryKey = query.queryKey;
            const dataUpdatedAt = query.state.dataUpdatedAt;

            // Calculate age of cached data
            const age = now - dataUpdatedAt;

            // Invalidate based on data type and age
            if (queryKey[0] === 'exercises') {
                if (queryKey[1] === 'list' && age > 5 * 60 * 1000) { // 5 minutes
                    await this.queryClient.invalidateQueries({ queryKey });
                } else if (queryKey[1] === 'search' && age > 2 * 60 * 1000) { // 2 minutes
                    await this.queryClient.invalidateQueries({ queryKey });
                } else if (queryKey[1] === 'details' && age > 60 * 60 * 1000) { // 1 hour
                    await this.queryClient.invalidateQueries({ queryKey });
                }
            } else if (queryKey[0] === 'user') {
                if (age > 10 * 60 * 1000) { // 10 minutes for user data
                    await this.queryClient.invalidateQueries({ queryKey });
                }
            }
        }
    }
}