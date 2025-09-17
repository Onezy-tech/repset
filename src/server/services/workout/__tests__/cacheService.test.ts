import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkoutError } from '../../../../types/workout';
import {
    CACHE_CONFIGS,
    CacheKeyBuilder,
    CacheService,
    CacheServiceFactory,
    type CacheConfig,
} from '../cacheService';

// Mock timers for testing TTL and cleanup
vi.useFakeTimers();

describe('CacheKeyBuilder', () => {
    describe('exerciseList', () => {
        it('should generate consistent keys for same filters', () => {
            const filters1 = { muscles: ['chest', 'arms'], page: 1, limit: 20 };
            const filters2 = { muscles: ['chest', 'arms'], page: 1, limit: 20 };

            const key1 = CacheKeyBuilder.exerciseList(filters1);
            const key2 = CacheKeyBuilder.exerciseList(filters2);

            expect(key1).toBe(key2);
        });

        it('should generate different keys for different filters', () => {
            const filters1 = { muscles: ['chest'], page: 1 };
            const filters2 = { muscles: ['back'], page: 1 };

            const key1 = CacheKeyBuilder.exerciseList(filters1);
            const key2 = CacheKeyBuilder.exerciseList(filters2);

            expect(key1).not.toBe(key2);
        });

        it('should normalize array order', () => {
            const filters1 = { muscles: ['chest', 'arms'] };
            const filters2 = { muscles: ['arms', 'chest'] };

            const key1 = CacheKeyBuilder.exerciseList(filters1);
            const key2 = CacheKeyBuilder.exerciseList(filters2);

            expect(key1).toBe(key2);
        });

        it('should ignore undefined and null values', () => {
            const filters1 = { muscles: ['chest'], equipment: undefined, search: null };
            const filters2 = { muscles: ['chest'] };

            const key1 = CacheKeyBuilder.exerciseList(filters1);
            const key2 = CacheKeyBuilder.exerciseList(filters2);

            expect(key1).toBe(key2);
        });

        it('should normalize string case', () => {
            const filters1 = { search: 'PUSH UP' };
            const filters2 = { search: 'push up' };

            const key1 = CacheKeyBuilder.exerciseList(filters1);
            const key2 = CacheKeyBuilder.exerciseList(filters2);

            expect(key1).toBe(key2);
        });
    });

    describe('exerciseById', () => {
        it('should generate correct key format', () => {
            const key = CacheKeyBuilder.exerciseById('123');
            expect(key).toBe('exercises:detail:123');
        });
    });

    describe('filterOptions', () => {
        it('should generate correct key format', () => {
            const key = CacheKeyBuilder.filterOptions();
            expect(key).toBe('exercises:filter-options');
        });
    });

    describe('searchResults', () => {
        it('should generate consistent keys for same query and filters', () => {
            const query = 'push up';
            const filters = { muscles: ['chest'] };

            const key1 = CacheKeyBuilder.searchResults(query, filters);
            const key2 = CacheKeyBuilder.searchResults(query, filters);

            expect(key1).toBe(key2);
        });

        it('should normalize query case', () => {
            const filters = { muscles: ['chest'] };

            const key1 = CacheKeyBuilder.searchResults('PUSH UP', filters);
            const key2 = CacheKeyBuilder.searchResults('push up', filters);

            expect(key1).toBe(key2);
        });
    });

    describe('getNamespace', () => {
        it('should extract namespace from key', () => {
            const key = 'exercises:list:abc123';
            const namespace = CacheKeyBuilder.getNamespace(key);
            expect(namespace).toBe('exercises');
        });
    });

    describe('matchesPattern', () => {
        it('should match wildcard patterns', () => {
            expect(CacheKeyBuilder.matchesPattern('exercises:list:123', 'exercises:*')).toBe(true);
            expect(CacheKeyBuilder.matchesPattern('exercises:detail:456', 'exercises:*')).toBe(true);
            expect(CacheKeyBuilder.matchesPattern('user:123:favorites', 'exercises:*')).toBe(false);
        });

        it('should match exact patterns', () => {
            expect(CacheKeyBuilder.matchesPattern('exercises:filter-options', 'exercises:filter-options')).toBe(true);
            expect(CacheKeyBuilder.matchesPattern('exercises:filter-options', 'exercises:list')).toBe(false);
        });
    });
});

describe('CacheService', () => {
    let cacheService: CacheService;
    const testConfig: CacheConfig = {
        defaultTtl: 1000, // 1 second for testing
        maxSize: 3,
        cleanupInterval: 500, // 0.5 seconds
    };

    beforeEach(() => {
        cacheService = new CacheService(testConfig);
        vi.clearAllTimers();
    });

    afterEach(() => {
        cacheService.destroy();
    });

    describe('basic operations', () => {
        it('should set and get values', async () => {
            await cacheService.set('test-key', 'test-value');
            const value = await cacheService.get('test-key');
            expect(value).toBe('test-value');
        });

        it('should return null for non-existent keys', async () => {
            const value = await cacheService.get('non-existent');
            expect(value).toBeNull();
        });

        it('should handle complex objects', async () => {
            const testObject = { id: 1, name: 'test', items: [1, 2, 3] };
            await cacheService.set('object-key', testObject);
            const value = await cacheService.get('object-key');
            expect(value).toEqual(testObject);
        });

        it('should delete keys', async () => {
            await cacheService.set('test-key', 'test-value');
            const deleted = await cacheService.delete('test-key');
            expect(deleted).toBe(true);

            const value = await cacheService.get('test-key');
            expect(value).toBeNull();
        });

        it('should return false when deleting non-existent key', async () => {
            const deleted = await cacheService.delete('non-existent');
            expect(deleted).toBe(false);
        });

        it('should check if key exists', async () => {
            await cacheService.set('test-key', 'test-value');
            expect(await cacheService.has('test-key')).toBe(true);
            expect(await cacheService.has('non-existent')).toBe(false);
        });
    });

    describe('TTL functionality', () => {
        it('should expire entries after TTL', async () => {
            await cacheService.set('test-key', 'test-value', 100); // 100ms TTL

            // Should exist immediately
            expect(await cacheService.get('test-key')).toBe('test-value');

            // Advance time past TTL
            vi.advanceTimersByTime(150);

            // Should be expired
            expect(await cacheService.get('test-key')).toBeNull();
        });

        it('should use default TTL when not specified', async () => {
            await cacheService.set('test-key', 'test-value');

            // Should exist before default TTL
            vi.advanceTimersByTime(500);
            expect(await cacheService.get('test-key')).toBe('test-value');

            // Should be expired after default TTL
            vi.advanceTimersByTime(600);
            expect(await cacheService.get('test-key')).toBeNull();
        });

        it('should handle has() with expired entries', async () => {
            await cacheService.set('test-key', 'test-value', 100);

            expect(await cacheService.has('test-key')).toBe(true);

            vi.advanceTimersByTime(150);

            expect(await cacheService.has('test-key')).toBe(false);
        });
    });

    describe('size limits and eviction', () => {
        it('should evict least recently used entries when at capacity', async () => {
            // Fill cache to capacity with time delays to ensure different access times
            await cacheService.set('key1', 'value1');
            vi.advanceTimersByTime(10);

            await cacheService.set('key2', 'value2');
            vi.advanceTimersByTime(10);

            await cacheService.set('key3', 'value3');
            vi.advanceTimersByTime(10);

            // Access key1 and key3 to make them more recently used
            await cacheService.get('key1');
            vi.advanceTimersByTime(10);
            await cacheService.get('key3');
            vi.advanceTimersByTime(10);

            // Add another entry, should evict key2 (least recently used)
            await cacheService.set('key4', 'value4');

            expect(await cacheService.get('key1')).toBe('value1'); // Should still exist
            expect(await cacheService.get('key2')).toBeNull(); // Should be evicted
            expect(await cacheService.get('key3')).toBe('value3'); // Should still exist
            expect(await cacheService.get('key4')).toBe('value4'); // Should exist
        });

        it('should not evict when updating existing key', async () => {
            // Fill cache to capacity
            await cacheService.set('key1', 'value1');
            await cacheService.set('key2', 'value2');
            await cacheService.set('key3', 'value3');

            // Update existing key (should not trigger eviction)
            await cacheService.set('key1', 'updated-value1');

            expect(await cacheService.get('key1')).toBe('updated-value1');
            expect(await cacheService.get('key2')).toBe('value2');
            expect(await cacheService.get('key3')).toBe('value3');
        });
    });

    describe('pattern invalidation', () => {
        it('should invalidate keys matching pattern', async () => {
            await cacheService.set('exercises:list:1', 'value1');
            await cacheService.set('exercises:list:2', 'value2');
            await cacheService.set('exercises:detail:1', 'value3');
            await cacheService.set('user:123:favorites', 'value4');

            const deletedCount = await cacheService.invalidate('exercises:list:*');

            expect(deletedCount).toBe(2);
            expect(await cacheService.get('exercises:list:1')).toBeNull();
            expect(await cacheService.get('exercises:list:2')).toBeNull();
            expect(await cacheService.get('exercises:detail:1')).toBe('value3');
            expect(await cacheService.get('user:123:favorites')).toBe('value4');
        });

        it('should return 0 when no keys match pattern', async () => {
            await cacheService.set('test-key', 'test-value');

            const deletedCount = await cacheService.invalidate('non-matching:*');

            expect(deletedCount).toBe(0);
            expect(await cacheService.get('test-key')).toBe('test-value');
        });
    });

    describe('getOrSet functionality', () => {
        it('should return cached value if exists', async () => {
            await cacheService.set('test-key', 'cached-value');

            const fetcher = vi.fn().mockResolvedValue('fetched-value');
            const result = await cacheService.getOrSet('test-key', fetcher);

            expect(result).toBe('cached-value');
            expect(fetcher).not.toHaveBeenCalled();
        });

        it('should fetch and cache value if not exists', async () => {
            const fetcher = vi.fn().mockResolvedValue('fetched-value');
            const result = await cacheService.getOrSet('test-key', fetcher);

            expect(result).toBe('fetched-value');
            expect(fetcher).toHaveBeenCalledOnce();

            // Should now be cached
            const cachedResult = await cacheService.get('test-key');
            expect(cachedResult).toBe('fetched-value');
        });

        it('should handle fetcher errors', async () => {
            const error = new Error('Fetch failed');
            const fetcher = vi.fn().mockRejectedValue(error);

            await expect(cacheService.getOrSet('test-key', fetcher)).rejects.toThrow('Fetch failed');
        });

        it('should use custom TTL in getOrSet', async () => {
            const fetcher = vi.fn().mockResolvedValue('fetched-value');
            await cacheService.getOrSet('test-key', fetcher, 100); // 100ms TTL

            expect(await cacheService.get('test-key')).toBe('fetched-value');

            vi.advanceTimersByTime(150);

            expect(await cacheService.get('test-key')).toBeNull();
        });
    });

    describe('statistics', () => {
        it('should track cache hits and misses', async () => {
            await cacheService.set('test-key', 'test-value');

            // Hit
            await cacheService.get('test-key');
            // Miss
            await cacheService.get('non-existent');

            const stats = cacheService.getStats();
            expect(stats.hits).toBe(1);
            expect(stats.misses).toBe(1);
            expect(stats.hitRate).toBe(0.5);
        });

        it('should track sets and deletes', async () => {
            await cacheService.set('key1', 'value1');
            await cacheService.set('key2', 'value2');
            await cacheService.delete('key1');

            const stats = cacheService.getStats();
            expect(stats.sets).toBe(2);
            expect(stats.deletes).toBe(1);
        });

        it('should track cache size', async () => {
            await cacheService.set('key1', 'value1');
            await cacheService.set('key2', 'value2');

            const stats = cacheService.getStats();
            expect(stats.size).toBe(2);
        });
    });

    describe('cleanup functionality', () => {
        it('should automatically clean up expired entries', async () => {
            await cacheService.set('key1', 'value1', 100); // 100ms TTL
            await cacheService.set('key2', 'value2', 2000); // 2s TTL

            // Advance past first TTL but not second
            vi.advanceTimersByTime(150);

            // Trigger cleanup
            vi.advanceTimersByTime(500); // Advance to cleanup interval

            // key1 should be cleaned up, key2 should remain
            expect(await cacheService.get('key1')).toBeNull();
            expect(await cacheService.get('key2')).toBe('value2');
        });
    });

    describe('clear functionality', () => {
        it('should clear all entries', async () => {
            await cacheService.set('key1', 'value1');
            await cacheService.set('key2', 'value2');

            await cacheService.clear();

            expect(await cacheService.get('key1')).toBeNull();
            expect(await cacheService.get('key2')).toBeNull();

            const stats = cacheService.getStats();
            expect(stats.size).toBe(0);
        });
    });

    describe('debugging utilities', () => {
        it('should return all cache keys', async () => {
            await cacheService.set('key1', 'value1');
            await cacheService.set('key2', 'value2');

            const keys = cacheService.getKeys();
            expect(keys).toContain('key1');
            expect(keys).toContain('key2');
            expect(keys).toHaveLength(2);
        });

        it('should return entry info without value', async () => {
            const now = Date.now();
            vi.setSystemTime(now);

            await cacheService.set('test-key', 'test-value', 1000);

            const info = cacheService.getEntryInfo('test-key');
            expect(info).toMatchObject({
                createdAt: now,
                expiresAt: now + 1000,
                accessCount: 0,
                lastAccessed: now,
            });
        });

        it('should return null for non-existent entry info', () => {
            const info = cacheService.getEntryInfo('non-existent');
            expect(info).toBeNull();
        });
    });

    describe('error handling', () => {
        it('should throw WorkoutError for cache errors', async () => {
            // Test with invalid JSON serialization to trigger an error
            const circularObj: any = {};
            circularObj.self = circularObj;

            await expect(cacheService.set('test-key', circularObj)).rejects.toThrow(WorkoutError);
        });
    });
});

describe('CacheServiceFactory', () => {
    afterEach(() => {
        CacheServiceFactory.destroyAll();
    });

    it('should create and return cache service instances', () => {
        const instance1 = CacheServiceFactory.getInstance('test-cache');
        const instance2 = CacheServiceFactory.getInstance('test-cache');

        expect(instance1).toBe(instance2); // Should return same instance
        expect(instance1).toBeInstanceOf(CacheService);
    });

    it('should create different instances for different names', () => {
        const instance1 = CacheServiceFactory.getInstance('cache1');
        const instance2 = CacheServiceFactory.getInstance('cache2');

        expect(instance1).not.toBe(instance2);
    });

    it('should use provided config', () => {
        const customConfig: CacheConfig = {
            defaultTtl: 5000,
            maxSize: 100,
            cleanupInterval: 1000,
        };

        const instance = CacheServiceFactory.getInstance('custom-cache', customConfig);
        expect(instance).toBeInstanceOf(CacheService);
    });

    it('should track instance names', () => {
        CacheServiceFactory.getInstance('cache1');
        CacheServiceFactory.getInstance('cache2');

        const names = CacheServiceFactory.getInstanceNames();
        expect(names).toContain('cache1');
        expect(names).toContain('cache2');
        expect(names).toHaveLength(2);
    });

    it('should destroy all instances', () => {
        const instance1 = CacheServiceFactory.getInstance('cache1');
        const instance2 = CacheServiceFactory.getInstance('cache2');

        const destroySpy1 = vi.spyOn(instance1, 'destroy');
        const destroySpy2 = vi.spyOn(instance2, 'destroy');

        CacheServiceFactory.destroyAll();

        expect(destroySpy1).toHaveBeenCalled();
        expect(destroySpy2).toHaveBeenCalled();
        expect(CacheServiceFactory.getInstanceNames()).toHaveLength(0);
    });
});

describe('CACHE_CONFIGS', () => {
    it('should have predefined configurations', () => {
        expect(CACHE_CONFIGS.EXERCISE_LIST).toBeDefined();
        expect(CACHE_CONFIGS.FILTER_OPTIONS).toBeDefined();
        expect(CACHE_CONFIGS.EXERCISE_DETAILS).toBeDefined();
        expect(CACHE_CONFIGS.USER_DATA).toBeDefined();

        // Verify structure
        expect(CACHE_CONFIGS.EXERCISE_LIST).toHaveProperty('defaultTtl');
        expect(CACHE_CONFIGS.EXERCISE_LIST).toHaveProperty('maxSize');
        expect(CACHE_CONFIGS.EXERCISE_LIST).toHaveProperty('cleanupInterval');
    });

    it('should have appropriate TTL values', () => {
        // Exercise list should have shorter TTL (more dynamic)
        expect(CACHE_CONFIGS.EXERCISE_LIST.defaultTtl).toBeLessThan(CACHE_CONFIGS.FILTER_OPTIONS.defaultTtl);

        // Exercise details should have longest TTL (most static)
        expect(CACHE_CONFIGS.EXERCISE_DETAILS.defaultTtl).toBeGreaterThan(CACHE_CONFIGS.EXERCISE_LIST.defaultTtl);
    });
});