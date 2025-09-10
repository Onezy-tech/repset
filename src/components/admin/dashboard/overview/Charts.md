# Charts Component - Dynamic Data Integration

## Overview
The Charts component has been updated to integrate with real data from the database through tRPC endpoints, replacing the previous hardcoded dummy data.

## Features

### Dynamic Data Loading
- Uses `api.gym.adminDashboard.getChartData.useQuery` to fetch real chart data
- Automatically refetches when chart type or time range changes
- Implements proper caching with 15-minute stale time and 30-minute cache time

### Chart Types
1. **Revenue Trends** - Area chart showing revenue over time
2. **Member Growth** - Bar chart showing new members vs churned members
3. **Attendance Patterns** - Line chart showing attendance counts over time

### Time Range Selection
- 7 Days (daily data points)
- 30 Days (daily data points)
- 90 Days (weekly data points)
- 1 Year (monthly data points)

### State Management
- Loading states with spinner and disabled controls
- Error states with retry functionality
- Empty states when no data is available
- Proper error handling for different HTTP status codes

### UI/UX Improvements
- Time period selector with visual feedback
- Refresh button with loading animation
- Responsive design for mobile and desktop
- Maintains existing animations and styling

## Props
```typescript
interface ChartsProps {
  gymId: string; // Required gym ID for data filtering
}
```

## Data Format
The component expects data in the format returned by the `getChartData` service:
```typescript
interface ChartDataResponse {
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
```

## Error Handling
- Network errors: Retry up to 2 times with exponential backoff
- 4xx errors: No retry (client errors)
- Display user-friendly error messages with retry button
- Graceful fallback to empty state when no data is available

## Performance Considerations
- Efficient caching strategy to minimize API calls
- Disabled refetch on window focus for charts
- Optimized re-renders using proper dependency arrays
- Loading states prevent multiple simultaneous requests