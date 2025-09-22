'use client';

import { WorkoutComponentErrorBoundary, WorkoutSectionErrorBoundary } from '@/components/common/ErrorBoundary';
import { TimeoutRecovery } from '@/components/common/TimeoutRecovery';
import WorkoutFilters from '@/components/member/workouts/WorkoutFilters';
import WorkoutStats from '@/components/member/workouts/WorkoutStats';
import { useEnhancedWorkoutData } from '@/hooks/useEnhancedWorkoutData';
import { useTRPCTest } from '@/hooks/useTRPCTest';
import { useWorkoutFilters } from '@/hooks/useWorkoutFilters';
import { safeInitializeMonitoring } from '@/lib/monitoring';
import { useWorkoutMonitoring } from '@/lib/monitoring/hooks/useWorkoutMonitoring';
import type { ExternalExercise } from '@/types/workout';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

function ExercisesExplorerPageContent() {
  // Get gymId from URL params
  const params = useParams<{ gymId: string }>();
  const gymId = params?.gymId as string;

  // Test tRPC client availability (for debugging)
  const trpcTest = useTRPCTest();

  // Log tRPC test results in development for debugging timeout issues
  if (process.env.NODE_ENV === 'development' && trpcTest.error) {
    console.warn('[ExercisesExplorerPage] tRPC client issue:', trpcTest.error);
  }

  // Initialize monitoring with graceful degradation and error handling
  const { trackPageLoad, _monitoringStatus } = useWorkoutMonitoring('ExercisesExplorerPage', 'current_user');

  // Error recovery state
  const [isRecovering, setIsRecovering] = useState(false);
  const [monitoringInitialized, setMonitoringInitialized] = useState(false);

  // Use tRPC hooks for filter management and data fetching
  const {
    filters,
    filtersWithDebouncedSearch,
    isSearchPending,
    setSearch,
    setMuscles,
    setEquipment,
    setDifficulty,
    goToNextPage,
    goToPreviousPage,
    clearAllFilters,
  } = useWorkoutFilters();

  // Fetch workout data using enhanced tRPC with advanced caching
  const {
    exercises,
    isInitialLoading,
    isLoadingMore,
    hasError,
    error,
    pagination,
    hasNextPage,
    hasPreviousPage,
    handleNextPageHover,
    handlePrevPageHover,
    cancelHoverPrefetch,
  } = useEnhancedWorkoutData(filtersWithDebouncedSearch, gymId);

  // Initialize monitoring system with comprehensive error handling
  useEffect(() => {
    const initializePageMonitoring = async () => {
      try {
        // Validate monitoring dependencies before initialization
        if (typeof safeInitializeMonitoring !== 'function') {
          if (process.env.NODE_ENV === 'development') {
            console.warn('[ExercisesExplorerPage] safeInitializeMonitoring function not available');
          }
          setMonitoringInitialized(false);
          return;
        }

        // Initialize monitoring system safely
        const initResult = await safeInitializeMonitoring('ExercisesExplorerPage');

        if (initResult.success) {
          setMonitoringInitialized(true);

          // Track page load performance only if monitoring is healthy
          if (initResult.healthy && typeof performance !== 'undefined' && performance.now) {
            const loadTime = performance.now();
            trackPageLoad('exercises-explorer', loadTime);
          }
        } else if (process.env.NODE_ENV === 'development') {
          console.info('[ExercisesExplorerPage] Monitoring initialization failed, continuing without tracking:', initResult.errors);
        }
      } catch (error) {
        // Ultimate fallback - ensure page continues to function
        if (process.env.NODE_ENV === 'development') {
          console.warn('[ExercisesExplorerPage] Failed to initialize monitoring, page will continue without tracking:', error);
        }
        setMonitoringInitialized(false);
      }
    };

    initializePageMonitoring();
  }, [trackPageLoad]);

  // Enhanced prefetching is now handled by the hook

  // Get monitoring functions for filter tracking with error handling
  const { trackFilter, trackSearch } = useWorkoutMonitoring('ExercisesExplorerPage', 'current_user');

  // Handle filter updates from WorkoutFilters component with enhanced error handling
  const handleFilterChange = (newFilters: {
    search: string;
    muscle: string;
    equipment: string;
    difficulty: string;
  }) => {
    // Track filter changes with graceful degradation
    try {
      if (monitoringInitialized && _monitoringStatus?.initialized && _monitoringStatus?.healthy) {
        // Validate tracking functions exist before calling them
        if (typeof trackSearch === 'function' && newFilters.search !== filters.search) {
          trackSearch(newFilters.search, exercises.length);
        }

        // Track individual filter changes with validation
        if (typeof trackFilter === 'function') {
          if (newFilters.muscle !== (filters.muscles?.[0] || 'All')) {
            trackFilter('muscle', newFilters.muscle, exercises.length);
          }
          if (newFilters.equipment !== (filters.equipment?.[0] || 'All')) {
            trackFilter('equipment', newFilters.equipment, exercises.length);
          }
          if (newFilters.difficulty !== (filters.difficulty?.[0] || 'All')) {
            trackFilter('difficulty', newFilters.difficulty, exercises.length);
          }
        }
      }
    } catch (error) {
      // Silently handle monitoring errors - don't affect filtering functionality
      if (process.env.NODE_ENV === 'development') {
        console.debug('[ExercisesExplorerPage] Failed to track filter changes:', error);
      }
    }

    // Apply the actual filter changes - this should always work regardless of monitoring
    try {
      setSearch(newFilters.search);
      setMuscles(newFilters.muscle === 'All' || !newFilters.muscle ? [] : [newFilters.muscle]);
      setEquipment(newFilters.equipment === 'All' || !newFilters.equipment ? [] : [newFilters.equipment]);
      setDifficulty(newFilters.difficulty === 'All' || !newFilters.difficulty ? [] : [newFilters.difficulty as any]);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('[ExercisesExplorerPage] Failed to apply filter changes:', error);
      }
      // Could add user notification here if needed
    }
  };

  // Loading state - show skeleton during initial load
  const isLoading = isInitialLoading || (isLoadingMore && exercises.length === 0);

  // Enhanced error handling
  const errorMessage = hasError && error ? (error as any)?.message || 'Failed to fetch exercises' : '';
  const workoutError = hasError && error ? error as any : null;
  const isTimeoutError = errorMessage.includes('timeout') || errorMessage.includes('timed out');

  // Recovery actions
  const recoveryActions = workoutError?.getRecoveryActions?.() || [];

  const handleRetry = async () => {
    setIsRecovering(true);
    try {
      // Validate that clearAllFilters function exists
      if (typeof clearAllFilters === 'function') {
        clearAllFilters();
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Attempt graceful reload, fallback to hard reload if needed
      if (typeof window !== 'undefined' && window.location) {
        window.location.reload();
      }
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error('[ExercisesExplorerPage] Retry failed:', err);
      }
      // Could add user notification about retry failure here
    } finally {
      setIsRecovering(false);
    }
  };

  const executeRecoveryAction = async (action: { label: string; action: () => Promise<void> | void }) => {
    setIsRecovering(true);
    try {
      await action.action();
    } catch (err) {
      console.error('Recovery action failed:', err);
    } finally {
      setIsRecovering(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 text-foreground">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold text-white mb-2">Exercise Explorer</h1>
        <p className="text-gray-400">Discover and track your fitness journey with our comprehensive exercise library</p>

      </motion.div>

      {/* Stats Section */}
      <WorkoutSectionErrorBoundary>
        <div className="mb-8">
          <WorkoutStats />
        </div>
      </WorkoutSectionErrorBoundary>

      {/* Filters Section */}
      <WorkoutSectionErrorBoundary>
        <div className="mb-8">
          <WorkoutFilters
            onFilter={handleFilterChange}
            onReset={clearAllFilters}
            totalExercises={pagination?.total || exercises.length}
            searchQuery={filters.search || ''}
            selectedMuscle={filters.muscles?.[0] || 'All'}
            selectedEquipment={filters.equipment?.[0] || 'All'}
            selectedDifficulty={filters.difficulty?.[0] || 'All'}
            gymId={gymId}
          />
        </div>
      </WorkoutSectionErrorBoundary>

      {/* Search Pending Indicator */}
      {isSearchPending && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-4 flex items-center gap-2 text-sm text-gray-400"
        >
          <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
          Searching...
        </motion.div>
      )}

      {/* Enhanced Error Display with Recovery Actions */}
      {errorMessage && (
        <WorkoutSectionErrorBoundary>
          {isTimeoutError ? (
            <TimeoutRecovery
              error={errorMessage}
              onRetry={handleRetry}
              onRefresh={() => window.location.reload()}
              className="mb-6"
            />
          ) : (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <i className="ri-error-warning-line text-red-400 text-lg mt-0.5"></i>
                  <div>
                    <p className="text-red-400 font-medium">{errorMessage}</p>
                    {workoutError?.errorId && (
                      <p className="text-gray-500 text-xs mt-1">
                        Error ID: {workoutError.errorId}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isRecovering && (
                    <div className="flex items-center gap-2 text-gray-400 text-sm">
                      <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                      Recovering...
                    </div>
                  )}

                  {recoveryActions.length > 0 ? (
                    <div className="flex gap-2">
                      {recoveryActions.slice(0, 2).map((action: { label: string; action: () => Promise<void> | void }, index: number) => (
                        <button
                          key={index}
                          onClick={() => executeRecoveryAction(action)}
                          disabled={isRecovering}
                          className="px-3 py-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors"
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button
                      onClick={handleRetry}
                      disabled={isRecovering}
                      className="px-3 py-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors"
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </WorkoutSectionErrorBoundary>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <ExerciseSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Exercises Grid */}
      {!isLoading && (
        <WorkoutSectionErrorBoundary>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {exercises.map((ex: any, idx: number) => (
              <WorkoutComponentErrorBoundary key={ex.id || idx}>
                <ExerciseCard
                  ex={ex}
                />
              </WorkoutComponentErrorBoundary>
            ))}
          </motion.div>
        </WorkoutSectionErrorBoundary>
      )}

      {/* Loading More Indicator */}
      {isLoadingMore && exercises.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-8 flex justify-center"
        >
          <div className="flex items-center gap-2 text-gray-400">
            <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
            Loading more exercises...
          </div>
        </motion.div>
      )}

      {/* Empty State */}
      {!isLoading && exercises.length === 0 && !errorMessage && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-16"
        >
          <div className="w-24 h-24 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-search-line text-3xl text-gray-400"></i>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No exercises found</h3>
          <p className="text-gray-400 mb-6">Try adjusting your search criteria or filters</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={clearAllFilters}
              className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
            >
              Clear All Filters
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </motion.div>
      )}

      {/* Enhanced Pagination Controls with tRPC Prefetching */}
      {!isLoading && exercises.length > 0 && pagination && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-12 flex flex-col sm:flex-row justify-center items-center gap-4"
        >
          {/* Previous Button */}
          <button
            onClick={goToPreviousPage}
            onMouseEnter={handlePrevPageHover}
            onMouseLeave={cancelHoverPrefetch}
            disabled={!hasPreviousPage}
            className="flex items-center gap-2 px-6 py-3 bg-gray-800/50 hover:bg-gray-700/50 disabled:opacity-50 disabled:cursor-not-allowed border border-gray-700/50 rounded-lg text-white font-medium transition-all duration-300 hover:border-gray-600/50"
          >
            <i className="ri-arrow-left-line"></i>
            Previous
          </button>

          {/* Page Info with Enhanced Details */}
          <div className="flex items-center gap-4 px-4 py-3 bg-gray-900/50 border border-gray-800/50 rounded-lg">
            <span className="text-gray-400 text-sm">
              Page {pagination.page} of {Math.ceil(pagination.total / pagination.limit)}
            </span>
            <span className="text-gray-600">•</span>
            <span className="text-gray-400 text-sm">
              {((pagination.page - 1) * pagination.limit) + 1}-{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
            </span>
          </div>

          {/* Next Button */}
          <button
            onClick={goToNextPage}
            onMouseEnter={handleNextPageHover}
            onMouseLeave={cancelHoverPrefetch}
            disabled={!hasNextPage}
            className="flex items-center gap-2 px-6 py-3 bg-gray-800/50 hover:bg-gray-700/50 disabled:opacity-50 disabled:cursor-not-allowed border border-gray-700/50 rounded-lg text-white font-medium transition-all duration-300 hover:border-gray-600/50"
          >
            Next
            <i className="ri-arrow-right-line"></i>
          </button>
        </motion.div>
      )}
    </div>
  );
}

/* ---------- Exercise Card ---------- */
function ExerciseCard({ ex }: { ex: ExternalExercise }) {
  const params = useParams<{ gymId: string }>();
  const gymId = params?.gymId as string;
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);

  // Initialize monitoring for exercise interactions with graceful degradation
  const { trackExerciseInteraction, _monitoringStatus } = useWorkoutMonitoring('ExerciseCard', 'current_user');

  const img = ex.gifUrl;
  const muscleText = ex.target || ex.bodyPart || '—';
  const equipmentText = ex.equipment || '—';

  const idOrSlug = ex.id;
  const param = idOrSlug || ex.name;
  const href = gymId
    ? `/${encodeURIComponent(gymId)}/member/me/workouts/${encodeURIComponent(
      String(param)
    )}`
    : null;

  return (
    <motion.div
      whileHover={{
        y: -8,
        transition: { duration: 0.3, ease: "easeOut" }
      }}
      className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden hover:border-gray-700/50 transition-all duration-300 group cursor-pointer"
    >
      {href && (
        <Link
          href={href}
          className="block"
          onClick={() => {
            // Track exercise view with graceful degradation
            try {
              if (_monitoringStatus?.initialized) {
                trackExerciseInteraction(String(ex.id), ex.name, 'view');
              }
            } catch (error) {
              // Silently handle monitoring errors - don't affect navigation
              if (process.env.NODE_ENV === 'development') {
                console.debug('[ExerciseCard] Failed to track view action:', error);
              }
            }
          }}
        >
          {/* Image Container */}
          <div className="relative aspect-[4/3] overflow-hidden">
            <motion.div
              initial={{ scale: 1 }}
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.4 }}
              className="relative w-full h-full"
            >
              {img ? (
                <div className="relative w-full h-full">
                  <Image
                    src={`${img}?cb=${Date.now()}`}
                    alt={ex.name}
                    fill
                    className={`object-cover transition-all duration-500 ${isImageLoaded ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'
                      }`}
                    onLoad={() => setIsImageLoaded(true)}
                    unoptimized={img.includes('.gif')}
                  />
                </div>
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gray-800/50 text-xs text-gray-400">
                  No Image
                </div>
              )}
            </motion.div>

            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            {/* Favorite Button */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.preventDefault();
                const newFavoriteState = !isFavorited;
                setIsFavorited(newFavoriteState);

                // Track favorite action with graceful degradation
                try {
                  if (_monitoringStatus?.initialized) {
                    trackExerciseInteraction(
                      String(ex.id),
                      ex.name,
                      newFavoriteState ? 'favorite' : 'unfavorite'
                    );
                  }
                } catch (error) {
                  // Silently handle monitoring errors - don't affect user experience
                  if (process.env.NODE_ENV === 'development') {
                    console.debug('[ExerciseCard] Failed to track favorite action:', error);
                  }
                }
              }}
              className="absolute top-3 right-3 w-8 h-8 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-black/70"
            >
              <motion.i
                className={`${isFavorited ? 'ri-heart-fill text-red-500' : 'ri-heart-line text-white'} text-sm`}
                animate={{ scale: isFavorited ? [1, 1.3, 1] : 1 }}
                transition={{ duration: 0.3 }}
              ></motion.i>
            </motion.button>

            {/* Quick Stats Overlay */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileHover={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute bottom-3 left-3 right-3 flex items-center justify-between"
            >
              <div className="flex items-center gap-2 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-lg">
                <i className="ri-focus-3-line text-blue-400 text-xs"></i>
                <span className="text-white text-xs">{muscleText}</span>
              </div>
              <div className="flex items-center gap-2 px-2 py-1 bg-black/50 backdrop-blur-sm rounded-lg">
                <i className="ri-tools-line text-orange-400 text-xs"></i>
                <span className="text-white text-xs">{equipmentText}</span>
              </div>
            </motion.div>
          </div>

          {/* Content */}
          <div className="p-4">
            {/* Title & Muscle Group */}
            <div className="mb-3">
              <h3 className="text-white font-bold text-lg mb-1 group-hover:text-red-400 transition-colors duration-300 line-clamp-2">
                {ex.name}
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-gray-400 text-sm">{muscleText}</span>
                <span className="text-gray-600">•</span>
                <span className="text-gray-400 text-sm">{equipmentText}</span>
              </div>
            </div>

            {/* Target Muscles */}
            {ex.secondaryMuscles && ex.secondaryMuscles.length > 0 && (
              <div className="mb-4">
                <div className="flex flex-wrap gap-1">
                  {ex.secondaryMuscles.slice(0, 3).map((muscle, i) => (
                    <span
                      key={i}
                      className="px-2 py-1 bg-gray-800/50 border border-gray-700/50 rounded-md text-xs text-gray-300"
                    >
                      {muscle}
                    </span>
                  ))}
                  {ex.secondaryMuscles.length > 3 && (
                    <span className="px-2 py-1 bg-gray-800/50 border border-gray-700/50 rounded-md text-xs text-gray-400">
                      +{ex.secondaryMuscles.length - 3} more
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  // Track exercise start with graceful degradation
                  try {
                    if (_monitoringStatus?.initialized) {
                      trackExerciseInteraction(String(ex.id), ex.name, 'start');
                    }
                  } catch (error) {
                    // Silently handle monitoring errors - don't affect user experience
                    if (process.env.NODE_ENV === 'development') {
                      console.debug('[ExerciseCard] Failed to track start action:', error);
                    }
                  }
                }}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors duration-300"
              >
                <i className="ri-play-circle-line"></i>
                Start Exercise
              </button>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  // Track add to workout with graceful degradation
                  try {
                    if (_monitoringStatus?.initialized) {
                      trackExerciseInteraction(String(ex.id), ex.name, 'add_to_workout');
                    }
                  } catch (error) {
                    // Silently handle monitoring errors - don't affect user experience
                    if (process.env.NODE_ENV === 'development') {
                      console.debug('[ExerciseCard] Failed to track add action:', error);
                    }
                  }
                }}
                className="w-10 h-10 flex items-center justify-center bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 rounded-lg text-gray-400 hover:text-white transition-all duration-300"
              >
                <i className="ri-add-line"></i>
              </button>
            </div>
          </div>
        </Link>
      )}
    </motion.div>
  );
}

/* ---------- Exercise Skeleton ---------- */
function ExerciseSkeleton() {
  return (
    <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden animate-pulse">
      {/* Image skeleton */}
      <div className="relative aspect-[4/3] bg-gray-800/50"></div>

      {/* Content skeleton */}
      <div className="p-4 space-y-3">
        {/* Title */}
        <div className="h-5 bg-gray-800/50 rounded-lg w-3/4"></div>

        {/* Subtitle */}
        <div className="h-3 bg-gray-800/50 rounded w-1/2"></div>

        {/* Tags */}
        <div className="flex gap-2">
          <div className="h-6 bg-gray-800/50 rounded-md w-16"></div>
          <div className="h-6 bg-gray-800/50 rounded-md w-12"></div>
          <div className="h-6 bg-gray-800/50 rounded-md w-14"></div>
        </div>

        {/* Button */}
        <div className="flex gap-2 pt-2">
          <div className="h-9 bg-gray-800/50 rounded-lg flex-1"></div>
          <div className="h-9 w-10 bg-gray-800/50 rounded-lg"></div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Main Export ---------- */
export default function ExercisesExplorerPage() {
  return (
    <WorkoutSectionErrorBoundary>
      <ExercisesExplorerPageContent />
    </WorkoutSectionErrorBoundary>
  );
}