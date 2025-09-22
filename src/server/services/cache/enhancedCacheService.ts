import { RedisClientType } from 'redis';
import { RedisConnectionManager, getRedisManager } from './redisManager';

/**
 * Cache statistics interface
 */
export interface CacheStats {
    totalOperations: number;
    hitCount: number;
    missCount: number;
    errorCount: number;
    hitRate: number;
    isRedisAvailable: boolean;
    fallbackOperations: number;
    lastResetTime: Date;
}

/**
 * Cache operation result interface
 */
export interface CacheOperationResult<T> {
    success: boolean;
    data?: T;
    fromCache: boolean;
    fromFallback: boolean;
    error?: string;
    latency: number;
}

/**
 * Cache health status interface
 */
export interface CacheHealthStatus {
    isHealthy: boolean;
    redisConnected: boolean;
    fallbackMode: boolean;
    lastHealthCheck: Date;
    errorRate: number;
    averageLatency: number;
}

/**
 * Enhanced Cache Service
 * 
 * Provides intelligent caching with automatic fallback behavior:
 * - Works with or without Redis connection
 * - Automatic fallback to database queries when Redis is unavailable
 * - Performance monitoring and statistics
 * - Health reporting and error tracking
 * - Graceful degradation without service interruption
 */
export class EnhancedCacheService {
    private redisManager: RedisConnectionManager;
    private stats: CacheStats;
    private healthStatus: CacheHealthStatus;
    private readonly defaultTTL = 3600; // 1 hour in seconds
    private readonly keyPrefix = 'cache:';
    private readonly logger = console; // Can be replaced with proper logger

    constructor(redisManager?: RedisConnectionManager) {
        this.redisManager = redisManager || getRedisManager();

        // Initialize statistics
        this.stats = {
            totalOperations: 0,
            hitCount: 0,
            missCount: 0,
            errorCount: 0,
            hitRate: 0,
            isRedisAvailable: false,
            fallbackOperations: 0,
            lastResetTime: new Date()
        };

        // Initialize health status
        this.healthStatus = {
            isHealthy: true,
            redisConnected: false,
            fallbackMode: false,
            lastHealthCheck: new Date(),
            errorRate: 0,
            averageLatency: 0
        };

        // Update initial Redis availability
        this.updateRedisAvailability();
    }

    /**
     * Get cached data with automatic fallback to provided function
     */
    async get<T>(
        key: string,
        fallbackFn?: () => Promise<T>,
        ttl?: number
    ): Promise<CacheOperationResult<T>> {
        const startTime = Date.now();
        const fullKey = this.buildKey(key);

        this.stats.totalOperations++;

        try {
            // Try to get from Redis cache first
            if (this.isCacheAvailable()) {
                const cacheResult = await this.getFromCache<T>(fullKey);

                if (cacheResult.success && cacheResult.data !== null) {
                    this.stats.hitCount++;
                    this.updateStats();

                    return {
                        success: true,
                        data: cacheResult.data,
                        fromCache: true,
                        fromFallback: false,
                        latency: Date.now() - startTime
                    };
                }
            }

            // Cache miss or Redis unavailable - use fallback
            this.stats.missCount++;

            if (fallbackFn) {
                const fallbackData = await fallbackFn();

                // Try to cache the result for future requests
                if (fallbackData !== null && fallbackData !== undefined) {
                    await this.setInCache(fullKey, fallbackData, ttl);
                }

                this.stats.fallbackOperations++;
                this.updateStats();

                return {
                    success: true,
                    data: fallbackData,
                    fromCache: false,
                    fromFallback: true,
                    latency: Date.now() - startTime
                };
            }

            // No fallback function provided
            this.updateStats();

            return {
                success: true,
                data: undefined,
                fromCache: false,
                fromFallback: false,
                latency: Date.now() - startTime
            };

        } catch (error) {
            this.stats.errorCount++;
            this.updateStats();

            const errorMessage = error instanceof Error ? error.message : 'Unknown cache error';
            this.logger.error('Cache get operation failed:', {
                key: fullKey,
                error: errorMessage,
                hasFallback: !!fallbackFn
            });

            // If we have a fallback function, try to use it even on error
            if (fallbackFn) {
                try {
                    const fallbackData = await fallbackFn();
                    this.stats.fallbackOperations++;

                    return {
                        success: true,
                        data: fallbackData,
                        fromCache: false,
                        fromFallback: true,
                        error: `Cache error: ${errorMessage}`,
                        latency: Date.now() - startTime
                    };
                } catch (fallbackError) {
                    const fallbackErrorMessage = fallbackError instanceof Error ? fallbackError.message : 'Fallback failed';
                    this.logger.error('Fallback function also failed:', {
                        key: fullKey,
                        cacheError: errorMessage,
                        fallbackError: fallbackErrorMessage
                    });
                }
            }

            return {
                success: false,
                fromCache: false,
                fromFallback: false,
                error: errorMessage,
                latency: Date.now() - startTime
            };
        }
    }

    /**
     * Set cache data (no-op if Redis unavailable)
     */
    async set(key: string, value: any, ttl?: number): Promise<boolean> {
        const fullKey = this.buildKey(key);

        try {
            return await this.setInCache(fullKey, value, ttl);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown cache error';
            this.logger.warn('Cache set operation failed:', {
                key: fullKey,
                error: errorMessage
            });
            return false;
        }
    }

    /**
     * Delete cache entry
     */
    async delete(key: string): Promise<boolean> {
        const fullKey = this.buildKey(key);

        if (!this.isCacheAvailable()) {
            this.logger.warn('Cache delete skipped - Redis unavailable:', { key: fullKey });
            return false;
        }

        try {
            const client = this.redisManager.getClient();
            if (!client) return false;

            let result: number;
            if (this.isUpstashClient(client)) {
                result = await client.del(fullKey);
            } else {
                result = await (client as RedisClientType).del(fullKey);
            }

            return result > 0;
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown cache error';
            this.logger.error('Cache delete operation failed:', {
                key: fullKey,
                error: errorMessage
            });
            return false;
        }
    }

    /**
     * Delete multiple cache entries by pattern
     */
    async deleteByPattern(pattern: string): Promise<number> {
        if (!this.isCacheAvailable()) {
            this.logger.warn('Cache pattern delete skipped - Redis unavailable:', { pattern });
            return 0;
        }

        try {
            const client = this.redisManager.getClient();
            if (!client) return 0;

            const fullPattern = this.buildKey(pattern);

            let keys: string[];
            if (this.isUpstashClient(client)) {
                keys = await client.keys(fullPattern);
            } else {
                keys = await (client as RedisClientType).keys(fullPattern);
            }

            if (keys.length === 0) return 0;

            let result: number;
            if (this.isUpstashClient(client)) {
                result = await client.del(...keys);
            } else {
                result = await (client as RedisClientType).del(keys);
            }

            return result;
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown cache error';
            this.logger.error('Cache pattern delete operation failed:', {
                pattern,
                error: errorMessage
            });
            return 0;
        }
    }

    /**
     * Check if caching is available
     */
    isCacheAvailable(): boolean {
        const isAvailable = this.redisManager.isRedisConnected();
        this.stats.isRedisAvailable = isAvailable;
        this.healthStatus.redisConnected = isAvailable;
        this.healthStatus.fallbackMode = !isAvailable;
        return isAvailable;
    }

    /**
     * Get cache statistics
     */
    getCacheStats(): CacheStats {
        return { ...this.stats };
    }

    /**
     * Get cache health status
     */
    async getCacheHealthStatus(): Promise<CacheHealthStatus> {
        this.healthStatus.lastHealthCheck = new Date();

        // Update Redis connection status
        const isConnected = await this.redisManager.checkConnectionHealth();
        this.healthStatus.redisConnected = isConnected;
        this.healthStatus.fallbackMode = !isConnected;

        // Calculate error rate
        if (this.stats.totalOperations > 0) {
            this.healthStatus.errorRate = this.stats.errorCount / this.stats.totalOperations;
        }

        // Determine overall health
        this.healthStatus.isHealthy = this.healthStatus.errorRate < 0.1; // Less than 10% error rate

        return { ...this.healthStatus };
    }

    /**
     * Reset cache statistics
     */
    resetStats(): void {
        this.stats = {
            totalOperations: 0,
            hitCount: 0,
            missCount: 0,
            errorCount: 0,
            hitRate: 0,
            isRedisAvailable: this.isCacheAvailable(),
            fallbackOperations: 0,
            lastResetTime: new Date()
        };
    }

    /**
     * Warm cache with provided data
     */
    async warmCache<T>(entries: Array<{ key: string; value: T; ttl?: number }>): Promise<number> {
        let successCount = 0;

        for (const entry of entries) {
            const success = await this.set(entry.key, entry.value, entry.ttl);
            if (success) successCount++;
        }

        this.logger.info('Cache warming completed:', {
            totalEntries: entries.length,
            successCount,
            failureCount: entries.length - successCount
        });

        return successCount;
    }

    /**
     * Get cache key information
     */
    async getKeyInfo(key: string): Promise<{
        exists: boolean;
        ttl?: number;
        type?: string;
        size?: number;
    }> {
        const fullKey = this.buildKey(key);

        if (!this.isCacheAvailable()) {
            return { exists: false };
        }

        try {
            const client = this.redisManager.getClient();
            if (!client) return { exists: false };

            let exists: number;
            let ttl: number;

            if (this.isUpstashClient(client)) {
                exists = await client.exists(fullKey);
                ttl = exists ? await client.ttl(fullKey) : -1;
            } else {
                exists = await (client as RedisClientType).exists(fullKey);
                ttl = exists ? await (client as RedisClientType).ttl(fullKey) : -1;
            }

            return {
                exists: exists > 0,
                ttl: ttl > 0 ? ttl : undefined,
                type: 'string' // Simplified for this implementation
            };
        } catch (error) {
            this.logger.error('Failed to get key info:', {
                key: fullKey,
                error: error instanceof Error ? error.message : 'Unknown error'
            });
            return { exists: false };
        }
    }

    /**
     * Private method to get data from cache
     */
    private async getFromCache<T>(key: string): Promise<{ success: boolean; data: T | null }> {
        const client = this.redisManager.getClient();
        if (!client) {
            return { success: false, data: null };
        }

        try {
            let value: string | null;

            if (this.isUpstashClient(client)) {
                value = await client.get(key);
            } else {
                const result = await (client as RedisClientType).get(key);
                value = typeof result === 'string' ? result : null;
            }

            if (value === null) {
                return { success: true, data: null };
            }

            // Handle boolean values
            if (value === 'true') return { success: true, data: true as T };
            if (value === 'false') return { success: true, data: false as T };

            // Try to parse as JSON for complex objects
            try {
                const parsed = JSON.parse(value);
                return { success: true, data: parsed as T };
            } catch {
                // Return as string if JSON parsing fails
                return { success: true, data: value as T };
            }
        } catch (error) {
            this.logger.error('Failed to get from cache:', {
                key,
                error: error instanceof Error ? error.message : 'Unknown error'
            });
            return { success: false, data: null };
        }
    }

    /**
     * Private method to set data in cache
     */
    private async setInCache(key: string, value: any, ttl?: number): Promise<boolean> {
        if (!this.isCacheAvailable()) {
            return false;
        }

        const client = this.redisManager.getClient();
        if (!client) return false;

        try {
            const effectiveTTL = ttl ?? this.defaultTTL;

            let serializedValue: string;
            if (typeof value === 'boolean') {
                serializedValue = value.toString();
            } else if (typeof value === 'string') {
                serializedValue = value;
            } else {
                serializedValue = JSON.stringify(value);
            }

            if (this.isUpstashClient(client)) {
                await client.setex(key, effectiveTTL, serializedValue);
            } else {
                await (client as RedisClientType).setEx(key, effectiveTTL, serializedValue);
            }

            return true;
        } catch (error) {
            this.logger.error('Failed to set in cache:', {
                key,
                error: error instanceof Error ? error.message : 'Unknown error'
            });
            return false;
        }
    }

    /**
     * Build full cache key with prefix
     */
    private buildKey(key: string): string {
        return `${this.keyPrefix}${key}`;
    }

    /**
     * Check if client is Upstash Redis client
     */
    private isUpstashClient(client: RedisClientType | any): client is any {
        return 'setex' in client && !('setEx' in client);
    }

    /**
     * Update Redis availability status
     */
    private updateRedisAvailability(): void {
        this.stats.isRedisAvailable = this.redisManager.isRedisConnected();
        this.healthStatus.redisConnected = this.stats.isRedisAvailable;
        this.healthStatus.fallbackMode = !this.stats.isRedisAvailable;
    }

    /**
     * Update cache statistics
     */
    private updateStats(): void {
        if (this.stats.totalOperations > 0) {
            this.stats.hitRate = this.stats.hitCount / this.stats.totalOperations;
        }
        this.updateRedisAvailability();
    }
}

// Singleton instance
let enhancedCacheServiceInstance: EnhancedCacheService | null = null;

/**
 * Get singleton instance of enhanced cache service
 */
export function getEnhancedCacheService(redisManager?: RedisConnectionManager): EnhancedCacheService {
    if (!enhancedCacheServiceInstance) {
        enhancedCacheServiceInstance = new EnhancedCacheService(redisManager);
    }
    return enhancedCacheServiceInstance;
}

/**
 * Initialize enhanced cache service
 */
export async function initializeEnhancedCacheService(redisManager?: RedisConnectionManager): Promise<EnhancedCacheService> {
    const service = getEnhancedCacheService(redisManager);

    // Ensure Redis manager is initialized
    if (redisManager) {
        await redisManager.initializeConnection();
    } else {
        const defaultManager = getRedisManager();
        await defaultManager.initializeConnection();
    }

    return service;
}

/**
 * Cleanup enhanced cache service
 */
export async function cleanupEnhancedCacheService(): Promise<void> {
    if (enhancedCacheServiceInstance) {
        enhancedCacheServiceInstance.resetStats();
        enhancedCacheServiceInstance = null;
    }
}