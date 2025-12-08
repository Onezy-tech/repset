# QR Code Attendance System - Design Document

## Overview

This design document outlines the technical implementation of a QR code-based attendance system for the RepSet gym management platform. The system enables both members and staff to check in by scanning gym-specific QR codes using any standard QR code scanner (Google Lens, smartphone camera, etc.). The solution integrates seamlessly with the existing Next.js 15, tRPC, Prisma, and PostgreSQL stack.

### Key Design Principles

- **Simplicity**: Use standard QR code scanners - no custom app required
- **Security**: Cryptographically signed QR codes to prevent tampering
- **Performance**: Efficient duplicate detection and fast check-in processing
- **Integration**: Leverage existing authentication, authorization, and data models
- **Scalability**: Support multiple gyms with unique QR codes per location
- **Unified System**: Single QR code system for both members and staff with role-based handling

## Architecture

### High-Level Flow

```mermaid
sequenceDiagram
    participant U as User (Member/Staff)
    participant QR as QR Code
    participant S as Scanner (Google Lens)
    participant W as Web App
    participant API as tRPC API
    participant DB as Database

    U->>QR: Scans QR code at gym
    QR->>S: QR data decoded
    S->>W: Redirects to check-in URL
    W->>API: POST check-in request
    API->>API: Verify signature
    API->>API: Check authentication
    API->>API: Determine user role (Member/Staff)
    API->>API: Validate duplicate
    API->>DB: Create attendance record (Attendance or StaffAttendance)
    DB->>API: Confirmation
    API->>W: Success response
    W->>U: Display confirmation
```

### Technology Stack Integration

- **Frontend**: Next.js 15 App Router with React Server Components
- **API Layer**: tRPC v10 for type-safe API calls
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Clerk (existing integration)
- **QR Generation**: `qrcode` npm package
- **Cryptography**: Node.js `crypto` module for HMAC signatures

## Components and Interfaces

### 1. Database Schema Extensions

Both `Attendance` (member) and `StaffAttendance` models will be extended to support QR-based check-ins:

```prisma
// Existing Attendance model - new fields will be added:
model Attendance {
  // ... existing fields ...
  
  // New fields for QR attendance
  qrCodeId          String?           // Reference to QR code used
  qrCode            GymQRCode?        @relation("MemberAttendanceQR", fields: [qrCodeId], references: [id])
  verificationToken String?           // Token used for verification
  
  @@index([qrCodeId])
}

// Existing StaffAttendance model - new fields will be added:
model StaffAttendance {
  // ... existing fields ...
  
  // New fields for QR attendance
  qrCodeId          String?           // Reference to QR code used
  qrCode            GymQRCode?        @relation("StaffAttendanceQR", fields: [qrCodeId], references: [id])
  verificationToken String?           // Token used for verification
  
  @@index([qrCodeId])
}

// New model for QR code management
model GymQRCode {
  id            String    @id @default(cuid())
  gymId         String
  gym           Gym       @relation(fields: [gymId], references: [id], onDelete: Cascade)
  
  // QR Code data
  code          String    @unique  // Unique identifier for this QR code
  signature     String              // HMAC signature for verification
  
  // Metadata
  name          String?             // Optional name (e.g., "Main Entrance", "Side Door")
  description   String?
  isActive      Boolean   @default(true)
  
  // Usage tracking
  scanCount     Int       @default(0)
  lastScannedAt DateTime?
  
  // Audit
  createdBy     String              // Admin who created this QR code
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  // Relations
  memberAttendances Attendance[]       @relation("MemberAttendanceQR")
  staffAttendances  StaffAttendance[]  @relation("StaffAttendanceQR")
  
  @@index([gymId, isActive])
  @@index([code])
}
```

### 2. QR Code Data Structure

Each QR code encodes a URL with the following structure:

```
https://app.repset.com/qr/check-in?c={code}&s={signature}&g={gymId}
```

**Parameters:**
- `c` (code): Unique identifier for the QR code (cuid)
- `s` (signature): HMAC-SHA256 signature of `{code}:{gymId}:{secret}`
- `g` (gymId): Gym identifier for quick lookup

**Example:**
```
https://app.repset.com/qr/check-in?c=clx123abc&s=a3f2b1c4d5e6f7g8h9i0&g=gym_abc123
```

### 3. API Endpoints (tRPC Routers)

#### Admin Router (`src/server/api/routers/admin/qrAttendance.ts`)

```typescript
// QR Code Management Procedures
export const adminQRAttendanceRouter = createTRPCRouter({
  // Generate new QR code for gym
  generateQRCode: adminProcedure
    .input(z.object({
      gymId: z.string(),
      name: z.string().optional(),
      description: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // 1. Verify admin has permission for gym
      // 2. Generate unique code
      // 3. Create HMAC signature
      // 4. Save to database
      // 5. Generate QR code image (PNG/SVG)
      // 6. Return QR code data and image URLs
    }),

  // List QR codes for gym
  listQRCodes: adminProcedure
    .input(z.object({
      gymId: z.string(),
    }))
    .query(async ({ ctx, input }) => {
      // Return all QR codes for gym with usage stats
    }),

  // Deactivate QR code
  deactivateQRCode: adminProcedure
    .input(z.object({
      qrCodeId: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Set isActive = false
    }),

  // Get QR code usage statistics
  getQRCodeStats: adminProcedure
    .input(z.object({
      qrCodeId: z.string(),
      dateRange: z.object({
        start: z.date(),
        end: z.date(),
      }).optional(),
    }))
    .query(async ({ ctx, input }) => {
      // Return scan count, unique users, time distribution
    }),

  // View attendance reports
  getAttendanceReport: adminProcedure
    .input(z.object({
      gymId: z.string(),
      dateRange: z.object({
        start: z.date(),
        end: z.date(),
      }),
      filters: z.object({
        qrCodeId: z.string().optional(),
      }).optional(),
    }))
    .query(async ({ ctx, input }) => {
      // Return attendance data with aggregations
    }),

  // Export attendance data
  exportAttendance: adminProcedure
    .input(z.object({
      gymId: z.string(),
      dateRange: z.object({
        start: z.date(),
        end: z.date(),
      }),
      format: z.enum(['csv', 'json']),
    }))
    .mutation(async ({ ctx, input }) => {
      // Generate CSV/JSON export
    }),
});
```

#### Unified Check-in Router (`src/server/api/routers/qrAttendance.ts`)

```typescript
// Unified QR Check-in Procedures (handles both members and staff)
export const qrAttendanceRouter = createTRPCRouter({
  // Process QR code check-in (auto-detects member vs staff)
  checkIn: protectedProcedure
    .input(z.object({
      code: z.string(),
      signature: z.string(),
      gymId: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      // 1. Verify signature
      // 2. Check QR code is active
      // 3. Verify user is authenticated
      // 4. Determine user role (member or staff) for this gym
      // 5. For members: Check active subscription
      // 6. For staff: Check staff profile exists for gym
      // 7. Check for duplicate check-in (4-hour window for members, same-day for staff)
      // 8. Create appropriate attendance record (Attendance or StaffAttendance)
      // 9. Update QR code scan count
      // 10. Return success with check-in details
    }),

  // Get user's attendance history (member or staff)
  getMyAttendance: protectedProcedure
    .input(z.object({
      gymId: z.string().optional(),
      dateRange: z.object({
        start: z.date(),
        end: z.date(),
      }).optional(),
      limit: z.number().default(50),
      offset: z.number().default(0),
    }))
    .query(async ({ ctx, input }) => {
      // Determine user role and return appropriate attendance records
    }),

  // Get attendance statistics (member or staff)
  getMyStats: protectedProcedure
    .input(z.object({
      gymId: z.string().optional(),
      period: z.enum(['week', 'month', 'year']).default('month'),
    }))
    .query(async ({ ctx, input }) => {
      // Return visit count, streak, trends based on user role
    }),

  // Check-out (works for both members and staff)
  checkOut: protectedProcedure
    .input(z.object({
      attendanceId: z.string(),
      userType: z.enum(['member', 'staff']),
    }))
    .mutation(async ({ ctx, input }) => {
      // Update checkOutAt/checkOutTime timestamp in appropriate table
    }),
});
```

### 4. Service Layer

#### QR Code Service (`src/server/services/qr/qrCodeService.ts`)

```typescript
export class QRCodeService {
  // Generate unique QR code with signature
  async generateQRCode(params: {
    gymId: string;
    name?: string;
    description?: string;
    createdBy: string;
  }): Promise<QRCodeData>

  // Verify QR code signature
  verifySignature(code: string, signature: string, gymId: string): boolean

  // Generate QR code images (PNG, SVG)
  async generateQRImages(url: string): Promise<{
    pngUrl: string;
    svgUrl: string;
  }>

  // Deactivate QR code
  async deactivateQRCode(qrCodeId: string): Promise<void>

  // Get QR code statistics
  async getQRCodeStats(qrCodeId: string, dateRange?: DateRange): Promise<QRStats>
}
```

#### Attendance Service (`src/server/services/attendance/attendanceService.ts`)

```typescript
export class AttendanceService {
  // Process check-in (handles both member and staff)
  async processCheckIn(params: {
    userId: string;
    gymId: string;
    qrCodeId: string;
    verificationToken: string;
    userType: 'member' | 'staff';
  }): Promise<AttendanceRecord | StaffAttendanceRecord>

  // Check for duplicate check-in
  async checkDuplicateCheckIn(
    userId: string,
    gymId: string,
    userType: 'member' | 'staff',
    windowHours?: number // 4 hours for members, 24 hours (same day) for staff
  ): Promise<{ isDuplicate: boolean; lastCheckIn?: AttendanceRecord | StaffAttendanceRecord }>

  // Get user attendance history (member or staff)
  async getUserAttendance(
    userId: string,
    userType: 'member' | 'staff',
    filters: AttendanceFilters
  ): Promise<PaginatedAttendance>

  // Get attendance statistics (combined or separate)
  async getAttendanceStats(
    gymId: string,
    dateRange: DateRange,
    userType?: 'member' | 'staff' | 'all'
  ): Promise<AttendanceStats>

  // Export attendance data (supports both types)
  async exportAttendance(
    gymId: string,
    dateRange: DateRange,
    format: 'csv' | 'json',
    userType?: 'member' | 'staff' | 'all'
  ): Promise<string>

  // Process check-out (handles both types)
  async processCheckOut(
    attendanceId: string,
    userType: 'member' | 'staff'
  ): Promise<AttendanceRecord | StaffAttendanceRecord>

  // Calculate staff working hours
  async calculateStaffHours(
    staffAttendanceId: string
  ): Promise<{ regularHours: number; overtimeHours: number; totalHours: number }>
}
```

### 5. Frontend Components

#### Admin Components

**QR Code Generator** (`src/components/admin/qr/QRCodeGenerator.tsx`)
- Form to create new QR codes
- Preview of generated QR code
- Download buttons (PNG, SVG)
- Print functionality

**QR Code List** (`src/components/admin/qr/QRCodeList.tsx`)
- Table of all QR codes for gym
- Status indicators (active/inactive)
- Usage statistics
- Actions (view, deactivate, regenerate)

**Attendance Dashboard** (`src/components/admin/attendance/AttendanceDashboard.tsx`)
- Daily/weekly/monthly attendance charts (separate tabs for members/staff)
- Real-time check-in feed (shows both members and staff)
- Top visiting members
- Staff attendance summary (present/absent/late)
- Peak hours visualization

**Attendance Report** (`src/components/admin/attendance/AttendanceReport.tsx`)
- Date range selector
- Filters (QR code, member/staff, user type)
- Export functionality (separate or combined reports)
- Detailed attendance table
- For staff: Include working hours, overtime calculations

#### User Components (Member & Staff)

**Check-in Page** (`src/app/qr/check-in/page.tsx`)
- QR code verification
- Auto-detect user role (member/staff)
- Check-in confirmation with role-specific messaging
- Error handling (invalid QR, duplicate check-in)
- Redirect to authentication if needed

**Attendance History** (`src/components/attendance/AttendanceHistory.tsx`)
- List of past check-ins (role-aware)
- Date filters
- Gym location display
- Check-in/check-out times
- For staff: Display working hours, overtime

**Attendance Stats** (`src/components/attendance/AttendanceStats.tsx`)
- Visit count
- Current streak (members)
- Monthly trends chart
- For members: Goal progress
- For staff: Total hours worked, attendance rate

## Data Models

### QR Code Data Structure

```typescript
interface QRCodeData {
  id: string;
  gymId: string;
  code: string;
  signature: string;
  name?: string;
  description?: string;
  isActive: boolean;
  scanCount: number;
  lastScannedAt?: Date;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Attendance Records

```typescript
// Member Attendance Record
interface AttendanceRecord {
  id: string;
  userId: string;
  gymId: string;
  qrCodeId?: string;
  checkInAt: Date;
  checkOutAt?: Date;
  source: 'MANUAL' | 'CLASS' | 'QR';
  verificationToken?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Staff Attendance Record
interface StaffAttendanceRecord {
  id: string;
  staffId: string;
  gymId: string;
  qrCodeId?: string;
  date: Date;
  checkInTime?: Date;
  checkOutTime?: Date;
  regularHours: number;
  overtimeHours: number;
  totalHours: number;
  attendanceStatus: string; // 'PRESENT', 'ABSENT', 'LATE', etc.
  verificationToken?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Check-in Response

```typescript
interface CheckInResponse {
  success: boolean;
  userType: 'member' | 'staff';
  attendance?: AttendanceRecord | StaffAttendanceRecord;
  message: string;
  isDuplicate?: boolean;
  lastCheckIn?: {
    checkInAt: Date;
    gymName: string;
  };
}
```

## Error Handling

### Error Types

```typescript
enum QRAttendanceError {
  INVALID_SIGNATURE = 'INVALID_SIGNATURE',
  QR_CODE_NOT_FOUND = 'QR_CODE_NOT_FOUND',
  QR_CODE_INACTIVE = 'QR_CODE_INACTIVE',
  UNAUTHENTICATED = 'UNAUTHENTICATED',
  NO_ACTIVE_SUBSCRIPTION = 'NO_ACTIVE_SUBSCRIPTION',
  DUPLICATE_CHECKIN = 'DUPLICATE_CHECKIN',
  GYM_NOT_FOUND = 'GYM_NOT_FOUND',
  PERMISSION_DENIED = 'PERMISSION_DENIED',
}
```

### Error Handling Strategy

1. **Invalid Signature**: Log security event, return 403 error
2. **Inactive QR Code**: Return user-friendly message to contact gym
3. **Unauthenticated**: Redirect to sign-in with return URL
4. **No Subscription**: Show subscription required message with link to plans
5. **Duplicate Check-in**: Show last check-in time with check-out option
6. **Server Errors**: Log error, show generic message, retry option

## Security Considerations

### QR Code Security

1. **HMAC Signature**: Each QR code includes HMAC-SHA256 signature
   - Secret key stored in environment variables
   - Signature format: `HMAC(code:gymId:timestamp, secret)`
   - Prevents QR code forgery

2. **QR Code Deactivation**: Admins can deactivate compromised QR codes

3. **Rate Limiting**: Implement rate limiting on check-in endpoint
   - Max 5 check-in attempts per minute per user
   - Max 100 check-ins per minute per QR code

4. **Audit Logging**: Log all check-in attempts with:
   - User ID
   - QR code ID
   - Timestamp
   - IP address
   - Success/failure status

### Authentication & Authorization

1. **Member Check-in**:
   - Must be authenticated (Clerk)
   - Must have active subscription to gym
   - Duplicate check-in prevention (4-hour window)

2. **Staff Check-in**:
   - Must be authenticated (Clerk)
   - Must have active staff profile for gym
   - Duplicate check-in prevention (same-day window)
   - Auto-calculate working hours on check-out

3. **Admin QR Management**:
   - Must have ADMIN or STAFF role for gym
   - Permission checks via existing middleware

4. **Data Access**:
   - Members can only view their own attendance
   - Staff can only view their own attendance
   - Admins can view all attendance (members + staff) for their gyms
   - Superadmins can view all data

## Testing Strategy

### Unit Tests

1. **QR Code Service**
   - Signature generation and verification
   - QR code image generation
   - Deactivation logic

2. **Attendance Service**
   - Duplicate check-in detection
   - Check-in validation logic
   - Statistics calculations

3. **Utilities**
   - Date range calculations
   - Export formatting (CSV, JSON)

### Integration Tests

1. **Check-in Flow**
   - Member: Valid QR code scan → successful check-in
   - Staff: Valid QR code scan → successful check-in with attendance status
   - Invalid signature → error
   - Duplicate check-in → rejection with message (different windows for member/staff)
   - Unauthenticated user → redirect to sign-in

2. **Admin QR Management**
   - Generate QR code → verify database entry
   - Deactivate QR code → verify check-in fails for both members and staff
   - View statistics → verify calculations for both user types

3. **Attendance Reports**
   - Date range filtering
   - Export functionality (separate and combined reports)
   - Pagination
   - Staff hours calculation accuracy

### End-to-End Tests

1. **Member Journey**
   - Scan QR code → check-in → view history
   - Attempt duplicate check-in → see error
   - Check-out → verify timestamp

2. **Staff Journey**
   - Scan QR code → check-in → view attendance
   - Work full day → check-out → verify hours calculated
   - View attendance history → see working hours breakdown

3. **Admin Journey**
   - Generate QR code → download → print
   - View attendance dashboard → filter by member/staff
   - Export report → verify CSV format for both user types
   - Review staff attendance → verify hours and status

## Performance Considerations

### Database Optimization

1. **Indexes**:
   - `Attendance(userId, checkInAt)` - member history queries
   - `Attendance(gymId, checkInAt)` - gym reports
   - `Attendance(qrCodeId)` - QR code statistics
   - `StaffAttendance(staffId, date)` - staff history queries
   - `StaffAttendance(gymId, date)` - gym staff reports
   - `StaffAttendance(qrCodeId)` - QR code statistics for staff
   - `GymQRCode(code)` - fast QR lookup
   - `GymQRCode(gymId, isActive)` - active QR codes per gym

2. **Query Optimization**:
   - Use pagination for attendance history
   - Implement cursor-based pagination for large datasets
   - Cache frequently accessed data (QR code details)

3. **Duplicate Check-in Queries**:
   ```sql
   -- Member duplicate check (4-hour window)
   SELECT * FROM "Attendance"
   WHERE "userId" = ? 
     AND "gymId" = ?
     AND "checkInAt" > NOW() - INTERVAL '4 hours'
   ORDER BY "checkInAt" DESC
   LIMIT 1
   
   -- Staff duplicate check (same day)
   SELECT * FROM "StaffAttendance"
   WHERE "staffId" = ? 
     AND "gymId" = ?
     AND "date" = CURRENT_DATE
   ORDER BY "checkInTime" DESC
   LIMIT 1
   ```

### Caching Strategy

1. **QR Code Data**: Cache for 1 hour (rarely changes)
2. **Gym Details**: Cache for 30 minutes
3. **Attendance Stats**: Cache for 5 minutes (dashboard)

### Scalability

1. **QR Code Generation**: Async job for bulk generation
2. **Report Export**: Background job for large datasets
3. **Real-time Updates**: WebSocket for live attendance feed (optional)

## Staff-Specific Features

### Working Hours Calculation

When staff check out, the system automatically calculates:

1. **Regular Hours**: Hours worked up to the configured threshold (default: 8 hours)
2. **Overtime Hours**: Hours worked beyond the regular hours threshold
3. **Total Hours**: Sum of regular and overtime hours

**Calculation Logic**:
```typescript
const checkInTime = new Date(staffAttendance.checkInTime);
const checkOutTime = new Date(staffAttendance.checkOutTime);
const totalMinutes = (checkOutTime - checkInTime) / (1000 * 60);
const totalHours = totalMinutes / 60;

const regularHoursThreshold = 8; // Configurable per gym
const regularHours = Math.min(totalHours, regularHoursThreshold);
const overtimeHours = Math.max(0, totalHours - regularHoursThreshold);
```

### Attendance Status

Staff attendance records include an `attendanceStatus` field:

- **PRESENT**: Staff checked in on time
- **LATE**: Staff checked in after scheduled start time (if shift scheduling is implemented)
- **ABSENT**: No check-in record for scheduled day
- **HALF_DAY**: Worked less than half of regular hours
- **ON_LEAVE**: Staff has approved leave for the day

### Staff Attendance Dashboard

Admins can view:
- Daily staff attendance summary (present/absent/late counts)
- Individual staff attendance history
- Working hours breakdown (regular vs overtime)
- Attendance rate percentage
- Late arrival trends
- Export staff attendance for payroll processing

## Configuration

### Environment Variables

```env
# QR Code Security
QR_CODE_SECRET=<random-256-bit-secret>

# QR Code Settings
QR_CODE_DUPLICATE_WINDOW_HOURS=4
QR_CODE_MAX_SCANS_PER_MINUTE=100

# Feature Flags
ENABLE_QR_ATTENDANCE=true
ENABLE_QR_CHECKOUT=true
```

### Admin Configuration

Admins can configure per-gym:
- Member duplicate check-in window (default: 4 hours)
- Staff duplicate check-in window (default: same day)
- Require check-out for members (default: false)
- Require check-out for staff (default: true)
- Auto check-out after X hours (default: disabled for members, 12 hours for staff)
- Staff regular hours threshold (default: 8 hours)
- Staff overtime calculation enabled (default: true)

## Migration Plan

### Phase 1: Database Schema
1. Create `GymQRCode` model
2. Add QR-related fields to `Attendance` model
3. Run Prisma migrations

### Phase 2: Backend Implementation
1. Implement QR code service
2. Implement attendance service
3. Create tRPC routers
4. Add security middleware

### Phase 3: Admin Interface
1. QR code generator page
2. QR code management page
3. Attendance dashboard enhancements
4. Report export functionality

### Phase 4: User Interface (Member & Staff)
1. Unified check-in landing page (role-aware)
2. Attendance history page (role-specific views)
3. Attendance statistics widget (role-specific metrics)
4. Staff working hours dashboard

### Phase 5: Testing & Deployment
1. Unit tests
2. Integration tests
3. E2E tests
4. Staging deployment
5. Production rollout

## Future Enhancements

1. **Offline Check-in**: PWA support for offline QR scanning
2. **Geofencing**: Verify user is physically at gym location
3. **NFC Support**: Alternative to QR codes for check-in
4. **Biometric Verification**: Optional face/fingerprint verification
5. **Guest Check-in**: QR codes for guest passes
6. **Class Integration**: Auto-enroll in classes upon check-in
7. **Gamification**: Badges, streaks, leaderboards (members)
8. **Analytics**: ML-powered insights on attendance patterns
9. **Staff Shift Management**: Integration with shift scheduling
10. **Automated Payroll**: Link staff attendance to payroll calculations
11. **Break Time Tracking**: Multiple check-in/out for staff breaks
12. **Late Arrival Notifications**: Auto-notify admins of staff tardiness
