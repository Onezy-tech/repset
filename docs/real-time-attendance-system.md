# Real-time Attendance System Implementation

## Overview

This document describes the implementation of the real-time attendance status synchronization system for the staff attendance tracking feature. The system provides automatic polling and WebSocket-based real-time updates to ensure data consistency between the staff panel and admin dashboard.

## Architecture

### Components

1. **Real-time Attendance Library** (`src/lib/realtime-attendance.ts`)
   - Core real-time event management
   - Cache invalidation strategies
   - Event broadcasting utilities

2. **Real-time Attendance Service** (`src/server/services/gym/staff/realtimeAttendanceService.ts`)
   - Enhanced attendance operations with real-time synchronization
   - Wraps existing attendance service functions
   - Triggers real-time events on attendance changes

3. **Real-time Attendance Hook** (`src/hooks/useRealtimeAttendance.ts`)
   - React hook for WebSocket connections
   - Automatic polling fallback
   - Query invalidation management

4. **Updated Components**
   - AttendanceOverview: Real-time statistics updates
   - CheckInOut: Live status synchronization
   - AttendanceHistory: Automatic data refresh
   - RealtimeAttendanceStatus: Admin dashboard live view

## Features Implemented

### 1. Automatic Polling (30-second intervals)

- **Staff Panel**: Polls attendance status, statistics, and history
- **Admin Dashboard**: Polls live attendance status for all staff
- **Fallback Mechanism**: Automatically enables when WebSocket is unavailable
- **Smart Polling**: Disables when WebSocket connection is active

```typescript
// Example: Automatic polling with WebSocket fallback
const { data: attendanceStats } = api.gym.staffAttendance.getAttendanceStats.useQuery(
  { gymId, period: 'today' },
  {
    refetchInterval: realtimeState.isConnected ? false : 30000, // 30 seconds
    refetchIntervalInBackground: true,
  }
);
```

### 2. Cache Invalidation Strategies

- **Staff-specific Cache**: Invalidates individual staff attendance data
- **Admin Cache**: Invalidates gym-wide attendance summaries
- **Selective Invalidation**: Only clears relevant cache entries
- **TTL Management**: Automatic cleanup of expired cache entries

```typescript
// Cache invalidation on attendance events
await realtimeManager.handleCheckIn(staffId, gymId, {
  checkInTime: result.checkInTime!,
  staffName: staffProfile?.user.name || 'Unknown Staff'
});
```

### 3. WebSocket Integration

- **Server-Sent Events**: Uses existing `/api/realtime` endpoint
- **Event Types**: ATTENDANCE_UPDATE, STATS_UPDATE, SYNC_REQUEST
- **Connection Management**: Automatic reconnection on failures
- **Keep-alive**: 30-second ping mechanism

```typescript
// WebSocket event handling
eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  
  switch (data.event) {
    case 'ATTENDANCE_UPDATE':
      // Invalidate relevant queries
      utils.gym.staffAttendance.getCurrentStatus.invalidate({ gymId });
      break;
  }
};
```

### 4. Data Consistency

- **Optimistic Updates**: UI updates immediately, syncs with server
- **Conflict Resolution**: Server state takes precedence
- **Sync Timestamps**: Tracks last synchronization time
- **Error Recovery**: Automatic retry mechanisms

## API Endpoints

### Enhanced Attendance Router

New endpoints added to `src/server/api/routers/gym/staff/attendanceRouter.ts`:

- `syncAttendanceUpdates`: Get attendance changes since timestamp
- `triggerSync`: Manually trigger synchronization
- `getLiveStatus`: Get real-time attendance status for admin

### Real-time Events

Event types broadcast through WebSocket:

```typescript
interface AttendanceUpdateEvent {
  type: 'ATTENDANCE_UPDATE';
  data: {
    staffId: string;
    gymId: string;
    status: 'CHECKED_IN' | 'CHECKED_OUT' | 'ON_BREAK' | 'BREAK_ENDED';
    timestamp: Date;
    // ... additional fields
  };
}
```

## Usage Examples

### Staff Panel Integration

```typescript
// In staff attendance components
const realtimeState = useStaffRealtimeAttendance(gymId);

// Connection status indicator
{realtimeState.isConnected && (
  <div className="text-green-400">
    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
    Real-time updates active
  </div>
)}
```

### Admin Dashboard Integration

```typescript
// In admin dashboard
const realtimeState = useAdminRealtimeAttendance(gymId);

// Live attendance status
const { data: liveStatus } = api.gym.staffAttendance.getLiveStatus.useQuery(
  { gymId },
  {
    refetchInterval: realtimeState.isConnected ? false : 30000,
  }
);
```

## Performance Considerations

### Cache Management

- **Memory Usage**: In-memory cache with TTL cleanup
- **Cache Keys**: Structured naming for efficient invalidation
- **Cleanup Interval**: 5-minute automatic cleanup cycle

### WebSocket Optimization

- **Connection Pooling**: Reuses connections per gym/user
- **Event Filtering**: Only relevant events trigger updates
- **Bandwidth**: Minimal payload sizes for events

### Polling Efficiency

- **Smart Intervals**: Adjusts based on connection status
- **Background Refresh**: Continues when tab is inactive
- **Error Handling**: Exponential backoff on failures

## Error Handling

### Connection Failures

- **Automatic Reconnection**: 5-second delay after WebSocket errors
- **Fallback to Polling**: Seamless transition when WebSocket fails
- **User Feedback**: Visual indicators for connection status

### Data Synchronization Errors

- **Retry Mechanisms**: Automatic retry with exponential backoff
- **Manual Sync**: User-triggered synchronization option
- **Error Notifications**: Toast messages for critical failures

## Testing

### Unit Tests

- Cache invalidation logic
- Event broadcasting
- Real-time manager functionality

### Integration Tests

- Complete check-in/out flow with real-time updates
- WebSocket connection handling
- API endpoint functionality

### Performance Tests

- Cache cleanup efficiency
- Multiple simultaneous operations
- Memory usage under load

## Configuration

### Environment Variables

```env
# WebSocket configuration (uses existing realtime endpoint)
REALTIME_ENDPOINT=/api/realtime

# Polling intervals (milliseconds)
ATTENDANCE_POLL_INTERVAL=30000
ADMIN_POLL_INTERVAL=30000

# Cache TTL (minutes)
ATTENDANCE_CACHE_TTL=5
STATS_CACHE_TTL=5
```

### Feature Flags

- `enableWebSocket`: Enable/disable WebSocket connections
- `enablePolling`: Enable/disable automatic polling
- `pollingInterval`: Customize polling frequency

## Monitoring

### Metrics Tracked

- WebSocket connection success/failure rates
- Cache hit/miss ratios
- Polling frequency and success rates
- Real-time event delivery latency

### Logging

- Connection establishment/termination
- Cache invalidation events
- Synchronization operations
- Error conditions and recovery

## Future Enhancements

### Planned Features

1. **Push Notifications**: Mobile push for attendance events
2. **Offline Support**: Queue operations when offline
3. **Advanced Caching**: Redis integration for production
4. **Analytics**: Real-time attendance analytics dashboard

### Scalability Improvements

1. **Horizontal Scaling**: Multi-instance WebSocket support
2. **Database Optimization**: Read replicas for polling queries
3. **CDN Integration**: Static asset optimization
4. **Load Balancing**: WebSocket connection distribution

## Troubleshooting

### Common Issues

1. **WebSocket Connection Fails**
   - Check network connectivity
   - Verify realtime endpoint availability
   - Review browser console for errors

2. **Polling Not Working**
   - Verify API endpoint accessibility
   - Check authentication status
   - Review query enablement conditions

3. **Cache Not Invalidating**
   - Check real-time manager integration
   - Verify event broadcasting
   - Review cache key generation

### Debug Tools

- Browser DevTools Network tab for WebSocket inspection
- React Query DevTools for cache state
- Console logging for real-time events
- Performance profiler for optimization

## Conclusion

The real-time attendance system provides a robust, scalable solution for synchronizing attendance data between staff panels and admin dashboards. With automatic polling fallback, intelligent caching, and comprehensive error handling, it ensures reliable real-time updates while maintaining optimal performance.