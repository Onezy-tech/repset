# Design Document

## Overview

This design document outlines the architecture for optimizing the workout API fetching and data handling system. The solution transforms the current direct API approach into a robust tRPC-based system with intelligent caching, server-side filtering, and enhanced performance characteristics.

The design leverages the existing tRPC infrastructure, React Query caching mechanisms, and introduces new patterns for external API integration while maintaining type safety and consistent error handling throughout the application.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        A[Workout Page Component]
        B[Workout Filters Component]
        C[Exercise Card Component]
    end
    
    subgraph "tRPC Layer"
        D[Workout Router]
        E[Exercise Procedures]
        F[Filter Procedures]
    end
    
    subgraph "Service Layer"
        G[Exercise Service]
        H[Cache Service]
        I[External API Client]
    end
    
    subgraph "External APIs"
        J[Exercise DB API]
        K[Muscle Groups API]
        L[Equipment API]
    end
    
    subgraph "Caching Layer"
        M[React Query Cache]
        N[Redis Cache]
        O[Memory Cache]
    end
    
    A --> D
    B --> D
    C --> D
    D --> E
    D --> F
    E --> G
    F --> G
    G --> H
    G --> I
    I --> J
    I --> K
    I --> L
    H --> M
    H --> N
    H --> O
```

### Data Flow Architecture

1. **Client Request**: User interactions trigger tRPC procedure calls
2. **Cache Check**: System checks multiple cache layers (React Query → Redis → Memory)
3. **Service Layer**: If cache miss, service layer handles external API calls
4. **Data Processing**: Server-side filtering, transformation, and optimization
5. **Response Caching**: Results cached at multiple levels with appropriate TTL
6. **Client Update**: Optimized data delivered to client with type safety

## Components and Interfaces

### 1. tRPC Router Structure

```typescript
// src/server/api/routers/workout.ts
export const workoutRouter = router({
  exercises: {
    // Exercise-related procedures
    list: memberProcedure.input(exerciseListInput).query(listExercises),
    search: memberProcedure.input(exerciseSearchInput).query(searchExercises),
    getById: memberProcedure.input(exerciseByIdInput).query(getExerciseById),
    getFilterOptions: memberProcedure.query(getFilterOptions),
  },
  
  favorites: {
    // User favorites management
    list: memberProcedure.query(listFavorites),
    add: memberProcedure.input(addFavoriteInput).mutation(addFavorite),
    remove: memberProcedure.input(removeFavoriteInput).mutation(removeFavorite),
  },
  
  stats: {
    // Workout statistics
    getUserStats: memberProcedure.query(getUserWorkoutStats),
  }
});
```

### 2. Service Layer Architecture

```typescript
// src/server/services/workout/exerciseService.ts
export class ExerciseService {
  constructor(
    private cacheService: CacheService,
    private externalApiClient: ExternalApiClient
  ) {}

  async listExercises(params: ExerciseListParams): Promise<ExerciseListResponse>
  async searchExercises(params: ExerciseSearchParams): Promise<ExerciseSearchResponse>
  async getFilterOptions(): Promise<FilterOptionsResponse>
  async getExerciseById(id: string): Promise<Exercise>
}

// src/server/services/workout/cacheService.ts
export class CacheService {
  async get<T>(key: string): Promise<T | null>
  async set<T>(key: string, value: T, ttl?: number): Promise<void>
  async invalidate(pattern: string): Promise<void>
  async getOrSet<T>(key: string, fetcher: () => Promise<T>, ttl?: number): Promise<T>
}
```

### 3. External API Client

```typescript
// src/server/services/workout/externalApiClient.ts
export class ExternalApiClient {
  private baseUrl: string;
  private rateLimiter: RateLimiter;
  private retryConfig: RetryConfig;

  async fetchExercises(params: ExternalApiParams): Promise<ExternalExercise[]>
  async fetchMuscles(): Promise<string[]>
  async fetchEquipment(): Promise<string[]>
  
  private async makeRequest<T>(endpoint: string, params?: Record<string, any>): Promise<T>
  private handleRateLimit(): Promise<void>
  private retryWithBackoff<T>(operation: () => Promise<T>): Promise<T>
}
```

### 4. Client-Side Hooks

```typescript
// src/hooks/useWorkoutData.ts
export function useWorkoutData(filters: WorkoutFilters) {
  const exercises = api.workout.exercises.list.useQuery(filters, {
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 30 * 60 * 1000, // 30 minutes
    keepPreviousData: true,
  });

  const filterOptions = api.workout.exercises.getFilterOptions.useQuery(undefined, {
    staleTime: 60 * 60 * 1000, // 1 hour - filter options change rarely
  });

  return { exercises, filterOptions };
}

// src/hooks/useWorkoutFilters.ts
export function useWorkoutFilters() {
  // URL state management for filters
  // Debounced search handling
  // Filter persistence logic
}
```

## Data Models

### Core Exercise Model

```typescript
export interface Exercise {
  id: string;
  slug: string;
  name: string;
  description?: string;
  instructions?: string;
  
  // Targeting information
  primaryMuscles: string[];
  secondaryMuscles: string[];
  bodyPart: string;
  
  // Equipment and difficulty
  equipment: Equipment;
  difficulty: DifficultyLevel;
  
  // Media
  images: ExerciseImage[];
  gifUrl?: string;
  
  // Metadata
  source: 'external' | 'custom';
  externalId?: string;
  tags: string[];
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

export interface Equipment {
  id: string;
  name: string;
  category: string;
}

export enum DifficultyLevel {
  BEGINNER = 'beginner',
  INTERMEDIATE = 'intermediate',
  ADVANCED = 'advanced'
}
```

### Filter and Search Models

```typescript
export interface ExerciseFilters {
  search?: string;
  muscles?: string[];
  equipment?: string[];
  difficulty?: DifficultyLevel[];
  goals?: WorkoutGoal[];
  bodyParts?: string[];
  
  // Pagination
  page: number;
  limit: number;
  
  // Sorting
  sortBy?: 'name' | 'difficulty' | 'popularity';
  sortOrder?: 'asc' | 'desc';
}

export interface ExerciseListResponse {
  exercises: Exercise[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
  filters: AppliedFilters;
}
```

### Cache Key Strategy

```typescript
export class CacheKeyBuilder {
  static exerciseList(filters: ExerciseFilters): string {
    const normalized = this.normalizeFilters(filters);
    return `exercises:list:${this.hashFilters(normalized)}`;
  }
  
  static exerciseById(id: string): string {
    return `exercises:detail:${id}`;
  }
  
  static filterOptions(): string {
    return 'exercises:filter-options';
  }
  
  static userFavorites(userId: string): string {
    return `user:${userId}:favorites`;
  }
}
```

## Error Handling

### Error Types and Recovery

```typescript
export enum WorkoutErrorCode {
  EXTERNAL_API_UNAVAILABLE = 'EXTERNAL_API_UNAVAILABLE',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  INVALID_EXERCISE_ID = 'INVALID_EXERCISE_ID',
  CACHE_ERROR = 'CACHE_ERROR',
  SEARCH_TIMEOUT = 'SEARCH_TIMEOUT'
}

export class WorkoutError extends Error {
  constructor(
    public code: WorkoutErrorCode,
    message: string,
    public retryable: boolean = false,
    public retryAfter?: number
  ) {
    super(message);
  }
}
```

### Fallback Strategies

1. **Cache Fallback**: Serve stale data when external API fails
2. **Partial Results**: Return available data with error indicators
3. **Retry Logic**: Exponential backoff for transient failures
4. **Circuit Breaker**: Prevent cascade failures from external API issues

## Testing Strategy

### Unit Testing

```typescript
// Service layer tests
describe('ExerciseService', () => {
  it('should cache exercise list results', async () => {
    // Test caching behavior
  });
  
  it('should handle external API failures gracefully', async () => {
    // Test error handling and fallbacks
  });
  
  it('should apply server-side filtering correctly', async () => {
    // Test filtering logic
  });
});

// tRPC procedure tests
describe('Workout Router', () => {
  it('should return paginated exercise results', async () => {
    // Test pagination logic
  });
  
  it('should validate input parameters', async () => {
    // Test input validation
  });
});
```

### Integration Testing

```typescript
// End-to-end API tests
describe('Workout API Integration', () => {
  it('should handle complete workout browsing flow', async () => {
    // Test full user journey
  });
  
  it('should maintain performance under load', async () => {
    // Test performance characteristics
  });
});
```

### Performance Testing

1. **Load Testing**: Simulate concurrent users browsing exercises
2. **Cache Performance**: Measure cache hit rates and response times
3. **External API Resilience**: Test behavior under API failures
4. **Memory Usage**: Monitor cache memory consumption

## Performance Optimizations

### Caching Strategy

```typescript
export const CACHE_CONFIG = {
  // Short-term cache for frequently changing data
  EXERCISE_LIST: {
    ttl: 5 * 60, // 5 minutes
    maxSize: 1000,
  },
  
  // Medium-term cache for semi-static data
  FILTER_OPTIONS: {
    ttl: 60 * 60, // 1 hour
    maxSize: 100,
  },
  
  // Long-term cache for static data
  EXERCISE_DETAILS: {
    ttl: 24 * 60 * 60, // 24 hours
    maxSize: 5000,
  },
};
```

### Query Optimization

1. **Batch Requests**: Combine multiple filter option requests
2. **Prefetching**: Load next page data in background
3. **Debouncing**: Reduce search API calls with smart debouncing
4. **Compression**: Compress large exercise datasets

### Image Optimization

```typescript
export interface ImageOptimization {
  // Lazy loading with intersection observer
  lazyLoading: boolean;
  
  // Progressive image loading
  placeholder: 'blur' | 'empty';
  
  // Responsive images
  sizes: string;
  
  // Format optimization
  formats: ['webp', 'avif', 'jpeg'];
}
```

## Security Considerations

### API Security

1. **Rate Limiting**: Prevent abuse of external API calls
2. **Input Validation**: Sanitize all user inputs with Zod schemas
3. **Authentication**: Ensure proper user authentication for all endpoints
4. **Data Sanitization**: Clean external API responses before caching

### Cache Security

1. **User Isolation**: Separate cache namespaces for different users
2. **Data Expiration**: Implement proper TTL for sensitive data
3. **Cache Invalidation**: Secure cache invalidation mechanisms

## Monitoring and Observability

### Metrics Collection

```typescript
export interface WorkoutMetrics {
  // Performance metrics
  apiResponseTime: number;
  cacheHitRate: number;
  externalApiLatency: number;
  
  // Usage metrics
  searchQueries: number;
  filterUsage: Record<string, number>;
  popularExercises: string[];
  
  // Error metrics
  errorRate: number;
  errorTypes: Record<WorkoutErrorCode, number>;
}
```

### Logging Strategy

1. **Structured Logging**: JSON-formatted logs with correlation IDs
2. **Performance Logging**: Track slow queries and cache misses
3. **Error Logging**: Detailed error context for debugging
4. **User Activity**: Track usage patterns for optimization

This design provides a comprehensive foundation for building a high-performance, scalable workout API system that addresses all the requirements while maintaining consistency with the existing codebase architecture.