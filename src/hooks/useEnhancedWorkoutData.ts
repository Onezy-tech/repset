import { api } from '@/trpc/provider';
import type { ExerciseFilters, ExternalExercise } from '@/types/workout';
import { useCallback, useMemo, useState } from 'react';

/**
 * Enhanced workout data hook with advanced caching and prefetching
 * Provides comprehensive exercise data management with performance optimizations
 */
export function useEnhancedWorkoutData(filters: ExerciseFilters, gymId: string) {
    const utils = api.useUtils();

    // State for hover prefetching
    const [prefetching, setPrefetching] = useState<{
        next: boolean;
        previous: boolean;
    }>({ next: false, previous: false });

    // Main query for exercises list
    const {
        data: exerciseData,
        isLoading: isInitialLoading,
        isFetching: isLoadingMore,
        error,
        refetch,
    } = api.workout.exercises.list.useQuery(
        {
            ...filters,
            gymId,
        },
        {
            enabled: !!gymId,
            staleTime: 5 * 60 * 1000, // 5 minutes
            cacheTime: 10 * 60 * 1000, // 10 minutes
            refetchOnWindowFocus: false,
            retry: (failureCount, error) => {
                // Don't retry on timeout errors
                if (error?.message?.includes('timeout') || error?.message?.includes('timed out')) {
                    return false;
                }
                // Retry up to 2 times for network errors (reduced from 3)
                if (failureCount < 2 && error?.message?.includes('network')) {
                    return true;
                }
                return false;
            },
            retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 5000), // Faster retry
        }
    );

    // Prefetch next page
    const prefetchNextPage = useCallback(() => {
        if (!exerciseData?.pagination.hasNext || prefetching.next) return;

        setPrefetching(prev => ({ ...prev, next: true }));

        utils.workout.exercises.list.prefetch({
            ...filters,
            gymId,
            page: filters.page + 1,
        }).finally(() => {
            setPrefetching(prev => ({ ...prev, next: false }));
        });
    }, [utils, filters, gymId, exerciseData?.pagination.hasNext, prefetching.next]);

    // Prefetch previous page
    const prefetchPreviousPage = useCallback(() => {
        if (!exerciseData?.pagination.hasPrevious || prefetching.previous || filters.page <= 1) return;

        setPrefetching(prev => ({ ...prev, previous: true }));

        utils.workout.exercises.list.prefetch({
            ...filters,
            gymId,
            page: filters.page - 1,
        }).finally(() => {
            setPrefetching(prev => ({ ...prev, previous: false }));
        });
    }, [utils, filters, gymId, exerciseData?.pagination.hasPrevious, prefetching.previous]);

    // Hover handlers for prefetching
    const handleNextPageHover = useCallback(() => {
        prefetchNextPage();
    }, [prefetchNextPage]);

    const handlePrevPageHover = useCallback(() => {
        prefetchPreviousPage();
    }, [prefetchPreviousPage]);

    const cancelHoverPrefetch = useCallback(() => {
        // Cancel any ongoing prefetch operations
        setPrefetching({ next: false, previous: false });
    }, []);

    // Extract data with fallbacks
    const exercises: ExternalExercise[] = exerciseData?.exercises || [];
    const pagination = exerciseData?.pagination;
    const hasError = !!error;

    // Pagination helpers
    const hasNextPage = pagination?.hasNext || false;
    const hasPreviousPage = pagination?.hasPrevious || false;

    // Cache statistics (simplified for now)
    const cacheStats = useMemo(() => ({
        exerciseList: {
            size: exercises.length,
            hitRate: isInitialLoading ? 0 : 0.8, // Simulated
            missRate: isInitialLoading ? 1 : 0.2, // Simulated
        },
        filterOptions: {
            size: 0,
            hitRate: 0.9, // Simulated
            missRate: 0.1, // Simulated
        },
        exerciseDetails: {
            size: 0,
            hitRate: 0.7, // Simulated
            missRate: 0.3, // Simulated
        },
    }), [exercises.length, isInitialLoading]);

    return {
        // Data
        exercises,
        pagination,

        // Loading states
        isInitialLoading,
        isLoadingMore,

        // Error handling
        hasError,
        error,

        // Pagination
        hasNextPage,
        hasPreviousPage,

        // Prefetching
        prefetchNext: prefetchNextPage,
        prefetchPrevious: prefetchPreviousPage,
        handleNextPageHover,
        handlePrevPageHover,
        cancelHoverPrefetch,
        prefetching,

        // Cache stats
        cacheStats,

        // Utilities
        refetch,
    };
}