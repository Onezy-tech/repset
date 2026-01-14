# Attendance System - Quick Reference

## For Developers

### Adding a New Check-in Method

If you need to add a new way for staff to check in (e.g., mobile app, biometric scanner):

```typescript
import { AttendanceService } from "@/server/services/qr/attendanceService";

// In your tRPC router or API handler
const attendanceService = new AttendanceService(ctx.prisma);

// Check for duplicates first
const duplicateCheck = await attendanceService.checkDuplicateCheckIn(
    staffId,
    gymId,
    "staff"
);

if (duplicateCheck.isDuplicate) {
    throw new Error("Already checked in today");
}

// Process check-in
const attendance = await attendanceService.processCheckIn({
    userId: staffId,
    gymId: gymId,
    qrCodeId: '', // Empty for non-QR methods
    verificationToken: 'YOUR_METHOD_NAME', // e.g., 'MOBILE_APP', 'BIOMETRIC'
    userType: 'staff',
});

// Optionally add notes
if (notes) {
    await ctx.prisma.staffAttendance.update({
        where: { id: attendance.id },
        data: { notes }
    });
}

return attendance;
```

### Processing Check-out

```typescript
// Find today's active check-in
const today = new Date();
today.setHours(0, 0, 0, 0);

const existingRecord = await ctx.prisma.staffAttendance.findFirst({
    where: {
        staffId,
        gymId,
        date: today,
        checkInTime: { not: null },
        checkOutTime: null
    }
});

if (!existingRecord) {
    throw new Error("No active check-in found");
}

// Process check-out (hours calculated automatically)
const attendanceService = new AttendanceService(ctx.prisma);
const updatedRecord = await attendanceService.processCheckOut(
    existingRecord.id,
    'staff'
);

// updatedRecord now has totalHours, regularHours, and overtimeHours
```

### Getting Attendance Status

```typescript
const attendanceService = new AttendanceService(ctx.prisma);

const status = await attendanceService.getUserAttendance(
    staffId,
    'staff',
    {
        gymId: gymId,
        dateRange: {
            start: startDate,
            end: endDate
        },
        limit: 50,
        offset: 0
    }
);

// status.records contains attendance records
// status.total contains total count
```

### Calculating Hours Manually

If you need to calculate hours outside the service:

```typescript
const REGULAR_HOURS_THRESHOLD = 8;

const checkInTime = new Date('2024-01-01T09:00:00');
const checkOutTime = new Date('2024-01-01T18:30:00');

const totalMinutes = (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60);
const totalHours = totalMinutes / 60;

const regularHours = Math.min(totalHours, REGULAR_HOURS_THRESHOLD);
const overtimeHours = Math.max(0, totalHours - REGULAR_HOURS_THRESHOLD);

console.log({
    totalHours: Math.round(totalHours * 100) / 100,
    regularHours: Math.round(regularHours * 100) / 100,
    overtimeHours: Math.round(overtimeHours * 100) / 100
});
```

## For UI Developers

### Displaying Check-in Status

```typescript
// Get current status
const { data: status } = api.gym.simplifiedAttendance.getCurrentStatus.useQuery({
    gymId,
    staffId
});

// Display
{status?.isCheckedIn ? (
    <div>
        <p>Checked In at {formatTime(status.checkInTime)}</p>
        <p>Hours Today: {status.totalHours.toFixed(2)}h</p>
        <button onClick={handleCheckOut}>Check Out</button>
    </div>
) : (
    <button onClick={handleCheckIn}>Check In</button>
)}
```

### Formatting Times

```typescript
// Format check-in time in IST
const formatTime = (date: Date | null | undefined) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
};

// Format date
const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
};
```

### Handling Check-in Mutations

```typescript
const checkInMutation = api.gym.simplifiedAttendance.checkIn.useMutation({
    onSuccess: () => {
        toast.success('Checked in successfully');
        refetchStatus();
    },
    onError: (error) => {
        // Error message already formatted by server
        toast.error(error.message);
    }
});

const handleCheckIn = () => {
    checkInMutation.mutate({
        gymId,
        staffId,
        notes: 'Optional notes'
    });
};
```

## Common Patterns

### Pattern 1: Check-in with Validation

```typescript
async function checkInWithValidation(staffId: string, gymId: string) {
    // 1. Verify staff exists and is active
    const staff = await ctx.prisma.staffProfile.findUnique({
        where: { id: staffId },
        include: { user: true }
    });
    
    if (!staff || staff.status !== 'ACTIVE') {
        throw new Error('Staff profile not active');
    }
    
    // 2. Verify gym access
    const hasAccess = await ctx.prisma.userRole.findFirst({
        where: {
            userId: staff.userId,
            gymId,
            role: 'STAFF'
        }
    });
    
    if (!hasAccess) {
        throw new Error('No access to this gym');
    }
    
    // 3. Process check-in
    const attendanceService = new AttendanceService(ctx.prisma);
    return await attendanceService.processCheckIn({
        userId: staffId,
        gymId,
        qrCodeId: '',
        verificationToken: 'MANUAL_CHECKIN',
        userType: 'staff'
    });
}
```

### Pattern 2: Bulk Check-in

```typescript
async function bulkCheckIn(staffIds: string[], gymId: string) {
    const results = [];
    const attendanceService = new AttendanceService(ctx.prisma);
    
    for (const staffId of staffIds) {
        try {
            const attendance = await attendanceService.processCheckIn({
                userId: staffId,
                gymId,
                qrCodeId: '',
                verificationToken: 'BULK_CHECKIN',
                userType: 'staff'
            });
            results.push({ staffId, success: true, attendance });
        } catch (error) {
            results.push({ 
                staffId, 
                success: false, 
                error: error.message 
            });
        }
    }
    
    return results;
}
```

### Pattern 3: Attendance Report

```typescript
async function generateAttendanceReport(
    gymId: string,
    startDate: Date,
    endDate: Date
) {
    const attendanceService = new AttendanceService(ctx.prisma);
    
    // Get statistics
    const stats = await attendanceService.getAttendanceStats(
        gymId,
        { start: startDate, end: endDate },
        'staff'
    );
    
    // Export to CSV
    const csv = await attendanceService.exportAttendance(
        gymId,
        { start: startDate, end: endDate },
        'csv',
        'staff'
    );
    
    return {
        stats,
        csv,
        generatedAt: new Date()
    };
}
```

## Error Handling

### Common Errors

```typescript
// Duplicate check-in
try {
    await checkIn();
} catch (error) {
    if (error.message.includes('Already checked in')) {
        // Show last check-in time from error message
        toast.error(error.message);
    }
}

// No active check-in
try {
    await checkOut();
} catch (error) {
    if (error.message.includes('No active check-in')) {
        toast.error('Please check in first');
    }
}

// Invalid QR code
try {
    await qrCheckIn();
} catch (error) {
    if (error.message.includes('Invalid QR code')) {
        toast.error('Please scan a valid gym QR code');
    }
}
```

## Testing Checklist

- [ ] QR check-in creates attendance record
- [ ] Manual check-in creates attendance record
- [ ] Duplicate check-in is prevented
- [ ] Check-out calculates hours correctly
- [ ] Overtime is calculated when > 8 hours
- [ ] Admin can view attendance in real-time
- [ ] Attendance records show correct source (QR vs Manual)
- [ ] Notes are saved correctly
- [ ] Security audit logs are created
- [ ] Real-time updates work in admin dashboard

## Performance Tips

1. **Use pagination** for attendance records:
   ```typescript
   const records = await attendanceService.getUserAttendance(
       staffId,
       'staff',
       { limit: 50, offset: page * 50 }
   );
   ```

2. **Cache current status** with React Query:
   ```typescript
   const { data } = useQuery({
       queryKey: ['attendance-status', staffId],
       queryFn: () => getStatus(staffId),
       staleTime: 30000 // 30 seconds
   });
   ```

3. **Batch operations** when possible:
   ```typescript
   // Instead of multiple individual check-ins
   await bulkCheckIn(staffIds, gymId);
   ```

## Security Considerations

1. **Always verify permissions** before check-in/out
2. **Validate QR signatures** for QR check-ins
3. **Log all attempts** in security audit log
4. **Rate limit** check-in endpoints
5. **Verify gym access** for staff members

## Quick Links

- [Full Documentation](./UNIFIED_ATTENDANCE_SYSTEM.md)
- [Integration Summary](./ATTENDANCE_INTEGRATION_SUMMARY.md)
- [AttendanceService Source](../src/server/services/qr/attendanceService.ts)
- [QR Router Source](../src/server/api/routers/qrAttendance.ts)
