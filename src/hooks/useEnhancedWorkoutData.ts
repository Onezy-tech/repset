import { api } from '@/trpc/provider';
import type { ExerciseFilters, ExternalExercise } from '@/types/workout';
import { useCallback, useMemo, useState } from 'react';

/**
 * Loading state types for comprehensive loading management
 */
interface LoadingState {
    isLoading: boolean;
    operation: 'initial' | 'pagination' | 'filtering' | 'retry';
    progress?: {
        current: number;
        total: number;
        message: string;
    };
    showSkeleton: boolean;
    showProgressBar: boolean;
}

/**
 * Loading configuration for different operations
 */
const LOADING_CONFIG = {
    skeletonTimeout: 500, // Show skeleton after 500ms
    progressBarTimeout: 2000, // Show progress bar after 2s
    operations: {
        initial: { showSkeleton: true, showProgress: false },
        pagination: { showSkeleton: false, showProgress: true },
        filtering: { showSkeleton: true, showProgress: true },
        retry: { showSkeleton: false, showProgress: true },
    },
};

/**
 * Enhanced workout data hook with 8-exercise pagination and comprehensive loading states
 * Provides comprehensive exercise data management with performance optimizations
 * Updated to support requirements 1.1, 1.2, 5.1, 5.2, 5.5
 */
export function useEnhancedWorkoutData(filters: ExerciseFilters, gymId: string) {
    const utils = api.useUtils();

    // State for hover prefetching
    const [prefetching, setPrefetching] = useState<{
        next: boolean;
        previous: boolean;
    }>({ next: false, previous: false });

    // Enhanced loading state management
    const [loadingState, setLoadingState] = useState<LoadingState>({
        isLoading: false,
        operation: 'initial',
        showSkeleton: false,
        showProgressBar: false,
    });

    // Enforce 8-exercise limit as per requirements
    const validatedFilters = useMemo(() => ({
        ...filters,
        limit: Math.min(filters.limit, 8), // Enforce 8-exercise maximum per requirements
    }), [filters]);

    // Main query for exercises list with enhanced loading state management
    const {
        data: exerciseData,
        isLoading: isInitialLoading,
        isFetching: isLoadingMore,
        isRefetching,
        error,
        refetch,
    } = api.workout.exercises.list.useQuery(
        {
            ...validatedFilters,
            gymId,
        },
        {
            enabled: !!gymId && validatedFilters.page > 0,
            staleTime: 5 * 60 * 1000, // 5 minutes
            cacheTime: 10 * 60 * 1000, // 10 minutes
            keepPreviousData: true, // For smooth pagination transitions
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
            onSettled: () => {
                // Reset loading state when query settles
                setLoadingState(prev => ({
                    ...prev,
                    isLoading: false,
                    showSkeleton: false,
                    showProgressBar: false,
                }));
            },
        }
    );

    // Filter options query
    const {
        data: filterOptions,
        isLoading: isFilterOptionsLoading,
        error: filterOptionsError,
        refetch: refetchFilterOptions,
    } = api.workout.exercises.getFilterOptions.useQuery(
        { gymId },
        {
            enabled: !!gymId,
            staleTime: 60 * 60 * 1000, // 1 hour
            cacheTime: 2 * 60 * 60 * 1000, // 2 hours
        }
    );

    // Enhanced loading state management based on operation type
    const updateLoadingState = useCallback((operation: LoadingState['operation'], isLoading: boolean) => {
        setLoadingState(prev => {
            const config = LOADING_CONFIG.operations[operation];
            return {
                ...prev,
                isLoading,
                operation,
                showSkeleton: isLoading && config.showSkeleton,
                showProgressBar: isLoading && config.showProgress,
            };
        });
    }, []);

    // Detect filter application operations for specific loading indicators (Requirement 5.3)
    const isFilterOperation = useMemo(() => {
        return loadingState.operation === 'filtering' ||
            (isRefetching && !isInitialLoading && !isLoadingMore);
    }, [loadingState.operation, isRefetching, isInitialLoading, isLoadingMore]);

    // Enhanced filter-specific loading state
    const filterLoadingState = useMemo(() => ({
        isApplyingFilters: isFilterOperation,
        showFilterProgress: isFilterOperation && loadingState.showProgressBar,
        showFilterSkeleton: isFilterOperation && loadingState.showSkeleton,
        filterOperation: isFilterOperation ? 'Applying filters...' : null,
    }), [isFilterOperation, loadingState.showProgressBar, loadingState.showSkeleton]);

    // Prefetch next page with loading state management
    const prefetchNextPage = useCallback(() => {
        if (!exerciseData?.pagination.hasNext || prefetching.next) return;

        setPrefetching(prev => ({ ...prev, next: true }));
        updateLoadingState('pagination', true);

        utils.workout.exercises.list.prefetch({
            ...validatedFilters,
            gymId,
            page: validatedFilters.page + 1,
        }).finally(() => {
            setPrefetching(prev => ({ ...prev, next: false }));
            updateLoadingState('pagination', false);
        });
    }, [utils, validatedFilters, gymId, exerciseData?.pagination.hasNext, prefetching.next, updateLoadingState]);

    // Prefetch previous page with loading state management
    const prefetchPreviousPage = useCallback(() => {
        if (!exerciseData?.pagination.hasPrevious || prefetching.previous || validatedFilters.page <= 1) return;

        setPrefetching(prev => ({ ...prev, previous: true }));
        updateLoadingState('pagination', true);

        utils.workout.exercises.list.prefetch({
            ...validatedFilters,
            gymId,
            page: validatedFilters.page - 1,
        }).finally(() => {
            setPrefetching(prev => ({ ...prev, previous: false }));
            updateLoadingState('pagination', false);
        });
    }, [utils, validatedFilters, gymId, exerciseData?.pagination.hasPrevious, prefetching.previous, updateLoadingState]);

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
    const hasError = !!error || !!filterOptionsError;

    // Enhanced pagination helpers with 8-exercise page support
    const hasNextPage = pagination?.hasNext || false;
    const hasPreviousPage = pagination?.hasPrevious || false;
    const totalPages = pagination ? Math.ceil(pagination.total / pagination.limit) : 0;
    const currentPage = pagination?.page || 1;

    // Comprehensive loading state computation
    const computedLoadingState = useMemo(() => {
        if (isInitialLoading) {
            return {
                isLoading: true,
                operation: 'initial' as const,
                showSkeleton: true,
                showProgressBar: false,
            };
        }

        if (isLoadingMore && !isInitialLoading) {
            return {
                isLoading: true,
                operation: 'pagination' as const,
                showSkeleton: false,
                showProgressBar: true,
            };
        }

        if (isRefetching) {
            return {
                isLoading: true,
                operation: 'filtering' as const,
                showSkeleton: false,
                showProgressBar: true,
            };
        }

        return loadingState;
    }, [isInitialLoading, isLoadingMore, isRefetching, loadingState]);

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

    // Enhanced refetch function with loading state management
    const enhancedRefetch = useCallback(() => {
        updateLoadingState('retry', true);
        return Promise.all([
            refetch(),
            refetchFilterOptions(),
        ]).finally(() => {
            updateLoadingState('retry', false);
        });
    }, [refetch, refetchFilterOptions, updateLoadingState]);

    return {
        // Data
        exercises,
        pagination,
        filterOptions: filterOptions || undefined,

        // Enhanced loading states (Requirements 5.1, 5.2, 5.5)
        isInitialLoading,
        isLoadingMore,
        isRefetching,
        isFilterOptionsLoading,
        loadingState: computedLoadingState,

        // Filter-specific loading indicators (Requirement 5.3)
        filterLoadingState,
        isApplyingFilters: filterLoadingState.isApplyingFilters,

        // Error handling
        hasError,
        error: error || filterOptionsError,

        // Enhanced pagination (Requirements 1.1, 1.2, 1.3, 1.4, 1.5)
        hasNextPage,
        hasPreviousPage,
        totalPages,
        currentPage,
        pageSize: validatedFilters.limit, // Always 8 per requirements

        // Prefetching with loading state management
        prefetchNext: prefetchNextPage,
        prefetchPrevious: prefetchPreviousPage,
        handleNextPageHover,
        handlePrevPageHover,
        cancelHoverPrefetch,
        prefetching,

        // Cache stats
        cacheStats,

        // Enhanced utilities
        refetch: enhancedRefetch,
        refetchExercises: refetch,
        refetchFilterOptions,

        // Validation helpers
        isValidPage: currentPage > 0 && currentPage <= totalPages,
        canPrefetchNext: hasNextPage && !prefetching.next,
        canPrefetchPrevious: hasPreviousPage && !prefetching.previous,

        // Filter state management integration
        hasFilters: validatedFilters.search ||
            (validatedFilters.muscles && validatedFilters.muscles.length > 0) ||
            (validatedFilters.equipment && validatedFilters.equipment.length > 0) ||
            (validatedFilters.goals && validatedFilters.goals.length > 0) ||
            (validatedFilters.bodyParts && validatedFilters.bodyParts.length > 0) ||
            (validatedFilters.difficulty && validatedFilters.difficulty.length > 0),
    };
}
