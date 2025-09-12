# tRPC Timeout Error Fixes

## Issues Addressed

The application was experiencing timeout errors with tRPC calls, specifically:
- `TimeoutError: signal timed out` in provider.tsx
- Gym access checks timing out in useGymAccess.ts
- Workout data fetching timing out

## Changes Made

### 1. tRPC Provider Optimizations (`src/trpc/provider.tsx`)

- **Reduced timeout from 30s to 10s** for better user experience
- **Enhanced retry logic** to avoid retrying timeout errors
- **Added timeout event reporting** for development debugging
- **Improved error messages** for timeout scenarios

### 2. Database Query Optimization (`src/server/services/gym/findGymById.ts`)

- **Added database query timeout** (8 seconds) to prevent hanging queries
- **Optimized query selects** to reduce data transfer
- **Limited userRoles to 100 records** to prevent large dataset issues
- **Used selective field queries** instead of full includes

### 3. Hook Improvements

#### useGymAccess (`src/hooks/useGymAccess.ts`)
- **Added caching configuration** (2min stale, 5min cache)
- **Enhanced error handling** for timeout scenarios
- **User-friendly timeout error messages**

#### useEnhancedWorkoutData (`src/hooks/useEnhancedWorkoutData.ts`)
- **Disabled timeout error retries** (they're likely to timeout again)
- **Faster retry delays** for better responsiveness
- **Reduced retry attempts** from 3 to 2

### 4. UI Components

#### TimeoutRecovery Component (`src/components/common/TimeoutRecovery.tsx`)
- **Specialized timeout error UI** with helpful tips
- **Retry and refresh actions**
- **User-friendly explanations** for timeout issues

#### Workout Page Updates (`src/app/[gymId]/member/me/workouts/page.tsx`)
- **Integrated TimeoutRecovery component** for timeout errors
- **Fixed unused variable warnings**
- **Added tRPC client debugging** in development

### 5. Development Tools

#### Timeout Monitor (`src/components/debug/TimeoutMonitor.tsx`)
- **Real-time timeout tracking** in development
- **Visual timeout event counter**
- **Detailed timeout information** (URL, duration, error)

#### Timeout Handler Utilities (`src/lib/timeout-handler.ts`)
- **Reusable timeout handling functions**
- **Promise wrapper with timeout and retry logic**
- **Error formatting utilities**

### 6. Global Layout Updates (`src/app/layout.tsx`)
- **Added TimeoutMonitor** for development debugging

## Key Improvements

### Performance
- ✅ Reduced timeout from 30s to 10s
- ✅ Optimized database queries with selective fields
- ✅ Added query-level timeouts (8s for DB queries)
- ✅ Limited large dataset queries (userRoles capped at 100)

### User Experience
- ✅ Better error messages for timeout scenarios
- ✅ Specialized timeout recovery UI with helpful tips
- ✅ Faster retry mechanisms
- ✅ No retry on timeout errors (prevents endless loops)

### Developer Experience
- ✅ Real-time timeout monitoring in development
- ✅ Detailed timeout event logging
- ✅ Reusable timeout handling utilities
- ✅ Fixed linting warnings

## Testing Recommendations

1. **Test timeout scenarios** by throttling network connection
2. **Verify database query performance** with large datasets
3. **Check timeout recovery UI** functionality
4. **Monitor timeout events** in development environment
5. **Test retry mechanisms** with intermittent network issues

## Monitoring

In development mode, the TimeoutMonitor component will:
- Track all timeout events
- Display them in a floating panel
- Show URL, duration, and error details
- Help identify problematic endpoints

## Next Steps

1. **Monitor timeout frequency** after deployment
2. **Consider implementing request queuing** for high-traffic scenarios
3. **Add server-side timeout monitoring** for API endpoints
4. **Implement progressive loading** for large datasets
5. **Consider adding offline support** for critical features

## Configuration

The timeout settings can be adjusted in:
- `src/trpc/provider.tsx` - Client-side fetch timeout (currently 10s)
- `src/server/services/gym/findGymById.ts` - Database query timeout (currently 8s)
- `src/lib/timeout-handler.ts` - Default timeout config (currently 10s)