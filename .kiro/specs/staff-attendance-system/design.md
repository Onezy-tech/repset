# Design Document

## Overview

This design transforms the existing staff attendance UI components from displaying hardcoded data to a fully functional system integrated with the existing database and API infrastructure. The implementation leverages the existing StaffAttendance model, attendance service layer, and tRPC routers while following the established architecture patterns.

The system builds upon the existing components:
- AttendanceHeader.tsx (time display and export functionality)
- AttendanceOverview.tsx (statistics display)
- CheckInOut.tsx (check-in/out functionality with partial API integration)
- AttendanceHistory.tsx (historical data display)

## Architecture

### Current State Analysis

**Existing Infrastructure:**
- Database: StaffAttendance model with comprehensive fields (checkInTime, checkOutTime, totalHours, etc.)
- API: attendanceRouter.ts with check-in/out endpoints and data fetching
- Service: attendanceService.ts with business logic functions
- Components: UI components with hardcoded data and partial API integration

**Issues Identified:**
1. AttendanceOverview displays static statistics instead of real data
2. AttendanceHistory shows hardcoded records instead of fetching from database
3. Break time tracking is UI-only without backend persistence
4. Statistics calculations are not connected to actual attendance data
5. Real-time updates are not implemented

### Component Architecture

```mermaid
graph TD
    A[AttendancePage] --> B[AttendanceHeader]
    A --> C[AttendanceOverview]
    A --> D[CheckInOut]
    A --> E[AttendanceHistory]
    
    C --> F[Real-time Stats API]
    D --> G[Check-in/out API]
    D --> H[Break Tracking API]
    E --> I[History API]
    
    F --> J[attendanceService]
    G --> J
    H --> J
    I --> J
    
    J --> K[StaffAttendance Model]
    J --> L[Cache Layer]
```

### API Layer Design

**Enhanced tRPC Router Structure:**
```typescript
// src/server/api/routers/gym/staff/enhancedStaffRouter.ts
export const enhancedStaffRouter = router({
  // Existing endpoints (already implemented)
  checkIn: protectedProcedure.input(checkInSchema).mutation(checkInHandler),
  checkOut: protectedProcedure.input(checkOutSchema).mutation(checkOutHandler),
  getCurrentAttendanceStatus: protectedProcedure.input(statusSchema).query(statusHandler),
  
  // New endpoints to implement
  getAttendanceStats: protectedProcedure
    .input(z.object({ gymId: z.string(), period: z.enum(['today', 'week', 'month']) }))
    .query(getAttendanceStatsHandler),
    
  getAttendanceHistory: protectedProcedure
    .input(z.object({ gymId: z.string(), period: z.enum(['week', 'month', 'quarter']) }))
    .query(getAttendanceHistoryHandler),
    
  startBreak: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .mutation(startBreakHandler),
    
  endBreak: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .mutation(endBreakHandler),
});
```

### Service Layer Design

**Enhanced Attendance Service Functions:**
```typescript
// src/server/services/gym/staff/attendanceService.ts

// New functions to implement
export async function getStaffAttendanceStats(
  ctx: ServiceContext,
  staffId: string,
  gymId: string,
  period: 'today' | 'week' | 'month'
): Promise<AttendanceStats> {
  // Calculate real-time statistics from database
  // Return: todayHours, weekHours, monthHours, attendanceRate, trends
}

export async function getStaffAttendanceHistory(
  ctx: ServiceContext,
  staffId: string,
  gymId: string,
  period: 'week' | 'month' | 'quarter'
): Promise<AttendanceRecord[]> {
  // Fetch historical attendance records with proper filtering
  // Return: formatted attendance records with status, hours, etc.
}

export async function startStaffBreak(
  ctx: ServiceContext,
  staffId: string,
  gymId: string
): Promise<BreakSession> {
  // Record break start time in database or cache
  // Update attendance status to "ON_BREAK"
}

export async function endStaffBreak(
  ctx: ServiceContext,
  staffId: string,
  gymId: string
): Promise<BreakSession> {
  // Calculate break duration and update records
  // Resume normal attendance tracking
}
```

### Data Models

**Break Tracking Implementation:**
Since break tracking is not in the current StaffAttendance model, we'll implement it using:
1. **Cache-based approach**: Store break sessions in Redis/memory cache for active breaks
2. **JSON field approach**: Use the existing `notes` field or add break data to a JSON field
3. **Separate model approach**: Create a StaffBreakSession model if needed

**Recommended Approach - Cache-based:**
```typescript
interface BreakSession {
  staffId: string;
  gymId: string;
  startTime: Date;
  endTime?: Date;
  duration?: number; // in minutes
  isActive: boolean;
}

// Store in cache with key: `break:${staffId}:${gymId}:${date}`
```

### Component Integration Design

**1. AttendanceOverview Component:**
```typescript
// Replace hardcoded stats with real API data
const { data: stats } = api.gym.enhancedStaff.getAttendanceStats.useQuery({
  gymId,
  period: 'today'
});

// Calculate trends and display real-time data
const statsData = [
  {
    label: 'Today\'s Hours',
    value: stats?.todayHours?.toFixed(1) || '0',
    change: stats?.todayTrend || '+0',
    // ... other real data
  }
];
```

**2. AttendanceHistory Component:**
```typescript
// Replace hardcoded data with API calls
const { data: attendanceHistory } = api.gym.enhancedStaff.getAttendanceHistory.useQuery({
  gymId,
  period: selectedPeriod
});

// Display real attendance records with proper status mapping
```

**3. CheckInOut Component Enhancement:**
```typescript
// Add break tracking functionality
const startBreakMutation = api.gym.enhancedStaff.startBreak.useMutation({
  onSuccess: () => {
    setIsOnBreak(true);
    setBreakTime(new Date());
    refetchStatus();
  }
});

const endBreakMutation = api.gym.enhancedStaff.endBreak.useMutation({
  onSuccess: (data) => {
    setIsOnBreak(false);
    setBreakTime(null);
    // Update total break time for the day
    refetchStatus();
  }
});
```

## Components and Interfaces

### Enhanced API Interfaces

```typescript
// Types for attendance statistics
interface AttendanceStats {
  todayHours: number;
  weekHours: number;
  monthHours: number;
  attendanceRate: number;
  trends: {
    todayTrend: string;
    weekTrend: string;
    monthTrend: string;
    rateTrend: string;
  };
  breakTime: {
    todayTotal: number; // minutes
    currentBreak?: {
      startTime: Date;
      duration: number;
    };
  };
}

// Types for attendance history
interface AttendanceRecord {
  id: string;
  date: Date;
  day: string;
  checkInTime?: Date;
  checkOutTime?: Date;
  totalHours: number;
  breakTime: number; // in hours
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'SICK_LEAVE' | 'CASUAL_LEAVE';
  notes?: string;
}

// Types for break tracking
interface BreakSession {
  id: string;
  staffId: string;
  gymId: string;
  startTime: Date;
  endTime?: Date;
  duration: number; // in minutes
  isActive: boolean;
}
```

### Component State Management

**Real-time Updates Strategy:**
1. **Polling approach**: Refresh attendance status every 30 seconds
2. **WebSocket approach**: Use existing real-time infrastructure for live updates
3. **Optimistic updates**: Update UI immediately, sync with server

**Recommended Approach - Polling with Optimistic Updates:**
```typescript
// Auto-refresh attendance status
const { data: attendanceStatus, refetch } = api.gym.enhancedStaff.getCurrentAttendanceStatus.useQuery(
  { gymId },
  { 
    enabled: !!gymId,
    refetchInterval: 30000, // 30 seconds
    refetchIntervalInBackground: true
  }
);
```

## Data Models

### Database Schema Utilization

**Existing StaffAttendance Model Fields:**
- `checkInTime`, `checkOutTime`: For basic time tracking
- `totalHours`, `regularHours`, `overtimeHours`: For hour calculations
- `attendanceStatus`: For status tracking
- `notes`: For additional information and break tracking data

**Break Tracking Data Structure:**
```json
{
  "breaks": [
    {
      "startTime": "2024-01-15T10:30:00Z",
      "endTime": "2024-01-15T10:45:00Z",
      "duration": 15
    }
  ],
  "totalBreakTime": 15
}
```

### Cache Strategy

**Cache Keys:**
- `attendance:stats:${staffId}:${gymId}:${date}` - Daily statistics
- `attendance:break:${staffId}:${gymId}:${date}` - Active break sessions
- `attendance:history:${staffId}:${gymId}:${period}` - Historical data

**Cache TTL:**
- Statistics: 5 minutes
- Break sessions: Until end of day
- History: 30 minutes

## Error Handling

### API Error Handling

```typescript
// Service layer error handling
export async function getStaffAttendanceStats(ctx: ServiceContext, input: StatsInput) {
  return await withServiceErrorHandling(
    async () => {
      // Validate permissions
      await validateStaffAccess(ctx, input.gymId);
      
      // Business logic
      const stats = await calculateAttendanceStats(ctx, input);
      return stats;
    },
    {
      operationName: 'getStaffAttendanceStats',
      userId: ctx.user?.id,
      context: { gymId: input.gymId }
    }
  );
}
```

### Component Error Handling

```typescript
// Component-level error boundaries
export default function AttendanceOverview() {
  const { data: stats, error, isLoading } = api.gym.enhancedStaff.getAttendanceStats.useQuery(
    { gymId, period: 'today' },
    {
      retry: (failureCount, error) => {
        return failureCount < 3 && error.data?.code !== 'FORBIDDEN';
      },
      onError: (error) => {
        toast.error('Failed to load attendance statistics');
      }
    }
  );

  if (isLoading) return <AttendanceOverviewSkeleton />;
  if (error) return <AttendanceOverviewError error={error} />;
  
  return <AttendanceStatsDisplay stats={stats} />;
}
```

## Testing Strategy

### Unit Tests
- Service functions for statistics calculations
- Break time tracking logic
- Data transformation utilities
- Permission validation functions

### Integration Tests
- API endpoints with database operations
- Cache integration and invalidation
- Real-time update mechanisms
- Error handling scenarios

### Component Tests
- UI component rendering with real data
- User interaction flows (check-in/out, breaks)
- Error state handling
- Loading state management

### End-to-End Tests
- Complete attendance workflow
- Multi-day attendance tracking
- Break time calculations
- Statistics accuracy validation

**Test Structure:**
```
src/__tests__/
├── services/
│   └── attendance/
│       ├── attendanceStats.test.ts
│       ├── breakTracking.test.ts
│       └── attendanceHistory.test.ts
├── api/
│   └── staff/
│       └── enhancedStaffRouter.test.ts
└── components/
    └── staff/
        └── attendance/
            ├── AttendanceOverview.test.tsx
            ├── CheckInOut.test.tsx
            └── AttendanceHistory.test.tsx
```

This design provides a comprehensive solution that transforms the existing UI components into a fully functional attendance system while maintaining consistency with the established architecture patterns and ensuring robust error handling and testing coverage.