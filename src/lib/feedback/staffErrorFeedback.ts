/**
 * Staff Error User Feedback System
 * Provides user-friendly error messages and feedback for staff management operations
 */

import {
    AttendanceError,
    AttendanceErrorCode,
    PayrollError,
    PayrollErrorCode,
    PermissionError,
    StaffErrorCode,
    StaffManagementError,
    ValidationError
} from '@/types/staff-errors';

// ============================================================================
// Types and Interfaces
// ============================================================================

export interface ErrorFeedback {
    title: string;
    message: string;
    type: 'error' | 'warning' | 'info';
    actionable: boolean;
    suggestions?: string[];
    retryable: boolean;
    contactSupport: boolean;
    icon?: string;
    duration?: number; // Auto-dismiss duration in ms
}

export interface ValidationFeedback extends ErrorFeedback {
    field?: string;
    fieldLabel?: string;
    validationRule?: string;
}

// ============================================================================
// Error Message Mappings
// ============================================================================

/**
 * User-friendly error messages for staff management errors
 */
const STAFF_ERROR_FEEDBACK: Record<StaffErrorCode, Partial<ErrorFeedback>> = {
    [StaffErrorCode.STAFF_NOT_FOUND]: {
        title: 'Staff Member Not Found',
        message: 'The staff member you are looking for could not be found.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check if the staff member ID is correct',
            'Verify the staff member exists in your gym',
            'Try refreshing the page and searching again'
        ],
        retryable: true,
        contactSupport: false
    },

    [StaffErrorCode.STAFF_ALREADY_EXISTS]: {
        title: 'Staff Member Already Exists',
        message: 'A staff member with this email address already exists.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Use a different email address',
            'Check if this person is already a staff member',
            'Update the existing staff member instead'
        ],
        retryable: false,
        contactSupport: false
    },

    [StaffErrorCode.INVALID_EMPLOYMENT_DETAILS]: {
        title: 'Invalid Employment Details',
        message: 'The employment details provided are not valid.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check all required fields are filled',
            'Verify salary and working hours are reasonable',
            'Ensure dates are in the correct format'
        ],
        retryable: true,
        contactSupport: false
    },

    [StaffErrorCode.MISSING_EMPLOYMENT_DETAILS]: {
        title: 'Employment Details Required',
        message: 'Employment details are mandatory for all staff members.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Fill in all employment detail fields',
            'Provide salary information',
            'Set working hours and shift patterns'
        ],
        retryable: true,
        contactSupport: false
    },

    [StaffErrorCode.INSUFFICIENT_PERMISSIONS]: {
        title: 'Access Denied',
        message: 'You do not have permission to perform this action.',
        type: 'error',
        actionable: false,
        suggestions: [
            'Contact your gym administrator for access',
            'Verify you are logged in with the correct account'
        ],
        retryable: false,
        contactSupport: true
    },

    [StaffErrorCode.ADMIN_ROLE_NOT_ALLOWED]: {
        title: 'Invalid Role Assignment',
        message: 'Admin roles cannot be assigned to staff members.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Select a staff-appropriate role',
            'Contact support if you need to create an admin account'
        ],
        retryable: true,
        contactSupport: false
    },

    [StaffErrorCode.DUPLICATE_EMPLOYEE_ID]: {
        title: 'Employee ID Already Exists',
        message: 'This employee ID is already in use by another staff member.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Use a unique employee ID',
            'Check existing staff members for conflicts',
            'Use an auto-generated ID if available'
        ],
        retryable: true,
        contactSupport: false
    },

    [StaffErrorCode.CANNOT_MODIFY_TERMINATED_STAFF]: {
        title: 'Cannot Modify Terminated Staff',
        message: 'This staff member has been terminated and cannot be modified.',
        type: 'info',
        actionable: false,
        suggestions: [
            'Create a new staff profile if needed',
            'Contact support to reactivate if necessary'
        ],
        retryable: false,
        contactSupport: true
    },

    [StaffErrorCode.INVALID_SALARY_CONFIGURATION]: {
        title: 'Invalid Salary Configuration',
        message: 'The salary configuration contains errors.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check salary amount is positive',
            'Verify currency is correct',
            'Ensure overtime rates are reasonable'
        ],
        retryable: true,
        contactSupport: false
    },

    [StaffErrorCode.INVALID_WORKING_HOURS]: {
        title: 'Invalid Working Hours',
        message: 'The working hours configuration is not valid.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Ensure start time is before end time',
            'Check hours per day/week are reasonable',
            'Verify at least one work day is selected'
        ],
        retryable: true,
        contactSupport: false
    },

    [StaffErrorCode.INVALID_DEDUCTION_POLICY]: {
        title: 'Invalid Deduction Policy',
        message: 'The deduction policy configuration is incorrect.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check deduction amounts are not negative',
            'Ensure percentage deductions are under 100%',
            'Verify policy descriptions are provided'
        ],
        retryable: true,
        contactSupport: false
    },

    [StaffErrorCode.INVALID_ROLE_ASSIGNMENT]: {
        title: 'Invalid Role Assignment',
        message: 'The selected role cannot be assigned.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Select a valid staff role',
            'Check role permissions',
            'Ensure department matches role'
        ],
        retryable: true,
        contactSupport: false
    },

    [StaffErrorCode.ROLE_NOT_FOUND]: {
        title: 'Role Not Found',
        message: 'The specified role does not exist.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Select from available roles',
            'Refresh the role list',
            'Contact support if role is missing'
        ],
        retryable: true,
        contactSupport: true
    },

    [StaffErrorCode.INVALID_STATUS_TRANSITION]: {
        title: 'Invalid Status Change',
        message: 'This status change is not allowed.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Check current staff status',
            'Follow proper status transition workflow',
            'Contact support for guidance'
        ],
        retryable: false,
        contactSupport: true
    },

    [StaffErrorCode.INVALID_DATE_RANGE]: {
        title: 'Invalid Date Range',
        message: 'The date range provided is not valid.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Ensure end date is after start date',
            'Check dates are in the future where required',
            'Use valid date formats'
        ],
        retryable: true,
        contactSupport: false
    },

    [StaffErrorCode.INVALID_CONTACT_INFORMATION]: {
        title: 'Invalid Contact Information',
        message: 'The contact information provided is not valid.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check email format is correct',
            'Verify phone number format',
            'Ensure all required fields are filled'
        ],
        retryable: true,
        contactSupport: false
    },

    [StaffErrorCode.ACCESS_DENIED]: {
        title: 'Access Denied',
        message: 'You do not have permission to access this resource.',
        type: 'error',
        actionable: false,
        suggestions: [
            'Contact your administrator for access',
            'Verify you have the correct permissions',
            'Check if your session has expired'
        ],
        retryable: false,
        contactSupport: true
    },

    [StaffErrorCode.INVALID_STAFF_DATA]: {
        title: 'Invalid Staff Data',
        message: 'The staff information provided contains errors.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Review all form fields for errors',
            'Check required fields are completed',
            'Verify data formats are correct'
        ],
        retryable: true,
        contactSupport: false
    }
};

/**
 * User-friendly error messages for attendance errors
 */
const ATTENDANCE_ERROR_FEEDBACK: Record<AttendanceErrorCode, Partial<ErrorFeedback>> = {
    [AttendanceErrorCode.DUPLICATE_CHECK_IN]: {
        title: 'Already Checked In',
        message: 'You have already checked in for today.',
        type: 'info',
        actionable: false,
        suggestions: [
            'Check your current attendance status',
            'Use check-out if you need to leave'
        ],
        retryable: false,
        contactSupport: false
    },

    [AttendanceErrorCode.MISSING_CHECK_IN]: {
        title: 'No Check-In Record',
        message: 'You must check in before you can check out.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Check in first using the check-in button',
            'Contact support if you forgot to check in earlier'
        ],
        retryable: true,
        contactSupport: true
    },

    [AttendanceErrorCode.ALREADY_CHECKED_OUT]: {
        title: 'Already Checked Out',
        message: 'You have already checked out for today.',
        type: 'info',
        actionable: false,
        suggestions: [
            'Check your attendance history',
            'Contact support if this is incorrect'
        ],
        retryable: false,
        contactSupport: true
    },

    [AttendanceErrorCode.INVALID_TIME_RANGE]: {
        title: 'Invalid Time Range',
        message: 'The time range provided is not valid.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Ensure end time is after start time',
            'Check times are within reasonable limits',
            'Use correct time format'
        ],
        retryable: true,
        contactSupport: false
    },

    [AttendanceErrorCode.FUTURE_DATE_NOT_ALLOWED]: {
        title: 'Future Date Not Allowed',
        message: 'You cannot record attendance for future dates.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Select today\'s date or earlier',
            'Contact support for backdated entries'
        ],
        retryable: true,
        contactSupport: true
    },

    [AttendanceErrorCode.LEAVE_REQUEST_CONFLICT]: {
        title: 'Leave Request Conflict',
        message: 'This conflicts with an existing leave request.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Check your approved leave requests',
            'Cancel conflicting leave if needed',
            'Contact HR for assistance'
        ],
        retryable: false,
        contactSupport: true
    },

    [AttendanceErrorCode.INSUFFICIENT_LEAVE_BALANCE]: {
        title: 'Insufficient Leave Balance',
        message: 'You do not have enough leave balance for this request.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Check your current leave balance',
            'Request fewer days',
            'Consider unpaid leave options'
        ],
        retryable: true,
        contactSupport: false
    },

    [AttendanceErrorCode.OVERLAPPING_ATTENDANCE]: {
        title: 'Overlapping Attendance',
        message: 'This attendance record overlaps with existing records.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check existing attendance records',
            'Adjust the time range',
            'Contact support to resolve conflicts'
        ],
        retryable: true,
        contactSupport: true
    },

    [AttendanceErrorCode.INVALID_CHECK_OUT]: {
        title: 'Invalid Check-Out',
        message: 'The check-out time is not valid.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Ensure check-out is after check-in',
            'Use current time for check-out',
            'Contact support for manual correction'
        ],
        retryable: true,
        contactSupport: true
    },

    [AttendanceErrorCode.HOLIDAY_CONFLICT]: {
        title: 'Holiday Conflict',
        message: 'This date conflicts with a scheduled holiday.',
        type: 'info',
        actionable: true,
        suggestions: [
            'Check the holiday calendar',
            'Select a different date',
            'Contact HR about holiday policies'
        ],
        retryable: true,
        contactSupport: false
    },

    [AttendanceErrorCode.INVALID_LEAVE_DATES]: {
        title: 'Invalid Leave Dates',
        message: 'The leave dates provided are not valid.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Ensure end date is after start date',
            'Check dates are not in the past',
            'Verify date format is correct'
        ],
        retryable: true,
        contactSupport: false
    },

    [AttendanceErrorCode.LEAVE_REQUEST_NOT_FOUND]: {
        title: 'Leave Request Not Found',
        message: 'The leave request could not be found.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check the leave request ID',
            'Refresh the page and try again',
            'Contact HR if the request should exist'
        ],
        retryable: true,
        contactSupport: true
    },

    [AttendanceErrorCode.CANNOT_MODIFY_APPROVED_LEAVE]: {
        title: 'Cannot Modify Approved Leave',
        message: 'This leave request has been approved and cannot be modified.',
        type: 'info',
        actionable: false,
        suggestions: [
            'Contact HR to request changes',
            'Submit a new leave request if needed'
        ],
        retryable: false,
        contactSupport: true
    },

    [AttendanceErrorCode.INVALID_HOLIDAY_CONFIGURATION]: {
        title: 'Invalid Holiday Configuration',
        message: 'The holiday configuration is incorrect.',
        type: 'error',
        actionable: false,
        suggestions: [
            'Contact system administrator',
            'Report this issue to support'
        ],
        retryable: false,
        contactSupport: true
    },

    [AttendanceErrorCode.ATTENDANCE_RECORD_NOT_FOUND]: {
        title: 'Attendance Record Not Found',
        message: 'The attendance record could not be found.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check the date and staff member',
            'Refresh the page and try again',
            'Verify the record exists'
        ],
        retryable: true,
        contactSupport: false
    },

    [AttendanceErrorCode.INVALID_ATTENDANCE_DATA]: {
        title: 'Invalid Attendance Data',
        message: 'The attendance data provided is not valid.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check all required fields',
            'Verify time formats are correct',
            'Ensure data is complete'
        ],
        retryable: true,
        contactSupport: false
    },

    [AttendanceErrorCode.ATTENDANCE_ALREADY_EXISTS]: {
        title: 'Attendance Already Recorded',
        message: 'Attendance has already been recorded for this date.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Check existing attendance records',
            'Update the existing record instead',
            'Contact support to resolve duplicates'
        ],
        retryable: false,
        contactSupport: true
    }
};

/**
 * User-friendly error messages for payroll errors
 */
const PAYROLL_ERROR_FEEDBACK: Record<PayrollErrorCode, Partial<ErrorFeedback>> = {
    [PayrollErrorCode.CALCULATION_FAILED]: {
        title: 'Payroll Calculation Failed',
        message: 'There was an error calculating the payroll.',
        type: 'error',
        actionable: false,
        suggestions: [
            'Try the calculation again',
            'Check attendance data is complete',
            'Contact support if the problem persists'
        ],
        retryable: true,
        contactSupport: true
    },

    [PayrollErrorCode.MISSING_ATTENDANCE_DATA]: {
        title: 'Missing Attendance Data',
        message: 'Attendance data is required for payroll calculation.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Ensure all attendance is recorded',
            'Check for missing check-ins/check-outs',
            'Complete attendance records before calculating payroll'
        ],
        retryable: true,
        contactSupport: false
    },

    [PayrollErrorCode.PAYROLL_ALREADY_PROCESSED]: {
        title: 'Payroll Already Processed',
        message: 'Payroll for this period has already been processed.',
        type: 'info',
        actionable: false,
        suggestions: [
            'Check the payroll history',
            'Contact support for modifications',
            'Create adjustments if needed'
        ],
        retryable: false,
        contactSupport: true
    },

    [PayrollErrorCode.DEDUCTION_EXCEEDS_SALARY]: {
        title: 'Deductions Exceed Salary',
        message: 'Total deductions cannot exceed the base salary.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Review deduction policies',
            'Reduce deduction amounts',
            'Contact HR for policy clarification'
        ],
        retryable: true,
        contactSupport: true
    },

    [PayrollErrorCode.INVALID_PAY_PERIOD]: {
        title: 'Invalid Pay Period',
        message: 'The pay period specified is not valid.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check start and end dates',
            'Ensure period is not too long',
            'Use standard pay period formats'
        ],
        retryable: true,
        contactSupport: false
    },

    [PayrollErrorCode.INSUFFICIENT_APPROVAL_PERMISSIONS]: {
        title: 'Cannot Approve Payroll',
        message: 'You do not have permission to approve payroll.',
        type: 'error',
        actionable: false,
        suggestions: [
            'Contact a payroll administrator',
            'Request approval permissions',
            'Submit for review instead'
        ],
        retryable: false,
        contactSupport: true
    },

    [PayrollErrorCode.PAYROLL_NOT_FOUND]: {
        title: 'Payroll Record Not Found',
        message: 'The payroll record could not be found.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check the payroll ID',
            'Verify the pay period',
            'Refresh and try again'
        ],
        retryable: true,
        contactSupport: false
    },

    [PayrollErrorCode.INVALID_SALARY_DATA]: {
        title: 'Invalid Salary Data',
        message: 'The salary information is not valid.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check employment details',
            'Verify salary configuration',
            'Update staff profile if needed'
        ],
        retryable: true,
        contactSupport: false
    },

    [PayrollErrorCode.OVERTIME_CALCULATION_ERROR]: {
        title: 'Overtime Calculation Error',
        message: 'There was an error calculating overtime pay.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check overtime rate configuration',
            'Verify working hours setup',
            'Review attendance records'
        ],
        retryable: true,
        contactSupport: true
    },

    [PayrollErrorCode.INVALID_DEDUCTION_POLICY]: {
        title: 'Invalid Deduction Policy',
        message: 'The deduction policy configuration is incorrect.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Review deduction policy settings',
            'Check calculation methods',
            'Contact HR for policy updates'
        ],
        retryable: true,
        contactSupport: true
    },

    [PayrollErrorCode.MISSING_DEDUCTION_CONFIGURATION]: {
        title: 'Missing Deduction Configuration',
        message: 'Deduction policies are not properly configured.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Set up deduction policies',
            'Contact HR for configuration',
            'Skip deductions if not applicable'
        ],
        retryable: true,
        contactSupport: true
    },

    [PayrollErrorCode.INVALID_PAYROLL_STATUS]: {
        title: 'Invalid Payroll Status',
        message: 'The payroll status is not valid for this operation.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Check current payroll status',
            'Follow proper workflow steps',
            'Contact support for status issues'
        ],
        retryable: false,
        contactSupport: true
    },

    [PayrollErrorCode.CANNOT_MODIFY_APPROVED_PAYROLL]: {
        title: 'Cannot Modify Approved Payroll',
        message: 'This payroll has been approved and cannot be modified.',
        type: 'info',
        actionable: false,
        suggestions: [
            'Create adjustment entries',
            'Contact payroll administrator',
            'Submit modification request'
        ],
        retryable: false,
        contactSupport: true
    },

    [PayrollErrorCode.OVERLAPPING_PAY_PERIODS]: {
        title: 'Overlapping Pay Periods',
        message: 'This pay period overlaps with existing payroll records.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check existing pay periods',
            'Adjust the date range',
            'Contact support to resolve conflicts'
        ],
        retryable: true,
        contactSupport: true
    },

    [PayrollErrorCode.PAY_PERIOD_NOT_COMPLETE]: {
        title: 'Pay Period Not Complete',
        message: 'The pay period is not yet complete.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Wait for the period to end',
            'Process partial payroll if allowed',
            'Contact support for early processing'
        ],
        retryable: true,
        contactSupport: true
    },

    [PayrollErrorCode.APPROVAL_WORKFLOW_ERROR]: {
        title: 'Approval Workflow Error',
        message: 'There was an error in the payroll approval process.',
        type: 'error',
        actionable: false,
        suggestions: [
            'Try the approval again',
            'Contact system administrator',
            'Check workflow configuration'
        ],
        retryable: true,
        contactSupport: true
    },

    [PayrollErrorCode.MISSING_REQUIRED_APPROVALS]: {
        title: 'Missing Required Approvals',
        message: 'This payroll requires additional approvals before processing.',
        type: 'warning',
        actionable: true,
        suggestions: [
            'Submit for required approvals',
            'Contact approving managers',
            'Check approval workflow requirements'
        ],
        retryable: false,
        contactSupport: false
    },

    [PayrollErrorCode.DISPUTE_NOT_FOUND]: {
        title: 'Dispute Not Found',
        message: 'The payroll dispute could not be found.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check the dispute ID',
            'Refresh and try again',
            'Contact HR if dispute should exist'
        ],
        retryable: true,
        contactSupport: true
    },

    [PayrollErrorCode.INVALID_DISPUTE_DATA]: {
        title: 'Invalid Dispute Data',
        message: 'The dispute information provided is not valid.',
        type: 'error',
        actionable: true,
        suggestions: [
            'Check all required fields',
            'Provide clear dispute reason',
            'Include supporting documentation'
        ],
        retryable: true,
        contactSupport: false
    },

    [PayrollErrorCode.DISPUTE_ALREADY_RESOLVED]: {
        title: 'Dispute Already Resolved',
        message: 'This payroll dispute has already been resolved.',
        type: 'info',
        actionable: false,
        suggestions: [
            'Check dispute resolution details',
            'Submit new dispute if needed',
            'Contact HR for clarification'
        ],
        retryable: false,
        contactSupport: true
    }
};

// ============================================================================
// Main Feedback Functions
// ============================================================================

/**
 * Get user-friendly error feedback for any staff management error
 */
export function getStaffErrorFeedback(error: Error): ErrorFeedback {
    const defaultFeedback: ErrorFeedback = {
        title: 'Unexpected Error',
        message: 'An unexpected error occurred. Please try again.',
        type: 'error',
        actionable: true,
        retryable: true,
        contactSupport: true,
        icon: '⚠️',
        duration: 5000
    };

    if (error instanceof StaffManagementError) {
        const feedback = STAFF_ERROR_FEEDBACK[error.code];
        return {
            ...defaultFeedback,
            ...feedback,
            icon: '👥'
        };
    }

    if (error instanceof AttendanceError) {
        const feedback = ATTENDANCE_ERROR_FEEDBACK[error.code];
        return {
            ...defaultFeedback,
            ...feedback,
            icon: '🕐'
        };
    }

    if (error instanceof PayrollError) {
        const feedback = PAYROLL_ERROR_FEEDBACK[error.code];
        return {
            ...defaultFeedback,
            ...feedback,
            icon: '💰'
        };
    }

    if (error instanceof ValidationError) {
        return {
            title: 'Validation Error',
            message: error.message,
            type: 'warning',
            actionable: true,
            retryable: true,
            contactSupport: false,
            icon: '📝',
            duration: 4000,
            suggestions: [
                'Check the highlighted fields',
                'Ensure all required information is provided',
                'Verify data formats are correct'
            ]
        } as ValidationFeedback;
    }

    if (error instanceof PermissionError) {
        return {
            title: 'Access Denied',
            message: error.message,
            type: 'error',
            actionable: false,
            retryable: false,
            contactSupport: true,
            icon: '🔒',
            duration: 6000,
            suggestions: [
                'Contact your administrator for access',
                'Verify you are logged in correctly',
                'Check if your permissions have changed'
            ]
        };
    }

    return defaultFeedback;
}

/**
 * Get validation-specific feedback with field information
 */
export function getValidationErrorFeedback(
    error: ValidationError,
    fieldLabel?: string
): ValidationFeedback {
    const baseFeedback = getStaffErrorFeedback(error) as ValidationFeedback;

    return {
        ...baseFeedback,
        field: error.field,
        fieldLabel: fieldLabel || error.field,
        validationRule: error.code
    };
}

/**
 * Format error feedback for toast notifications
 */
export function formatErrorForToast(error: Error): {
    title: string;
    description: string;
    variant: 'destructive' | 'default';
    duration?: number;
} {
    const feedback = getStaffErrorFeedback(error);

    return {
        title: feedback.title,
        description: feedback.message,
        variant: feedback.type === 'error' ? 'destructive' : 'default',
        duration: feedback.duration
    };
}

/**
 * Format error feedback for form field errors
 */
export function formatErrorForField(
    error: ValidationError,
    fieldLabel?: string
): {
    message: string;
    type: 'error' | 'warning';
    suggestions?: string[];
} {
    const feedback = getValidationErrorFeedback(error, fieldLabel);

    return {
        message: feedback.message,
        type: feedback.type as 'error' | 'warning',
        suggestions: feedback.suggestions
    };
}

/**
 * Get contextual help text for error recovery
 */
export function getErrorRecoveryHelp(error: Error): {
    canRetry: boolean;
    retryText: string;
    helpText: string;
    contactSupport: boolean;
} {
    const feedback = getStaffErrorFeedback(error);

    return {
        canRetry: feedback.retryable,
        retryText: feedback.retryable ? 'Try Again' : 'Cannot Retry',
        helpText: feedback.suggestions?.join(' ') || 'No additional help available.',
        contactSupport: feedback.contactSupport
    };
}

/**
 * Generate user-friendly error summary for multiple errors
 */
export function generateErrorSummary(errors: Error[]): {
    title: string;
    message: string;
    errorCount: number;
    criticalCount: number;
    suggestions: string[];
} {
    const errorCount = errors.length;
    const criticalErrors = errors.filter(error => {
        const feedback = getStaffErrorFeedback(error);
        return feedback.type === 'error';
    });

    const allSuggestions = errors
        .map(error => getStaffErrorFeedback(error).suggestions || [])
        .flat()
        .filter((suggestion, index, array) => array.indexOf(suggestion) === index) // Remove duplicates
        .slice(0, 5); // Limit to 5 suggestions

    return {
        title: `${errorCount} Error${errorCount > 1 ? 's' : ''} Occurred`,
        message: `There ${errorCount > 1 ? 'were' : 'was'} ${errorCount} error${errorCount > 1 ? 's' : ''} processing your request${criticalErrors.length > 0 ? `, including ${criticalErrors.length} critical error${criticalErrors.length > 1 ? 's' : ''}` : ''}.`,
        errorCount,
        criticalCount: criticalErrors.length,
        suggestions: allSuggestions
    };
}
