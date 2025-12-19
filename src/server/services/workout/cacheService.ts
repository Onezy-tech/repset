import { WorkoutError, WorkoutErrorCode } from "../../../types/workout";

// =====================================
// Cache Configuration
// =====================================

export interface CacheConfig {
    defaultTtl: number; // Default TTL in milliseconds
    maxSize: number; // Maximum number of entries
    cleanupInterval: number; // Cleanup interval in milliseconds
}

export interface CacheEntry<T> {
    value: T;
    expiresAt: number;
    createdAt: number;
    accessCount: number;
    lastAccessed: number;
}

export interface CacheStats {
    hits: number;
    misses: number;
    sets: number;
    deletes: number;
    evictions: number;
    size: number;
    hitRate: number;
}

// =====================================
// Cache Key Builder
// =====================================

export class CacheKeyBuilder {
    private static readonly NAMESPACE_SEPARATOR = ':';
    private static readonly FILTER_SEPARATOR = '|';

    /**
     * Generate cache key for exercise list with filters
     */
    static exerciseList(filters: Record<string, any>): string {
        const normalized = this.normalizeFilters(filters);
        const filterHash = this.hashFilters(normalized);
        return `exercises${this.NAMESPACE_SEPARATOR}list${this.NAMESPACE_SEPARATOR}${filterHash}`;
    }

    /**
     * Generate enhanced cache key for exercise list with comprehensive filter support
     * Includes all filter parameters for server-side filtering
     */
    static exerciseListWithFilters(filters: Record<string, any>): string {
        const normalized = this.normalizeFiltersEnhanced(filters);
        const filterHash = this.hashFilters(normalized);
        return `exercises${this.NAMESPACE_SEPARATOR}filtered${this.NAMESPACE_SEPARATOR}${filterHash}`;
    }

    /**
     * Generate cache key for exercise by ID
     */
    static exerciseById(id: string): string {
        return `exercises${this.NAMESPACE_SEPARATOR}detail${this.NAMESPACE_SEPARATOR}${id}`;
    }

    /**
     * Generate cache key for filter options
     */
    static filterOptions(): string {
        return `exercises${this.NAMESPACE_SEPARATOR}filter-options`;
    }

    /**
     * Generate cache key for muscle groups
     */
    static muscles(): string {
        return `exercises${this.NAMESPACE_SEPARATOR}muscles`;
    }

    /**
     * Generate cache key for equipment types
     */
    static equipment(): string {
        return `exercises${this.NAMESPACE_SEPARATOR}equipment`;
    }

    /**
     * Generate cache key for body parts
     */
    static bodyParts(): string {
        return `exercises${this.NAMESPACE_SEPARATOR}body-parts`;
    }

    /**
     * Generate cache key for user favorites
     */
    static userFavorites(userId: string): string {
        return `user${this.NAMESPACE_SEPARATOR}${userId}${this.NAMESPACE_SEPARATOR}favorites`;
    }

    /**
     * Generate cache key for search results
     */
    static searchResults(query: string, filters: Record<string, any>): string {
        const normalized = this.normalizeFilters(filters);
        const filterHash = this.hashFilters(normalized);
        const queryHash = this.hashString(query.toLowerCase().trim());
        return `exercises${this.NAMESPACE_SEPARATOR}search${this.NAMESPACE_SEPARATOR}${queryHash}${this.NAMESPACE_SEPARATOR}${filterHash}`;
    }

    /**
     * Normalize filters for consistent cache keys
     */
    private static normalizeFilters(filters: Record<string, any>): Record<string, any> {
        const normalized: Record<string, any> = {};

        // Sort and normalize filter values
        Object.keys(filters).sort().forEach(key => {
            const value = filters[key];

            if (value === undefined || value === null) {
                return; // Skip undefined/null values
            }

            if (Array.isArray(value)) {
                // Sort arrays for consistent ordering
                normalized[key] = [...value].sort();
            } else if (typeof value === 'string') {
                // Normalize string values
                normalized[key] = value.toLowerCase().trim();
            } else {
                normalized[key] = value;
            }
        });

        return normalized;
    }

    /**
     * Enhanced filter normalization for comprehensive server-side filtering
     * Includes all filter parameters with proper handling for empty arrays
     */
    private static normalizeFiltersEnhanced(filters: Record<string, any>): Record<string, any> {
        const normalized: Record<string, any> = {};

        // Define filter priority order for consistent cache keys
        const filterOrder = ['search', 'muscles', 'equipment', 'goals', 'bodyParts', 'difficulty', 'page', 'limit', 'sortBy', 'sortOrder'];

        filterOrder.forEach(key => {
            const value = filters[key];

            if (value === undefined || value === null) {
                return; // Skip undefined/null values
            }

            if (Array.isArray(value)) {
                // Only include non-empty arrays
                if (value.length > 0) {
                    normalized[key] = [...value].sort();
                }
            } else if (typeof value === 'string') {
                // Only include non-empty strings
                const trimmed = value.toLowerCase().trim();
                if (trimmed.length > 0) {
                    normalized[key] = trimmed;
                }
            } else {
                normalized[key] = value;
            }
        });

        // Include any additional keys not in the predefined order
        Object.keys(filters).sort().forEach(key => {
            if (!filterOrder.includes(key) && filters[key] !== undefined && filters[key] !== null) {
                const value = filters[key];
                if (Array.isArray(value)) {
                    if (value.length > 0) {
                        normalized[key] = [...value].sort();
                    }
                } else if (typeof value === 'string') {
                    const trimmed = value.toLowerCase().trim();
                    if (trimmed.length > 0) {
                        normalized[key] = trimmed;
                    }
                } else {
                    normalized[key] = value;
                }
            }
        });

        return normalized;
    }

    /**
     * Generate hash for filter object
     */
    private static hashFilters(filters: Record<string, any>): string {
        const filterString = Object.entries(filters)
            .map(([key, value]) => {
                if (Array.isArray(value)) {
                    return `${key}=${value.join(',')}`;
                }
                return `${key}=${value}`;
            })
            .join(this.FILTER_SEPARATOR);

        return this.hashString(filterString);
    }

    /**
     * Simple hash function for strings
     */
    private static hashString(str: string): string {
        let hash = 0;
        if (str.length === 0) return hash.toString();

        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }

        return Math.abs(hash).toString(36);
    }

    /**
     * Get namespace from cache key
     */
    static getNamespace(key: string): string {
        const parts = key.split(this.NAMESPACE_SEPARATOR);
        return parts[0] || '';
    }

    /**
     * Check if key matches pattern
     */
    static matchesPattern(key: string, pattern: string): boolean {
        // Convert pattern to regex (simple wildcard support)
        const regexPattern = pattern
            .replace(/\*/g, '.*')
            .replace(/\?/g, '.');

        const regex = new RegExp(`^${regexPattern}$`);
        return regex.test(key);
    }
}

// =====================================
// Memory Cache Service
// =====================================

export class CacheService {
    private cache = new Map<string, CacheEntry<any>>();
    private stats: CacheStats = {
        hits: 0,
        misses: 0,
        sets: 0,
        deletes: 0,
        evictions: 0,
        size: 0,
        hitRate: 0,
    };
    private cleanupTimer?: NodeJS.Timeout;

    constructor(private config: CacheConfig) {
        this.startCleanupTimer();
    }

    /**
     * Get value from cache
     */
    async get<T>(key: string): Promise<T | null> {
        try {
            const entry = this.cache.get(key);

            if (!entry) {
                this.stats.misses++;
                this.updateHitRate();
                return null;
            }

            // Check if entry has expired
            if (Date.now() > entry.expiresAt) {
                this.cache.delete(key);
                this.stats.misses++;
                this.stats.deletes++;
                this.updateStats();
                return null;
            }

            // Update access statistics
            entry.accessCount++;
            entry.lastAccessed = Date.now();

            this.stats.hits++;
            this.updateHitRate();

            return entry.value as T;
        } catch (error) {
            throw new WorkoutError(
                WorkoutErrorCode.CACHE_ERROR,
                `Failed to get cache entry: ${error instanceof Error ? error.message : 'Unknown error'}`,
                false
            );
        }
    }

    /**
     * Set value in cache with optional TTL
     */
    async set<T>(key: string, value: T, ttl?: number): Promise<void> {
        try {
            const effectiveTtl = ttl ?? this.config.defaultTtl;
            const now = Date.now();

            const entry: CacheEntry<T> = {
                value,
                expiresAt: now + effectiveTtl,
                createdAt: now,
                accessCount: 0,
                lastAccessed: now,
            };

            // Check if we need to evict entries
            if (this.cache.size >= this.config.maxSize && !this.cache.has(key)) {
                await this.evictLeastRecentlyUsed();
            }

            this.cache.set(key, entry);
            this.stats.sets++;
            this.updateStats();
        } catch (error) {
            throw new WorkoutError(
                WorkoutErrorCode.CACHE_ERROR,
                `Failed to set cache entry: ${error instanceof Error ? error.message : 'Unknown error'}`,
                false
            );
        }
    }

    /**
     * Delete specific key from cache
     */
    async delete(key: string): Promise<boolean> {
        try {
            const deleted = this.cache.delete(key);
            if (deleted) {
                this.stats.deletes++;
                this.updateStats();
            }
            return deleted;
        } catch (error) {
            throw new WorkoutError(
                WorkoutErrorCode.CACHE_ERROR,
                `Failed to delete cache entry: ${error instanceof Error ? error.message : 'Unknown error'}`,
                false
            );
        }
    }

    /**
     * Check if key exists in cache (without updating access stats)
     */
    async has(key: string): Promise<boolean> {
        const entry = this.cache.get(key);
        if (!entry) return false;

        // Check if expired
        if (Date.now() > entry.expiresAt) {
            this.cache.delete(key);
            this.stats.deletes++;
            this.updateStats();
            return false;
        }

        return true;
    }

    /**
     * Invalidate cache entries matching pattern
     */
    async invalidate(pattern: string): Promise<number> {
        try {
            let deletedCount = 0;

            const keys = Array.from(this.cache.keys());
            for (const key of keys) {
                if (CacheKeyBuilder.matchesPattern(key, pattern)) {
                    this.cache.delete(key);
                    deletedCount++;
                }
            }

            this.stats.deletes += deletedCount;
            this.updateStats();

            return deletedCount;
        } catch (error) {
            throw new WorkoutError(
                WorkoutErrorCode.CACHE_ERROR,
                `Failed to invalidate cache entries: ${error instanceof Error ? error.message : 'Unknown error'}`,
                false
            );
        }
    }

    /**
     * Get or set pattern - fetch from cache or execute fetcher function
     */
    async getOrSet<T>(
        key: string,
        fetcher: () => Promise<T>,
        ttl?: number
    ): Promise<T> {
        try {
            // Try to get from cache first
            const cached = await this.get<T>(key);
            if (cached !== null) {
                return cached;
            }

            // Execute fetcher function
            const value = await fetcher();

            // Store in cache
            await this.set(key, value, ttl);

            return value;
        } catch (error) {
            if (error instanceof WorkoutError) {
                throw error;
            }

            throw new WorkoutError(
                WorkoutErrorCode.CACHE_ERROR,
                `Failed to get or set cache entry: ${error instanceof Error ? error.message : 'Unknown error'}`,
                false
            );
        }
    }

    /**
     * Clear all cache entries
     */
    async clear(): Promise<void> {
        try {
            const size = this.cache.size;
            this.cache.clear();
            this.stats.deletes += size;
            this.updateStats();
        } catch (error) {
            throw new WorkoutError(
                WorkoutErrorCode.CACHE_ERROR,
                `Failed to clear cache: ${error instanceof Error ? error.message : 'Unknown error'}`,
                false
            );
        }
    }

    /**
     * Get cache statistics
     */
    getStats(): CacheStats {
        return { ...this.stats };
    }

    /**
     * Get all cache keys (for debugging)
     */
    getKeys(): string[] {
        return Array.from(this.cache.keys());
    }

    /**
     * Get cache entry info (for debugging)
     */
    getEntryInfo(key: string): Omit<CacheEntry<any>, 'value'> | null {
        const entry = this.cache.get(key);
        if (!entry) return null;

        return {
            expiresAt: entry.expiresAt,
            createdAt: entry.createdAt,
            accessCount: entry.accessCount,
            lastAccessed: entry.lastAccessed,
        };
    }

    /**
     * Cleanup expired entries
     */
    private async cleanup(): Promise<void> {
        const now = Date.now();
        let deletedCount = 0;

        const entries = Array.from(this.cache.entries());
        for (const [key, entry] of entries) {
            if (now > entry.expiresAt) {
                this.cache.delete(key);
                deletedCount++;
            }
        }

        if (deletedCount > 0) {
            this.stats.deletes += deletedCount;
            this.updateStats();
        }
    }

    /**
     * Evict least recently used entry
     */
    private async evictLeastRecentlyUsed(): Promise<void> {
        let oldestKey: string | null = null;
        let oldestTime = Date.now();

        const entries = Array.from(this.cache.entries());
        for (const [key, entry] of entries) {
            if (entry.lastAccessed < oldestTime) {
                oldestTime = entry.lastAccessed;
                oldestKey = key;
            }
        }

        if (oldestKey) {
            this.cache.delete(oldestKey);
            this.stats.evictions++;
            this.updateStats();
        }
    }

    /**
     * Start cleanup timer
     */
    private startCleanupTimer(): void {
        this.cleanupTimer = setInterval(() => {
            this.cleanup().catch(console.error);
        }, this.config.cleanupInterval);
    }

    /**
     * Stop cleanup timer
     */
    private stopCleanupTimer(): void {
        if (this.cleanupTimer) {
            clearInterval(this.cleanupTimer);
            this.cleanupTimer = undefined;
        }
    }

    /**
     * Update cache statistics
     */
    private updateStats(): void {
        this.stats.size = this.cache.size;
        this.updateHitRate();
    }

    /**
     * Update hit rate calculation
     */
    private updateHitRate(): void {
        const total = this.stats.hits + this.stats.misses;
        this.stats.hitRate = total > 0 ? this.stats.hits / total : 0;
    }

    /**
     * Cleanup resources
     */
    destroy(): void {
        this.stopCleanupTimer();
        this.cache.clear();
    }
}

// =====================================
// Cache Configuration Presets
// =====================================

export const CACHE_CONFIGS = {
    // Short-term cache for frequently changing data
    EXERCISE_LIST: {
        defaultTtl: 5 * 60 * 1000, // 5 minutes
        maxSize: 1000,
        cleanupInterval: 60 * 1000, // 1 minute
    } as CacheConfig,

    // Medium-term cache for semi-static data
    FILTER_OPTIONS: {
        defaultTtl: 60 * 60 * 1000, // 1 hour
        maxSize: 100,
        cleanupInterval: 5 * 60 * 1000, // 5 minutes
    } as CacheConfig,

    // Long-term cache for static data
    EXERCISE_DETAILS: {
        defaultTtl: 24 * 60 * 60 * 1000, // 24 hours
        maxSize: 5000,
        cleanupInterval: 10 * 60 * 1000, // 10 minutes
    } as CacheConfig,

    // User-specific data cache
    USER_DATA: {
        defaultTtl: 30 * 60 * 1000, // 30 minutes
        maxSize: 2000,
        cleanupInterval: 2 * 60 * 1000, // 2 minutes
    } as CacheConfig,
};

// =====================================
// Cache Service Factory
// =====================================

export class CacheServiceFactory {
    private static instances = new Map<string, CacheService>();

    /**
     * Get or create cache service instance
     */
    static getInstance(name: string, config?: CacheConfig): CacheService {
        if (!this.instances.has(name)) {
            const effectiveConfig = config ?? CACHE_CONFIGS.EXERCISE_LIST;
            this.instances.set(name, new CacheService(effectiveConfig));
        }

        return this.instances.get(name)!;
    }

    /**
     * Destroy all cache instances
     */
    static destroyAll(): void {
        const instances = Array.from(this.instances.values());
        for (const instance of instances) {
            instance.destroy();
        }
        this.instances.clear();
    }

    /**
     * Get all instance names
     */
    static getInstanceNames(): string[] {
        return Array.from(this.instances.keys());
    }
}
