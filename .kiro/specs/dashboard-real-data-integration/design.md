# Design Document

## Overview

This design outlines the implementation of real data integration for the admin dashboard components (KPICards, Charts, and ActivityFeed). The solution will replace hardcoded dummy data with actual database queries following the existing tRPC architecture pattern. The design focuses on creating efficient, gym-scoped data services that provide real-time insights into gym performance metrics.

## Architecture

### High-Level Architecture

```
AdminDashboard Component
├── KPICards Component → tRPC → Admin Dashboard Service → Database
├── Charts Component → tRPC → Admin Dashboard Service → Database  
└── ActivityFeed Component → tRPC → Admin Dashboard Service → Database
```

### Data Flow

1. **Component Layer**: Dashboard components use tRPC hooks to fetch data
2. **API Layer**: tRPC routers handle requests and validation
3. **Service Layer**: Business logic for data aggregation and calculations
4. **Database Layer**: Prisma queries to fetch raw data

### Security & Authorization

- All endpoints use `gymProcedure` to ensure gym-scoped access
- Data is filtered by `gymId` from URL parameters
- User permissions are validated through existing middleware

## Components and Interfaces

### 1. tRPC Router Structure

**New Router**: `src/server/api/routers/gym/dashboard/adminDashboard.ts`

```typescript
export const adminDashboardRouter = router({
  getKPIs: gymProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => {
      return await getAdminKPIs(ctx, input.gymId);
    }),
    
  getChartData: gymProcedure
    .input(z.object({ 
      gymId: z.string(),
      chartType: z.enum(['revenue', 'members', 'attendance']),
      timeRange: z.enum(['7d', '30d', '90d', '1y']).default('30d')
    }))
    .query(async ({ ctx, input }) => {
      return await getChartData(ctx, input);
    }),
    
  getActivityFeed: gymProcedure
    .input(z.object({ 
      gymId: z.string(),
      limit: z.number().min(1).max(50).default(20)
    }))
    .query(async ({ ctx, input }) => {
      return await getActivityFeed(ctx, input);
    })
});
```

### 2. Service Layer Functions

**Location**: `src/server/services/gym/dashboard/`

#### KPI Service (`adminKPIs.ts`)
```typescript
export interface AdminKPIs {
  totalMembers: {
    value: number;
    change: number;
    changeType: 'positive' | 'negative';
  };
  monthlyRevenue: {
    value: number;
    change: number;
    changeType: 'positive' | 'negative';
  };
  activeSubscriptions: {
    value: number;
    change: number;
    changeType: 'positive' | 'negative';
  };
  todayAttendance: {
    value: number;
    change: number;
    changeType: 'positive' | 'negative';
  };
}

export async function getAdminKPIs(
  ctx: ServiceContext, 
  gymId: string
): Promise<AdminKPIs>
```

#### Chart Data Service (`chartData.ts`)
```typescript
export interface ChartDataResponse {
  chartType: 'revenue' | 'members' | 'attendance';
  data: Array<{
    period: string;
    [key: string]: string | number;
  }>;
  metadata: {
    totalPeriods: number;
    dataAvailable: boolean;
    lastUpdated: Date;
  };
}

export async function getChartData(
  ctx: ServiceContext,
  input: { gymId: string; chartType: string; timeRange: string }
): Promise<ChartDataResponse>
```

#### Activity Feed Service (`activityFeed.ts`)
```typescript
export interface ActivityItem {
  id: string;
  type: 'member_join' | 'payment' | 'class_booking' | 'staff_action' | 'maintenance' | 'milestone';
  title: string;
  description: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export async function getActivityFeed(
  ctx: ServiceContext,
  input: { gymId: string; limit: number }
): Promise<ActivityItem[]>
```

### 3. Component Updates

#### KPICards Component
- Replace hardcoded `kpis` array with tRPC query
- Add loading states and error handling
- Maintain existing UI structure and animations

#### Charts Component  
- Replace hardcoded chart data with tRPC queries
- Implement dynamic data loading based on selected chart type
- Add empty states for insufficient data
- Maintain existing chart switching functionality

#### ActivityFeed Component
- Replace hardcoded `activities` array with tRPC query
- Add real-time refresh capability
- Implement pagination for large activity lists
- Maintain existing UI animations and interactions

## Data Models

### Database Queries Required

#### 1. Member Statistics
```sql
-- Total members (active subscriptions)
SELECT COUNT(*) FROM GymSubscription 
WHERE planId IN (SELECT id FROM GymPlan WHERE gymId = ?)
AND status = 'ACTIVE'

-- Member growth (new subscriptions by period)
SELECT DATE_TRUNC('month', startDate) as month, COUNT(*) as new_members
FROM GymSubscription gs
JOIN GymPlan gp ON gs.planId = gp.id
WHERE gp.gymId = ? AND startDate >= ?
GROUP BY DATE_TRUNC('month', startDate)
```

#### 2. Revenue Statistics
```sql
-- Monthly revenue
SELECT SUM(amount) FROM Payment p
JOIN GymSubscription gs ON p.gymSubscriptionId = gs.id
JOIN GymPlan gp ON gs.planId = gp.id
WHERE gp.gymId = ? AND p.status = 'CAPTURED'
AND p.createdAt >= DATE_TRUNC('month', CURRENT_DATE)

-- Revenue trends by period
SELECT DATE_TRUNC('month', p.createdAt) as month, SUM(p.amount) as revenue
FROM Payment p
JOIN GymSubscription gs ON p.gymSubscriptionId = gs.id  
JOIN GymPlan gp ON gs.planId = gp.id
WHERE gp.gymId = ? AND p.status = 'CAPTURED'
GROUP BY DATE_TRUNC('month', p.createdAt)
```

#### 3. Attendance Statistics
```sql
-- Today's attendance
SELECT COUNT(DISTINCT userId) FROM Attendance
WHERE gymId = ? AND DATE(checkInAt) = CURRENT_DATE

-- Attendance patterns by time and day
SELECT 
  EXTRACT(hour FROM checkInAt) as hour,
  EXTRACT(dow FROM checkInAt) as day_of_week,
  COUNT(*) as count
FROM Attendance
WHERE gymId = ? AND checkInAt >= ?
GROUP BY EXTRACT(hour FROM checkInAt), EXTRACT(dow FROM checkInAt)
```

#### 4. Activity Feed Data
```sql
-- Recent member registrations
SELECT 'member_join' as type, u.name, gs.createdAt
FROM GymSubscription gs
JOIN MemberProfile mp ON gs.memberProfileId = mp.id
JOIN User u ON mp.userId = u.id
JOIN GymPlan gp ON gs.planId = gp.id
WHERE gp.gymId = ?

-- Recent payments
SELECT 'payment' as type, p.amount, p.createdAt, u.name
FROM Payment p
JOIN User u ON p.userId = u.id
WHERE p.gymId = ? AND p.status = 'CAPTURED'

-- Recent attendance
SELECT 'attendance' as type, u.name, a.checkInAt
FROM Attendance a
JOIN User u ON a.userId = u.id
WHERE a.gymId = ?
```

### Data Aggregation Logic

#### KPI Calculations
1. **Total Members**: Count of active gym subscriptions
2. **Monthly Revenue**: Sum of captured payments in current month
3. **Active Subscriptions**: Count of non-expired subscriptions
4. **Today's Attendance**: Unique check-ins for current date

#### Change Calculations
- Compare current period with previous period (month-over-month)
- Calculate percentage change: `((current - previous) / previous) * 100`
- Determine change type based on positive/negative result

#### Chart Data Processing
- **Revenue Charts**: Aggregate payments by time period
- **Member Growth**: Track new subscriptions and churn
- **Attendance Heatmap**: Group check-ins by hour and day of week

## Error Handling

### Service Layer Error Handling
```typescript
export async function getAdminKPIs(ctx: ServiceContext, gymId: string) {
  return await withServiceErrorHandling(
    async () => {
      // Validate gym access
      await validateGymAccess(ctx, gymId);
      
      // Fetch and calculate KPIs
      const kpis = await calculateKPIs(ctx.prisma, gymId);
      
      return kpis;
    },
    {
      operationName: 'getAdminKPIs',
      userId: ctx.user.id,
      context: { gymId }
    }
  );
}
```

### Component Error Handling
- Display error states with retry options
- Fallback to previous data when available
- Show appropriate messages for different error types
- Maintain UI stability during error conditions

### Loading States
- Skeleton loaders for KPI cards
- Chart loading indicators
- Activity feed shimmer effects
- Progressive data loading for better UX

## Testing Strategy

### Unit Tests
- Service layer functions with mock data
- KPI calculation logic
- Data transformation functions
- Error handling scenarios

### Integration Tests
- tRPC endpoint functionality
- Database query accuracy
- Component data flow
- Error boundary behavior

### Performance Tests
- Query execution time monitoring
- Large dataset handling
- Concurrent user scenarios
- Memory usage optimization

## Performance Considerations

### Database Optimization
- Add indexes for frequently queried columns:
  - `GymSubscription(planId, status, startDate)`
  - `Payment(gymId, status, createdAt)`
  - `Attendance(gymId, checkInAt)`
  - `User(createdAt)`

### Caching Strategy
- Implement React Query caching for dashboard data
- Set appropriate stale times based on data freshness needs:
  - KPIs: 5 minutes
  - Charts: 15 minutes  
  - Activity Feed: 1 minute

### Query Optimization
- Use Prisma `select` to fetch only required fields
- Implement pagination for large datasets
- Batch related queries where possible
- Use database aggregation functions instead of application-level calculations

### Real-time Updates
- Consider implementing WebSocket connections for live activity feed
- Use optimistic updates for immediate UI feedback
- Implement background refresh for critical metrics

## Migration Strategy

### Phase 1: Service Layer Implementation
1. Create service functions with comprehensive error handling
2. Implement tRPC routers with proper validation
3. Add database indexes for performance
4. Write unit tests for service functions

### Phase 2: Component Integration
1. Update KPICards component to use real data
2. Modify Charts component with dynamic data loading
3. Enhance ActivityFeed with real-time capabilities
4. Add loading states and error boundaries

### Phase 3: Optimization & Polish
1. Implement caching strategies
2. Add performance monitoring
3. Optimize database queries based on usage patterns
4. Enhance error handling and user feedback

### Rollback Plan
- Feature flags to toggle between dummy and real data
- Maintain existing dummy data as fallback
- Gradual rollout to monitor performance impact
- Quick revert capability if issues arise