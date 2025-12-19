/**
 * Staff Management Error Types
 * Comprehensive error definitions for staff management operations
 */

/**
 * Base staff management error class
 */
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

/**
 * Staff error codes enumeration
 */
export enum StaffErrorCode {
    // General Staff Errors
    STAFF_NOT_FOUND = 'STAFF_NOT_FOUND',
    STAFF_ALREADY_EXISTS = 'STAFF_ALREADY_EXISTS',
    INVALID_STAFF_DATA = 'INVALID_STAFF_DATA',
    ACCESS_DENIED = 'ACCESS_DENIED',

    // Employment Details Errors
    INVALID_EMPLOYMENT_DETAILS = 'INVALID_EMPLOYMENT_DETAILS',
    MISSING_EMPLOYMENT_DETAILS = 'MISSING_EMPLOYMENT_DETAILS',
    INVALID_SALARY_CONFIGURATION = 'INVALID_SALARY_CONFIGURATION',
    INVALID_WORKING_HOURS = 'INVALID_WORKING_HOURS',
    INVALID_DEDUCTION_POLICY = 'INVALID_DEDUCTION_POLICY',

    // Role Assignment Errors
    INVALID_ROLE_ASSIGNMENT = 'INVALID_ROLE_ASSIGNMENT',
    ROLE_NOT_FOUND = 'ROLE_NOT_FOUND',
    INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
    ADMIN_ROLE_NOT_ALLOWED = 'ADMIN_ROLE_NOT_ALLOWED',

    // Status Errors
    INVALID_STATUS_TRANSITION = 'INVALID_STATUS_TRANSITION',
    CANNOT_MODIFY_TERMINATED_STAFF = 'CANNOT_MODIFY_TERMINATED_STAFF',

    // Validation Errors
    DUPLICATE_EMPLOYEE_ID = 'DUPLICATE_EMPLOYEE_ID',
    INVALID_DATE_RANGE = 'INVALID_DATE_RANGE',
    INVALID_CONTACT_INFORMATION = 'INVALID_CONTACT_INFORMATION'
}

/**
 * Attendance management error class
 */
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

/**
 * Attendance error codes enumeration
 */
export enum AttendanceErrorCode {
    // Check-in/Check-out Errors
    DUPLICATE_CHECK_IN = 'DUPLICATE_CHECK_IN',
    MISSING_CHECK_IN = 'MISSING_CHECK_IN',
    INVALID_CHECK_OUT = 'INVALID_CHECK_OUT',
    ALREADY_CHECKED_OUT = 'ALREADY_CHECKED_OUT',

    // Time Validation Errors
    INVALID_TIME_RANGE = 'INVALID_TIME_RANGE',
    FUTURE_DATE_NOT_ALLOWED = 'FUTURE_DATE_NOT_ALLOWED',
    OVERLAPPING_ATTENDANCE = 'OVERLAPPING_ATTENDANCE',

    // Leave Request Errors
    LEAVE_REQUEST_CONFLICT = 'LEAVE_REQUEST_CONFLICT',
    INSUFFICIENT_LEAVE_BALANCE = 'INSUFFICIENT_LEAVE_BALANCE',
    INVALID_LEAVE_DATES = 'INVALID_LEAVE_DATES',
    LEAVE_REQUEST_NOT_FOUND = 'LEAVE_REQUEST_NOT_FOUND',
    CANNOT_MODIFY_APPROVED_LEAVE = 'CANNOT_MODIFY_APPROVED_LEAVE',

    // Holiday Errors
    HOLIDAY_CONFLICT = 'HOLIDAY_CONFLICT',
    INVALID_HOLIDAY_CONFIGURATION = 'INVALID_HOLIDAY_CONFIGURATION',

    // Data Errors
    ATTENDANCE_RECORD_NOT_FOUND = 'ATTENDANCE_RECORD_NOT_FOUND',
    INVALID_ATTENDANCE_DATA = 'INVALID_ATTENDANCE_DATA',
    ATTENDANCE_ALREADY_EXISTS = 'ATTENDANCE_ALREADY_EXISTS'
}

/**
 * Payroll management error class
 */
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

/**
 * Payroll error codes enumeration
 */
export enum PayrollErrorCode {
    // Calculation Errors
    CALCULATION_FAILED = 'CALCULATION_FAILED',
    MISSING_ATTENDANCE_DATA = 'MISSING_ATTENDANCE_DATA',
    INVALID_SALARY_DATA = 'INVALID_SALARY_DATA',
    OVERTIME_CALCULATION_ERROR = 'OVERTIME_CALCULATION_ERROR',

    // Deduction Errors
    INVALID_DEDUCTION_POLICY = 'INVALID_DEDUCTION_POLICY',
    DEDUCTION_EXCEEDS_SALARY = 'DEDUCTION_EXCEEDS_SALARY',
    MISSING_DEDUCTION_CONFIGURATION = 'MISSING_DEDUCTION_CONFIGURATION',

    // Payroll Status Errors
    PAYROLL_ALREADY_PROCESSED = 'PAYROLL_ALREADY_PROCESSED',
    PAYROLL_NOT_FOUND = 'PAYROLL_NOT_FOUND',
    INVALID_PAYROLL_STATUS = 'INVALID_PAYROLL_STATUS',
    CANNOT_MODIFY_APPROVED_PAYROLL = 'CANNOT_MODIFY_APPROVED_PAYROLL',

    // Period Errors
    INVALID_PAY_PERIOD = 'INVALID_PAY_PERIOD',
    OVERLAPPING_PAY_PERIODS = 'OVERLAPPING_PAY_PERIODS',
    PAY_PERIOD_NOT_COMPLETE = 'PAY_PERIOD_NOT_COMPLETE',

    // Approval Errors
    INSUFFICIENT_APPROVAL_PERMISSIONS = 'INSUFFICIENT_APPROVAL_PERMISSIONS',
    APPROVAL_WORKFLOW_ERROR = 'APPROVAL_WORKFLOW_ERROR',
    MISSING_REQUIRED_APPROVALS = 'MISSING_REQUIRED_APPROVALS',

    // Dispute Errors
    DISPUTE_NOT_FOUND = 'DISPUTE_NOT_FOUND',
    INVALID_DISPUTE_DATA = 'INVALID_DISPUTE_DATA',
    DISPUTE_ALREADY_RESOLVED = 'DISPUTE_ALREADY_RESOLVED'
}

/**
 * Validation error class for form and input validation
 */
export class ValidationError extends Error {
    constructor(
        message: string,
        public field: string,
        public code: ValidationErrorCode,
        public context?: Record<string, any>
    ) {
        super(message);
        this.name = 'ValidationError';
    }
}

/**
 * Validation error codes enumeration
 */
export enum ValidationErrorCode {
    REQUIRED_FIELD = 'REQUIRED_FIELD',
    INVALID_FORMAT = 'INVALID_FORMAT',
    INVALID_LENGTH = 'INVALID_LENGTH',
    INVALID_RANGE = 'INVALID_RANGE',
    INVALID_EMAIL = 'INVALID_EMAIL',
    INVALID_PHONE = 'INVALID_PHONE',
    INVALID_DATE = 'INVALID_DATE',
    INVALID_NUMBER = 'INVALID_NUMBER',
    INVALID_ENUM_VALUE = 'INVALID_ENUM_VALUE',
    CUSTOM_VALIDATION = 'CUSTOM_VALIDATION'
}

/**
 * Permission error class for access control
 */
export class PermissionError extends Error {
    constructor(
        message: string,
        public code: PermissionErrorCode,
        public requiredPermission?: string,
        public context?: Record<string, any>
    ) {
        super(message);
        this.name = 'PermissionError';
    }
}

/**
 * Permission error codes enumeration
 */
export enum PermissionErrorCode {
    ACCESS_DENIED = 'ACCESS_DENIED',
    INSUFFICIENT_ROLE = 'INSUFFICIENT_ROLE',
    GYM_ACCESS_DENIED = 'GYM_ACCESS_DENIED',
    STAFF_PROFILE_ACCESS_DENIED = 'STAFF_PROFILE_ACCESS_DENIED',
    PAYROLL_ACCESS_DENIED = 'PAYROLL_ACCESS_DENIED',
    ATTENDANCE_ACCESS_DENIED = 'ATTENDANCE_ACCESS_DENIED',
    ADMIN_ONLY_OPERATION = 'ADMIN_ONLY_OPERATION'
}

/**
 * Error message mappings for user-friendly display
 */
export const STAFF_ERROR_MESSAGES: Record<StaffErrorCode, string> = {
    [StaffErrorCode.STAFF_NOT_FOUND]: 'Staff member not found',
    [StaffErrorCode.STAFF_ALREADY_EXISTS]: 'Staff member already exists',
    [StaffErrorCode.INVALID_STAFF_DATA]: 'Invalid staff data provided',
    [StaffErrorCode.ACCESS_DENIED]: 'Access denied',
    [StaffErrorCode.INVALID_EMPLOYMENT_DETAILS]: 'Invalid employment details',
    [StaffErrorCode.MISSING_EMPLOYMENT_DETAILS]: 'Employment details are required',
    [StaffErrorCode.INVALID_SALARY_CONFIGURATION]: 'Invalid salary configuration',
    [StaffErrorCode.INVALID_WORKING_HOURS]: 'Invalid working hours configuration',
    [StaffErrorCode.INVALID_DEDUCTION_POLICY]: 'Invalid deduction policy',
    [StaffErrorCode.INVALID_ROLE_ASSIGNMENT]: 'Invalid role assignment',
    [StaffErrorCode.ROLE_NOT_FOUND]: 'Role not found',
    [StaffErrorCode.INSUFFICIENT_PERMISSIONS]: 'Insufficient permissions',
    [StaffErrorCode.ADMIN_ROLE_NOT_ALLOWED]: 'Admin role cannot be assigned to staff',
    [StaffErrorCode.INVALID_STATUS_TRANSITION]: 'Invalid status transition',
    [StaffErrorCode.CANNOT_MODIFY_TERMINATED_STAFF]: 'Cannot modify terminated staff',
    [StaffErrorCode.DUPLICATE_EMPLOYEE_ID]: 'Employee ID already exists',
    [StaffErrorCode.INVALID_DATE_RANGE]: 'Invalid date range',
    [StaffErrorCode.INVALID_CONTACT_INFORMATION]: 'Invalid contact information'
};

export const ATTENDANCE_ERROR_MESSAGES: Record<AttendanceErrorCode, string> = {
    [AttendanceErrorCode.DUPLICATE_CHECK_IN]: 'Already checked in for this date',
    [AttendanceErrorCode.MISSING_CHECK_IN]: 'Must check in before checking out',
    [AttendanceErrorCode.INVALID_CHECK_OUT]: 'Invalid check-out time',
    [AttendanceErrorCode.ALREADY_CHECKED_OUT]: 'Already checked out for this date',
    [AttendanceErrorCode.INVALID_TIME_RANGE]: 'Invalid time range',
    [AttendanceErrorCode.FUTURE_DATE_NOT_ALLOWED]: 'Future dates not allowed',
    [AttendanceErrorCode.OVERLAPPING_ATTENDANCE]: 'Overlapping attendance records',
    [AttendanceErrorCode.LEAVE_REQUEST_CONFLICT]: 'Leave request conflicts with existing records',
    [AttendanceErrorCode.INSUFFICIENT_LEAVE_BALANCE]: 'Insufficient leave balance',
    [AttendanceErrorCode.INVALID_LEAVE_DATES]: 'Invalid leave dates',
    [AttendanceErrorCode.LEAVE_REQUEST_NOT_FOUND]: 'Leave request not found',
    [AttendanceErrorCode.CANNOT_MODIFY_APPROVED_LEAVE]: 'Cannot modify approved leave',
    [AttendanceErrorCode.HOLIDAY_CONFLICT]: 'Holiday conflicts with existing records',
    [AttendanceErrorCode.INVALID_HOLIDAY_CONFIGURATION]: 'Invalid holiday configuration',
    [AttendanceErrorCode.ATTENDANCE_RECORD_NOT_FOUND]: 'Attendance record not found',
    [AttendanceErrorCode.INVALID_ATTENDANCE_DATA]: 'Invalid attendance data',
    [AttendanceErrorCode.ATTENDANCE_ALREADY_EXISTS]: 'Attendance record already exists'
};

export const PAYROLL_ERROR_MESSAGES: Record<PayrollErrorCode, string> = {
    [PayrollErrorCode.CALCULATION_FAILED]: 'Payroll calculation failed',
    [PayrollErrorCode.MISSING_ATTENDANCE_DATA]: 'Missing attendance data for calculation',
    [PayrollErrorCode.INVALID_SALARY_DATA]: 'Invalid salary data',
    [PayrollErrorCode.OVERTIME_CALCULATION_ERROR]: 'Overtime calculation error',
    [PayrollErrorCode.INVALID_DEDUCTION_POLICY]: 'Invalid deduction policy',
    [PayrollErrorCode.DEDUCTION_EXCEEDS_SALARY]: 'Deductions exceed salary amount',
    [PayrollErrorCode.MISSING_DEDUCTION_CONFIGURATION]: 'Missing deduction configuration',
    [PayrollErrorCode.PAYROLL_ALREADY_PROCESSED]: 'Payroll already processed',
    [PayrollErrorCode.PAYROLL_NOT_FOUND]: 'Payroll record not found',
    [PayrollErrorCode.INVALID_PAYROLL_STATUS]: 'Invalid payroll status',
    [PayrollErrorCode.CANNOT_MODIFY_APPROVED_PAYROLL]: 'Cannot modify approved payroll',
    [PayrollErrorCode.INVALID_PAY_PERIOD]: 'Invalid pay period',
    [PayrollErrorCode.OVERLAPPING_PAY_PERIODS]: 'Overlapping pay periods',
    [PayrollErrorCode.PAY_PERIOD_NOT_COMPLETE]: 'Pay period not complete',
    [PayrollErrorCode.INSUFFICIENT_APPROVAL_PERMISSIONS]: 'Insufficient approval permissions',
    [PayrollErrorCode.APPROVAL_WORKFLOW_ERROR]: 'Approval workflow error',
    [PayrollErrorCode.MISSING_REQUIRED_APPROVALS]: 'Missing required approvals',
    [PayrollErrorCode.DISPUTE_NOT_FOUND]: 'Dispute not found',
    [PayrollErrorCode.INVALID_DISPUTE_DATA]: 'Invalid dispute data',
    [PayrollErrorCode.DISPUTE_ALREADY_RESOLVED]: 'Dispute already resolved'
};
