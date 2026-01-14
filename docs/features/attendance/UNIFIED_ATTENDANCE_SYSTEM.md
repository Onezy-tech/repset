# Unified Attendance System

## Overview

The attendance system has been unified to work consistently across all check-in methods:
- **QR Code Check-in** - Staff scan QR codes at the gym entrance
- **Manual Check-in** - Staff use the staff panel to manually check in/out
- **Admin Management** - Admins can view and manage attendance from the staff management interface

All three methods now use the same underlying `AttendanceService` to ensure:
- Consistent duplicate detection
- Uniform working hours calculation
- Synchronized data across all interfaces
- Real-time updates to admin dashboards

## Architecture

### Core Service: `AttendanceService`

Located at: `src/server/services/qr/attendanceService.ts`

This service handles:
- Check-in processing for both members and staff
- Check-out processing with automatic hours calculation
- Duplicate check-in detection
- Working hours calculation (regular + overtime)
- Attendance statistics and reporting

### Integration Points

#### 1. QR Code Check-in
**Router**: `src/server/api/routers/qrAttendance.ts`

When a staff member scans a QR code:
1. QR code signature is verified
2. User type (member/staff) is automatically detected
3. `AttendanceService.processCheckIn()` is called
4. Attendance record is created with QR code reference
5. Security audit log is created
6. Success message with check-in time is returned

**Key Features**:
- Automatic user type detection (staff vs member)
- Rate limiting to prevent abuse
- Security audit logging
- Duplicate check-in prevention

#### 2. Staff Panel Check-in
**Service**: `src/server/services/gym/staff/staffPanelIntegrationService.ts`
**Router**: `src/server/api/routers/gym/staff/attendanceRouter.ts`

When staff manually check in:
1. `AttendanceService.checkDuplicateCheckIn()` is called
2. If no duplicate, `AttendanceService.processCheckIn()` is called
3. Notes can be added to the attendance record
4. Real-time update is emitted to admin dashboard
5. Success message is returned

**Key Features**:
- Manual check-in/out buttons
- Break time tracking
- Notes support
- Real-time dashboard updates

#### 3. Simplified Attendance Router
**Router**: `src/server/api/routers/gym/staff/simplifiedAttendanceRouter.ts`

Provides basic check-in/out functionality:
- Uses the same `AttendanceService` for consistency
- Supports admin-initiated check-in/out
- Provides attendance records and summaries
- Manual attendance record creation

#### 4. Admin Staff Management
**Components**: 
- `src/components/admin/management/staff/AttendanceTrackingInterface.tsx`
- `src/components/admin/management/staff/SimplifiedAttendanceView.tsx`

Admins can:
- View real-time attendance status
- See working hours and overtime
- Check attendance history
- View attendance statistics
- Manually check staff in/out if needed

## Working Hours Calculation

The system uses a consistent algorithm for calculating working hours:

```typescript
const REGULAR_HOURS_THRESHOLD = 8; // 8 hours regular work day

// Calculate total hours
const totalMinutes = (checkOutTime - checkInTime) / (1000 * 60);
const totalHours = totalMinutes / 60;

// Split into regular and overtime
const regularHours = Math.min(totalHours, REGULAR_HOURS_THRESHOLD);
const overtimeHours = Math.max(0, totalHours - REGULAR_HOURS_THRESHOLD);
```

**Example**:
- Check-in: 9:00 AM
- Check-out: 6:00 PM
- Total: 9 hours
- Regular: 8 hours
- Overtime: 1 hour

## Duplicate Detection

The system prevents duplicate check-ins using different windows:

### For Staff
- **Window**: Same day (24 hours)
- **Logic**: One check-in per day
- **Behavior**: If already checked in today, shows last check-in time

### For Members
- **Window**: Configurable (default 4 hours)
- **Logic**: Prevents multiple check-ins within the window
- **Behavior**: Shows last check-in time if duplicate detected

## Data Flow

### Check-in Flow
```
User Action (QR/Manual)
    ↓
Verify Permissions & Detect User Type
    ↓
Check for Duplicate (AttendanceService)
    ↓
Create Attendance Record
    ↓
Update QR Code Stats (if QR)
    ↓
Log Security Audit
    ↓
Emit Real-time Update
    ↓
Return Success Response
```

### Check-out Flow
```
User Action (QR/Manual)
    ↓
Find Active Check-in Record
    ↓
Calculate Working Hours
    ↓
Update Attendance Record
    ↓
Split Regular/Overtime Hours
    ↓
Log Security Audit
    ↓
Emit Real-time Update
    ↓
Return Success with Hours Summary
```

## Database Schema

### StaffAttendance Table
```prisma
model StaffAttendance {
  id                String           @id @default(cuid())
  staffId           String
  gymId             String
  qrCodeId          String?          // Set when checked in via QR
  date              DateTime         // Date of attendance (midnight)
  checkInTime       DateTime?        // Actual check-in timestamp
  checkOutTime      DateTime?        // Actual check-out timestamp
  regularHours      Decimal          @default(0)
  overtimeHours     Decimal          @default(0)
  totalHours        Decimal          @default(0)
  attendanceStatus  String           // PRESENT, ABSENT, LATE, etc.
  verificationToken String?          // QR signature or MANUAL_CHECKIN
  notes             String?
  recordedBy        String?          // User who recorded (for manual)
  createdAt         DateTime         @default(now())
  updatedAt         DateTime         @updatedAt
  
  @@unique([staffId, gymId, date])
}
```

## API Endpoints

### QR Check-in
```typescript
// POST /api/trpc/qrAttendance.checkIn
{
  code: string,        // QR code
  signature: string,   // Verification signature
  gymId: string
}
```

### Manual Check-in (Staff Panel)
```typescript
// POST /api/trpc/gym.enhancedStaff.checkIn
{
  gymId: string,
  notes?: string
}
```

### Manual Check-out (Staff Panel)
```typescript
// POST /api/trpc/gym.enhancedStaff.checkOut
{
  gymId: string,
  notes?: string
}
```

### Admin Check-in (Simplified)
```typescript
// POST /api/trpc/gym.simplifiedAttendance.checkIn
{
  gymId: string,
  staffId: string,
  notes?: string
}
```

### Get Attendance Status
```typescript
// GET /api/trpc/gym.simplifiedAttendance.getCurrentStatus
{
  gymId: string,
  staffId: string
}
```

## Real-time Updates

The system emits real-time updates to admin dashboards when:
- Staff checks in
- Staff checks out
- Attendance records are modified

**Implementation**: Currently uses polling (30-second intervals), but designed to support WebSocket/SSE in the future.

## Security Features

1. **QR Code Verification**: Cryptographic signature verification
2. **Rate Limiting**: Prevents abuse of check-in endpoints
3. **Audit Logging**: All check-in attempts are logged
4. **Permission Checks**: Verifies user has staff/member access
5. **Duplicate Prevention**: Prevents multiple check-ins

## Configuration

Environment variables:
```env
# Duplicate check-in window for members (hours)
QR_CODE_DUPLICATE_WINDOW_HOURS=4

# Regular working hours threshold
REGULAR_HOURS_THRESHOLD=8
```

## Testing

To test the unified system:

1. **QR Check-in**:
   - Navigate to `/qr/check-in`
   - Scan a valid gym QR code
   - Verify check-in success message

2. **Manual Check-in**:
   - Navigate to staff panel
   - Click "Check In" button
   - Verify status updates

3. **Admin View**:
   - Navigate to staff management
   - View attendance tracking interface
   - Verify real-time status updates

## Troubleshooting

### Issue: Duplicate check-in error
**Solution**: Check if already checked in today. Use check-out first.

### Issue: Hours not calculating
**Solution**: Ensure both check-in and check-out times are recorded.

### Issue: QR check-in fails
**Solution**: Verify QR code is active and signature is valid.

### Issue: Admin dashboard not updating
**Solution**: Check real-time sync is enabled and polling interval is set.

## Future Enhancements

1. **WebSocket Integration**: Replace polling with real-time WebSocket updates
2. **Geofencing**: Verify staff is at gym location during check-in
3. **Facial Recognition**: Optional biometric verification
4. **Break Time Tracking**: Automatic break detection and deduction
5. **Shift Management**: Integration with staff scheduling system
6. **Mobile App**: Native mobile app for easier check-in
7. **Offline Support**: Allow check-in when internet is unavailable

## Migration Notes

If you have existing attendance data:

1. Old manual check-ins will continue to work
2. QR check-ins will be marked with `qrCodeId`
3. Manual check-ins will have `verificationToken = 'MANUAL_CHECKIN'`
4. All records use the same hours calculation algorithm
5. No data migration required - system is backward compatible

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review security audit logs for check-in failures
3. Verify staff has proper permissions (UserRole with role='STAFF')
4. Check that gym QR codes are active
