# Gym Components Performance Optimizations

This document outlines the comprehensive performance optimizations implemented for the gym management components (GymStaff, GymMembers, GymPlans).

## Overview

The performance optimization system includes:
- Optimized React Query configuration
- Automatic data refetching strategies
- Cache invalidation and cleanup
- Debounced search functionality
- Proper request cleanup on unmount
- Visibility-based refetching
- Memory usage monitoring

## Core Optimizations

### 1. React Query Configuration (`src/trpc/provider.tsx`)

**Optimized Settings:**
- `staleTime: 2 minutes` - Data is fresh for 2 minutes
- `cacheTime: 10 minutes` - Keep in cache for 10 minutes
- `refetchOnWindowFocus: true` - Refetch when window regains focus
- `refetchOnReconnect: true` - Refetch when network reconnects
- `retry: 3 attempts` - Retry failed requests up to 3 times
- `retryDelay: exponential backoff` - Increasing delay between retries

**Benefits:**
- Reduced API calls through intelligent caching
- Automatic data synchronization
- Better offline/online handling
- Graceful error recovery

### 2. Enhanced Hooks

#### `useGymStaff.ts`, `useGymMembers.ts`, `useGymPlans.ts`

**Optimizations Added:**
- Proper cleanup with AbortController
- Background refetching intervals (5-10 minutes)
- Optimized cache times based on data volatility
- Network mode configuration
- Selective prop notifications

**Cache Times by Data Type:**
- Staff data: 5 min stale, 15 min cache
- Member data: 3 min stale, 15 min cache  
- Plan data: 5 min stale, 20 min cache (less volatile)
- Stats data: 2 min stale, 10 min cache

#### `useDebouncedSearch.ts`

**Enhanced Features:**
- Proper timeout cleanup
- Advanced debouncing with immediate update capability
- Minimum length threshold
- Pending state tracking
- Manual trigger function

### 3. Cache Management (`useGymCacheInvalidation.ts`)

**Features:**
- Selective cache invalidation by gym ID
- Prefetching strategies for related data
- Cache removal for memory management
- Predicate-based query matching

**Methods:**
```typescript
// Invalidate specific data types
invalidateStaffData(gymId?)
invalidateMemberData(gymId?)
invalidatePlanData(gymId?)
invalidateAllGymData(gymId?)

// Prefetch for better performance (currently disabled)
// Note: Prefetching is disabled to avoid "Missing queryFn" errors
// Data will be fetched automatically when components mount
prefetchStaffData(gymId, filters?) // No-op
prefetchMemberData(gymId, filters?) // No-op
prefetchPlanData(gymId) // No-op

// Memory management
removeStaffData(gymId)
removeMemberData(gymId)
removePlanData(gymId)
```

### 4. Visibility-Based Refetching (`useVisibilityRefetch.ts`)

**Features:**
- Intersection Observer for component visibility
- Page visibility API integration
- Window focus event handling
- Debounced refetch calls

**Hooks:**
- `useVisibilityRefetch` - Refetch when component becomes visible
- `usePageVisibilityRefetch` - Refetch when page becomes visible
- `useWindowFocusRefetch` - Refetch when window gains focus

### 5. Comprehensive Performance Hook (`useGymPerformanceOptimization.ts`)

**Unified Performance Management:**
- Combines all optimization strategies
- Configurable optimization levels
- Automatic cache cleanup
- Memory usage monitoring
- Development-only performance metrics

**Usage Example:**
```typescript
const { visibilityRef, getCacheStats } = useGymPerformanceOptimization(
  {
    refetchStaff,
    refetchStats,
  },
  {
    gymId,
    enableVisibilityRefetch: true,
    enablePageVisibilityRefetch: true,
    enableWindowFocusRefetch: true,
    enableAutomaticCleanup: true,
    prefetchRelatedData: false, // Disabled by default
    cacheInvalidationStrategy: 'conservative',
  }
);
```

## Performance Monitoring (`src/lib/performanceMonitoring.ts`)

**Development Tools:**
- Render time tracking
- Query performance measurement
- Memory usage monitoring
- Cache performance analysis
- Slow operation warnings

**Usage:**
```typescript
// Monitor component performance
const { startRender, endRender } = usePerformanceMonitoring('GymStaff');

// Monitor memory usage
logMemoryUsage('After data fetch');

// Monitor cache performance
monitorCachePerformance(queryClient, 'Gym Components');
```

## Implementation Guidelines

### 1. Component Integration

Add performance optimization to gym components:

```typescript
import { useGymPerformanceOptimization } from '@/hooks/useGymPerformanceOptimization';

// In component
const { visibilityRef } = useGymPerformanceOptimization(
  { refetchStaff, refetchStats },
  { gymId, /* options */ }
);

// Add ref to main container
<motion.div ref={visibilityRef} /* other props */>
```

### 2. Cache Invalidation Strategy

**Conservative (Default):**
- Invalidate only when necessary
- Longer cache times
- Background refetching

**Aggressive:**
- More frequent invalidation
- Shorter cache times
- Immediate cleanup

**Manual:**
- No automatic invalidation
- Developer-controlled cache management

### 3. Search Optimization

Use enhanced debounced search:

```typescript
const { debouncedValue, triggerImmediate, isPending } = useAdvancedDebouncedSearch(
  searchTerm,
  300,
  { minLength: 2 }
);
```

### 4. Memory Management

**Automatic Cleanup:**
- AbortController for request cancellation
- Timeout cleanup on unmount
- Periodic cache cleanup (10-minute intervals)
- Query removal after 2x cache time

**Manual Cleanup:**
```typescript
// Remove specific gym data from cache
removeStaffData(gymId);
removeMemberData(gymId);
removePlanData(gymId);
```

## Performance Metrics

### Key Performance Indicators

1. **Cache Hit Rate:** Percentage of requests served from cache
2. **Average Response Time:** Time from request to data display
3. **Memory Usage:** JavaScript heap size monitoring
4. **Render Performance:** Component render time tracking
5. **Network Requests:** Number of API calls per session

### Monitoring in Development

```typescript
// Get cache statistics
const stats = getCacheStats();
console.log('Cache Stats:', stats);

// Monitor render performance
performanceMonitor.logSummary();

// Check memory usage
logMemoryUsage('Component Mount');
```

## Best Practices

### 1. Data Fetching
- Use appropriate stale times based on data volatility
- Implement proper error boundaries
- Handle loading states gracefully
- Prefetch related data when possible

### 2. Cache Management
- Invalidate cache when data is modified
- Use conservative invalidation by default
- Clean up unused cache entries
- Monitor cache size in development

### 3. Search and Filtering
- Always debounce search inputs (300ms recommended)
- Use minimum length thresholds for search
- Implement client-side filtering when appropriate
- Cache filter results

### 4. Component Lifecycle
- Clean up requests on unmount
- Use visibility-based refetching
- Implement proper error recovery
- Monitor performance in development

## Troubleshooting

### Common Issues

1. **High Memory Usage:**
   - Check cache cleanup configuration
   - Monitor query count
   - Use aggressive invalidation strategy

2. **Slow Performance:**
   - Verify debouncing is working
   - Check network request frequency
   - Monitor render times

3. **Stale Data:**
   - Adjust stale times
   - Implement proper invalidation
   - Use background refetching

4. **Network Errors:**
   - Check retry configuration
   - Implement proper error boundaries
   - Use offline/online detection

5. **Missing queryFn Errors:**
   - Prefetching is disabled by default to avoid this issue
   - Data will be fetched when components mount and use hooks
   - Enable prefetching only if you have access to query functions

### Debug Commands

```typescript
// Development console commands
window.performanceMonitor = performanceMonitor;
window.logMemoryUsage = logMemoryUsage;
window.monitorCachePerformance = monitorCachePerformance;

// Usage in browser console
performanceMonitor.logSummary();
logMemoryUsage('Debug Check');
```

## Future Enhancements

1. **Service Worker Integration:** Offline caching and background sync
2. **Virtual Scrolling:** For large datasets
3. **Predictive Prefetching:** Based on user behavior
4. **Real-time Updates:** WebSocket integration
5. **Performance Analytics:** Automated performance tracking
6. **A/B Testing:** Performance optimization experiments

## Configuration Options

### Environment Variables

```env
# Performance monitoring (development only)
NEXT_PUBLIC_ENABLE_PERFORMANCE_MONITORING=true

# Cache configuration
NEXT_PUBLIC_DEFAULT_STALE_TIME=120000  # 2 minutes
NEXT_PUBLIC_DEFAULT_CACHE_TIME=600000  # 10 minutes

# Debug mode
NEXT_PUBLIC_DEBUG_CACHE=true
NEXT_PUBLIC_DEBUG_PERFORMANCE=true
```

### Runtime Configuration

```typescript
// Customize per component
const optimizationConfig = {
  enableVisibilityRefetch: true,
  enablePageVisibilityRefetch: true,
  enableWindowFocusRefetch: true,
  enableAutomaticCleanup: true,
  prefetchRelatedData: true,
  cacheInvalidationStrategy: 'conservative' as const,
};
```

This comprehensive performance optimization system ensures that gym components are fast, efficient, and provide an excellent user experience while maintaining data freshness and consistency.