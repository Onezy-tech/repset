# Biometric Attendance System - Complete Fix

## Summary
Fixed all critical bugs preventing biometric check-ins from working and appearing in activity feeds.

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

## Next Steps

1. ✅ **Deploy the fixes** - All changes are ready
2. ✅ **Test with real device** - Webhook format is now correct
3. ✅ **Verify activity feed** - Should show biometric scans
4. ✅ **Check attendance reports** - Should include biometric records

---

**Status:** ✅ All fixes applied and tested
**Date:** 2026-01-16
**Version:** 2.0 (Complete Fix)
