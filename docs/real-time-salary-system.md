# Real-time Salary System Implementation

## Overview

The real-time salary system provides live synchronization of salary data between the staff panel and admin dashboard. It ensures that salary changes, payroll updates, and benefits modifications are immediately reflected across all connected clients.

## Architecture

### Components

1. **Real-time Salary Service** (`src/lib/realtime-salary.ts`)
   - Event types and data structures
   - Broadcasting functions
   - Cache invalidation service
   - Real-time manager for handling updates

2. **Real-time Salary Hook** (`src/hooks/useRealtimeSalary.ts`)
   - React hook for WebSocket connections
   - Automatic polling fallback
   - Connection management and error recovery

3. **Enhanced Salary Service** (`src/server/services/gym/staff/realtimeSalaryService.ts`)
   - Wraps existing salary service with real-time capabilities
   - Triggers real-time events on data changes
   - Handles sync operations

4. **tRPC Router Extensions** (`src/server/api/routers/gym/staff/staffSalaryRouter.ts`)
   - Added real-time sync endpoints
   - Salary updates retrieval
   - Manual sync triggers

## Event Types

### SalaryUpdateEvent
Triggered when salary-related data changes:
- Employment details updates (base salary, salary type)
- Payroll calculations
- Manual adjustments (bonuses, deductions)

### PayrollStatusUpdateEvent
Triggered when payroll status changes:
- Payroll calculated
- Payroll approved
- Payroll paid
- Status disputes

### BenefitsUpdateEvent
Triggered when benefits or deductions change:
- Benefit tags updates
- Employment benefits modifications
- Deduction policy changes

### SalarySyncEvent
Triggered for manual synchronization:
- Full data sync requests
- Timestamp-based updates

## Real-time Connection Management

### WebSocket Connection
- Uses Server-Sent Events (SSE) via `/api/realtime`
- Automatic reconnection on failure (5-second delay)
- Keep-alive pings every 30 seconds
- Proper cleanup on component unmount

### Polling Fallback
- Activates when WebSocket connection fails
- 30-second interval for data refresh
- Automatically disabled when WebSocket reconnects
- Smart query invalidation

### Cache Management
- Automatic cache invalidation on real-time events
- TTL-based cache expiration (5 minutes default)
- Selective invalidation by staff/gym
- Cleanup of expired entries every 5 minutes

## Usage Examples

### Basic Real-time Integration

```typescript
import { useStaffRealtimeSalary } from '@/hooks/useRealtimeSalary';

function SalaryComponent() {
  const gymId = 'gym-123';
  const realtimeSalary = useStaffRealtimeSalary(gymId);

  // Use in tRPC query
  const { data } = api.gym.staffSalary.getSalaryOverview.useQuery(
    { gymId },
    {
      refetchInterval: realtimeSalary.isConnected ? false : 30000,
      staleTime: 10000
    }
  );

  return (
    <div>
      <div>Status: {realtimeSalary.isConnected ? 'Connected' : 'Disconnected'}</div>
      {/* Salary data display */}
    </div>
  );
}
```

### Manual Sync Trigger

```typescript
const triggerSyncMutation = api.gym.staffSalary.triggerSync.useMutation({
  onSuccess: () => {
    toast.success('Sync completed');
  }
});

const handleSync = () => {
  triggerSyncMutation.mutate({
    gymId,
    lastSyncTimestamp: realtimeSalary.lastSyncTimestamp
  });
};
```

### Admin Dashboard Integration

```typescript
import { useAdminRealtimeSalary } from '@/hooks/useRealtimeSalary';

function AdminPayrollDashboard() {
  const realtimeSalary = useAdminRealtimeSalary(gymId);
  
  // Receives updates for all staff in the gym
  // Automatically invalidates relevant queries
}
```

## Server-side Event Triggering

### Employment Details Update

```typescript
import { SalaryRealtimeManager } from '@/lib/realtime-salary';

const realtimeManager = SalaryRealtimeManager.getInstance();

await realtimeManager.handleEmploymentDetailsUpdate(staffId, gymId, {
  baseSalary: 60000,
  salaryType: 'MONTHLY',
  staffName: 'John Doe'
});
```

### Payroll Calculation

```typescript
await realtimeManager.handlePayrollCalculated(staffId, gymId, {
  payrollId: 'payroll-123',
  yearToDateEarnings: 120000,
  bonuses: 5000,
  deductions: 2000,
  payPeriod: { start: new Date(), end: new Date() },
  staffName: 'John Doe'
});
```

## Error Handling

### Connection Errors
- Automatic reconnection attempts
- Fallback to polling mode
- User notifications for persistent failures
- Graceful degradation

### Data Sync Errors
- Retry mechanisms with exponential backoff
- Manual sync options
- Error logging and monitoring
- Cache consistency checks

## Performance Considerations

### Bandwidth Optimization
- Event-based updates (only changed data)
- Debounced notifications
- Selective cache invalidation
- Compressed event payloads

### Scalability
- Per-gym event channels
- Staff-specific subscriptions
- Connection pooling
- Memory-efficient cache management

## Security

### Access Control
- Staff can only access their own salary data
- Gym-based access verification
- Role-based event filtering
- Secure WebSocket connections

### Data Protection
- Encrypted event payloads
- Audit logging for salary access
- Rate limiting on sync endpoints
- Input validation and sanitization

## Monitoring and Debugging

### Connection Status
- Real-time connection indicators
- Error state visualization
- Sync timestamp tracking
- Performance metrics

### Debug Tools
- RealtimeSalaryDemo component for testing
- Connection status monitoring
- Manual sync triggers
- Event logging and tracing

## Integration with Existing Components

### SalaryOverview
- Real-time salary updates
- Automatic data refresh
- Connection status awareness
- Smart polling control

### PayrollHistory
- Live payroll status updates
- Real-time record additions
- Status change notifications
- Automatic list refresh

### BenefitsOverview
- Benefits change notifications
- Deduction policy updates
- Real-time benefit calculations
- Employment detail sync

## Requirements Fulfilled

✅ **5.1**: Employment details updates reflect immediately in staff panel
✅ **5.2**: New payroll calculations update staff payroll history in real-time
✅ **5.3**: Payroll status changes sync between admin and staff views
✅ **5.4**: Manual adjustments show updated amounts in staff panel
✅ **5.5**: Data sync failures show appropriate error messages and retry mechanisms

## Testing

### Unit Tests
- Cache invalidation logic
- Event broadcasting
- Connection management
- Error handling scenarios

### Integration Tests
- End-to-end real-time flow
- Admin-to-staff synchronization
- Fallback mechanism testing
- Performance under load

### Manual Testing
- Use RealtimeSalaryDemo component
- Test connection failures
- Verify data consistency
- Check error recovery

## Future Enhancements

1. **Redis Integration**: Replace in-memory cache with Redis for scalability
2. **WebSocket Clustering**: Support for multiple server instances
3. **Advanced Filtering**: More granular event subscriptions
4. **Offline Support**: Queue events for offline clients
5. **Analytics**: Real-time usage metrics and performance monitoring