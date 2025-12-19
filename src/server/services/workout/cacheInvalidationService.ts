import type { ExerciseFilters } from "@/types/workout";
import { CacheKeyBuilder, CacheService } from "./cacheService";
import { CacheWarmingService } from "./cacheWarmingService";

// =====================================
// Cache Invalidation Configuration
// =====================================

export interface InvalidationConfig {
    enabled: boolean;
    autoInvalidationInterval: number; // milliseconds
    maxCacheAge: number; // milliseconds
    invalidationBatchSize: number;
    preservePopularEntries: boolean;
}

export interface InvalidationRule {
    pattern: string;
    maxAge: number;
    priority: number;
    condition?: (key: string, entry: any) => boolean;
}

export interface InvalidationStats {
    totalInvalidations: number;
    autoInvalidations: number;
    manualInvalidations: number;
    lastInvalidationRun: Date;
    avgInvalidationTime: number;
}

// =====================================
// Cache Invalidation Service
// =====================================

export class CacheInvalidationService {
    private invalidationStats: InvalidationStats = {
        totalInvalidations: 0,
        autoInvalidations: 0,
        manualInvalidations: 0,
        lastInvalidationRun: new Date(),
        avgInvalidationTime: 0,
    };
    private invalidationTimer?: NodeJS.Timeout;
    private isInvalidating = false;

    constructor(
        private cacheService: CacheService,
        private cacheWarmingService: CacheWarmingService,
        private config: InvalidationConfig
    ) {
        if (config.enabled) {
            this.startInvalidationScheduler();
        }
    }

    /**
     * Invalidate cache entries based on data freshness rules
     */
    async invalidateStaleData(): Promise<number> {
        if (this.isInvalidating || !this.config.enabled) return 0;

        this.isInvalidating = true;
        const startTime = Date.now();
        let invalidatedCount = 0;

        try {
            const invalidationRules = this.getInvalidationRules();

            for (const rule of invalidationRules) {
                const ruleStartTime = Date.now();
                const count = await this.applyInvalidationRule(rule);
                invalidatedCount += count;

                // Add small delay between rules to avoid overwhelming the system
                await this.delay(50);
            }

            // Update statistics
            const endTime = Date.now();
            this.invalidationStats.totalInvalidations += invalidatedCount;
            this.invalidationStats.autoInvalidations += invalidatedCount;
            this.invalidationStats.avgInvalidationTime = endTime - startTime;
            this.invalidationStats.lastInvalidationRun = new Date();

            return invalidatedCount;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error during cache invalidation:', error);
            return 0;
        } finally {
            this.isInvalidating = false;
        }
    }

    /**
     * Invalidate specific exercise list cache
     */
    async invalidateExerciseList(filters?: ExerciseFilters): Promise<boolean> {
        try {
            let invalidated = false;

            if (filters) {
                // Invalidate specific filter combination
                const key = CacheKeyBuilder.exerciseList(filters);
                invalidated = await this.cacheService.delete(key);
            } else {
                // Invalidate all exercise lists
                const count = await this.cacheService.invalidate('exercises:list:*');
                invalidated = count > 0;
            }

            if (invalidated) {
                this.invalidationStats.totalInvalidations++;
                this.invalidationStats.manualInvalidations++;
            }

            return invalidated;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error invalidating exercise list:', error);
            return false;
        }
    }

    /**
     * Invalidate exercise details cache
     */
    async invalidateExerciseDetails(exerciseId?: string): Promise<boolean> {
        try {
            let invalidated = false;

            if (exerciseId) {
                // Invalidate specific exercise
                const key = CacheKeyBuilder.exerciseById(exerciseId);
                invalidated = await this.cacheService.delete(key);
            } else {
                // Invalidate all exercise details
                const count = await this.cacheService.invalidate('exercises:detail:*');
                invalidated = count > 0;
            }

            if (invalidated) {
                this.invalidationStats.totalInvalidations++;
                this.invalidationStats.manualInvalidations++;
            }

            return invalidated;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error invalidating exercise details:', error);
            return false;
        }
    }

    /**
     * Invalidate search results cache
     */
    async invalidateSearchResults(query?: string): Promise<boolean> {
        try {
            let invalidated = false;

            if (query) {
                // Invalidate specific search query
                const count = await this.cacheService.invalidate(`exercises:search:*${query}*`);
                invalidated = count > 0;
            } else {
                // Invalidate all search results
                const count = await this.cacheService.invalidate('exercises:search:*');
                invalidated = count > 0;
            }

            if (invalidated) {
                this.invalidationStats.totalInvalidations++;
                this.invalidationStats.manualInvalidations++;
            }

            return invalidated;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error invalidating search results:', error);
            return false;
        }
    }

    /**
     * Invalidate filter options cache
     */
    async invalidateFilterOptions(): Promise<boolean> {
        try {
            const key = CacheKeyBuilder.filterOptions();
            const invalidated = await this.cacheService.delete(key);

            if (invalidated) {
                this.invalidationStats.totalInvalidations++;
                this.invalidationStats.manualInvalidations++;
            }

            return invalidated;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error invalidating filter options:', error);
            return false;
        }
    }

    /**
     * Invalidate user-specific cache
     */
    async invalidateUserCache(userId: string): Promise<number> {
        try {
            const count = await this.cacheService.invalidate(`user:${userId}:*`);

            if (count > 0) {
                this.invalidationStats.totalInvalidations += count;
                this.invalidationStats.manualInvalidations += count;
            }

            return count;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error invalidating user cache:', error);
            return 0;
        }
    }

    /**
     * Smart invalidation based on cache usage patterns
     */
    async smartInvalidation(): Promise<number> {
        if (this.isInvalidating) return 0;

        this.isInvalidating = true;
        let invalidatedCount = 0;

        try {
            // Get popular filters from cache warming service
            const popularFilters = this.cacheWarmingService.getPopularFilters();
            const popularKeys = new Set(popularFilters.map(f =>
                CacheKeyBuilder.exerciseList(f.filters)
            ));

            // Get all cache keys
            const allKeys = this.cacheService.getKeys();
            const now = Date.now();

            for (const key of allKeys) {
                // Skip popular entries if configured to preserve them
                if (this.config.preservePopularEntries && popularKeys.has(key)) {
                    continue;
                }

                const entryInfo = this.cacheService.getEntryInfo(key);
                if (!entryInfo) continue;

                const age = now - entryInfo.createdAt;
                const timeSinceAccess = now - entryInfo.lastAccessed;

                // Invalidate based on age and access patterns
                let shouldInvalidate = false;

                if (key.startsWith('exercises:list:')) {
                    // Exercise lists: invalidate if older than 10 minutes or not accessed in 5 minutes
                    shouldInvalidate = age > 10 * 60 * 1000 || timeSinceAccess > 5 * 60 * 1000;
                } else if (key.startsWith('exercises:search:')) {
                    // Search results: invalidate if older than 5 minutes or not accessed in 2 minutes
                    shouldInvalidate = age > 5 * 60 * 1000 || timeSinceAccess > 2 * 60 * 1000;
                } else if (key.startsWith('exercises:detail:')) {
                    // Exercise details: invalidate if older than 1 hour or not accessed in 30 minutes
                    shouldInvalidate = age > 60 * 60 * 1000 || timeSinceAccess > 30 * 60 * 1000;
                } else if (key.startsWith('user:')) {
                    // User data: invalidate if older than 15 minutes or not accessed in 10 minutes
                    shouldInvalidate = age > 15 * 60 * 1000 || timeSinceAccess > 10 * 60 * 1000;
                }

                if (shouldInvalidate) {
                    await this.cacheService.delete(key);
                    invalidatedCount++;
                }
            }

            // Update statistics
            this.invalidationStats.totalInvalidations += invalidatedCount;
            this.invalidationStats.autoInvalidations += invalidatedCount;

            return invalidatedCount;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error during smart invalidation:', error);
            return 0;
        } finally {
            this.isInvalidating = false;
        }
    }

    /**
     * Get invalidation statistics
     */
    getStats(): InvalidationStats {
        return { ...this.invalidationStats };
    }

    /**
     * Get invalidation rules based on data types
     */
    private getInvalidationRules(): InvalidationRule[] {
        return [
            {
                pattern: 'exercises:list:*',
                maxAge: 5 * 60 * 1000, // 5 minutes
                priority: 1,
            },
            {
                pattern: 'exercises:search:*',
                maxAge: 2 * 60 * 1000, // 2 minutes
                priority: 2,
            },
            {
                pattern: 'exercises:detail:*',
                maxAge: 60 * 60 * 1000, // 1 hour
                priority: 3,
            },
            {
                pattern: 'user:*:favorites',
                maxAge: 10 * 60 * 1000, // 10 minutes
                priority: 4,
            },
            {
                pattern: 'exercises:filter-options',
                maxAge: 24 * 60 * 60 * 1000, // 24 hours
                priority: 5,
            },
        ];
    }

    /**
     * Apply a specific invalidation rule
     */
    private async applyInvalidationRule(rule: InvalidationRule): Promise<number> {
        try {
            const keys = this.cacheService.getKeys();
            const matchingKeys = keys.filter(key =>
                CacheKeyBuilder.matchesPattern(key, rule.pattern)
            );

            let invalidatedCount = 0;
            const now = Date.now();

            for (const key of matchingKeys) {
                const entryInfo = this.cacheService.getEntryInfo(key);
                if (!entryInfo) continue;

                const age = now - entryInfo.createdAt;

                // Check if entry exceeds max age
                if (age > rule.maxAge) {
                    // Apply additional condition if specified
                    if (rule.condition && !rule.condition(key, entryInfo)) {
                        continue;
                    }

                    await this.cacheService.delete(key);
                    invalidatedCount++;
                }
            }

            return invalidatedCount;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Error applying invalidation rule ${rule.pattern}:`, error);
            return 0;
        }
    }

    /**
     * Start the invalidation scheduler
     */
    private startInvalidationScheduler(): void {
        this.invalidationTimer = setInterval(() => {
            this.invalidateStaleData().catch(console.error);
        }, this.config.autoInvalidationInterval);
    }

    /**
     * Stop the invalidation scheduler
     */
    private stopInvalidationScheduler(): void {
        if (this.invalidationTimer) {
            clearInterval(this.invalidationTimer);
            this.invalidationTimer = undefined;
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
        this.stopInvalidationScheduler();
    }
}

// =====================================
// Invalidation Configuration Presets
// =====================================

export const INVALIDATION_CONFIGS = {
    // Aggressive invalidation for high-traffic scenarios
    AGGRESSIVE: {
        enabled: true,
        autoInvalidationInterval: 2 * 60 * 1000, // 2 minutes
        maxCacheAge: 5 * 60 * 1000, // 5 minutes
        invalidationBatchSize: 50,
        preservePopularEntries: true,
    } as InvalidationConfig,

    // Moderate invalidation for balanced performance
    MODERATE: {
        enabled: true,
        autoInvalidationInterval: 5 * 60 * 1000, // 5 minutes
        maxCacheAge: 10 * 60 * 1000, // 10 minutes
        invalidationBatchSize: 25,
        preservePopularEntries: true,
    } as InvalidationConfig,

    // Conservative invalidation for resource-constrained environments
    CONSERVATIVE: {
        enabled: true,
        autoInvalidationInterval: 15 * 60 * 1000, // 15 minutes
        maxCacheAge: 30 * 60 * 1000, // 30 minutes
        invalidationBatchSize: 10,
        preservePopularEntries: true,
    } as InvalidationConfig,

    // Disabled invalidation
    DISABLED: {
        enabled: false,
        autoInvalidationInterval: 0,
        maxCacheAge: 0,
        invalidationBatchSize: 0,
        preservePopularEntries: false,
    } as InvalidationConfig,
};
