# Implementation Plan

- [x] 1. Set up database indexes and service layer foundation





  - Add database indexes for dashboard query performance optimization
  - Create service context types and error handling utilities for dashboard services
  - Set up the base service directory structure for gym dashboard functionality
  - _Requirements: 5.2, 5.3_

- [x] 2. Implement KPI calculation service





  - Create `src/server/services/gym/dashboard/adminKPIs.ts` with KPI calculation functions
  - Implement database queries for total members, monthly revenue, active subscriptions, and daily attendance
  - Add percentage change calculations comparing current vs previous periods
  - Write unit tests for KPI calculation logic and edge cases
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 4.1, 4.2_

- [x] 3. Implement chart data aggregation service





  - Create `src/server/services/gym/dashboard/chartData.ts` with chart data functions
  - Implement revenue trend queries aggregating payment data by multiple time periods (weeks, months, years)
  - Implement member growth queries tracking new subscriptions and churn rates across different time ranges
  - Implement attendance pattern queries grouping check-ins by time and day with flexible period selection
  - Add dynamic time period calculation logic supporting 7d, 30d, 90d, 1y, and custom date ranges
  - Add data transformation logic to format chart data for frontend consumption with period-specific formatting
  - Write unit tests for chart data aggregation and time period calculations across all supported ranges
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 4.1, 4.2_

- [x] 4. Implement activity feed service





  - Create `src/server/services/gym/dashboard/activityFeed.ts` with activity aggregation functions
  - Implement queries for recent member registrations from GymSubscription table
  - Implement queries for recent payment transactions from Payment table
  - Implement queries for recent attendance check-ins from Attendance table
  - Add activity type classification and metadata extraction logic
  - Write unit tests for activity feed data aggregation and sorting
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2_
-

- [x] 5. Create tRPC admin dashboard router



  - Create `src/server/api/routers/gym/dashboard/adminDashboard.ts` with tRPC endpoints
  - Implement `getKPIs` endpoint with gym-scoped validation and KPI service integration
  - Implement `getChartData` endpoint with chart type validation and flexible time range support (7d, 30d, 90d, 1y, custom)
  - Implement `getActivityFeed` endpoint with pagination and limit validation
  - Add proper input validation schemas using Zod for all endpoints including time range validation
  - Write integration tests for tRPC router endpoints and error handling across all time periods
  - _Requirements: 4.3, 4.4, 5.1, 5.4_

- [x] 6. Integrate admin dashboard router into gym router





  - Update `src/server/api/routers/gym/index.ts` to include adminDashboard router
  - Verify router integration and endpoint accessibility
  - Test gym-scoped access control and permission validation
  - _Requirements: 4.3, 4.4_
-

- [x] 7. Update KPICards component with real data integration




  - Replace hardcoded KPI data with tRPC `useQuery` hook for `getKPIs` endpoint
  - Implement loading states with skeleton components for KPI cards
  - Add error handling with retry functionality and user-friendly error messages
  - Maintain existing UI animations and styling while using dynamic data
  - Add data refresh capability and appropriate cache invalidation
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 5.1, 5.5_

- [x] 8. Update Charts component with dynamic data loading





  - Replace hardcoded chart data with tRPC `useQuery` hook for `getChartData` endpoint
  - Implement dynamic data loading based on selected chart type (revenue, members, attendance)
  - Add time period selector UI (7 days, 30 days, 90 days, 1 year) with state management
  - Implement automatic chart data refresh when time period or chart type changes
  - Add loading indicators for chart data fetching and empty state handling
  - Maintain existing chart switching functionality with real data integration and time period controls
  - Add error handling for chart data loading failures across different time periods
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 5.1, 5.5_

- [x] 9. Update ActivityFeed component with real-time data





  - Replace hardcoded activity data with tRPC `useQuery` hook for `getActivityFeed` endpoint
  - Implement real-time refresh functionality with configurable intervals
  - Add loading states with shimmer effects for activity feed items
  - Maintain existing UI animations and activity type styling with dynamic data
  - Add error handling for activity feed loading failures and empty states
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 5.1, 5.5_

- [x] 10. Implement performance optimizations and caching

  - Add React Query caching configuration with appropriate stale times for dashboard data
  - Implement query optimization using Prisma select statements for minimal data fetching
  - Add database query performance monitoring and logging
  - Implement background refresh strategies for critical dashboard metrics
  - _Requirements: 5.2, 5.3, 5.4, 5.6_

- [ ] 11. Add comprehensive error handling and user feedback
  - Implement centralized error handling for all dashboard service functions
  - Add user-friendly error messages and retry mechanisms for failed data loads
  - Implement fallback data strategies when real data is unavailable
  - Add loading state management across all dashboard components
  - _Requirements: 1.6, 2.6, 3.7, 5.1, 5.6_

- [ ] 12. Write comprehensive tests for dashboard functionality
  - Write unit tests for all service layer functions with mock data scenarios
  - Write integration tests for tRPC endpoints with database interactions
  - Write component tests for dashboard components with real data integration
  - Add performance tests for dashboard query execution and rendering
  - _Requirements: 5.2, 5.3, 5.4_