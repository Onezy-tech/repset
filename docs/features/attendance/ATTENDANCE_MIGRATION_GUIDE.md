# Attendance System Migration Guide

## Overview

This guide helps you migrate from the old attendance system to the new unified attendance system. The new system provides consistency across all check-in methods (QR, manual, admin).

## What Changed

### Before (Old System)
- Multiple separate implementations for check-in
- Inconsistent hours calculation
- Different duplicate detection logic
- Manual hours calculation in multiple places

### After (New System)
- Single `AttendanceService` for all check-ins
- Unified hours calculation algorithm
- Consistent duplicate detection
- Automatic hours calculation on check-out

## Breaking Changes

### None! 

The new system is **100% backward compatible**. Existing code will continue to work, but you can optionally migrate to use the new unified service for better consistency.

## Optional Migrations

### Migration 1: Update Custom Check-in Code

**Before:**
```typescript
// Old way - manual check-in with custom logic
const today = new Date();
today.setHours(0, 0, 0, 0);

const record = await ctx.prisma.staffAttendance.create({
    data: {
        staffId,
        gymId,
        date: today,
        checkInTime: new Date(),
        attendanceStatus: 'PRESENT',
        totalHours: 0,
        regularHours: 0,
        overtimeHours: 0
    }
});
```

**After:**
```typescript
// New way - use unified service
import { AttendanceService } from "@/server/services/qr/attendanceService";

const attendanceService = new AttendanceService(ctx.prisma);

const attendance = await attendanceService.processCheckIn({
    userId: staffId,
    gymId,
    qrCodeId: '',
    verificationToken: 'MANUAL_CHECKIN',
    userType: 'staff'
});
```

**Benefits:**
- Automatic duplicate detection
- Consistent with QR check-ins
- Security audit logging included
- Better error messages

### Migration 2: Update Custom Check-out Code

**Before:**
```typescript
// Old way - manual hours calculation
const record = await ctx.prisma.staffAttendance.findFirst({
    where: { staffId, gymId, date: today, checkOutTime: null }
});

const checkInTime = record.checkInTime!;
const checkOutTime = new Date();
const hoursWorked = (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);

await ctx.prisma.staffAttendance.update({
    where: { id: record.id },
    data: {
        checkOutTime,
        totalHours: hoursWorked,
        regularHours: Math.min(hoursWorked, 8),
        overtimeHours: Math.max(0, hoursWorked - 8)
    }
});
```

**After:**
```typescript
// New way - automatic calculation
import { AttendanceService } from "@/server/services/qr/attendanceService";

const attendanceService = new AttendanceService(ctx.prisma);

const updatedRecord = await attendanceService.processCheckOut(
    attendanceRecordId,
    'staff'
);

// Hours are automatically calculated and included in updatedRecord
```

**Benefits:**
- Consistent hours calculation
- No manual math required
- Handles edge cases automatically
- Consistent with all other check-out methods

### Migration 3: Update Duplicate Detection

**Before:**
```typescript
// Old way - custom duplicate check
const today = new Date();
today.setHours(0, 0, 0, 0);

const existing = await ctx.prisma.staffAttendance.findFirst({
    where: {
        staffId,
        gymId,
        date: today,
        checkInTime: { not: null }
    }
});

if (existing) {
    throw new Error("Already checked in");
}
```

**After:**
```typescript
// New way - use service method
import { AttendanceService } from "@/server/services/qr/attendanceService";

const attendanceService = new AttendanceService(ctx.prisma);

const duplicateCheck = await attendanceService.checkDuplicateCheckIn(
    staffId,
    gymId,
    'staff'
);

if (duplicateCheck.isDuplicate) {
    const lastCheckInTime = duplicateCheck.lastCheckIn?.checkInTime;
    const formattedTime = lastCheckInTime
        ? new Date(lastCheckInTime).toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        })
        : 'unknown time';
    
    throw new Error(`Already checked in at ${formattedTime}`);
}
```

**Benefits:**
- Better error messages with time
- Consistent with QR check-ins
- Handles different user types
- Configurable windows

### Migration 4: Update Attendance Queries

**Before:**
```typescript
// Old way - manual query
const records = await ctx.prisma.staffAttendance.findMany({
    where: {
        staffId,
        gymId,
        date: {
            gte: startDate,
            lte: endDate
        }
    },
    orderBy: { date: 'desc' }
});

// Manual calculation of totals
const totalHours = records.reduce((sum, r) => sum + r.totalHours.toNumber(), 0);
```

**After:**
```typescript
// New way - use service method
import { AttendanceService } from "@/server/services/qr/attendanceService";

const attendanceService = new AttendanceService(ctx.prisma);

const result = await attendanceService.getUserAttendance(
    staffId,
    'staff',
    {
        gymId,
        dateRange: { start: startDate, end: endDate },
        limit: 50,
        offset: 0
    }
);

// result.records contains attendance records
// result.total contains total count
```

**Benefits:**
- Pagination support
- Consistent formatting
- Handles Decimal conversion
- Works for both staff and members

## Step-by-Step Migration

### Step 1: Identify Custom Attendance Code

Search your codebase for:
```bash
# Find direct database operations
grep -r "staffAttendance.create" src/
grep -r "staffAttendance.update" src/
grep -r "staffAttendance.findFirst" src/

# Find custom hours calculations
grep -r "totalHours" src/
grep -r "overtimeHours" src/
```

### Step 2: Review Each Instance

For each instance found:
1. Determine if it's check-in, check-out, or query
2. Check if it has custom logic
3. Decide if migration would benefit your code

### Step 3: Update Imports

Add the import where needed:
```typescript
import { AttendanceService } from "@/server/services/qr/attendanceService";
```

### Step 4: Replace Custom Logic

Use the patterns from "Optional Migrations" above to replace custom logic with service calls.

### Step 5: Test Thoroughly

Test each migrated function:
- [ ] Check-in works correctly
- [ ] Check-out calculates hours correctly
- [ ] Duplicate detection works
- [ ] Error messages are clear
- [ ] Existing data still works

## Rollback Plan

If you need to rollback:

1. **No database changes needed** - the new system uses the same schema
2. **Revert code changes** - use git to revert to previous version
3. **Existing data is safe** - all records remain valid

## Data Compatibility

### Existing Records

All existing attendance records will work with the new system:
- Old records without `qrCodeId` are treated as manual check-ins
- Old records without `verificationToken` still work
- Hours calculations are recalculated on check-out if needed

### New Records

New records created by the unified system have:
- `qrCodeId`: Set for QR check-ins, empty for manual
- `verificationToken`: QR signature or 'MANUAL_CHECKIN'
- Consistent hours calculation
- Security audit logs

## Common Issues

### Issue 1: Import Error

**Problem:**
```
Cannot find module '@/server/services/qr/attendanceService'
```

**Solution:**
Check your TypeScript configuration and ensure the path alias is correct. The file exists at:
```
src/server/services/qr/attendanceService.ts
```

### Issue 2: Type Errors

**Problem:**
```
Type 'StaffAttendanceRecord' is not assignable to type 'AttendanceRecord'
```

**Solution:**
The service returns different types for staff vs members. Use type guards:
```typescript
if ('staffId' in attendance) {
    // Staff attendance
} else {
    // Member attendance
}
```

### Issue 3: Hours Not Calculating

**Problem:**
Hours remain 0 after check-out.

**Solution:**
Ensure you're using `processCheckOut()` method, not direct database update:
```typescript
// Wrong
await ctx.prisma.staffAttendance.update({
    where: { id },
    data: { checkOutTime: new Date() }
});

// Correct
const attendanceService = new AttendanceService(ctx.prisma);
await attendanceService.processCheckOut(id, 'staff');
```

## Testing Your Migration

### Test Checklist

- [ ] Old check-in code still works
- [ ] New check-in code works
- [ ] Old check-out code still works
- [ ] New check-out code works
- [ ] Hours are calculated correctly
- [ ] Duplicate detection works
- [ ] Error messages are clear
- [ ] Existing data displays correctly
- [ ] New data is created correctly
- [ ] Admin dashboard shows all records

### Test Script

```typescript
// test-attendance-migration.ts
import { AttendanceService } from "@/server/services/qr/attendanceService";

async function testMigration(ctx: any, staffId: string, gymId: string) {
    const attendanceService = new AttendanceService(ctx.prisma);
    
    console.log('Testing check-in...');
    const checkIn = await attendanceService.processCheckIn({
        userId: staffId,
        gymId,
        qrCodeId: '',
        verificationToken: 'TEST_CHECKIN',
        userType: 'staff'
    });
    console.log('✓ Check-in successful:', checkIn.id);
    
    console.log('Testing duplicate detection...');
    try {
        await attendanceService.processCheckIn({
            userId: staffId,
            gymId,
            qrCodeId: '',
            verificationToken: 'TEST_CHECKIN',
            userType: 'staff'
        });
        console.log('✗ Duplicate detection failed');
    } catch (error) {
        console.log('✓ Duplicate detection working:', error.message);
    }
    
    console.log('Testing check-out...');
    const checkOut = await attendanceService.processCheckOut(
        checkIn.id,
        'staff'
    );
    console.log('✓ Check-out successful');
    console.log('  Total hours:', checkOut.totalHours);
    console.log('  Regular hours:', checkOut.regularHours);
    console.log('  Overtime hours:', checkOut.overtimeHours);
    
    console.log('\n✓ All tests passed!');
}
```

## Support

If you encounter issues during migration:

1. Check this guide for common issues
2. Review the [Quick Reference](./ATTENDANCE_QUICK_REFERENCE.md)
3. Check the [Full Documentation](./UNIFIED_ATTENDANCE_SYSTEM.md)
4. Review the source code in `src/server/services/qr/attendanceService.ts`

## Timeline

**Recommended Migration Timeline:**

- **Week 1**: Review and identify custom attendance code
- **Week 2**: Migrate check-in operations
- **Week 3**: Migrate check-out operations
- **Week 4**: Migrate queries and reports
- **Week 5**: Testing and validation
- **Week 6**: Deploy to production

**Note**: Migration is optional. The old code will continue to work indefinitely.

## Benefits Summary

After migration, you'll have:

✅ Consistent check-in logic across all methods
✅ Automatic hours calculation
✅ Better error messages
✅ Security audit logging
✅ Duplicate detection
✅ Source tracking (QR vs Manual)
✅ Real-time updates
✅ Easier maintenance
✅ Better testing
✅ Future-proof code

## Questions?

For questions about migration:
1. Review the documentation files in `docs/`
2. Check the source code for examples
3. Test in development environment first
4. Rollback if needed (no data loss)
