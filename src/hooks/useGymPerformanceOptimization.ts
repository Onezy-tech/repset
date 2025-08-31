import { useEffect, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useVisibilityRefetch,
  usePageVisibilityRefetch,
  useWindowFocusRefetch,
} from "./useVisibilityRefetch";
import { useGymCacheInvalidation } from "./useGymCacheInvalidation";

interface PerformanceOptimizationOptions {
  gymId: string;
  enableVisibilityRefetch?: boolean;
  enablePageVisibilityRefetch?: boolean;
  enableWindowFocusRefetch?: boolean;
  enableAutomaticCleanup?: boolean;
  prefetchRelatedData?: boolean;
  cacheInvalidationStrategy?: "aggressive" | "conservative" | "manual";
}

/**
 * Comprehensive performance optimization hook for gym components
 * Handles caching, refetching, cleanup, and performance strategies
 */
export function useGymPerformanceOptimization(
  refetchFunctions: {
    refetchStaff?: () => void;
    refetchMembers?: () => void;
    refetchPlans?: () => void;
    refetchStats?: () => void;
  },
  options: PerformanceOptimizationOptions
) {
  const {
    gymId,
    enableVisibilityRefetch = true,
    enablePageVisibilityRefetch = true,
    enableWindowFocusRefetch = true,
    enableAutomaticCleanup = true,
    prefetchRelatedData = false, // Disabled by default to avoid queryFn errors
    cacheInvalidationStrategy = "conservative",
  } = options;

  const queryClient = useQueryClient();
  const cacheInvalidation = useGymCacheInvalidation();
  const cleanupTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const prefetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Combined refetch function
  const refetchAll = useCallback(() => {
    const { refetchStaff, refetchMembers, refetchPlans, refetchStats } =
      refetchFunctions;

    // Batch refetch calls to avoid overwhelming the server
    const refetchPromises: Promise<any>[] = [];

    if (refetchStaff) refetchPromises.push(Promise.resolve(refetchStaff()));
    if (refetchMembers) refetchPromises.push(Promise.resolve(refetchMembers()));
    if (refetchPlans) refetchPromises.push(Promise.resolve(refetchPlans()));
    if (refetchStats) refetchPromises.push(Promise.resolve(refetchStats()));

    return Promise.allSettled(refetchPromises);
  }, [refetchFunctions]);

  // Selective refetch based on data staleness
  const refetchStaleData = useCallback(() => {
    const now = Date.now();
    const queries = queryClient.getQueryCache().getAll();

    queries.forEach((query) => {
      const queryKey = query.queryKey;
      const isGymQuery =
        Array.isArray(queryKey) &&
        queryKey.some(
          (key) =>
            typeof key === "object" &&
            key !== null &&
            "gymId" in key &&
            key.gymId === gymId
        );

      if (isGymQuery && query.state.dataUpdatedAt) {
        const staleTime = (query.options as any).staleTime || 0;
        const isStale = now - query.state.dataUpdatedAt > staleTime;

        if (isStale) {
          queryClient.invalidateQueries({ queryKey });
        }
      }
    });
  }, [queryClient, gymId]);

  // Visibility-based refetching
  const visibilityRef = useVisibilityRefetch(
    enableVisibilityRefetch ? refetchStaleData : () => {},
    {
      enabled: enableVisibilityRefetch,
      threshold: 0.1,
      rootMargin: "50px",
    }
  );

  // Page visibility refetching
  usePageVisibilityRefetch(
    enablePageVisibilityRefetch ? refetchStaleData : () => {},
    {
      enabled: enablePageVisibilityRefetch,
      debounceMs: 1000,
    }
  );

  // Window focus refetching
  useWindowFocusRefetch(
    enableWindowFocusRefetch ? refetchStaleData : () => {},
    {
      enabled: enableWindowFocusRefetch,
      debounceMs: 500,
    }
  );

  // Prefetch related data
  const prefetchRelatedGymData = useCallback(() => {
    if (!prefetchRelatedData || !gymId) return;

    // Clear existing timeout
    if (prefetchTimeoutRef.current) {
      clearTimeout(prefetchTimeoutRef.current);
    }

    // Debounce prefetching to avoid excessive requests
    prefetchTimeoutRef.current = setTimeout(() => {
      cacheInvalidation.prefetchStaffData(gymId);
      cacheInvalidation.prefetchMemberData(gymId);
      cacheInvalidation.prefetchPlanData(gymId);
    }, 2000);
  }, [gymId, prefetchRelatedData, cacheInvalidation]);

  // Cache cleanup based on strategy
  const performCacheCleanup = useCallback(() => {
    if (!enableAutomaticCleanup) return;

    const now = Date.now();
    const queries = queryClient.getQueryCache().getAll();

    queries.forEach((query) => {
      const queryKey = query.queryKey;
      const isGymQuery =
        Array.isArray(queryKey) &&
        queryKey.some(
          (key) => typeof key === "object" && key !== null && "gymId" in key
        );

      if (isGymQuery && query.state.dataUpdatedAt) {
        const cacheTime = (query.options as any).cacheTime || 5 * 60 * 1000; // Default 5 minutes
        const shouldRemove = now - query.state.dataUpdatedAt > cacheTime * 2; // Remove after 2x cache time

        if (shouldRemove && cacheInvalidationStrategy === "aggressive") {
          queryClient.removeQueries({ queryKey });
        }
      }
    });
  }, [queryClient, enableAutomaticCleanup, cacheInvalidationStrategy]);

  // Periodic cache cleanup
  useEffect(() => {
    if (!enableAutomaticCleanup) return;

    const cleanupInterval = setInterval(() => {
      performCacheCleanup();
    }, 10 * 60 * 1000); // Cleanup every 10 minutes

    return () => {
      clearInterval(cleanupInterval);
    };
  }, [performCacheCleanup, enableAutomaticCleanup]);

  // Prefetch on mount
  useEffect(() => {
    if (prefetchRelatedData && gymId) {
      prefetchRelatedGymData();
    }
  }, [gymId, prefetchRelatedData, prefetchRelatedGymData]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (cleanupTimeoutRef.current) {
        clearTimeout(cleanupTimeoutRef.current);
      }
      if (prefetchTimeoutRef.current) {
        clearTimeout(prefetchTimeoutRef.current);
      }

      // Perform final cleanup if aggressive strategy
      if (cacheInvalidationStrategy === "aggressive") {
        performCacheCleanup();
      }
    };
  }, [performCacheCleanup, cacheInvalidationStrategy]);

  // Memory usage monitoring (development only)
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    const monitorMemory = () => {
      const queries = queryClient.getQueryCache().getAll();
      const gymQueries = queries.filter((query) => {
        const queryKey = query.queryKey;
        return (
          Array.isArray(queryKey) &&
          queryKey.some(
            (key) =>
              typeof key === "object" &&
              key !== null &&
              "gymId" in key &&
              key.gymId === gymId
          )
        );
      });

      if (gymQueries.length > 50) {
        console.warn(
          `High number of cached gym queries (${gymQueries.length}) for gym ${gymId}. Consider more aggressive cache cleanup.`
        );
      }
    };

    const memoryInterval = setInterval(monitorMemory, 30000); // Check every 30 seconds

    return () => {
      clearInterval(memoryInterval);
    };
  }, [queryClient, gymId]);

  return {
    // Refs for visibility tracking
    visibilityRef,

    // Manual control functions
    refetchAll,
    refetchStaleData,
    prefetchRelatedGymData,
    performCacheCleanup,

    // Cache invalidation utilities
    ...cacheInvalidation,

    // Performance metrics (development only)
    getCacheStats: () => {
      if (process.env.NODE_ENV !== "development") return null;

      const queries = queryClient.getQueryCache().getAll();
      const gymQueries = queries.filter((query) => {
        const queryKey = query.queryKey;
        return (
          Array.isArray(queryKey) &&
          queryKey.some(
            (key) =>
              typeof key === "object" &&
              key !== null &&
              "gymId" in key &&
              key.gymId === gymId
          )
        );
      });

      return {
        totalQueries: queries.length,
        gymQueries: gymQueries.length,
        staleQueries: gymQueries.filter((q) => (q as any).isStale()).length,
        fetchingQueries: gymQueries.filter((q) => (q.state as any).isFetching)
          .length,
      };
    },
  };
}
