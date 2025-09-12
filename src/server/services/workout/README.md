# Workout Service Cache Layer

This directory contains the caching service layer for the workout API optimization feature. The cache service provides intelligent caching with TTL management, pattern-based invalidation, and comprehensive statistics tracking.

## Files Overview

- **`cacheService.ts`** - Main cache service implementation with memory caching
- **`externalApiClient.ts`** - External API client with rate limiting and circuit breaker
- **`example-usage.ts`** - Usage examples and integration patterns
- **`__tests__/cacheService.test.ts`** - Comprehensive unit tests
- **`README.md`** - This documentation file

## Cache Service Features

### Core Functionality
- **Memory-based caching** - Fast in-memory cache with configurable size limits
- **TTL management** - Automatic expiration of cache entries
- **LRU eviction** - Least Recently Used eviction when cache reaches capacity
- **Pattern invalidation** - Wildcard-based cache invalidation
- **Statistics tracking** - Hit rates, miss rates, and performance metrics

### Cache Key Generation
- **Consistent hashing** - Deterministic cache keys for same input
- **Namespace support** - Organized cache keys with proper namespacing
- **Filter normalization** - Handles array ordering and case sensitivity

### Performance Optimizations
- **Automatic cleanup** - Background cleanup of expired entries
- **Batch operations** - Efficient bulk operations
- **Memory management** - Configurable size limits and cleanup intervals

## Usage Examples

### Basic Cache Operations

```typescript
import { CacheService, CACHE_CONFIGS } from './cacheService';

// Create cache instance
const cache = new CacheService(CACHE_CONFIGS.EXERCISE_LIST);

// Set value with default TTL
await cache.set('key', 'value');

// Set value with custom TTL (5 minutes)
await cache.set('key', 'value', 5 * 60 * 1000);

// Get value
const value = await cache.get('key');

// Check if key exists
const exists = await cache.has('key');

// Delete specific key
await cache.delete('key');
```

### Cache Key Generation

```typescript
import { CacheKeyBuilder } from './cacheService';

// Exercise list with filters
const filters = { muscles: ['chest'], page: 1, limit: 20 };
const key = CacheKeyBuilder.exerciseList(filters);

// Exercise by ID
const exerciseKey = CacheKeyBuilder.exerciseById('123');

// Search results
const searchKey = CacheKeyBuilder.searchResults('push up', filters);

// Filter options
const filterKey = CacheKeyBuilder.filterOptions();
```

### Get-or-Set Pattern

```typescript
// Fetch from cache or execute function if not cached
const exercises = await cache.getOrSet(
    'exercises:chest',
    async () => {
        // This function only runs on cache miss
        return await apiClient.fetchExercises({ bodyPart: 'chest' });
    },
    5 * 60 * 1000 // 5 minutes TTL
);
```

### Pattern-based Invalidation

```typescript
// Invalidate all exercise-related cache entries
await cache.invalidate('exercises:*');

// Invalidate specific user's data
await cache.invalidate('user:123:*');

// Invalidate all list entries
await cache.invalidate('*:list:*');
```

### Cache Statistics

```typescript
const stats = cache.getStats();
console.log({
    hits: stats.hits,
    misses: stats.misses,
    hitRate: stats.hitRate,
    size: stats.size,
    sets: stats.sets,
    deletes: stats.deletes,
    evictions: stats.evictions
});
```

## Cache Configurations

Pre-defined cache configurations for different data types:

### EXERCISE_LIST
- **TTL**: 5 minutes
- **Max Size**: 1000 entries
- **Use Case**: Exercise listings with filters

### FILTER_OPTIONS
- **TTL**: 1 hour
- **Max Size**: 100 entries
- **Use Case**: Muscle groups, equipment types, etc.

### EXERCISE_DETAILS
- **TTL**: 24 hours
- **Max Size**: 5000 entries
- **Use Case**: Individual exercise details

### USER_DATA
- **TTL**: 30 minutes
- **Max Size**: 2000 entries
- **Use Case**: User favorites, preferences

## Integration with External API

The cache service is designed to work seamlessly with the external API client:

```typescript
import { CacheService, CacheKeyBuilder } from './cacheService';
import { ExternalApiClient } from './externalApiClient';

class ExerciseService {
    constructor(
        private cache: CacheService,
        private apiClient: ExternalApiClient
    ) {}

    async getExercises(filters: ExerciseFilters) {
        const cacheKey = CacheKeyBuilder.exerciseList(filters);
        
        return this.cache.getOrSet(
            cacheKey,
            () => this.apiClient.fetchExercises(filters),
            5 * 60 * 1000 // 5 minutes
        );
    }
}
```

## Error Handling

The cache service throws `WorkoutError` instances for all cache-related errors:

```typescript
try {
    await cache.set('key', 'value');
} catch (error) {
    if (error instanceof WorkoutError) {
        console.log('Cache error:', error.code, error.message);
        console.log('Retryable:', error.retryable);
    }
}
```

## Testing

Comprehensive unit tests are provided in `__tests__/cacheService.test.ts`:

```bash
# Run cache service tests
npm test src/server/services/workout/__tests__/cacheService.test.ts
```

Test coverage includes:
- Basic cache operations (get, set, delete, has)
- TTL functionality and expiration
- Size limits and LRU eviction
- Pattern-based invalidation
- Statistics tracking
- Error handling
- Cache key generation and consistency

## Performance Considerations

### Memory Usage
- Monitor cache size with `getStats().size`
- Configure appropriate `maxSize` for your use case
- Use different cache instances for different data types

### TTL Strategy
- Short TTL (5 minutes) for frequently changing data
- Medium TTL (1 hour) for semi-static data
- Long TTL (24 hours) for static data

### Cleanup
- Automatic cleanup runs at configured intervals
- Manual cleanup with `cache.cleanup()` if needed
- Destroy cache instances when no longer needed

### Cache Warming
- Pre-load popular data on application startup
- Use background jobs to refresh cache before expiration
- Monitor hit rates to identify optimization opportunities

## Factory Pattern

Use `CacheServiceFactory` for managing multiple cache instances:

```typescript
import { CacheServiceFactory, CACHE_CONFIGS } from './cacheService';

// Get or create named cache instances
const exerciseCache = CacheServiceFactory.getInstance('exercises', CACHE_CONFIGS.EXERCISE_LIST);
const filterCache = CacheServiceFactory.getInstance('filters', CACHE_CONFIGS.FILTER_OPTIONS);

// Cleanup all instances
CacheServiceFactory.destroyAll();
```

## Monitoring and Debugging

### Cache Statistics
Monitor cache performance with built-in statistics:
- Hit rate (target: >80% for frequently accessed data)
- Cache size (monitor memory usage)
- Eviction count (indicates if cache is too small)

### Debugging Utilities
```typescript
// Get all cache keys
const keys = cache.getKeys();

// Get entry metadata
const info = cache.getEntryInfo('key');
console.log({
    createdAt: info.createdAt,
    expiresAt: info.expiresAt,
    accessCount: info.accessCount,
    lastAccessed: info.lastAccessed
});
```

## Best Practices

1. **Use appropriate TTL values** based on data volatility
2. **Monitor cache hit rates** and adjust strategies accordingly
3. **Use pattern invalidation** for related data updates
4. **Separate cache instances** for different data types
5. **Handle cache errors gracefully** with fallback strategies
6. **Clean up resources** by calling `destroy()` when done
7. **Use consistent cache keys** with the provided key builder
8. **Monitor memory usage** and adjust cache sizes as needed