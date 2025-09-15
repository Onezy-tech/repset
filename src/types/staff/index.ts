/**
 * Enhanced Staff Management Types - Main Export
 * Centralized exports for all staff-related type definitions
 */

// Staff Role System
export * from '../staff-roles';

// Enhanced Staff Profiles (primary source)
export * from '../enhanced-staff';

// Attendance Management (selective exports to avoid conflicts)
export {
    ATTENDANCE_STATUS_LABELS, AttendanceCheckData, AttendanceFilters, AttendanceReport, AttendanceSummary,
    BulkAttendanceUpdate,
    Holiday, LEAVE_REQUEST_STATUS_LABELS, LEAVE_TYPE_LABELS
} from '../staff-attendance';

// Payroll Management (selective exports to avoid conflicts)
export {
    ADJUSTMENT_TYPE_LABELS, ApprovalHistoryEntry, BulkPayrollOperation, PAYROLL_STATUS_LABELS, PayrollApprovalWorkflow, PayrollBreakdown, PayrollCalculationInput,
    PayrollCalculationResult, PayrollDispute, PayrollExportData, PayrollFilters
} from '../staff-payroll';

// Error Handling
export * from '../staff-errors';

// Re-export commonly used types for convenience
export type {
    EmploymentDetails, EnhancedStaffProfile, StaffFilters, StaffInvitationData, StaffSummary
} from '../enhanced-staff';

export type {
    AttendanceFilters, AttendanceRecord, AttendanceSummary, LeaveRequest
} from '../staff-attendance';

export type {
    PayrollCalculationResult,
    PayrollFilters, PayrollRecord,
    PayrollSummary
} from '../staff-payroll';

// Export enums from their respective modules
export {
    ContractType, DeductionType, SalaryType,
    ShiftType, StaffRoleType,
    StaffStatus
} from '../staff-roles';

export {
    AttendanceStatus,
    LeaveType
} from '../staff-attendance';

export {
    AdjustmentType,
    ApprovalStep, DisputeStatus, DisputeType, PayrollStatus
} from '../staff-payroll';

export {
    AttendanceError, AttendanceErrorCode, PayrollError, PayrollErrorCode, PermissionError, PermissionErrorCode, StaffErrorCode, StaffManagementError, ValidationError, ValidationErrorCode
} from '../staff-errors';

