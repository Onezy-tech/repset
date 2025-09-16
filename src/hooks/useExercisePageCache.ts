import { ExternalExercise } from '@/types/workout';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface CachedPage {
    exercises: ExternalExercise[];
    timestamp: number;
    filters: Record<string, any>;
    totalCount: number;
}

interface ExercisePageCacheConfig {
    maxPages: number; // Maximum number of pages to cache
    ttl: number; // Time to live in milliseconds
    prefetchDistance: number; // How many pages ahead/behind to prefetch
}

interface UseExercisePageCacheOptions {
    config?: Partial<ExercisePageCacheConfig>;
    onCacheHit?: (page: number) => void;
    onCacheMiss?: (page: number) => void;
    onCacheEviction?: (page: number) => void;
}

/**
 * Enhanced caching hook for 8-exercise pages with intelligent prefetching
 * Implements Requirements 6.3, 6.5 for caching strategy optimization
 */
export function useExercisePageCache(options: UseExercisePageCacheOptions = {}) {
    const {
        config: userConfig = {},
        onCacheHit,
        onCacheMiss,
        onCacheEviction,
    } = options;

    // Default configuration optimized for 8-exercise pages
    const config: ExercisePageCacheConfig = useMemo(() => ({
        maxPages: 5, // Cache 5 pages (40 exercises total)
        ttl: 10 * 60 * 1000, // 10 minutes TTL
        prefetchDistance: 1, // Prefetch 1 page ahead/behind
        ...userConfig,
    }), [userConfig]);

    // Cache storage using Map for O(1) access
    const cache = useRef(new Map<string, CachedPage>());
    const [cacheStats, setCacheStats] = useState({
        hits: 0,
        misses: 0,
        evictions: 0,
        size: 0,
    });

    // Generate cache key for page with filters
    const generateCacheKey = useCallback((page: number, filters: Record<string, any>): string => {
        const filterHash = JSON.stringify(filters, Object.keys(filters).sort());
        return `page-${page}-${btoa(filterHash).slice(0, 16)}`;
    }, []);

    // Check if cached page is still valid
    const isPageValid = useCallback((cachedPage: CachedPage): boolean => {
        return Date.now() - cachedPage.timestamp < config.ttl;
    }, [config.ttl]);

    // Evict least recently used pages when cache is full
    const evictLRU = useCallback(() => {
        if (cache.current.size < config.maxPages) return;

        let oldestKey: string | null = null;
        let oldestTime = Date.now();

        for (const [key, page] of cache.current.entries()) {
            if (page.timestamp < oldestTime) {
                oldestTime = page.timestamp;
                oldestKey = key;
            }
        }

        if (oldestKey) {
            cache.current.delete(oldestKey);
            setCacheStats(prev => ({
                ...prev,
                evictions: prev.evictions + 1,
                size: cache.current.size,
            }));

            // Extract page number from key for callback
            const pageMatch = oldestKey.match(/^page-(\d+)-/);
            if (pageMatch && pageMatch[1] && onCacheEviction) {
                onCacheEviction(parseInt(pageMatch[1], 10));
            }
        }
    }, [config.maxPages, onCacheEviction]);

    // Get cached page
    const getCachedPage = useCallback((
        page: number,
        filters: Record<string, any>
    ): ExternalExercise[] | null => {
        const key = generateCacheKey(page, filters);
        const cachedPage = cache.current.get(key);

        if (!cachedPage) {
            setCacheStats(prev => ({ ...prev, misses: prev.misses + 1 }));
            onCacheMiss?.(page);
            return null;
        }

        if (!isPageValid(cachedPage)) {
            cache.current.delete(key);
            setCacheStats(prev => ({
                ...prev,
                misses: prev.misses + 1,
                size: cache.current.size,
            }));
            onCacheMiss?.(page);
            return null;
        }

        // Update timestamp for LRU
        cachedPage.timestamp = Date.now();

        setCacheStats(prev => ({ ...prev, hits: prev.hits + 1 }));
        onCacheHit?.(page);
        return cachedPage.exercises;
    }, [generateCacheKey, isPageValid, onCacheHit, onCacheMiss]);

    // Cache page data
    const cachePage = useCallback((
        page: number,
        filters: Record<string, any>,
        exercises: ExternalExercise[],
        totalCount: number
    ) => {
        // Evict old pages if necessary
        evictLRU();

        const key = generateCacheKey(page, filters);
        const cachedPage: CachedPage = {
            exercises: [...exercises], // Create a copy to avoid mutations
            timestamp: Date.now(),
            filters: { ...filters },
            totalCount,
        };

        cache.current.set(key, cachedPage);
        setCacheStats(prev => ({
            ...prev,
            size: cache.current.size,
        }));
    }, [generateCacheKey, evictLRU]);

    // Check if page is cached
    const isPageCached = useCallback((
        page: number,
        filters: Record<string, any>
    ): boolean => {
        const key = generateCacheKey(page, filters);
        const cachedPage = cache.current.get(key);
        return cachedPage ? isPageValid(cachedPage) : false;
    }, [generateCacheKey, isPageValid]);

    // Get cache statistics
    const getCacheStats = useCallback(() => {
        const totalRequests = cacheStats.hits + cacheStats.misses;
        return {
            ...cacheStats,
            hitRate: totalRequests > 0 ? cacheStats.hits / totalRequests : 0,
            totalRequests,
        };
    }, [cacheStats]);

    // Prefetch adjacent pages
    const prefetchAdjacentPages = useCallback((
        currentPage: number,
        filters: Record<string, any>,
        totalPages: number,
        fetchFunction: (page: number, filters: Record<string, any>) => Promise<ExternalExercise[]>
    ) => {
        const pagesToPrefetch: number[] = [];

        // Prefetch next page
        if (currentPage < totalPages) {
            for (let i = 1; i <= config.prefetchDistance; i++) {
                const nextPage = currentPage + i;
                if (nextPage <= totalPages && !isPageCached(nextPage, filters)) {
                    pagesToPrefetch.push(nextPage);
                }
            }
        }

        // Prefetch previous page
        if (currentPage > 1) {
            for (let i = 1; i <= config.prefetchDistance; i++) {
                const prevPage = currentPage - i;
                if (prevPage >= 1 && !isPageCached(prevPage, filters)) {
                    pagesToPrefetch.push(prevPage);
                }
            }
        }

        // Execute prefetches in background
        pagesToPrefetch.forEach(page => {
            fetchFunction(page, filters)
                .then(exercises => {
                    cachePage(page, filters, exercises, 0); // totalCount not needed for prefetch
                })
                .catch(error => {
                    console.debug(`Failed to prefetch page ${page}:`, error);
                });
        });
    }, [config.prefetchDistance, isPageCached, cachePage]);

    // Clear cache
    const clearCache = useCallback(() => {
        cache.current.clear();
        setCacheStats({
            hits: 0,
            misses: 0,
            evictions: 0,
            size: 0,
        });
    }, []);

    // Clear expired entries
    const clearExpired = useCallback(() => {
        const now = Date.now();
        const keysToDelete: string[] = [];

        for (const [key, page] of cache.current.entries()) {
            if (now - page.timestamp >= config.ttl) {
                keysToDelete.push(key);
            }
        }

        keysToDelete.forEach(key => cache.current.delete(key));

        if (keysToDelete.length > 0) {
            setCacheStats(prev => ({
                ...prev,
                size: cache.current.size,
            }));
        }
    }, [config.ttl]);

    // Periodic cleanup of expired entries
    useEffect(() => {
        const interval = setInterval(clearExpired, 60 * 1000); // Check every minute
        return () => clearInterval(interval);
    }, [clearExpired]);

    // Get cached pages info for debugging
    const getCachedPagesInfo = useCallback(() => {
        const pages: Array<{
            page: number;
            filters: Record<string, any>;
            exerciseCount: number;
            age: number;
            isValid: boolean;
        }> = [];

        for (const [key, cachedPage] of cache.current.entries()) {
            const pageMatch = key.match(/^page-(\d+)-/);
            if (pageMatch && pageMatch[1]) {
                pages.push({
                    page: parseInt(pageMatch[1], 10),
                    filters: cachedPage.filters,
                    exerciseCount: cachedPage.exercises.length,
                    age: Date.now() - cachedPage.timestamp,
                    isValid: isPageValid(cachedPage),
                });
            }
        }

        return pages.sort((a, b) => a.page - b.page);
    }, [isPageValid]);

    return {
        // Core cache operations
        getCachedPage,
        cachePage,
        isPageCached,

        // Cache management
        clearCache,
        clearExpired,
        prefetchAdjacentPages,

        // Cache statistics and debugging
        getCacheStats,
        getCachedPagesInfo,

        // Configuration
        config,
    };
}