# Design Document

## Overview

The Admin Staff Management System is a comprehensive administrative interface that allows gym administrators to manage all staff operations through a centralized dashboard. The system addresses current issues where no staff data is displayed, staff-side features appear in admin views, and provides a clean separation between admin and staff functionalities.

The design focuses on creating a robust admin-only interface with proper data fetching, organized tabbed views within staff profiles, and complete removal of payroll management features as requested.

## Architecture

### Current Issues Identified

1. **Data Loading Problems**: Staff list shows empty despite having staff data in the database
2. **Permission Confusion**: Staff profile shows "Edit Profile" and "Raise Leave Request" buttons (staff-side features)
3. **Unwanted Features**: Payroll management tab exists but is not wanted
4. **API Integration**: Enhanced staff service exists but may not be properly connected to the UI

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                    Admin Staff Management                    │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │   Staff List    │  │  Staff Profile  │  │   Staff Stats   │ │
│  │   Dashboard     │  │    Viewer       │  │   Dashboard     │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│                    Data Layer                               │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │ Enhanced Staff  │  │   Attendance    │  │ Leave Request   │ │
│  │    Service      │  │    Service      │  │    Service      │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### 1. Staff List Dashboard (Fixed)

**Current Issues:**
- Empty staff list despite data existing
- API calls may be failing or returning empty results

**Design Solution:**
- Fix API integration to properly fetch staff data
- Implement proper error handling and loading states
- Ensure staff statistics display real data

**Interface Updates:**
```typescript
interface StaffListProps {
  gymId: string;
  onStaffSelect: (staffId: string) => void;
  refreshTrigger?: number; // For forcing refresh
}

interface StaffMember {
  id: string;
  userId: string;
  employeeId: string;
  name: string;
  email: string;
  role: StaffRoleType;
  status: StaffStatus;
  department: string;
  contractType: ContractType;
  attendanceToday: AttendanceStatus;
  lastSeen: Date | null;
  workingHours: string;
  // Remove salary field as payroll is not wanted
}
```

### 2. Enhanced Staff Profile Drawer (Admin-Only)

**Current Issues:**
- Shows "Edit Profile" button (staff-side feature)
- Shows "Raise Leave Request" button (staff-side feature)
- Includes Payroll tab (not wanted)

**Design Solution:**
- Remove all staff-side action buttons
- Replace with admin-specific controls
- Remove payroll tab completely
- Reorganize tabs for admin operations

**Updated Tab Structure:**
```typescript
interface AdminStaffProfileTabs {
  overview: {
    basicInfo: StaffBasicInfo;
    employmentSummary: EmploymentSummary;
    adminControls: AdminActionButtons;
  };
  employmentDetails: {
    contractInfo: ContractDetails;
    workingHours: WorkingHoursConfig;
    roleAssignment: RoleManagement;
  };
  attendance: {
    attendanceOverview: AttendanceMetrics;
    attendanceRecords: AttendanceHistory;
    leaveManagement: LeaveRequestManagement;
  };
  // Payroll tab completely removed
}
```

**Admin Action Buttons:**
```typescript
interface AdminActionButtons {
  editEmploymentDetails: () => void;
  manageRole: () => void;
  suspendActivate: () => void;
  viewFullHistory: () => void;
  // No staff-side actions like "Edit Profile" or "Raise Leave Request"
}
```

### 3. Leave Management Interface (Admin View)

**Design:**
- Admin can view all leave requests from staff member
- Admin can approve/deny pending requests
- Admin can view leave history and patterns
- No option for admin to "raise leave request" on behalf of staff

```typescript
interface LeaveManagementInterface {
  pendingRequests: LeaveRequest[];
  approvedRequests: LeaveRequest[];
  deniedRequests: LeaveRequest[];
  actions: {
    approveRequest: (requestId: string) => void;
    denyRequest: (requestId: string, reason: string) => void;
    viewRequestDetails: (requestId: string) => void;
  };
}
```

### 4. Attendance Tracking (Admin View)

**Design:**
- Real-time attendance status display
- Period-based attendance analytics
- Attendance pattern analysis
- Admin can view but not modify attendance records

```typescript
interface AttendanceTrackingInterface {
  currentStatus: AttendanceStatus;
  todayRecord: AttendanceRecord | null;
  periodMetrics: {
    attendanceRate: number;
    totalHours: number;
    daysPresent: number;
    overtimeHours: number;
  };
  records: AttendanceRecord[];
  filters: AttendanceFilters;
}
```

## Data Models

### Enhanced Staff Profile (Updated)

```typescript
interface EnhancedStaffProfile {
  id: string;
  userId: string;
  gymId: string;
  employeeId: string;
  startDate: Date;
  endDate?: Date;
  status: StaffStatus;
  roleType: StaffRoleType;
  department: string;
  employmentDetails: EmploymentDetails;
  // Remove payroll-related fields
  createdAt: Date;
  updatedAt: Date;
}

interface EmploymentDetails {
  contractType: ContractType;
  workingHours: WorkingHours;
  shiftPattern: ShiftPattern;
  annualLeaveEntitlement: number;
  sickLeaveEntitlement: number;
  benefits: string[];
  // Remove salary and payroll-related fields
}
```

### Leave Request Management

```typescript
interface LeaveRequest {
  id: string;
  staffId: string;
  leaveType: LeaveType;
  startDate: Date;
  endDate: Date;
  duration: number;
  reason: string;
  status: LeaveRequestStatus;
  submittedAt: Date;
  reviewedAt?: Date;
  reviewedBy?: string;
  adminNotes?: string;
}

enum LeaveRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  DENIED = 'DENIED',
  CANCELLED = 'CANCELLED'
}
```

## Error Handling

### API Error Recovery

```typescript
interface StaffDataErrorHandling {
  loadingStates: {
    staffList: boolean;
    staffProfile: boolean;
    attendanceData: boolean;
    leaveRequests: boolean;
  };
  errorStates: {
    staffListError: string | null;
    profileError: string | null;
    attendanceError: string | null;
    leaveError: string | null;
  };
  retryMechanisms: {
    retryStaffList: () => void;
    retryProfile: () => void;
    retryAttendance: () => void;
    retryLeaveData: () => void;
  };
}
```

### Data Validation

```typescript
interface DataValidation {
  validateStaffData: (data: StaffMember[]) => ValidationResult;
  validateProfileData: (profile: EnhancedStaffProfile) => ValidationResult;
  validateLeaveRequest: (request: LeaveRequest) => ValidationResult;
  handleValidationErrors: (errors: ValidationError[]) => void;
}
```

## Testing Strategy

### Unit Tests

1. **Staff Data Fetching**
   - Test API integration with enhanced staff service
   - Test error handling for failed API calls
   - Test data transformation and mapping

2. **Profile Management**
   - Test admin-only action buttons
   - Test removal of staff-side features
   - Test tab navigation and content loading

3. **Leave Management**
   - Test leave request approval/denial
   - Test leave history display
   - Test filtering and sorting

### Integration Tests

1. **End-to-End Staff Management**
   - Test complete staff list to profile workflow
   - Test staff data updates and refresh
   - Test real-time attendance updates

2. **Permission Testing**
   - Verify admin-only access to management features
   - Test that staff-side features are completely removed
   - Verify proper role-based access control

### Performance Tests

1. **Large Staff Lists**
   - Test performance with 100+ staff members
   - Test pagination and virtual scrolling
   - Test search and filtering performance

2. **Real-time Updates**
   - Test attendance status updates
   - Test leave request notifications
   - Test data refresh mechanisms

## Security Considerations

### Access Control

```typescript
interface AdminAccessControl {
  verifyAdminPermissions: (userId: string, gymId: string) => boolean;
  validateStaffAccess: (adminId: string, staffId: string) => boolean;
  auditAdminActions: (action: AdminAction) => void;
}
```

### Data Protection

1. **Sensitive Information**
   - Remove all payroll and salary data from interfaces
   - Ensure attendance data is properly secured
   - Protect personal information in staff profiles

2. **Action Logging**
   - Log all admin actions on staff profiles
   - Track leave request approvals/denials
   - Monitor attendance data access

## Implementation Notes

### API Integration Fixes

1. **Enhanced Staff Service Connection**
   - Ensure proper tRPC router configuration
   - Fix any missing API endpoints
   - Implement proper error handling

2. **Data Fetching Optimization**
   - Implement proper caching strategies
   - Add loading states for better UX
   - Handle network failures gracefully

### UI/UX Improvements

1. **Admin-Focused Interface**
   - Remove all staff-side action buttons
   - Implement admin-specific controls
   - Ensure clear visual hierarchy

2. **Responsive Design**
   - Optimize for desktop admin use
   - Ensure mobile compatibility
   - Implement proper loading states

### Migration Strategy

1. **Remove Payroll Features**
   - Remove payroll tab from profile drawer
   - Remove payroll-related API calls
   - Clean up payroll-related types and interfaces

2. **Update Existing Components**
   - Modify EnhancedStaffProfileDrawer
   - Update StaffTable component
   - Fix API integration issues