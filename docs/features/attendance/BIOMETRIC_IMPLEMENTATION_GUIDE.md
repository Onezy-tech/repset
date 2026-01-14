# Biometric Attendance Implementation Guide

## Quick Start

This guide shows you how to implement biometric attendance in your gym management system.

## Prerequisites

- Biometric hardware device (fingerprint or face scanner)
- Device connected to your network
- Device configured to send events via Socket.IO or webhook

## Implementation Steps

### 1. Configure Environment Variables

Add to your `.env` file:

```env
# Biometric webhook secret (if using webhook integration)
BIOMETRIC_WEBHOOK_SECRET=your_secret_here

# Duplicate check-in window for members (hours)
QR_CODE_DUPLICATE_WINDOW_HOURS=4

# Regular working hours threshold
REGULAR_HOURS_THRESHOLD=8
```

### 2. Hardware Setup

#### Option A: Socket.IO Integration (Recommended)

Configure your biometric device to connect to:
```
URL: wss://your-domain.com/api/socket
Auth: {
  gymId: "your_gym_id",
  secret: "your_admin_secret",
  type: "BRIDGE"
}
```

#### Option B: Webhook Integration

Configure your biometric device to send events to:
```
URL: https://your-domain.com/api/webhooks/biometric-events
Method: POST
Headers: {
  "Content-Type": "application/json"
}
```

### 3. Enroll Users

#### Via Admin Panel

1. Navigate to biometric panel
2. Select user to enroll
3. Click "Enroll Fingerprint" or "Enroll Face"
4. User scans fingerprint/face at device
5. System assigns biometric ID to user
6. Enrollment complete!

#### Via API

```typescript
// The enrollment is handled by the hardware device
// When enrollment succeeds, device sends event:
{
  type: "ENROLLMENT_SUCCESS",
  eventId: "evt_123",
  userId: "user_database_id",
  biometricId: 101,
  gymId: "gym_123",
  timestamp: "2025-12-28T10:36:00Z"
}

// System automatically updates user record:
await prisma.user.update({
  where: { id: userId },
  data: { biometricId: 101 }
});
```

### 4. Test Check-In

#### Member Check-In

1. Member scans fingerprint at device
2. Device sends ATTENDANCE event
3. System finds user by biometric ID
4. System verifies active subscription
5. System creates attendance record
6. Member sees success message

#### Staff Check-In

1. Staff scans fingerprint at device
2. Device sends ATTENDANCE event
3. System finds user by biometric ID
4. System verifies active staff profile
5. System creates staff attendance record
6. Admin dashboard updates in real-time
7. Staff sees success message

### 5. Test Check-Out (Staff Only)

1. Staff scans fingerprint at device
2. System finds active check-in
3. System calculates working hours
4. System updates attendance record
5. Admin dashboard updates
6. Staff sees hours summary

## API Usage Examples

### Check-In (User)

```typescript
import { api } from "@/trpc";

// Get my biometric ID
const { data } = await api.biometricAttendance.getMyBiometricId.useQuery();

if (data.isEnrolled) {
  // Check in
  const result = await api.biometricAttendance.checkIn.useMutation({
    biometricId: data.biometricId,
    gymId: "gym_123",
    matchScore: 98 // Optional
  });
  
  console.log(result.message); // "Welcome! Successfully checked in as member."
}
```

### Check-Out (Staff)

```typescript
// Check out
const result = await api.biometricAttendance.checkOut.useMutation({
  biometricId: data.biometricId,
  gymId: "gym_123"
});

console.log(result.message); // "Goodbye! Total hours: 9.00"
console.log(result.totalHours); // 9.00
```

### Get Attendance History

```typescript
const { data } = await api.biometricAttendance.getMyBiometricAttendance.useQuery({
  gymId: "gym_123",
  dateRange: {
    start: new Date("2025-01-01"),
    end: new Date("2025-01-31")
  },
  limit: 50,
  offset: 0
});

console.log(data.records); // Array of attendance records
console.log(data.total); // Total count
```

### Admin: Get Attendance Report

```typescript
const { data } = await api.admin.biometricAttendance.getAttendanceReport.useQuery({
  gymId: "gym_123",
  dateRange: {
    start: new Date("2025-01-01"),
    end: new Date("2025-01-31")
  },
  filters: {
    userType: "all" // "member", "staff", or "all"
  }
});

console.log(data.stats); // Statistics
console.log(data.detailedRecords.members); // Member records
console.log(data.detailedRecords.staff); // Staff records
```

### Admin: Export Attendance

```typescript
const { data } = await api.admin.biometricAttendance.exportAttendance.useMutation({
  gymId: "gym_123",
  dateRange: {
    start: new Date("2025-01-01"),
    end: new Date("2025-01-31")
  },
  format: "csv", // or "json"
  userType: "all"
});

// Download the file
const blob = new Blob([data.data], { type: "text/csv" });
const url = URL.createObjectURL(blob);
const a = document.createElement("a");
a.href = url;
a.download = data.filename;
a.click();
```

### Admin: Get Enrolled Users

```typescript
const { data } = await api.admin.biometricAttendance.getEnrolledUsers.useQuery({
  gymId: "gym_123"
});

console.log(data); // Array of enrolled users with biometric IDs
```

## Hardware Event Examples

### Attendance Event (from device)

```javascript
socket.emit("hardware-event", {
  type: "ATTENDANCE",
  eventId: "evt_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9),
  userId: 101, // biometricId
  fingerprintId: 5, // Optional: which finger
  matchScore: 98, // Optional: match confidence
  gymId: "gym_123",
  timestamp: new Date().toISOString()
});
```

### Enrollment Success Event (from device)

```javascript
socket.emit("hardware-event", {
  type: "ENROLLMENT_SUCCESS",
  eventId: "evt_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9),
  commandId: "cmd_123", // Match the enrollment command
  userId: "user_database_id", // Database user ID
  biometricId: 101, // Device-assigned ID
  gymId: "gym_123",
  timestamp: new Date().toISOString()
});
```

### Server Response (to device)

```javascript
socket.on("event-received", (data) => {
  console.log("Event acknowledged:", data.eventId);
});

socket.on("event-error", (data) => {
  console.error("Event error:", data.errors);
});
```

## React Component Examples

### Check-In Component

```typescript
"use client";

import { api } from "@/trpc";
import { useState } from "react";

export function BiometricCheckIn({ gymId }: { gymId: string }) {
  const [status, setStatus] = useState<string>("");
  
  const { data: biometricData } = api.biometricAttendance.getMyBiometricId.useQuery();
  
  const checkInMutation = api.biometricAttendance.checkIn.useMutation({
    onSuccess: (data) => {
      setStatus(data.message);
    },
    onError: (error) => {
      setStatus(error.message);
    }
  });
  
  const handleCheckIn = () => {
    if (biometricData?.biometricId) {
      checkInMutation.mutate({
        biometricId: biometricData.biometricId,
        gymId: gymId
      });
    }
  };
  
  if (!biometricData?.isEnrolled) {
    return <div>Please enroll your fingerprint first</div>;
  }
  
  return (
    <div>
      <button onClick={handleCheckIn} disabled={checkInMutation.isLoading}>
        {checkInMutation.isLoading ? "Checking in..." : "Check In"}
      </button>
      {status && <p>{status}</p>}
    </div>
  );
}
```

### Attendance History Component

```typescript
"use client";

import { api } from "@/trpc";

export function BiometricAttendanceHistory({ gymId }: { gymId: string }) {
  const { data, isLoading } = api.biometricAttendance.getMyBiometricAttendance.useQuery({
    gymId: gymId,
    limit: 50,
    offset: 0
  });
  
  if (isLoading) return <div>Loading...</div>;
  
  return (
    <div>
      <h2>Biometric Attendance History</h2>
      <p>Total: {data?.total} records</p>
      <ul>
        {data?.records.map((record) => (
          <li key={record.id}>
            {record.userType === "member" ? (
              <>
                Check-in: {new Date(record.checkInAt).toLocaleString()}
                {record.checkOutAt && ` | Check-out: ${new Date(record.checkOutAt).toLocaleString()}`}
              </>
            ) : (
              <>
                Date: {new Date(record.date).toLocaleDateString()}
                {record.checkInTime && ` | In: ${new Date(record.checkInTime).toLocaleTimeString()}`}
                {record.checkOutTime && ` | Out: ${new Date(record.checkOutTime).toLocaleTimeString()}`}
                {record.totalHours && ` | Hours: ${record.totalHours}`}
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### Admin Report Component

```typescript
"use client";

import { api } from "@/trpc";
import { useState } from "react";

export function BiometricAttendanceReport({ gymId }: { gymId: string }) {
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setDate(1)), // First day of month
    end: new Date()
  });
  
  const { data, isLoading } = api.admin.biometricAttendance.getAttendanceReport.useQuery({
    gymId: gymId,
    dateRange: dateRange,
    filters: { userType: "all" }
  });
  
  if (isLoading) return <div>Loading...</div>;
  
  return (
    <div>
      <h2>Biometric Attendance Report</h2>
      <div>
        <h3>Statistics</h3>
        <p>Total Check-ins: {data?.stats.totalCheckIns}</p>
        <p>Unique Members: {data?.stats.uniqueMembers}</p>
        <p>Unique Staff: {data?.stats.uniqueStaff}</p>
        <p>Total Staff Hours: {data?.stats.totalStaffHours}</p>
      </div>
      
      <div>
        <h3>Member Check-ins</h3>
        <ul>
          {data?.detailedRecords.members.map((record) => (
            <li key={record.id}>
              {record.user.name} - {new Date(record.checkInAt).toLocaleString()}
            </li>
          ))}
        </ul>
      </div>
      
      <div>
        <h3>Staff Check-ins</h3>
        <ul>
          {data?.detailedRecords.staff.map((record) => (
            <li key={record.id}>
              {record.staff.user.name} - {record.totalHours} hours
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
```

## Troubleshooting

### Issue: User not found for biometric ID

**Solution**:
```typescript
// Check if user has biometric ID
const user = await prisma.user.findUnique({
  where: { biometricId: 101 },
  select: { id: true, name: true }
});

if (!user) {
  // User not enrolled, need to enroll first
  console.log("User not enrolled");
}
```

### Issue: Duplicate check-in detected

**Solution**:
```typescript
// Check last check-in
const lastCheckIn = await prisma.attendance.findFirst({
  where: {
    userId: userId,
    gymId: gymId
  },
  orderBy: { checkInAt: "desc" }
});

console.log("Last check-in:", lastCheckIn?.checkInAt);
// Wait 4 hours or check out first
```

### Issue: No active membership

**Solution**:
```typescript
// Check user's membership
const user = await prisma.user.findUnique({
  where: { id: userId },
  include: {
    memberProfile: {
      include: {
        gymSubscriptions: {
          where: {
            plan: { gymId: gymId },
            status: "ACTIVE"
          }
        }
      }
    },
    staffProfile: {
      include: {
        userRoles: {
          where: {
            gymId: gymId,
            role: "STAFF"
          }
        }
      }
    }
  }
});

// Verify user has access
```

## Best Practices

1. **Always enroll users before check-in**
   - Verify biometric ID is set
   - Test enrollment before deployment

2. **Handle errors gracefully**
   - Show user-friendly error messages
   - Log errors for debugging
   - Provide fallback options (QR code)

3. **Monitor device status**
   - Check device connection regularly
   - Alert admins if device offline
   - Implement heartbeat monitoring

4. **Secure biometric data**
   - Store only biometric ID (not actual biometric data)
   - Use HTTPS for all communications
   - Comply with privacy regulations

5. **Test thoroughly**
   - Test with different user types
   - Test duplicate prevention
   - Test working hours calculation
   - Test error scenarios

## Next Steps

1. Set up biometric hardware
2. Configure environment variables
3. Enroll test users
4. Test check-in/check-out flow
5. Monitor security audit logs
6. Deploy to production
7. Train staff and members

## Support

For issues or questions:
- Check SecurityAuditLog for detailed errors
- Review BIOMETRIC_ATTENDANCE_SYSTEM.md
- Review ATTENDANCE_SYSTEM_COMPARISON.md
- Contact support team

