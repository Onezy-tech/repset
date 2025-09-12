import { api } from "@/trpc/provider";
import { DifficultyLevel, type ExerciseFilters } from "@/types/workout";
import { useCallback, useEffect, useRef } from "react";

// =====================================
// Prefetching Configuration
// =====================================

export interface PrefetchingConfig {
    enabled: boolean;
    prefetchDepth: number; // How many pages to prefetch
    prefetchDelay: number; // Delay before prefetching (ms)
    hoverPrefetchDelay: number; // Delay for hover-triggered prefetching
    intelligentPrefetching: boolean; // Enable ML-based prefetching
    maxConcurrentPrefetches: number;
}

export interface PrefetchingStats {
    totalPrefetches: number;
    successfulPrefetches: number;
    failedPrefetches: number;
    cacheHits: number;
    avgPrefetchTime: number;
}

// =====================================
// Enhanced Prefetching Hook
// =====================================

export function usePrefetching(
    currentFilters: ExerciseFilters,
    gymId: string,
    config: PrefetchingConfig = DEFAULT_PREFETCH_CONFIG
) {
    const utils = api.useUtils();
    const prefetchTimeoutRef = useRef<NodeJS.Timeout>();
    const activePrefetches = useRef(new Set<string>());
    const prefetchStats = useRef<PrefetchingStats>({
        totalPrefetches: 0,
        successfulPrefetches: 0,
        failedPrefetches: 0,
        cacheHits: 0,
        avgPrefetchTime: 0,
    });

    // =====================================
    // Core Prefetching Functions
    // =====================================

    /**
     * Prefetch next pages based on current filters
     */
    const prefetchNextPages = useCallback(async (
        filters: ExerciseFilters,
        depth: number = config.prefetchDepth
    ) => {
        if (!config.enabled || depth <= 0) return;

        const prefetchPromises: Promise<void>[] = [];

        for (let i = 1; i <= depth; i++) {
            const nextPageFilters = { ...filters, page: filters.page + i };
            const prefetchKey = generatePrefetchKey(nextPageFilters);

            // Skip if already prefetching
            if (activePrefetches.current.has(prefetchKey)) continue;

            // Check concurrent prefetch limit
            if (activePrefetches.current.size >= config.maxConcurrentPrefetches) break;

            activePrefetches.current.add(prefetchKey);
            prefetchStats.current.totalPrefetches++;

            const prefetchPromise = executePrefetch(nextPageFilters, prefetchKey);
            prefetchPromises.push(prefetchPromise);
        }

        // Execute prefetches without blocking
        Promise.allSettled(prefetchPromises);
    }, [config, utils]);

    /**
     * Prefetch previous pages based on current filters
     */
    const prefetchPreviousPages = useCallback(async (
        filters: ExerciseFilters,
        depth: number = config.prefetchDepth
    ) => {
        if (!config.enabled || depth <= 0 || filters.page <= 1) return;

        const prefetchPromises: Promise<void>[] = [];

        for (let i = 1; i <= depth && filters.page - i > 0; i++) {
            const prevPageFilters = { ...filters, page: filters.page - i };
            const prefetchKey = generatePrefetchKey(prevPageFilters);

            // Skip if already prefetching
            if (activePrefetches.current.has(prefetchKey)) continue;

            // Check concurrent prefetch limit
            if (activePrefetches.current.size >= config.maxConcurrentPrefetches) break;

            activePrefetches.current.add(prefetchKey);
            prefetchStats.current.totalPrefetches++;

            const prefetchPromise = executePrefetch(prevPageFilters, prefetchKey);
            prefetchPromises.push(prefetchPromise);
        }

        // Execute prefetches without blocking
        Promise.allSettled(prefetchPromises);
    }, [config, utils]);

    /**
     * Intelligent prefetching based on user behavior patterns
     */
    const intelligentPrefetch = useCallback(async (filters: ExerciseFilters) => {
        if (!config.enabled || !config.intelligentPrefetching) return;

        // Predict likely next actions based on current filters
        const predictions = generatePrefetchPredictions(filters);

        for (const prediction of predictions) {
            const prefetchKey = generatePrefetchKey(prediction.filters);

            if (activePrefetches.current.has(prefetchKey)) continue;
            if (activePrefetches.current.size >= config.maxConcurrentPrefetches) break;

            // Only prefetch high-confidence predictions
            if (prediction.confidence > 0.7) {
                activePrefetches.current.add(prefetchKey);
                prefetchStats.current.totalPrefetches++;

                const prefetchPromise = executePrefetch(prediction.filters, prefetchKey);
                Promise.resolve(prefetchPromise);
            }
        }
    }, [config, utils]);

    /**
     * Prefetch on hover with debouncing
     */
    const prefetchOnHover = useCallback((targetFilters: ExerciseFilters) => {
        if (!config.enabled) return;

        // Clear existing timeout
        if (prefetchTimeoutRef.current) {
            clearTimeout(prefetchTimeoutRef.current);
        }

        // Set new timeout for hover prefetching
        prefetchTimeoutRef.current = setTimeout(() => {
            const prefetchKey = generatePrefetchKey(targetFilters);

            if (!activePrefetches.current.has(prefetchKey)) {
                activePrefetches.current.add(prefetchKey);
                prefetchStats.current.totalPrefetches++;

                executePrefetch(targetFilters, prefetchKey);
            }
        }, config.hoverPrefetchDelay);
    }, [config, utils]);

    /**
     * Cancel hover prefetching
     */
    const cancelHoverPrefetch = useCallback(() => {
        if (prefetchTimeoutRef.current) {
            clearTimeout(prefetchTimeoutRef.current);
            prefetchTimeoutRef.current = undefined;
        }
    }, []);

    // =====================================
    // Helper Functions
    // =====================================

    /**
     * Execute a single prefetch operation
     */
    const executePrefetch = useCallback(async (
        filters: ExerciseFilters,
        prefetchKey: string
    ): Promise<void> => {
        const startTime = performance.now();

        try {
            await utils.workout.exercises.list.prefetch({ ...filters, gymId }, {
                staleTime: 5 * 60 * 1000, // 5 minutes
            });

            // Update success stats
            prefetchStats.current.successfulPrefetches++;
            const endTime = performance.now();
            const prefetchTime = endTime - startTime;

            // Update average prefetch time
            const totalTime = prefetchStats.current.avgPrefetchTime * (prefetchStats.current.successfulPrefetches - 1) + prefetchTime;
            prefetchStats.current.avgPrefetchTime = totalTime / prefetchStats.current.successfulPrefetches;

        } catch (error) {
            prefetchStats.current.failedPrefetches++;
            console.warn('Prefetch failed:', error);
        } finally {
            activePrefetches.current.delete(prefetchKey);
        }
    }, [utils, gymId]);

    /**
     * Generate unique key for prefetch operation
     */
    const generatePrefetchKey = useCallback((filters: ExerciseFilters): string => {
        return JSON.stringify({
            page: filters.page,
            limit: filters.limit,
            search: filters.search,
            muscles: filters.muscles?.sort(),
            equipment: filters.equipment?.sort(),
            difficulty: filters.difficulty?.sort(),
            goals: filters.goals?.sort(),
            bodyParts: filters.bodyParts?.sort(),
            sortBy: filters.sortBy,
            sortOrder: filters.sortOrder,
        });
    }, []);

    /**
     * Generate prefetch predictions based on current filters
     */
    const generatePrefetchPredictions = useCallback((filters: ExerciseFilters) => {
        const predictions: Array<{ filters: ExerciseFilters; confidence: number }> = [];

        // Predict next page (high confidence)
        predictions.push({
            filters: { ...filters, page: filters.page + 1 },
            confidence: 0.9,
        });

        // Predict common filter modifications (medium confidence)
        if (filters.muscles && filters.muscles.length === 0) {
            // User might add muscle filters
            const commonMuscles = ['chest', 'back', 'legs', 'shoulders'];
            commonMuscles.forEach(muscle => {
                predictions.push({
                    filters: { ...filters, muscles: [muscle], page: 1 },
                    confidence: 0.6,
                });
            });
        }

        // Predict sorting changes (medium confidence)
        if (filters.sortBy === 'name') {
            predictions.push({
                filters: { ...filters, sortBy: 'popularity', page: 1 },
                confidence: 0.5,
            });
        }

        // Predict difficulty filter additions (low-medium confidence)
        if (filters.difficulty && filters.difficulty.length === 0) {
            predictions.push({
                filters: { ...filters, difficulty: [DifficultyLevel.BEGINNER], page: 1 },
                confidence: 0.4,
            });
        }

        return predictions.sort((a, b) => b.confidence - a.confidence);
    }, []);

    // =====================================
    // Auto-prefetching Effects
    // =====================================

    /**
     * Auto-prefetch when filters change
     */
    useEffect(() => {
        if (!config.enabled) return;

        const timeoutId = setTimeout(() => {
            // Prefetch next pages
            prefetchNextPages(currentFilters);

            // Intelligent prefetching
            if (config.intelligentPrefetching) {
                intelligentPrefetch(currentFilters);
            }
        }, config.prefetchDelay);

        return () => clearTimeout(timeoutId);
    }, [currentFilters, config, prefetchNextPages, intelligentPrefetch]);

    /**
     * Cleanup on unmount
     */
    useEffect(() => {
        return () => {
            if (prefetchTimeoutRef.current) {
                clearTimeout(prefetchTimeoutRef.current);
            }
            activePrefetches.current.clear();
        };
    }, []);

    // =====================================
    // Return Values
    // =====================================

    return {
        // Manual prefetching functions
        prefetchNextPages: useCallback((depth?: number) =>
            prefetchNextPages(currentFilters, depth), [prefetchNextPages, currentFilters]),

        prefetchPreviousPages: useCallback((depth?: number) =>
            prefetchPreviousPages(currentFilters, depth), [prefetchPreviousPages, currentFilters]),

        prefetchOnHover,
        cancelHoverPrefetch,
        intelligentPrefetch: useCallback(() =>
            intelligentPrefetch(currentFilters), [intelligentPrefetch, currentFilters]),

        // Stats and status
        stats: prefetchStats.current,
        activePrefetchCount: activePrefetches.current.size,
        isEnabled: config.enabled,
    };
}

// =====================================
// Configuration Presets
// =====================================

export const DEFAULT_PREFETCH_CONFIG: PrefetchingConfig = {
    enabled: true,
    prefetchDepth: 2,
    prefetchDelay: 300,
    hoverPrefetchDelay: 150,
    intelligentPrefetching: true,
    maxConcurrentPrefetches: 3,
};

export const AGGRESSIVE_PREFETCH_CONFIG: PrefetchingConfig = {
    enabled: true,
    prefetchDepth: 3,
    prefetchDelay: 100,
    hoverPrefetchDelay: 50,
    intelligentPrefetching: true,
    maxConcurrentPrefetches: 5,
};

export const CONSERVATIVE_PREFETCH_CONFIG: PrefetchingConfig = {
    enabled: true,
    prefetchDepth: 1,
    prefetchDelay: 500,
    hoverPrefetchDelay: 300,
    intelligentPrefetching: false,
    maxConcurrentPrefetches: 2,
};

export const DISABLED_PREFETCH_CONFIG: PrefetchingConfig = {
    enabled: false,
    prefetchDepth: 0,
    prefetchDelay: 0,
    hoverPrefetchDelay: 0,
    intelligentPrefetching: false,
    maxConcurrentPrefetches: 0,
};