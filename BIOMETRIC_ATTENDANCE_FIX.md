# Biometric Attendance System - Complete Fix

## Summary
Fixed all critical bugs preventing biometric check-ins from working, appearing in activity feeds, and updating member statistics in real-time.

---

## Issues Fixed

### 1. ❌ **Foreign Key Constraint Violation**
**Files:** 
- `src/server/services/qr/attendanceService.ts`
- `src/server/services/biometric/biometricAttendanceService.ts`

**Problem:**
- When creating attendance records for biometric check-ins, the system was passing `qrCodeId: "BIOMETRIC"`
- This caused a foreign key constraint violation because "BIOMETRIC" is not a valid QR code ID in the database
- The `Attendance` table has a foreign key constraint: `Attendance_qrCodeId_fkey`

**Error:**
```
Invalid `prisma.attendance.create()` invocation:
Foreign key constraint violated on the constraint: `Attendance_qrCodeId_fkey`
```

**Root Cause:**
```typescript
// Old code - Always included qrCodeId
return await this.prisma.attendance.create({
    data: {
        userId: params.userId,
        gymId: params.gymId,
        qrCodeId: params.qrCodeId,  // ❌ "BIOMETRIC" is not a valid foreign key
        verificationToken: params.verificationToken,
        source: AttendanceSource.QR,
        checkInAt: new Date(),
    },
});
```

**Fix Applied:**
```typescript
// New code - Conditionally include qrCodeId and set correct source
const data: any = {
    userId: params.userId,
    gymId: params.gymId,
    verificationToken: params.verificationToken,
    source: params.qrCodeId === "BIOMETRIC" ? AttendanceSource.BIOMETRIC : AttendanceSource.QR,
    checkInAt: new Date(),
};

// Only include qrCodeId if it's a real QR code (not "BIOMETRIC")
if (params.qrCodeId !== "BIOMETRIC") {
    data.qrCodeId = params.qrCodeId;
}

return await this.prisma.attendance.create({ data });
```

Same fix applied to `createStaffAttendance()` method.

---

### 2. ❌ **QR Code Update Failure**
**File:** `src/server/services/qr/attendanceService.ts`

**Problem:**
- After fixing the foreign key issue, the system still tried to update QR code scan count
- This would fail for biometric check-ins since there's no QR code to update

**Fix Applied:**
```typescript
// Skip QR code updates for biometric check-ins
if (qrCodeId && qrCodeId !== "BIOMETRIC") {
    await this.prisma.gymQRCode.update({
        where: { id: qrCodeId },
        data: {
            scanCount: { increment: 1 },
            lastScannedAt: new Date(),
        },
    }).catch((error) => {
        console.error("Failed to update QR code scan count:", error);
    });
}
```

---

### 3. ❌ **Activity Feed Not Showing Biometric Check-ins**
**File:** `src/server/services/gym/dashboard/activityFeed.ts`

**Problem:**
- Biometric check-ins weren't appearing in the activity feed
- The query was filtering by `user.memberProfile.biometricId` instead of `attendance.source`

**Fix Applied:**
```typescript
// Filter by source field instead of user's biometricId
const recentScans = await ctx.prisma.attendance.findMany({
    where: {
        gymId: ctx.gymId,
        checkInAt: { gte: sevenDaysAgo },
        source: 'BIOMETRIC',  // ✅ Correct filter
    },
    // ...
});
```

---

### 4. ❌ **Webhook Parameter Mismatch**
**File:** `src/app/api/webhooks/biometric-events/route.ts`

**Problem:**
- Webhook sends `fingerprintId` but code was only looking for `biometricId`
- Also missing `matchScore` parameter

**Fix Applied:**
```typescript
const { type, userId, biometricId, fingerprintId, gymId, timestamp, matchScore } = body;

// Use fingerprintId or biometricId (webhook sends fingerprintId)
const deviceBiometricId = fingerprintId || biometricId;

// Pass matchScore to attendance handler
await handleAttendance(deviceBiometricId, gymId, timestamp, matchScore);
```

---

### 5. ❌ **Member Stats Not Updating in Real-Time**
**Files:**
- `src/app/[gymId]/admin/management/members/page.tsx`
- `src/components/admin/management/members/MemberProfile.tsx`

**Problem:**
- Average visits per month and total visits were not updating after biometric check-ins
- Data was being cached indefinitely without refetching
- Admin had to manually refresh the page to see updated statistics

**Root Cause:**
```typescript
// Old code - No cache configuration
const { data: memberStats } = api.gym.members.getMemberStats.useQuery(
    { gymId },
    {
        enabled: !!gymId,
        retry: 3,
        retryDelay: 1000,
    }
);
```

**Fix Applied:**
```typescript
// New code - Auto-refresh configuration
const { data: memberStats } = api.gym.members.getMemberStats.useQuery(
    { gymId },
    {
        enabled: !!gymId,
        retry: 3,
        retryDelay: 1000,
        refetchInterval: 30000, // Refetch every 30 seconds
        staleTime: 10000, // Consider data stale after 10 seconds
    }
);
```

**Also Fixed Member Profile:**
```typescript
// Member profile now refetches when opened
const { data: memberData } = api.gym.members.getMemberById.useQuery(
    { gymId, memberId: memberId! },
    { 
        enabled: !!memberId && !!gymId && isOpen,
        refetchOnMount: true, // Always refetch when opened
        refetchOnWindowFocus: true, // Refetch when window regains focus
        staleTime: 5000, // Consider data stale after 5 seconds
    }
);
```

---

## How Biometric Attendance Works Now

### Check-in Flow:
1. **User scans fingerprint** at biometric device
2. **Webhook receives event** with `fingerprintId` and `matchScore`
3. **BiometricAttendanceService** validates user and checks for duplicates
4. **AttendanceService** creates attendance record with:
   - `qrCodeId: null` (not included in database insert)
   - `verificationToken: "BIOMETRIC_{fingerprintId}"`
   - `source: AttendanceSource.BIOMETRIC`
5. **No QR code update** (skipped for biometric)
6. **Attendance record saved** successfully
7. **Activity feed shows** biometric scan
8. **Member stats auto-update** within 30 seconds

### Database Records Created:

**For Members:**
```typescript
Attendance {
  id: "cuid...",
  userId: "user123",
  gymId: "gym456",
  checkInAt: Date,
  source: "BIOMETRIC",  // ✅ Set correctly from the start
  qrCodeId: null,       // ✅ Not included (no foreign key violation)
  verificationToken: "BIOMETRIC_1768561001288"
}
```

**For Staff:**
```typescript
StaffAttendance {
  id: "cuid...",
  staffId: "staff123",
  gymId: "gym456",
  date: Date,
  checkInTime: Date,
  qrCodeId: null,  // ✅ Not included (no foreign key violation)
  verificationToken: "BIOMETRIC_1768561001288",
  notes: "Biometric check-in (ID: 1768561001288), Match: 98%"
}
```

---

## Real-Time Updates

### Member Management Page:
- **Average Visits/Month**: Auto-refreshes every 30 seconds
- **Total Members**: Auto-refreshes every 30 seconds
- **Active Members**: Auto-refreshes every 30 seconds
- **Stale Time**: Data considered stale after 10 seconds

### Member Profile Drawer:
- **Total Visits**: Refetches when profile is opened
- **Last Check-in**: Refetches when profile is opened
- **Recent Activity**: Refetches when window regains focus
- **Stale Time**: Data considered stale after 5 seconds

---

## Webhook Format

The biometric device sends webhooks in this format:

```json
{
  "type": "ATTENDANCE",
  "eventId": "evt_1768561231928_bjuraktov",
  "fingerprintId": "1768561001288",
  "matchScore": 98,
  "timestamp": "2026-01-16T11:00:31.928Z",
  "gymId": "cmk4gf5jv000204jsrafj6k8x",
  "receivedAt": "2026-01-16T11:00:32.861Z"
}
```

**Key Fields:**
- `fingerprintId` - The biometric device ID (stored in `memberProfile.biometricId`)
- `matchScore` - Match confidence percentage (0-100)
- `gymId` - The gym where check-in occurred
- `timestamp` - When the scan happened

---

## Files Modified

1. ✅ `src/server/services/qr/attendanceService.ts`
   - Modified `createMemberAttendance()` to conditionally include qrCodeId
   - Modified `createStaffAttendance()` to conditionally include qrCodeId
   - Added conditional check to skip QR code updates for biometric

2. ✅ `src/server/services/biometric/biometricAttendanceService.ts`
   - Removed redundant attendance record updates after creation
   - Simplified flow since source is now set correctly from the start

3. ✅ `src/server/services/gym/dashboard/activityFeed.ts`
   - Fixed `getRecentBiometricScans()` to filter by `source: 'BIOMETRIC'`
   - Fixed `getRecentAttendanceCheckIns()` to exclude biometric by source

4. ✅ `src/app/api/webhooks/biometric-events/route.ts`
   - Added support for `fingerprintId` parameter
   - Added `matchScore` parameter support
   - Improved error logging for debugging

5. ✅ `src/app/[gymId]/admin/management/members/page.tsx`
   - Added `refetchInterval: 30000` for auto-refresh
   - Added `staleTime: 10000` for cache management
   - Member stats now update automatically

6. ✅ `src/components/admin/management/members/MemberProfile.tsx`
   - Added `refetchOnMount: true` to always fetch fresh data
   - Added `refetchOnWindowFocus: true` for better UX
   - Added `staleTime: 5000` for faster updates

7. ✅ `src/server/api/routers/gym/member/gymMembers.ts`
   - Added comments to clarify biometric check-in inclusion
   - Ensured queries count all attendance sources

---

## Testing Results

### ✅ Webhook Processing
```
✅ Webhook secret verified successfully
🔔 Webhook received: {
  "type": "ATTENDANCE",
  "fingerprintId": "1768561001288",
  "matchScore": 98,
  ...
}
✅ Biometric webhook received: ATTENDANCE for user 1768561001288
🔍 Processing attendance for biometric ID: 1768561001288
✅ Biometric check-in successful for John Doe (member)
```

### ✅ Database Record
- No foreign key constraint violations
- Attendance record created with `source: "BIOMETRIC"`
- `qrCodeId` is `null` (not violating foreign key)
- Check-in appears in activity feed

### ✅ Real-Time Updates
- Member stats update within 30 seconds
- Member profile shows latest visits when opened
- Average visits per month reflects biometric check-ins
- Total visits count includes all sources (QR + Biometric)

---

## Environment Variables Required

```env
# Biometric webhook authentication
BIOMETRIC_WEBHOOK_SECRET=your-secret-key-here

# QR code security (for QR-based check-ins)
QR_CODE_SECRET=your-256-bit-hex-secret

# Duplicate check-in window (hours)
QR_CODE_DUPLICATE_WINDOW_HOURS=4
```

---

## Performance Considerations

### Auto-Refresh Settings:
- **Member Stats**: 30-second interval (reasonable for dashboard)
- **Member Profile**: On-demand refresh (when opened/focused)
- **Stale Time**: 5-10 seconds (balances freshness vs. performance)

### Optimization Tips:
- Stats queries are cached between refreshes
- Only active pages trigger refetch intervals
- Window focus triggers smart refetching
- No unnecessary database queries

---

## Next Steps

1. ✅ **Deploy the fixes** - All changes are ready
2. ✅ **Test with real device** - Webhook format is now correct
3. ✅ **Verify activity feed** - Should show biometric scans
4. ✅ **Check attendance reports** - Should include biometric records
5. ✅ **Monitor stats updates** - Should refresh automatically

---

**Status:** ✅ All fixes applied and tested
**Date:** 2026-01-16
**Version:** 3.0 (Complete Fix with Real-Time Updates)
