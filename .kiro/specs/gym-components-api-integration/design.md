# Design Document

## Overview

This design document outlines the integration of the existing gym management components (GymStaff, GymPlans, and GymMembers) with the tRPC API layer and database. The integration will replace mock data with real API calls while maintaining the existing UI design and adding proper loading states, error handling, and performance optimizations using React Query.

## Architecture

### Data Flow Architecture

The integration follows a layered architecture pattern:

```
UI Components (GymStaff, GymPlans, GymMembers)
    ↓
React Query Hooks (useStaff, useMembers, usePlans)
    ↓
tRPC Client (api.gym.staff.getStaff, etc.)
    ↓
tRPC Server Routers (gymStaffRouter, gymMembersRouter, etc.)
    ↓
Service Layer (getStaff, getMembers, findGymPlans)
    ↓
Prisma Database Layer
```

### State Management Strategy

- **React Query**: Primary state management for server state, caching, and synchronization
- **Local State**: Component-level state for UI interactions (filters, search, sorting)
- **Optimistic Updates**: For immediate UI feedback on mutations
- **Background Refetching**: Automatic data synchronization when data becomes stale

### Error Handling Strategy

- **Typed Errors**: Use tRPC's typed error system for consistent error handling
- **Error Boundaries**: Component-level error boundaries for graceful degradation
- **Retry Logic**: Exponential backoff for transient failures
- **User Feedback**: Clear error messages with actionable recovery options

## Components and Interfaces

### GymStaff Component Integration

#### Data Fetching Hooks

```typescript
// Custom hook for staff data
const useGymStaff = (gymId: string, filters: StaffFilters) => {
  return api.gym.staff.getStaff.useQuery({
    gymId,
    search: filters.searchTerm,
    roles: filters.filterRole !== 'all' ? [filters.filterRole] : undefined,
    sortBy: 'name',
    sortOrder: 'asc',
    limit: 50,
    offset: 0,
  }, {
    enabled: !!gymId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });
};

// Custom hook for staff statistics
const useGymStaffStats = (gymId: string) => {
  return api.gym.staff.getStaffStats.useQuery({
    gymId,
  }, {
    enabled: !!gymId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};
```

#### Component Structure

```typescript
interface GymStaffProps {
  gymId: string;
}

interface StaffFilters {
  searchTerm: string;
  filterRole: string;
}

interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: GymRole;
  roleDefinition: string;
  department: string;
  startDate: string;
  salary: number;
  status: 'active' | 'inactive' | 'pending';
  avatar: string;
  certifications: string[];
  workingHours: string;
}
```

#### Loading States

- **Initial Load**: Full-component skeleton loader matching the grid layout
- **Filter Updates**: Shimmer effect on existing cards while new data loads
- **Statistics**: Individual skeleton loaders for each stat card
- **Search**: Debounced search with loading indicator in search input

#### Error Handling

- **Network Errors**: Retry button with exponential backoff
- **Authorization Errors**: Redirect to appropriate access page
- **Data Errors**: Fallback to cached data with warning message
- **Empty States**: Contextual empty states based on filters applied

### GymMembers Component Integration

#### Data Fetching Hooks

```typescript
// Custom hook for member data
const useGymMembers = (gymId: string, filters: MemberFilters) => {
  return api.gym.members.getMembers.useQuery({
    gymId,
    search: filters.searchTerm,
    status: filters.filterStatus !== 'all' ? [filters.filterStatus] : undefined,
    sortBy: 'name',
    sortOrder: 'asc',
    limit: 50,
    offset: 0,
  }, {
    enabled: !!gymId,
    staleTime: 3 * 60 * 1000, // 3 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });
};

// Custom hook for member statistics
const useGymMemberStats = (gymId: string) => {
  return api.gym.members.getMemberStats.useQuery({
    gymId,
  }, {
    enabled: !!gymId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};
```

#### Component Structure

```typescript
interface GymMembersProps {
  gymId: string;
}

interface MemberFilters {
  searchTerm: string;
  filterStatus: string;
}

interface Member {
  id: string;
  name: string;
  email: string;
  phone: string;
  joinDate: string;
  plan: {
    id: string;
    name: string;
    price: number;
  };
  status: 'active' | 'expired' | 'suspended';
  avatar: string;
  lastCheckIn: string;
  totalVisits: number;
  renewalDate: string;
  paymentStatus: 'paid' | 'pending' | 'failed';
}
```

#### Data Transformation

- **Date Formatting**: Convert ISO strings to user-friendly formats
- **Status Mapping**: Map database status values to UI-friendly labels
- **Payment Status**: Calculate payment status from subscription and payment data
- **Activity Metrics**: Compute visit frequency and last check-in timing

### GymPlans Component Integration

#### Data Fetching Hooks

```typescript
// Custom hook for gym plans
const useGymPlans = (gymId: string, sortBy: string) => {
  return api.gym.plans.getAll.useQuery(gymId, {
    enabled: !!gymId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 15 * 60 * 1000, // 15 minutes
    select: (data) => {
      // Apply client-side sorting
      return sortPlans(data.plans, sortBy);
    },
  });
};
```

#### Component Structure

```typescript
interface GymPlansProps {
  gymId: string;
}

interface GymPlan {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  description: string;
  benefits: string[];
  activeSubscriptions: number;
  totalRevenue: number;
  createdAt: string;
  isPopular: boolean;
}
```

#### Revenue Calculations

- **Total Revenue**: Sum of all subscription payments for each plan
- **Active Subscriptions**: Count of current active subscriptions
- **Average Revenue**: Total revenue divided by active subscriptions
- **Popular Plan**: Plan with highest subscription count

## Data Models and Interfaces

### API Response Types

```typescript
// Staff API Response
interface StaffResponse {
  success: boolean;
  data: {
    staff: StaffMember[];
    total: number;
    hasMore: boolean;
  };
}

// Member API Response
interface MemberResponse {
  success: boolean;
  data: {
    members: Member[];
    total: number;
    hasMore: boolean;
  };
}

// Plans API Response
interface PlansResponse {
  plans: GymPlan[];
}

// Statistics Response
interface StatsResponse {
  success: boolean;
  data: {
    totalStaff?: number;
    activeStaff?: number;
    pendingStaff?: number;
    totalMembers?: number;
    activeMembers?: number;
    monthlyRevenue?: number;
    // ... other stats
  };
}
```

### Filter and Sort Types

```typescript
interface BaseFilters {
  searchTerm: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

interface StaffFilters extends BaseFilters {
  filterRole: string;
  status?: string[];
  roles?: GymRole[];
}

interface MemberFilters extends BaseFilters {
  filterStatus: string;
  status?: string[];
  planIds?: string[];
}

interface PlanSortOptions {
  popular: 'activeSubscriptions';
  'price-low': 'price';
  'price-high': 'price';
  duration: 'durationDays';
  revenue: 'totalRevenue';
}
```

## Error Handling

### Error Types and Responses

```typescript
interface APIError {
  code: string;
  message: string;
  details?: any;
}

// Error handling strategy
const handleAPIError = (error: APIError) => {
  switch (error.code) {
    case 'UNAUTHORIZED':
      // Redirect to login or access denied page
      break;
    case 'FORBIDDEN':
      // Show access denied message
      break;
    case 'NOT_FOUND':
      // Show resource not found message
      break;
    case 'NETWORK_ERROR':
      // Show retry option with exponential backoff
      break;
    default:
      // Show generic error message
      break;
  }
};
```

### Retry Logic

```typescript
const retryConfig = {
  retries: 3,
  retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
  retryCondition: (error: any) => {
    // Retry on network errors and 5xx status codes
    return error.code === 'NETWORK_ERROR' || 
           (error.status >= 500 && error.status < 600);
  },
};
```

### Loading States

#### Skeleton Loader Components

```typescript
// Staff skeleton loader
const StaffCardSkeleton = () => (
  <div className="bg-gray-800/30 rounded-2xl p-5 border border-gray-700/50 animate-pulse">
    <div className="flex items-start justify-between mb-4">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-gray-700 rounded-xl"></div>
        <div>
          <div className="h-4 bg-gray-700 rounded w-24 mb-2"></div>
          <div className="h-3 bg-gray-700 rounded w-16"></div>
        </div>
      </div>
    </div>
    {/* Additional skeleton elements */}
  </div>
);

// Statistics skeleton loader
const StatCardSkeleton = () => (
  <div className="bg-gray-800/30 rounded-xl p-4 animate-pulse">
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 bg-gray-700 rounded-lg"></div>
      <div>
        <div className="h-4 bg-gray-700 rounded w-8 mb-1"></div>
        <div className="h-3 bg-gray-700 rounded w-12"></div>
      </div>
    </div>
  </div>
);
```

## Performance Optimization

### Caching Strategy

- **Query Caching**: React Query automatic caching with configurable stale times
- **Background Updates**: Automatic refetching when data becomes stale
- **Optimistic Updates**: Immediate UI updates for mutations with rollback on failure
- **Request Deduplication**: Automatic deduplication of identical requests

### Search and Filter Optimization

```typescript
// Debounced search hook
const useDebouncedSearch = (value: string, delay: number) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

// Usage in component
const debouncedSearchTerm = useDebouncedSearch(searchTerm, 300);
```

### Pagination Strategy

```typescript
// Infinite query for large datasets
const useInfiniteStaff = (gymId: string, filters: StaffFilters) => {
  return api.gym.staff.getStaff.useInfiniteQuery(
    {
      gymId,
      ...filters,
      limit: 20,
    },
    {
      getNextPageParam: (lastPage) => 
        lastPage.data.hasMore ? lastPage.data.offset + 20 : undefined,
    }
  );
};
```

## Testing Strategy

### Unit Tests

- **Hook Testing**: Test custom hooks with React Testing Library
- **Component Testing**: Test component behavior with mocked API responses
- **Error Handling**: Test error scenarios and recovery mechanisms
- **Loading States**: Verify skeleton loaders and loading indicators

### Integration Tests

- **API Integration**: Test actual API calls with test database
- **Data Flow**: Test complete data flow from API to UI
- **Filter/Search**: Test filter and search functionality end-to-end
- **Performance**: Test caching and optimization strategies

### Mock Strategies

```typescript
// Mock tRPC for testing
const mockTRPC = {
  gym: {
    staff: {
      getStaff: {
        useQuery: jest.fn(),
      },
      getStaffStats: {
        useQuery: jest.fn(),
      },
    },
  },
};
```

## Migration Strategy

### Phase 1: Core Integration
1. Replace mock data with API calls in each component
2. Implement basic loading states and error handling
3. Add React Query for caching and synchronization

### Phase 2: Enhanced Features
1. Add advanced filtering and search capabilities
2. Implement optimistic updates for mutations
3. Add infinite scrolling for large datasets

### Phase 3: Performance Optimization
1. Optimize caching strategies based on usage patterns
2. Implement advanced error recovery mechanisms
3. Add performance monitoring and analytics

### Rollback Plan
- Feature flags to switch between mock and real data
- Gradual rollout with monitoring
- Quick rollback capability if issues arise

## Security Considerations

### Data Access Control
- Verify gym access permissions before displaying data
- Implement proper role-based access control
- Sanitize user inputs for search and filters

### API Security
- Use existing tRPC authentication middleware
- Validate all input parameters on the server side
- Implement rate limiting for API endpoints

### Client-Side Security
- Avoid exposing sensitive data in client-side code
- Implement proper error message sanitization
- Use secure storage for any cached sensitive data