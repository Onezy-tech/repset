# Biometric Attendance System

## Overview

The biometric attendance system provides fingerprint and face recognition-based check-in/check-out functionality for both members and staff. It mirrors the QR code attendance implementation, using the same unified `AttendanceService` for consistency.

## Key Features

- **Unified Attendance Processing**: Uses the same `AttendanceService` as QR code check-ins
- **Automatic User Type Detection**: Identifies whether user is staff or member
- **Duplicate Prevention**: Same-day prevention for staff, configurable window for members
- **Working Hours Calculation**: Automatic calculation of regular and overtime hours for staff
- **Security Audit Logging**: All biometric events are logged for compliance
- **Real-time Updates**: Admin dashboard receives live attendance updates

## Architecture

### Core Service: `BiometricAttendanceService`

Located at: `src/server/services/biometric/biometricAttendanceService.ts`

This service handles:
- Biometric check-in processing for members and staff
- Biometric check-out processing for staff
- User type detection (staff vs member)
- Duplicate check-in prevention
- Security audit logging
- Integration with unified `AttendanceService`

### Integration Points

#### 1. Socket.IO Server
**File**: `src/lib/socket/server.ts`

When biometric device sends attendance event:
1. Parse biometric ID from event
2. Call `BiometricAttendanceService.processCheckIn()`
3. Service finds user by biometric ID
4. Determines user type (staff/member)
5. Checks for duplicates
6. Creates attendance record via `AttendanceService`
7. Logs security audit event
8. Broadcasts to admin dashboard

#### 2. Webhook Endpoint
**File**: `src/app/api/webhooks/biometric-events/route.ts`

External biometric systems can send events via webhook:
- Validates webhook secret
- Processes attendance events
- Uses same `BiometricAttendanceService`
- Supports enrollment and attendance events

#### 3. tRPC API Routes
**Files**: 
- `src/server/api/routers/biometricAttendance.ts` - User endpoints
- `src/server/api/routers/admin/biometricAttendance.ts` - Admin endpoints

## User Flow

### Member Check-In Flow

```
1. Member scans fingerprint at device
   ↓
2. Device sends ATTENDANCE event with biometricId
   ↓
3. System finds user by biometricId
   ↓
4. Verifies active gym subscription
   ↓
5. Checks for duplicate (4-hour window)
   ↓
6. Creates Attendance record (source: BIOMETRIC)
   ↓
7. Logs security audit event
   ↓
8. Returns success message
```

### Staff Check-In Flow

```
1. Staff scans fingerprint at device
   ↓
2. Device sends ATTENDANCE event with biometricId
   ↓
3. System finds user by biometricId
   ↓
4. Verifies active staff profile + gym access
   ↓
5. Checks for duplicate (same-day)
   ↓
6. Creates StaffAttendance record
   ↓
7. Sets checkInTime, status = PRESENT
   ↓
8. Logs security audit event
   ↓
9. Broadcasts to admin dashboard
   ↓
10. Returns success message
```

### Staff Check-Out Flow

```
1. Staff scans fingerprint at device
   ↓
2. System finds active check-in for today
   ↓
3. Calculates working hours:
   - Total hours = checkOutTime - checkInTime
   - Regular hours = min(totalHours, 8)
   - Overtime hours = max(0, totalHours - 8)
   ↓
4. Updates StaffAttendance record
   ↓
5. Logs security audit event
   ↓
6. Broadcasts to admin dashboard
   ↓
7. Returns success with hours summary
```

## Database Schema

### User Table
```prisma
model User {
  id          String  @id
  biometricId Int?    @unique  // Device-assigned biometric ID
  // ... other fields
}
```

### Attendance Table (Members)
```prisma
model Attendance {
  id         String           @id
  userId     String
  gymId      String
  checkInAt  DateTime
  checkOutAt DateTime?
  source     AttendanceSource  // BIOMETRIC
  // ... other fields
}
```

### StaffAttendance Table (Staff)
```prisma
model StaffAttendance {
  id                String   @id
  staffId           String
  gymId             String
  date              DateTime
  checkInTime       DateTime?
  checkOutTime      DateTime?
  regularHours      Decimal
  overtimeHours     Decimal
  totalHours        Decimal
  attendanceStatus  String
  verificationToken String?  // "BIOMETRIC_{biometricId}"
  notes             String?  // Includes biometric ID and match score
  // ... other fields
}
```

## API Endpoints

### User Endpoints

#### Check-In
```typescript
// POST /api/trpc/biometricAttendance.checkIn
{
  biometricId: number,
  gymId: string,
  matchScore?: number  // Optional match confidence (0-100)
}

// Response
{
  success: true,
  userType: "member" | "staff",
  attendance: AttendanceRecord | StaffAttendanceRecord,
  message: "Welcome! Successfully checked in as {userType}.",
  checkInTime: Date
}
```

#### Check-Out (Staff Only)
```typescript
// POST /api/trpc/biometricAttendance.checkOut
{
  biometricId: number,
  gymId: string
}

// Response
{
  success: true,
  attendance: StaffAttendanceRecord,
  message: "Goodbye! Total hours: {hours}",
  totalHours: number
}
```

#### Get My Biometric ID
```typescript
// GET /api/trpc/biometricAttendance.getMyBiometricId

// Response
{
  biometricId: number | null,
  isEnrolled: boolean,
  name: string,
  email: string
}
```

#### Get My Biometric Attendance
```typescript
// GET /api/trpc/biometricAttendance.getMyBiometricAttendance
{
  gymId?: string,
  dateRange?: { start: Date, end: Date },
  limit?: number,
  offset?: number
}

// Response
{
  records: Array<AttendanceRecord | StaffAttendanceRecord>,
  total: number,
  limit: number,
  offset: number
}
```

### Admin Endpoints

#### Get Attendance Report
```typescript
// GET /api/trpc/admin.biometricAttendance.getAttendanceReport
{
  gymId: string,
  dateRange: { start: Date, end: Date },
  filters?: {
    userType?: "member" | "staff" | "all"
  }
}

// Response
{
  stats: {
    totalCheckIns: number,
    uniqueMembers: number,
    uniqueStaff: number,
    totalStaffHours: number,
    memberCheckIns: number,
    staffCheckIns: number
  },
  detailedRecords: {
    members: AttendanceRecord[],
    staff: StaffAttendanceRecord[]
  },
  gymName: string
}
```

#### Export Attendance
```typescript
// POST /api/trpc/admin.biometricAttendance.exportAttendance
{
  gymId: string,
  dateRange: { start: Date, end: Date },
  format: "csv" | "json",
  userType?: "member" | "staff" | "all"
}

// Response
{
  data: string,  // CSV or JSON string
  format: "csv" | "json",
  filename: string
}
```

#### Get Enrolled Users
```typescript
// GET /api/trpc/admin.biometricAttendance.getEnrolledUsers
{
  gymId: string
}

// Response
Array<{
  id: string,
  name: string,
  email: string,
  biometricId: number,
  userType: "staff" | "member"
}>
```

## Hardware Integration

### Socket.IO Events

#### From Device to Server

**ATTENDANCE Event**
```javascript
socket.emit("hardware-event", {
  type: "ATTENDANCE",
  eventId: "evt_1735392000000_abc123",
  userId: 101,  // biometricId from device
  fingerprintId: 5,  // Optional: which finger
  matchScore: 98,  // Optional: match confidence
  gymId: "gym_123",
  timestamp: "2025-12-28T10:36:00Z"
});
```

**ENROLLMENT_SUCCESS Event**
```javascript
socket.emit("hardware-event", {
  type: "ENROLLMENT_SUCCESS",
  eventId: "evt_1735392015000_xyz789",
  commandId: "cmd_1735392000000_abc123",
  userId: "user_database_id",  // Database user ID
  biometricId: 101,  // Device-assigned ID
  gymId: "gym_123",
  timestamp: "2025-12-28T10:36:15Z"
});
```

#### From Server to Admin Dashboard

**attendance-update Event**
```javascript
socket.on("attendance-update", (data) => {
  // data: {
  //   type: "BIOMETRIC_CHECKIN",
  //   userId: "user_123",
  //   userName: "John Doe",
  //   userType: "staff",
  //   checkInTime: Date,
  //   gymId: "gym_123",
  //   timestamp: Date
  // }
});
```

### Webhook Integration

**Endpoint**: `POST /api/webhooks/biometric-events`

**Headers**:
```
Content-Type: application/json
```

**Body**:
```json
{
  "type": "ATTENDANCE",
  "userId": 101,
  "biometricId": 101,
  "fingerprintId": 5,
  "matchScore": 98,
  "gymId": "gym_123",
  "timestamp": "2025-12-28T10:36:00Z",
  "secret": "your_webhook_secret"
}
```

**Environment Variable**:
```env
BIOMETRIC_WEBHOOK_SECRET=your_secret_here
```

## Security Features

### Duplicate Prevention

**Members**:
- Window: 4 hours (configurable via `QR_CODE_DUPLICATE_WINDOW_HOURS`)
- Prevents multiple check-ins within the window
- Returns last check-in time if duplicate detected

**Staff**:
- Window: Same day (24 hours)
- One check-in per day
- Must check out before checking in again

### Security Audit Logging

All biometric events are logged to `SecurityAuditLog`:

**Success Events**:
- `BIOMETRIC_CHECKIN_SUCCESS` - Successful check-in
- `BIOMETRIC_CHECKOUT` - Successful check-out
- `BIOMETRIC_ENROLLMENT` - Successful enrollment

**Failure Events**:
- `BIOMETRIC_UNAUTHORIZED_ACCESS` - Unknown biometric ID
- `BIOMETRIC_NO_ACCESS` - No membership/staff profile
- `BIOMETRIC_DUPLICATE_CHECKIN` - Duplicate attempt
- `BIOMETRIC_ENROLLMENT_FAILED` - Enrollment failed

### Access Control

**Member Requirements**:
- Active gym subscription
- Enrolled biometric ID

**Staff Requirements**:
- Active staff profile (status = "ACTIVE")
- UserRole with role = "STAFF" for the gym
- Enrolled biometric ID

## Working Hours Calculation

Same algorithm as QR code attendance:

```typescript
const REGULAR_HOURS_THRESHOLD = 8;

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

## Comparison with QR Code Attendance

| Feature | QR Code | Biometric |
|---------|---------|-----------|
| **Identification** | QR code + signature | Biometric ID |
| **Verification** | HMAC-SHA256 signature | Fingerprint/face match |
| **Duplicate Window (Member)** | 4 hours | 4 hours |
| **Duplicate Window (Staff)** | Same day | Same day |
| **Working Hours Calc** | ✅ Same algorithm | ✅ Same algorithm |
| **Security Logging** | ✅ Full audit trail | ✅ Full audit trail |
| **Real-time Updates** | ✅ Admin dashboard | ✅ Admin dashboard |
| **User Type Detection** | ✅ Automatic | ✅ Automatic |
| **AttendanceService** | ✅ Unified service | ✅ Unified service |

## Configuration

### Environment Variables

```env
# Duplicate check-in window for members (hours)
QR_CODE_DUPLICATE_WINDOW_HOURS=4

# Regular working hours threshold
REGULAR_HOURS_THRESHOLD=8

# Biometric webhook secret (if using webhook integration)
BIOMETRIC_WEBHOOK_SECRET=your_secret_here
```

## Testing

### Test Biometric Check-In

1. **Enroll User**:
   - Use biometric panel to enroll fingerprint
   - System assigns biometric ID to user

2. **Test Member Check-In**:
   - Scan fingerprint at device
   - Verify attendance record created
   - Check source = "BIOMETRIC"
   - Verify security audit log

3. **Test Staff Check-In**:
   - Scan fingerprint at device
   - Verify StaffAttendance record created
   - Check status = "PRESENT"
   - Verify admin dashboard update

4. **Test Staff Check-Out**:
   - Scan fingerprint again
   - Verify hours calculated correctly
   - Check regular/overtime split
   - Verify admin dashboard update

5. **Test Duplicate Prevention**:
   - Try checking in twice
   - Verify duplicate detected
   - Check error message shows last check-in time

## Troubleshooting

### Issue: User not found for biometric ID
**Cause**: User not enrolled or biometric ID mismatch
**Solution**: 
- Verify user has biometric ID in database
- Re-enroll user if needed
- Check SecurityAuditLog for details

### Issue: No active membership or staff profile
**Cause**: User lacks required access
**Solution**:
- For members: Verify active gym subscription
- For staff: Verify active staff profile and UserRole
- Check user's status in database

### Issue: Duplicate check-in detected
**Cause**: User already checked in within duplicate window
**Solution**:
- For members: Wait 4 hours or check out first
- For staff: Check out before checking in again
- Verify last check-in time in database

### Issue: Hours not calculating
**Cause**: Missing check-out time
**Solution**:
- Ensure staff checks out using biometric device
- Verify checkOutTime is set in database
- Check for errors in security audit log

## Future Enhancements

1. **Multi-Factor Authentication**: Combine biometric with PIN/card
2. **Geofencing**: Verify user is at gym location
3. **Break Time Tracking**: Automatic break detection and deduction
4. **Shift Management**: Integration with staff scheduling
5. **Offline Support**: Queue attendance when device is offline
6. **Mobile App**: Biometric check-in via mobile device
7. **Analytics Dashboard**: Biometric usage statistics and trends
8. **Anomaly Detection**: Alert on unusual attendance patterns

## Migration from Old System

If you have existing biometric attendance data:

1. Old records will continue to work
2. New records use unified AttendanceService
3. All records use same hours calculation
4. No data migration required
5. System is backward compatible

## Support

For issues or questions:
1. Check SecurityAuditLog for detailed error information
2. Verify user has correct biometric ID enrolled
3. Ensure user has proper permissions (membership/staff profile)
4. Check device connection and event logs
5. Review this documentation for common issues

