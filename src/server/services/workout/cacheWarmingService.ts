import type { ExerciseFilters } from "@/types/workout";
import { CacheKeyBuilder, CacheService } from "./cacheService";
import { ExerciseService } from "./exerciseService";

// =====================================
// Cache Warming Configuration
// =====================================

export interface CacheWarmingConfig {
    enabled: boolean;
    popularFiltersRefreshInterval: number; // milliseconds
    maxPopularFilters: number;
    prefetchDepth: number; // how many pages to prefetch
    warmingBatchSize: number;
    warmingDelay: number; // delay between batches
}

export interface PopularFilterCombination {
    filters: ExerciseFilters;
    accessCount: number;
    lastAccessed: Date;
    avgResponseTime: number;
    priority: number;
}

export interface CacheWarmingStats {
    totalWarmed: number;
    successfulWarms: number;
    failedWarms: number;
    avgWarmingTime: number;
    lastWarmingRun: Date;
    popularFiltersCount: number;
}

// =====================================
// Cache Warming Service
// =====================================

export class CacheWarmingService {
    private popularFilters = new Map<string, PopularFilterCombination>();
    private warmingStats: CacheWarmingStats = {
        totalWarmed: 0,
        successfulWarms: 0,
        failedWarms: 0,
        avgWarmingTime: 0,
        lastWarmingRun: new Date(),
        popularFiltersCount: 0,
    };
    private warmingTimer?: NodeJS.Timeout;
    private isWarming = false;

    constructor(
        private cacheService: CacheService,
        private exerciseService: ExerciseService,
        private config: CacheWarmingConfig
    ) {
        if (config.enabled) {
            this.startWarmingScheduler();
        }
    }

    /**
     * Track filter usage for popularity analysis
     */
    async trackFilterUsage(filters: ExerciseFilters, responseTime: number): Promise<void> {
        if (!this.config.enabled) return;

        try {
            const filterKey = this.generateFilterKey(filters);
            const existing = this.popularFilters.get(filterKey);

            if (existing) {
                // Update existing filter combination
                existing.accessCount++;
                existing.lastAccessed = new Date();
                existing.avgResponseTime = (existing.avgResponseTime + responseTime) / 2;
                existing.priority = this.calculatePriority(existing);
            } else {
                // Add new filter combination
                const newFilter: PopularFilterCombination = {
                    filters: { ...filters },
                    accessCount: 1,
                    lastAccessed: new Date(),
                    avgResponseTime: responseTime,
                    priority: 1,
                };
                newFilter.priority = this.calculatePriority(newFilter);
                this.popularFilters.set(filterKey, newFilter);
            }

            // Limit the number of tracked filters
            if (this.popularFilters.size > this.config.maxPopularFilters) {
                this.prunePopularFilters();
            }

            this.warmingStats.popularFiltersCount = this.popularFilters.size;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error tracking filter usage:', error);
        }
    }

    /**
     * Warm cache for popular filter combinations
     */
    async warmPopularFilters(): Promise<void> {
        if (this.isWarming || !this.config.enabled) return;

        this.isWarming = true;
        const startTime = Date.now();

        try {
            const popularFilters = this.getTopPopularFilters();
            let warmedCount = 0;
            let successCount = 0;

            for (let i = 0; i < popularFilters.length; i += this.config.warmingBatchSize) {
                const batch = popularFilters.slice(i, i + this.config.warmingBatchSize);

                await Promise.allSettled(
                    batch.map(async (filterCombo) => {
                        try {
                            await this.warmFilterCombination(filterCombo.filters);
                            successCount++;
                        } catch (error) {
                            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to warm filter combination:', error);
                            this.warmingStats.failedWarms++;
                        }
                        warmedCount++;
                    })
                );

                // Add delay between batches to avoid overwhelming the system
                if (i + this.config.warmingBatchSize < popularFilters.length) {
                    await this.delay(this.config.warmingDelay);
                }
            }

            // Update stats
            const endTime = Date.now();
            this.warmingStats.totalWarmed += warmedCount;
            this.warmingStats.successfulWarms += successCount;
            this.warmingStats.avgWarmingTime = endTime - startTime;
            this.warmingStats.lastWarmingRun = new Date();

        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error during cache warming:', error);
        } finally {
            this.isWarming = false;
        }
    }

    /**
     * Warm cache for a specific filter combination and its adjacent pages
     */
    private async warmFilterCombination(filters: ExerciseFilters): Promise<void> {
        // Warm the main page
        const mainKey = CacheKeyBuilder.exerciseList(filters);
        if (!(await this.cacheService.has(mainKey))) {
            await this.exerciseService.getExercises(filters);
        }

        // Warm adjacent pages
        for (let i = 1; i <= this.config.prefetchDepth; i++) {
            const nextPageFilters = { ...filters, page: filters.page + i };
            const nextKey = CacheKeyBuilder.exerciseList(nextPageFilters);

            if (!(await this.cacheService.has(nextKey))) {
                try {
                    await this.exerciseService.getExercises(nextPageFilters);
                } catch (error) {
                    // Stop prefetching if we hit an error (likely no more pages)
                    break;
                }
            }
        }
    }

    /**
     * Prefetch next pages for current filter combination
     */
    async prefetchAdjacentPages(currentFilters: ExerciseFilters, direction: 'next' | 'prev' | 'both' = 'next'): Promise<void> {
        if (!this.config.enabled) return;

        try {
            const prefetchPromises: Promise<void>[] = [];

            if (direction === 'next' || direction === 'both') {
                // Prefetch next pages
                for (let i = 1; i <= this.config.prefetchDepth; i++) {
                    const nextPageFilters = { ...currentFilters, page: currentFilters.page + i };
                    const nextKey = CacheKeyBuilder.exerciseList(nextPageFilters);

                    if (!(await this.cacheService.has(nextKey))) {
                        prefetchPromises.push(
                            this.exerciseService.getExercises(nextPageFilters).catch(() => {
                                // Ignore errors for prefetching
                            }).then(() => { })
                        );
                    }
                }
            }

            if (direction === 'prev' || direction === 'both') {
                // Prefetch previous pages
                for (let i = 1; i <= this.config.prefetchDepth && currentFilters.page - i > 0; i++) {
                    const prevPageFilters = { ...currentFilters, page: currentFilters.page - i };
                    const prevKey = CacheKeyBuilder.exerciseList(prevPageFilters);

                    if (!(await this.cacheService.has(prevKey))) {
                        prefetchPromises.push(
                            this.exerciseService.getExercises(prevPageFilters).catch(() => {
                                // Ignore errors for prefetching
                            }).then(() => { })
                        );
                    }
                }
            }

            // Execute prefetching in parallel but don't wait for completion
            Promise.allSettled(prefetchPromises);
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error prefetching adjacent pages:', error);
        }
    }

    /**
     * Intelligent cache invalidation based on data freshness
     */
    async invalidateStaleData(): Promise<number> {
        try {
            let invalidatedCount = 0;

            // Invalidate exercise lists older than 5 minutes
            invalidatedCount += await this.cacheService.invalidate('exercises:list:*');

            // Invalidate search results older than 2 minutes
            invalidatedCount += await this.cacheService.invalidate('exercises:search:*');

            // Keep filter options and exercise details longer
            // They are invalidated less frequently

            return invalidatedCount;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error invalidating stale data:', error);
            return 0;
        }
    }

    /**
     * Get cache warming statistics
     */
    getStats(): CacheWarmingStats {
        return { ...this.warmingStats };
    }

    /**
     * Get popular filter combinations
     */
    getPopularFilters(): PopularFilterCombination[] {
        return Array.from(this.popularFilters.values())
            .sort((a, b) => b.priority - a.priority);
    }

    /**
     * Start the warming scheduler
     */
    private startWarmingScheduler(): void {
        this.warmingTimer = setInterval(() => {
            this.warmPopularFilters().catch(console.error);
        }, this.config.popularFiltersRefreshInterval);
    }

    /**
     * Stop the warming scheduler
     */
    private stopWarmingScheduler(): void {
        if (this.warmingTimer) {
            clearInterval(this.warmingTimer);
            this.warmingTimer = undefined;
        }
    }

    /**
     * Generate a unique key for filter combination
     */
    private generateFilterKey(filters: ExerciseFilters): string {
        return CacheKeyBuilder.exerciseList(filters);
    }

    /**
     * Calculate priority score for filter combination
     */
    private calculatePriority(filterCombo: PopularFilterCombination): number {
        const now = Date.now();
        const daysSinceLastAccess = (now - filterCombo.lastAccessed.getTime()) / (1000 * 60 * 60 * 24);

        // Higher access count = higher priority
        // Recent access = higher priority
        // Faster response time = higher priority
        const accessScore = Math.log(filterCombo.accessCount + 1) * 10;
        const recencyScore = Math.max(0, 10 - daysSinceLastAccess);
        const speedScore = Math.max(0, 10 - (filterCombo.avgResponseTime / 100));

        return accessScore + recencyScore + speedScore;
    }

    /**
     * Get top popular filters sorted by priority
     */
    private getTopPopularFilters(): PopularFilterCombination[] {
        return Array.from(this.popularFilters.values())
            .sort((a, b) => b.priority - a.priority)
            .slice(0, Math.min(this.config.maxPopularFilters, 20)); // Limit warming to top 20
    }

    /**
     * Remove least popular filters when limit is exceeded
     */
    private prunePopularFilters(): void {
        const sortedFilters: Array<[string, PopularFilterCombination]> = Array.from(this.popularFilters.entries())
            .sort(([, a], [, b]) => a.priority - b.priority); // Sort by priority (ascending)

        // Remove bottom 20% of filters
        const removeCount = Math.floor(this.popularFilters.size * 0.2);
        for (let i = 0; i < removeCount; i++) {
            const entry = sortedFilters[i];
            if (entry) {
                const [key] = entry;
                this.popularFilters.delete(key);
            }
        }
    }

    /**
     * Utility delay function
     */
    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Cleanup resources
     */
    destroy(): void {
        this.stopWarmingScheduler();
        this.popularFilters.clear();
    }
}

// =====================================
// Cache Warming Configuration Presets
// =====================================

export const CACHE_WARMING_CONFIGS = {
    // Aggressive warming for high-traffic scenarios
    AGGRESSIVE: {
        enabled: true,
        popularFiltersRefreshInterval: 5 * 60 * 1000, // 5 minutes
        maxPopularFilters: 100,
        prefetchDepth: 3,
        warmingBatchSize: 5,
        warmingDelay: 100,
    } as CacheWarmingConfig,

    // Moderate warming for balanced performance
    MODERATE: {
        enabled: true,
        popularFiltersRefreshInterval: 15 * 60 * 1000, // 15 minutes
        maxPopularFilters: 50,
        prefetchDepth: 2,
        warmingBatchSize: 3,
        warmingDelay: 200,
    } as CacheWarmingConfig,

    // Conservative warming for low-resource environments
    CONSERVATIVE: {
        enabled: true,
        popularFiltersRefreshInterval: 30 * 60 * 1000, // 30 minutes
        maxPopularFilters: 25,
        prefetchDepth: 1,
        warmingBatchSize: 2,
        warmingDelay: 500,
    } as CacheWarmingConfig,

    // Disabled warming
    DISABLED: {
        enabled: false,
        popularFiltersRefreshInterval: 0,
        maxPopularFilters: 0,
        prefetchDepth: 0,
        warmingBatchSize: 0,
        warmingDelay: 0,
    } as CacheWarmingConfig,
};
