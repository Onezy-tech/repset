# Attendance Systems - Complete Guide

## Overview

This platform supports **two attendance systems** that work seamlessly together:

1. **QR Code Attendance** - Scan QR codes for check-in
2. **Biometric Attendance** - Fingerprint/face recognition for check-in

Both systems use the **same unified `AttendanceService`** to ensure consistency.

## Quick Links

### QR Code System
- 📖 [Unified Attendance System](./UNIFIED_ATTENDANCE_SYSTEM.md) - Core system documentation
- 🔧 [QR Code Implementation](../src/server/api/routers/qrAttendance.ts) - QR code router
- 🔧 [Admin QR Management](../src/server/api/routers/admin/qrAttendance.ts) - Admin router

### Biometric System
- 📖 [Biometric Attendance System](./BIOMETRIC_ATTENDANCE_SYSTEM.md) - Complete documentation
- 📖 [Implementation Guide](./BIOMETRIC_IMPLEMENTATION_GUIDE.md) - Quick start guide
- 📖 [Implementation Summary](./BIOMETRIC_ATTENDANCE_SUMMARY.md) - What was built
- 🔧 [Biometric Service](../src/server/services/biometric/biometricAttendanceService.ts) - Core service
- 🔧 [Biometric Router](../src/server/api/routers/biometricAttendance.ts) - User endpoints
- 🔧 [Admin Biometric Router](../src/server/api/routers/admin/biometricAttendance.ts) - Admin endpoints

### Comparison & Integration
- 📖 [System Comparison](./ATTENDANCE_SYSTEM_COMPARISON.md) - QR vs Biometric
- 📖 [Bridge Implementation](./BRIDGE_IMPLEMENTATION_GUIDE.md) - Hardware integration
- 📖 [Biometric API Compliance](./BIOMETRIC_API_COMPLIANCE.md) - API documentation

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Attendance Systems                        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐              ┌──────────────┐            │
│  │  QR Code     │              │  Biometric   │            │
│  │  System      │              │  System      │            │
│  └──────┬───────┘              └──────┬───────┘            │
│         │                              │                     │
│         │    ┌────────────────────┐   │                     │
│         └────┤ AttendanceService  ├───┘                     │
│              │  (Unified Core)    │                         │
│              └────────┬───────────┘                         │
│                       │                                      │
│         ┌─────────────┼─────────────┐                       │
│         │             │             │                        │
│    ┌────▼────┐  ┌────▼────┐  ┌────▼────┐                  │
│    │Duplicate│  │ Working │  │Security │                   │
│    │Prevention│  │  Hours  │  │ Audit   │                  │
│    └─────────┘  └─────────┘  └─────────┘                   │
│                                                              │
│         ┌─────────────┼─────────────┐                       │
│         │             │             │                        │
│    ┌────▼────┐  ┌────▼────────┐  ┌▼──────────┐            │
│    │Attendance│  │StaffAttendance│  │SecurityLog│           │
│    │  Table   │  │    Table      │  │   Table   │           │
│    └──────────┘  └───────────────┘  └───────────┘           │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## Feature Comparison

| Feature | QR Code | Biometric |
|---------|---------|-----------|
| **Check-in Speed** | 1-2 seconds | <1 second |
| **Setup Time** | Instant | 1-2 minutes |
| **Hardware Cost** | $50-200 | $500-2000 |
| **Contactless** | ✅ Yes | ⚠️ Depends |
| **Prevents Sharing** | ❌ No | ✅ Yes |
| **Privacy Concerns** | Low | Medium |
| **Duplicate Prevention** | ✅ 4 hours | ✅ 4 hours |
| **Working Hours Calc** | ✅ Yes | ✅ Yes |
| **Security Logging** | ✅ Yes | ✅ Yes |
| **Real-time Updates** | ✅ Yes | ✅ Yes |

## Common Features

Both systems share:

✅ **Unified AttendanceService**
- Same core logic
- Consistent behavior
- Easy to maintain

✅ **Duplicate Prevention**
- Members: 4-hour window
- Staff: Same-day prevention
- Configurable via environment variables

✅ **Working Hours Calculation**
- Regular hours: Up to 8 hours
- Overtime: Beyond 8 hours
- Automatic calculation

✅ **Security Audit Logging**
- All events logged
- Success and failure tracking
- Detailed error information

✅ **Real-time Updates**
- Admin dashboard notifications
- Socket.IO integration
- Live attendance tracking

✅ **User Type Detection**
- Automatic staff vs member identification
- Verifies subscriptions/profiles
- Handles permissions

## Use Cases

### Use QR Code When:
- Budget is limited
- Quick setup needed
- Contactless preferred
- Multiple entry points
- Guest access required
- Privacy is a concern

### Use Biometric When:
- High security needed
- Prevent credential sharing
- Hands-free preferred
- Premium experience desired
- Accurate time tracking critical
- Prevent buddy punching

### Use Both When:
- Maximum flexibility needed
- Backup method desired
- Different user preferences
- Gradual migration planned

## Quick Start

### QR Code System

1. **Generate QR Code**
   ```typescript
   const result = await api.admin.qrAttendance.generateQRCode.useMutation({
     gymId: "gym_123",
     name: "Main Entrance",
     description: "Front desk QR code"
   });
   ```

2. **Print and Display**
   - Download PNG or SVG
   - Print and place at entrance
   - Users scan with phone

3. **Check-In**
   - User scans QR code
   - Redirected to check-in page
   - Automatic check-in processing

### Biometric System

1. **Setup Hardware**
   - Connect biometric device
   - Configure Socket.IO or webhook
   - Test connection

2. **Enroll Users**
   ```typescript
   // Admin initiates enrollment
   socket.emit("cloud-command", {
     action: "ENROLL_FINGERPRINT",
     commandId: "cmd_123",
     userId: "user_456",
     gymId: "gym_789"
   });
   ```

3. **Check-In**
   - User scans fingerprint/face
   - Device sends event
   - Automatic check-in processing

## API Reference

### QR Code Endpoints

**User**:
- `qrAttendance.checkIn` - Check in with QR code
- `qrAttendance.checkOut` - Check out
- `qrAttendance.getMyAttendance` - Get attendance history
- `qrAttendance.getMyStats` - Get statistics

**Admin**:
- `admin.qrAttendance.generateQRCode` - Generate QR code
- `admin.qrAttendance.listQRCodes` - List all QR codes
- `admin.qrAttendance.deactivateQRCode` - Deactivate QR code
- `admin.qrAttendance.getQRCodeStats` - Get QR code statistics
- `admin.qrAttendance.getAttendanceReport` - Get attendance report
- `admin.qrAttendance.exportAttendance` - Export data

### Biometric Endpoints

**User**:
- `biometricAttendance.checkIn` - Check in with biometric
- `biometricAttendance.checkOut` - Check out (staff)
- `biometricAttendance.getMyBiometricId` - Get biometric ID
- `biometricAttendance.getMyBiometricAttendance` - Get attendance history

**Admin**:
- `admin.biometricAttendance.getAttendanceReport` - Get attendance report
- `admin.biometricAttendance.exportAttendance` - Export data
- `admin.biometricAttendance.getEnrolledUsers` - Get enrolled users

## Configuration

### Environment Variables

```env
# Duplicate check-in window for members (hours)
QR_CODE_DUPLICATE_WINDOW_HOURS=4

# Regular working hours threshold
REGULAR_HOURS_THRESHOLD=8

# QR code secret for signature generation
QR_CODE_SECRET=your_secret_here

# Biometric webhook secret (if using webhook)
BIOMETRIC_WEBHOOK_SECRET=your_secret_here
```

## Database Schema

### User Table
```prisma
model User {
  id          String  @id
  biometricId Int?    @unique  // For biometric system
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
  source     AttendanceSource  // QR or BIOMETRIC
  qrCodeId   String?          // For QR system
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
  qrCodeId          String?  // For QR system
  verificationToken String?  // "BIOMETRIC_{id}" for biometric
  // ... other fields
}
```

### GymQRCode Table (QR System)
```prisma
model GymQRCode {
  id            String   @id
  gymId         String
  code          String   @unique
  signature     String
  isActive      Boolean
  scanCount     Int
  lastScannedAt DateTime?
  // ... other fields
}
```

## Security Features

### QR Code Security
- HMAC-SHA256 signature verification
- Unique code per QR code
- Active/inactive status control
- Rate limiting (5 per user/min, 100 per QR/min)
- Security audit logging

### Biometric Security
- Biometric ID verification
- User ownership validation
- Access control (subscription/staff profile)
- Rate limiting (5 per user/min)
- Security audit logging

### Common Security
- Duplicate prevention
- Complete audit trail
- Real-time monitoring
- Error logging
- Permission checks

## Troubleshooting

### Common Issues

**QR Code**:
- Invalid signature → Check QR_CODE_SECRET
- QR code not found → Verify code in database
- Inactive QR code → Reactivate in admin panel
- Duplicate check-in → Wait 4 hours or check out

**Biometric**:
- User not found → Enroll user first
- No active membership → Verify subscription/staff profile
- Duplicate check-in → Wait 4 hours or check out
- Device offline → Check hardware connection

**Both**:
- Hours not calculating → Ensure check-out time is set
- No real-time updates → Check Socket.IO connection
- Permission denied → Verify user access

## Best Practices

1. **Use Both Systems**
   - Primary: Biometric for regular users
   - Backup: QR code for guests/failures

2. **Monitor Regularly**
   - Check SecurityAuditLog
   - Review attendance reports
   - Monitor device status

3. **Train Staff**
   - Enrollment process
   - Check-in/check-out flow
   - Error handling

4. **Test Thoroughly**
   - Test all user types
   - Test duplicate prevention
   - Test working hours calculation
   - Test error scenarios

5. **Maintain Security**
   - Rotate secrets regularly
   - Monitor unauthorized access
   - Review audit logs
   - Update hardware firmware

## Support

For questions or issues:
1. Review relevant documentation
2. Check SecurityAuditLog for errors
3. Test in development environment
4. Contact development team

## Documentation Index

### Core Documentation
- [Unified Attendance System](./UNIFIED_ATTENDANCE_SYSTEM.md)
- [Attendance System Comparison](./ATTENDANCE_SYSTEM_COMPARISON.md)

### QR Code System
- [QR Check-in Auto Redirect](./QR_CHECKIN_AUTO_REDIRECT.md)

### Biometric System
- [Biometric Attendance System](./BIOMETRIC_ATTENDANCE_SYSTEM.md)
- [Biometric Implementation Guide](./BIOMETRIC_IMPLEMENTATION_GUIDE.md)
- [Biometric Implementation Summary](./BIOMETRIC_ATTENDANCE_SUMMARY.md)
- [Bridge Implementation Guide](./BRIDGE_IMPLEMENTATION_GUIDE.md)
- [Biometric API Compliance](./BIOMETRIC_API_COMPLIANCE.md)

### Integration
- [Socket Setup Summary](./SOCKET_SETUP_SUMMARY.md)
- [Global Socket Setup](./GLOBAL_SOCKET_SETUP.md)
- [Socket Security](./SOCKET_SECURITY.md)

## Conclusion

Both attendance systems are production-ready and fully integrated. They provide:
- ✅ Consistent behavior via unified AttendanceService
- ✅ Complete security audit logging
- ✅ Real-time admin dashboard updates
- ✅ Flexible deployment options
- ✅ Comprehensive documentation

Choose the system that best fits your needs, or use both for maximum flexibility!

