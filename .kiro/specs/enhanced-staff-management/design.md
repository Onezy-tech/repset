# Design Document

## Overview

This design document outlines the enhanced staff management system that builds upon the existing architecture to provide comprehensive staff management capabilities including UI/UX fixes, role management with enums, employment details, attendance tracking, and automated payroll calculation. The solution follows the established tRPC + Prisma architecture with feature-based organization.

## Architecture

### System Architecture Overview

The enhanced staff management system follows the existing two-layer API architecture:

1. **Frontend Layer**: React components with tRPC hooks for type-safe API calls
2. **API Layer**: tRPC routers with comprehensive input validation and error handling
3. **Service Layer**: Business logic implementation with database operations
4. **Database Layer**: Prisma ORM with PostgreSQL for data persistence

### Component Architecture

```
Enhanced Staff Management
├── Frontend Components
│   ├── Staff Table (Fixed UI/UX)
│   ├── Staff Invitation Modal (Responsive)
│   ├── Staff Profile Management
│   ├── Attendance Tracking Interface
│   └── Payroll Management Dashboard
├── API Routers (tRPC)
│   ├── Staff Management Router
│   ├── Attendance Router
│   ├── Payroll Router
│   └── Role Definition Router
├── Service Layer
│   ├── Staff Services
│   ├── Attendance Services
│   ├── Payroll Calculation Services
│   └── Role Management Services
└── Database Schema Extensions
    ├── Enhanced Staff Models
    ├── Attendance Tracking Models
    ├── Payroll Models
    └── Role Definition Enums
```

## Components and Interfaces

### 1. Enhanced Staff Role System

#### Role Definition Enums

```typescript
// src/types/staff-roles.ts
export enum StaffRoleType {
  PERSONAL_TRAINER = 'PERSONAL_TRAINER',
  GROUP_FITNESS_INSTRUCTOR = 'GROUP_FITNESS_INSTRUCTOR',
  FRONT_DESK_ASSOCIATE = 'FRONT_DESK_ASSOCIATE',
  GYM_MANAGER = 'GYM_MANAGER',
  MAINTENANCE_STAFF = 'MAINTENANCE_STAFF',
  NUTRITIONIST = 'NUTRITIONIST',
  PHYSIOTHERAPIST = 'PHYSIOTHERAPIST',
  SALES_ASSOCIATE = 'SALES_ASSOCIATE'
}

export const STAFF_ROLE_LABELS: Record<StaffRoleType, string> = {
  [StaffRoleType.PERSONAL_TRAINER]: 'Personal Trainer',
  [StaffRoleType.GROUP_FITNESS_INSTRUCTOR]: 'Group Fitness Instructor',
  [StaffRoleType.FRONT_DESK_ASSOCIATE]: 'Front Desk Associate',
  [StaffRoleType.GYM_MANAGER]: 'Gym Manager',
  [StaffRoleType.MAINTENANCE_STAFF]: 'Maintenance Staff',
  [StaffRoleType.NUTRITIONIST]: 'Nutritionist',
  [StaffRoleType.PHYSIOTHERAPIST]: 'Physiotherapist',
  [StaffRoleType.SALES_ASSOCIATE]: 'Sales Associate'
};

export const STAFF_ROLE_DESCRIPTIONS: Record<StaffRoleType, string> = {
  [StaffRoleType.PERSONAL_TRAINER]: 'Provides one-on-one fitness training',
  [StaffRoleType.GROUP_FITNESS_INSTRUCTOR]: 'Leads group fitness classes',
  [StaffRoleType.FRONT_DESK_ASSOCIATE]: 'Handles reception and member services',
  [StaffRoleType.GYM_MANAGER]: 'Oversees daily gym operations',
  [StaffRoleType.MAINTENANCE_STAFF]: 'Maintains equipment and facilities',
  [StaffRoleType.NUTRITIONIST]: 'Provides nutrition counseling and meal planning',
  [StaffRoleType.PHYSIOTHERAPIST]: 'Provides injury rehabilitation and therapy',
  [StaffRoleType.SALES_ASSOCIATE]: 'Handles membership sales and renewals'
};
```

#### Enhanced Staff Profile Interface

```typescript
// src/types/enhanced-staff.ts
export interface EnhancedStaffProfile {
  id: string;
  userId: string;
  gymId: string;
  
  // Basic Information
  employeeId: string;
  startDate: Date;
  endDate?: Date;
  status: StaffStatus;
  
  // Role Information
  roleType: StaffRoleType;
  department: string;
  
  // Employment Details (Mandatory)
  employmentDetails: EmploymentDetails;
  
  // Attendance & Payroll
  attendanceRecords?: AttendanceRecord[];
  payrollRecords?: PayrollRecord[];
  
  createdAt: Date;
  updatedAt: Date;
}

export enum StaffStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  PENDING = 'PENDING',
  TERMINATED = 'TERMINATED'
}

export interface EmploymentDetails {
  // Salary Information
  baseSalary: number;
  salaryType: SalaryType; // HOURLY, MONTHLY, ANNUAL
  currency: string;
  
  // Working Hours & Shifts
  workingHours: WorkingHours;
  shiftPattern: ShiftPattern;
  overtimeRate?: number; // Multiplier for overtime (e.g., 1.5)
  
  // Leave & Holiday Entitlements
  annualLeaveEntitlement: number; // Days per year
  sickLeaveEntitlement: number; // Days per year
  paidHolidays: string[]; // Array of holiday names/dates
  
  // Deduction Policies
  deductionPolicies: DeductionPolicy[];
  
  // Benefits
  benefits?: string[];
  
  // Contract Information
  contractType: ContractType;
  probationPeriod?: number; // Days
  noticePeriod?: number; // Days
}

export enum SalaryType {
  HOURLY = 'HOURLY',
  MONTHLY = 'MONTHLY',
  ANNUAL = 'ANNUAL'
}

export interface WorkingHours {
  regularHoursPerWeek: number;
  regularHoursPerDay: number;
  workDays: string[]; // ['Monday', 'Tuesday', ...]
  startTime: string; // '09:00'
  endTime: string; // '17:00'
}

export interface ShiftPattern {
  type: ShiftType;
  shifts?: Shift[];
}

export enum ShiftType {
  FIXED = 'FIXED',
  ROTATING = 'ROTATING',
  FLEXIBLE = 'FLEXIBLE'
}

export interface Shift {
  name: string;
  startTime: string;
  endTime: string;
  days: string[];
}

export interface DeductionPolicy {
  id: string;
  name: string;
  description: string;
  type: DeductionType;
  amount: number; // Fixed amount or percentage
  conditions?: string;
  isActive: boolean;
}

export enum DeductionType {
  FIXED_AMOUNT = 'FIXED_AMOUNT',
  PERCENTAGE = 'PERCENTAGE',
  LATE_PENALTY = 'LATE_PENALTY',
  ABSENCE_PENALTY = 'ABSENCE_PENALTY',
  EQUIPMENT_DAMAGE = 'EQUIPMENT_DAMAGE'
}

export enum ContractType {
  FULL_TIME = 'FULL_TIME',
  PART_TIME = 'PART_TIME',
  CONTRACT = 'CONTRACT',
  INTERN = 'INTERN'
}
```

### 2. Attendance Tracking System

#### Attendance Models

```typescript
// src/types/staff-attendance.ts
export interface AttendanceRecord {
  id: string;
  staffId: string;
  gymId: string;
  date: Date;
  
  // Check-in/out times
  checkInTime?: Date;
  checkOutTime?: Date;
  
  // Calculated hours
  regularHours: number;
  overtimeHours: number;
  totalHours: number;
  
  // Leave information
  leaveType?: LeaveType;
  leaveReason?: string;
  isApproved?: boolean;
  
  // Status
  attendanceStatus: AttendanceStatus;
  
  // Metadata
  notes?: string;
  recordedBy?: string; // Admin who recorded/approved
  
  createdAt: Date;
  updatedAt: Date;
}

export enum AttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  LATE = 'LATE',
  EARLY_DEPARTURE = 'EARLY_DEPARTURE',
  ON_LEAVE = 'ON_LEAVE',
  HOLIDAY = 'HOLIDAY'
}

export enum LeaveType {
  ANNUAL_LEAVE = 'ANNUAL_LEAVE',
  SICK_LEAVE = 'SICK_LEAVE',
  PERSONAL_LEAVE = 'PERSONAL_LEAVE',
  MATERNITY_LEAVE = 'MATERNITY_LEAVE',
  PATERNITY_LEAVE = 'PATERNITY_LEAVE',
  EMERGENCY_LEAVE = 'EMERGENCY_LEAVE',
  UNPAID_LEAVE = 'UNPAID_LEAVE'
}

export interface LeaveRequest {
  id: string;
  staffId: string;
  leaveType: LeaveType;
  startDate: Date;
  endDate: Date;
  reason: string;
  status: LeaveRequestStatus;
  approvedBy?: string;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export enum LeaveRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED'
}
```

### 3. Payroll Calculation System

#### Payroll Models

```typescript
// src/types/staff-payroll.ts
export interface PayrollRecord {
  id: string;
  staffId: string;
  gymId: string;
  
  // Period Information
  payPeriodStart: Date;
  payPeriodEnd: Date;
  payDate: Date;
  
  // Calculated Amounts
  basePay: number;
  overtimePay: number;
  leavePayments: number;
  bonuses: number;
  grossPay: number;
  
  // Deductions
  deductions: PayrollDeduction[];
  totalDeductions: number;
  
  // Final Amount
  netPay: number;
  
  // Status
  status: PayrollStatus;
  
  // Metadata
  calculatedBy?: string; // System or admin ID
  approvedBy?: string;
  notes?: string;
  
  // Manual Adjustments
  manualAdjustments: ManualAdjustment[];
  
  createdAt: Date;
  updatedAt: Date;
}

export interface PayrollDeduction {
  policyId: string;
  name: string;
  type: DeductionType;
  amount: number;
  description?: string;
}

export interface ManualAdjustment {
  id: string;
  type: AdjustmentType;
  amount: number;
  reason: string;
  adjustedBy: string;
  adjustedAt: Date;
}

export enum AdjustmentType {
  BONUS = 'BONUS',
  PENALTY = 'PENALTY',
  ALLOWANCE = 'ALLOWANCE',
  CORRECTION = 'CORRECTION'
}

export enum PayrollStatus {
  DRAFT = 'DRAFT',
  CALCULATED = 'CALCULATED',
  APPROVED = 'APPROVED',
  PAID = 'PAID',
  DISPUTED = 'DISPUTED'
}

export interface PayrollSummary {
  totalStaff: number;
  totalGrossPay: number;
  totalDeductions: number;
  totalNetPay: number;
  payrollPeriod: {
    start: Date;
    end: Date;
  };
  status: PayrollStatus;
}
```

### 4. UI/UX Component Fixes

#### Responsive Staff Table Component

```typescript
// src/components/admin/management/staff/StaffTable.tsx
export interface StaffTableProps {
  staff: EnhancedStaffProfile[];
  filters: StaffFilters;
  onFilterChange: (filters: StaffFilters) => void;
  onStaffSelect: (staff: EnhancedStaffProfile) => void;
  loading?: boolean;
}

// Fixed styling classes for proper scrolling and responsive design
const tableStyles = {
  container: "relative overflow-hidden", // Remove overflow-auto that causes issues
  tableWrapper: "overflow-x-auto max-h-[calc(100vh-300px)]", // Proper scrolling container
  table: "min-w-full divide-y divide-gray-200",
  stickyHeader: "sticky top-0 bg-white z-10 shadow-sm",
  filterSection: "sticky top-0 z-20 bg-white border-b border-gray-200 p-4"
};
```

#### Responsive Staff Invitation Modal

```typescript
// src/components/admin/management/staff/StaffInvitationModal.tsx
export interface StaffInvitationModalProps {
  isOpen: boolean;
  onClose: () => void;
  gymId: string;
}

// Fixed modal sizing for proper viewport fit
const modalStyles = {
  overlay: "fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4",
  modal: "bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col",
  header: "flex-shrink-0 p-6 border-b border-gray-200",
  content: "flex-1 overflow-y-auto p-6",
  footer: "flex-shrink-0 p-6 border-t border-gray-200 flex justify-between"
};
```

## Data Models

### Database Schema Extensions

#### Enhanced Staff Profile Table

```sql
-- Enhanced StaffProfile table
ALTER TABLE "StaffProfile" ADD COLUMN "employeeId" VARCHAR(50);
ALTER TABLE "StaffProfile" ADD COLUMN "status" VARCHAR(20) DEFAULT 'PENDING';
ALTER TABLE "StaffProfile" ADD COLUMN "roleType" VARCHAR(50);
ALTER TABLE "StaffProfile" ADD COLUMN "department" VARCHAR(100);
ALTER TABLE "StaffProfile" ADD COLUMN "employmentDetails" JSONB;
ALTER TABLE "StaffProfile" ADD COLUMN "endDate" TIMESTAMP;

-- Create indexes for performance
CREATE INDEX "StaffProfile_employeeId_idx" ON "StaffProfile"("employeeId");
CREATE INDEX "StaffProfile_status_idx" ON "StaffProfile"("status");
CREATE INDEX "StaffProfile_roleType_idx" ON "StaffProfile"("roleType");
```

#### Attendance Tracking Tables

```sql
-- Staff Attendance Records
CREATE TABLE "StaffAttendance" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
  "staffId" TEXT NOT NULL,
  "gymId" TEXT NOT NULL,
  "date" DATE NOT NULL,
  "checkInTime" TIMESTAMP,
  "checkOutTime" TIMESTAMP,
  "regularHours" DECIMAL(5,2) DEFAULT 0,
  "overtimeHours" DECIMAL(5,2) DEFAULT 0,
  "totalHours" DECIMAL(5,2) DEFAULT 0,
  "leaveType" VARCHAR(50),
  "leaveReason" TEXT,
  "isApproved" BOOLEAN,
  "attendanceStatus" VARCHAR(50) NOT NULL,
  "notes" TEXT,
  "recordedBy" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
  
  FOREIGN KEY ("staffId") REFERENCES "StaffProfile"("id") ON DELETE CASCADE,
  FOREIGN KEY ("gymId") REFERENCES "Gym"("id") ON DELETE CASCADE
);

-- Leave Requests
CREATE TABLE "StaffLeaveRequest" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
  "staffId" TEXT NOT NULL,
  "leaveType" VARCHAR(50) NOT NULL,
  "startDate" DATE NOT NULL,
  "endDate" DATE NOT NULL,
  "reason" TEXT NOT NULL,
  "status" VARCHAR(20) DEFAULT 'PENDING',
  "approvedBy" TEXT,
  "approvedAt" TIMESTAMP,
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
  
  FOREIGN KEY ("staffId") REFERENCES "StaffProfile"("id") ON DELETE CASCADE
);
```

#### Payroll Tables

```sql
-- Payroll Records
CREATE TABLE "StaffPayroll" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
  "staffId" TEXT NOT NULL,
  "gymId" TEXT NOT NULL,
  "payPeriodStart" DATE NOT NULL,
  "payPeriodEnd" DATE NOT NULL,
  "payDate" DATE NOT NULL,
  "basePay" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "overtimePay" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "leavePayments" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "bonuses" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "grossPay" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "deductions" JSONB NOT NULL DEFAULT '[]',
  "totalDeductions" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "netPay" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "status" VARCHAR(20) DEFAULT 'DRAFT',
  "calculatedBy" TEXT,
  "approvedBy" TEXT,
  "notes" TEXT,
  "manualAdjustments" JSONB NOT NULL DEFAULT '[]',
  "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
  
  FOREIGN KEY ("staffId") REFERENCES "StaffProfile"("id") ON DELETE CASCADE,
  FOREIGN KEY ("gymId") REFERENCES "Gym"("id") ON DELETE CASCADE
);

-- Indexes for payroll queries
CREATE INDEX "StaffPayroll_staffId_payPeriod_idx" ON "StaffPayroll"("staffId", "payPeriodStart", "payPeriodEnd");
CREATE INDEX "StaffPayroll_gymId_payDate_idx" ON "StaffPayroll"("gymId", "payDate");
CREATE INDEX "StaffPayroll_status_idx" ON "StaffPayroll"("status");
```

## Error Handling

### Enhanced Error Types

```typescript
// src/lib/errors/staff-errors.ts
export class StaffManagementError extends Error {
  constructor(
    message: string,
    public code: StaffErrorCode,
    public context?: Record<string, any>
  ) {
    super(message);
    this.name = 'StaffManagementError';
  }
}

export enum StaffErrorCode {
  STAFF_NOT_FOUND = 'STAFF_NOT_FOUND',
  INVALID_EMPLOYMENT_DETAILS = 'INVALID_EMPLOYMENT_DETAILS',
  ATTENDANCE_CONFLICT = 'ATTENDANCE_CONFLICT',
  PAYROLL_CALCULATION_ERROR = 'PAYROLL_CALCULATION_ERROR',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  INVALID_ROLE_ASSIGNMENT = 'INVALID_ROLE_ASSIGNMENT'
}

export class AttendanceError extends Error {
  constructor(
    message: string,
    public code: AttendanceErrorCode,
    public context?: Record<string, any>
  ) {
    super(message);
    this.name = 'AttendanceError';
  }
}

export enum AttendanceErrorCode {
  DUPLICATE_CHECK_IN = 'DUPLICATE_CHECK_IN',
  MISSING_CHECK_IN = 'MISSING_CHECK_IN',
  INVALID_TIME_RANGE = 'INVALID_TIME_RANGE',
  LEAVE_REQUEST_CONFLICT = 'LEAVE_REQUEST_CONFLICT'
}

export class PayrollError extends Error {
  constructor(
    message: string,
    public code: PayrollErrorCode,
    public context?: Record<string, any>
  ) {
    super(message);
    this.name = 'PayrollError';
  }
}

export enum PayrollErrorCode {
  CALCULATION_FAILED = 'CALCULATION_FAILED',
  MISSING_ATTENDANCE_DATA = 'MISSING_ATTENDANCE_DATA',
  INVALID_DEDUCTION_POLICY = 'INVALID_DEDUCTION_POLICY',
  PAYROLL_ALREADY_PROCESSED = 'PAYROLL_ALREADY_PROCESSED'
}
```

### Error Handling Middleware

```typescript
// src/server/middleware/staff-error-middleware.ts
export const staffErrorMiddleware = t.middleware(async ({ next, ctx }) => {
  try {
    return await next();
  } catch (error) {
    if (error instanceof StaffManagementError) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: error.message,
        cause: error
      });
    }
    
    if (error instanceof AttendanceError) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: error.message,
        cause: error
      });
    }
    
    if (error instanceof PayrollError) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
        cause: error
      });
    }
    
    throw error;
  }
});
```

## Testing Strategy

### Unit Testing

1. **Service Layer Tests**
   - Staff management service functions
   - Attendance calculation logic
   - Payroll calculation algorithms
   - Role validation functions

2. **Component Tests**
   - Staff table rendering and filtering
   - Modal responsiveness and form validation
   - Attendance tracking interface
   - Payroll dashboard components

3. **API Tests**
   - tRPC router endpoint testing
   - Input validation testing
   - Error handling verification
   - Permission checking tests

### Integration Testing

1. **End-to-End Workflows**
   - Complete staff invitation process
   - Attendance tracking and payroll calculation
   - Role assignment and permission validation
   - UI/UX responsiveness across devices

2. **Database Integration**
   - Data consistency across related tables
   - Transaction handling for payroll processing
   - Performance testing for large datasets

### Performance Testing

1. **Load Testing**
   - Staff table with large datasets (1000+ staff members)
   - Concurrent attendance tracking
   - Bulk payroll calculations

2. **UI Performance**
   - Modal rendering performance
   - Table scrolling and filtering responsiveness
   - Real-time updates for attendance tracking

## Security Considerations

### Data Protection

1. **Sensitive Data Handling**
   - Encryption of salary and employment details
   - Secure storage of attendance records
   - Audit logging for payroll access

2. **Access Control**
   - Role-based permissions for staff management
   - Gym-scoped data access
   - Admin-only access to payroll functions

### Compliance

1. **Data Privacy**
   - GDPR compliance for employee data
   - Right to data deletion
   - Data export capabilities

2. **Financial Compliance**
   - Audit trails for payroll calculations
   - Immutable payroll records
   - Regulatory reporting capabilities

## Performance Optimizations

### Database Optimizations

1. **Indexing Strategy**
   - Composite indexes for attendance queries
   - Partial indexes for active staff
   - JSON indexes for employment details

2. **Query Optimization**
   - Efficient pagination for staff lists
   - Optimized attendance aggregations
   - Cached payroll calculations

### Frontend Optimizations

1. **Component Optimization**
   - Virtual scrolling for large staff tables
   - Lazy loading for staff profiles
   - Memoized calculations for payroll displays

2. **State Management**
   - Optimistic updates for attendance
   - Efficient cache invalidation
   - Background data synchronization

## Migration Strategy

### Database Migrations

1. **Schema Updates**
   - Add new columns to existing tables
   - Create new attendance and payroll tables
   - Update indexes and constraints

2. **Data Migration**
   - Migrate existing staff data to new schema
   - Set default employment details for existing staff
   - Create initial attendance records

### Feature Rollout

1. **Phased Implementation**
   - Phase 1: UI/UX fixes and role enums
   - Phase 2: Enhanced employment details
   - Phase 3: Attendance tracking
   - Phase 4: Payroll calculation and management

2. **Backward Compatibility**
   - Maintain existing API endpoints during transition
   - Gradual migration of frontend components
   - Feature flags for new functionality