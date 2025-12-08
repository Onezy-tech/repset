# Security Audit Logging Implementation

## Overview

This document describes the security audit logging implementation for the QR attendance system. All security-related events are now logged to the `SecurityAuditLog` table for monitoring, compliance, and security analysis.

## Implemented Audit Logging

### 1. QR Code Generation (Service Layer)

**Location**: `src/server/services/qr/qrCodeService.ts`

**Event**: `QR_CODE_GENERATED`
- **Action**: Logged when a new QR code is created
- **Severity**: LOW
- **Data Logged**:
  - User ID (admin who created the QR code)
  - QR code ID
  - Gym ID
  - QR code name
  - Timestamp

### 2. QR Code Deactivation (Service Layer)

**Location**: `src/server/services/qr/qrCodeService.ts`

**Event**: `QR_CODE_DEACTIVATED`
- **Action**: Logged when a QR code is deactivated
- **Severity**: MEDIUM
- **Data Logged**:
  - User ID (admin who deactivated the QR code)
  - QR code ID
  - Gym ID
  - QR code name
  - Timestamp

### 3. Check-in Attempts (Service Layer & Router)

**Location**: `src/server/services/qr/attendanceService.ts` and `src/server/api/routers/qrAttendance.ts`

#### Success Events

**Event**: `QR_CHECK_IN_SUCCESS`
- **Severity**: LOW
- **Data Logged**:
  - User ID
  - QR code ID
  - Gym ID
  - User type (member/staff)
  - Attendance record ID
  - Timestamp
  - IP address (when available)

#### Failure Events

**Event**: `QR_CHECK_IN_INVALID_SIGNATURE`
- **Severity**: HIGH
- **Reason**: Invalid QR code signature detected
- **Data Logged**: User ID, QR code, gym ID, timestamp, IP address

**Event**: `QR_CHECK_IN_QR_NOT_FOUND`
- **Severity**: MEDIUM
- **Reason**: QR code not found in database
- **Data Logged**: User ID, QR code, gym ID, timestamp

**Event**: `QR_CHECK_IN_QR_INACTIVE`
- **Severity**: MEDIUM
- **Reason**: Attempted to use inactive QR code
- **Data Logged**: User ID, QR code ID, gym ID, timestamp

**Event**: `QR_CHECK_IN_NO_SUBSCRIPTION`
- **Severity**: LOW
- **Reason**: User has no active membership or staff profile
- **Data Logged**: User ID, QR code ID, gym ID, timestamp

**Event**: `QR_CHECK_IN_DUPLICATE`
- **Severity**: LOW
- **Reason**: Duplicate check-in attempt within time window
- **Data Logged**: User ID, QR code ID, gym ID, user type, last check-in time, timestamp

**Event**: `QR_CHECK_IN_RATE_LIMIT`
- **Severity**: HIGH (user) / CRITICAL (QR code)
- **Reason**: Rate limit exceeded
- **Data Logged**: User ID, QR code ID, gym ID, attempt count, timestamp

## Security Audit Log Schema

All events are stored in the `SecurityAuditLog` table with the following fields:

```prisma
model SecurityAuditLog {
  id         String                @id @default(cuid())
  userId     String                // User who performed the action
  sessionId  String?               // Optional session identifier
  action     String                // Action performed (e.g., "QR_CHECK_IN_SUCCESS")
  resource   String                // Resource accessed (e.g., "qr_attendance")
  resourceId String?               // Specific resource ID (QR code ID, attendance ID)
  gymId      String?               // Gym context
  result     SecurityAuditResult   // ALLOWED or DENIED
  reason     String?               // Reason for denial or additional context
  ipAddress  String                // IP address of the request
  userAgent  String                // User agent string
  requestId  String?               // Request ID for correlation
  severity   SecurityAuditSeverity // LOW, MEDIUM, HIGH, CRITICAL
  metadata   Json?                 // Additional context as JSON
  timestamp  DateTime              // When the event occurred
  createdAt  DateTime              // When the log entry was created
}
```

## Severity Levels

- **LOW**: Normal operations, successful access, minor issues
- **MEDIUM**: Failed permissions, inactive resources, validation failures
- **HIGH**: Suspicious activity, repeated failures, invalid signatures
- **CRITICAL**: Security violations, potential attacks, rate limit abuse

## Querying Audit Logs

Audit logs can be queried using the `SecurityAuditor` service:

```typescript
import { SecurityAuditor } from "@/server/services/security/securityAuditor";

const auditor = new SecurityAuditor(prisma);

// Get security events with filters
const events = await auditor.getSecurityEvents({
  userId: "user_123",
  gymId: "gym_456",
  resource: "qr_attendance",
  result: "DENIED",
  severity: "HIGH",
  startDate: new Date("2024-01-01"),
  endDate: new Date("2024-12-31"),
  limit: 100,
  offset: 0,
});
```

## Monitoring and Alerts

### Recommended Monitoring

1. **High Severity Events**: Monitor for HIGH and CRITICAL severity events
2. **Failed Signature Verifications**: Track `QR_CHECK_IN_INVALID_SIGNATURE` events
3. **Rate Limit Violations**: Alert on `QR_CHECK_IN_RATE_LIMIT` events
4. **Inactive QR Code Usage**: Monitor `QR_CHECK_IN_QR_INACTIVE` attempts
5. **Repeated Failures**: Track users with multiple failed check-in attempts

### Security Metrics

- Total check-in attempts (success vs. failure)
- Invalid signature attempts per user/QR code
- Rate limit violations per user/QR code
- Inactive QR code usage attempts
- Duplicate check-in attempts

## Compliance

This audit logging implementation supports:

- **Security Monitoring**: Track all access attempts and security violations
- **Compliance Requirements**: Maintain audit trail for regulatory compliance
- **Incident Response**: Investigate security incidents with detailed logs
- **User Activity Tracking**: Monitor user behavior and detect anomalies
- **Performance Analysis**: Analyze QR code usage patterns and system performance

## Best Practices

1. **Regular Review**: Review audit logs regularly for suspicious activity
2. **Retention Policy**: Implement log retention policy based on compliance requirements
3. **Access Control**: Restrict access to audit logs to authorized personnel only
4. **Alerting**: Set up automated alerts for critical security events
5. **Archival**: Archive old logs for long-term storage and analysis

## Future Enhancements

1. **IP Address Capture**: Capture actual IP addresses from request context
2. **User Agent Parsing**: Parse and store detailed user agent information
3. **Geolocation**: Add geolocation data for check-in attempts
4. **Real-time Alerts**: Implement real-time alerting for critical events
5. **Dashboard**: Create security dashboard for visualizing audit logs
6. **Anomaly Detection**: Implement ML-based anomaly detection
7. **Export Functionality**: Add audit log export for compliance reporting
