/**
 * Staff Attendance Tracking Types
 * Comprehensive interfaces for attendance management, leave requests, and time tracking
 */

/**
 * Attendance record for staff members
 */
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

/**
 * Attendance status enumeration
 */
export enum AttendanceStatus {
    PRESENT = 'PRESENT',
    ABSENT = 'ABSENT',
    LATE = 'LATE',
    EARLY_DEPARTURE = 'EARLY_DEPARTURE',
    ON_LEAVE = 'ON_LEAVE',
    HOLIDAY = 'HOLIDAY'
}

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
    [AttendanceStatus.PRESENT]: 'Present',
    [AttendanceStatus.ABSENT]: 'Absent',
    [AttendanceStatus.LATE]: 'Late',
    [AttendanceStatus.EARLY_DEPARTURE]: 'Early Departure',
    [AttendanceStatus.ON_LEAVE]: 'On Leave',
    [AttendanceStatus.HOLIDAY]: 'Holiday'
};

/**
 * Leave type enumeration
 */
export enum LeaveType {
    ANNUAL_LEAVE = 'ANNUAL_LEAVE',
    SICK_LEAVE = 'SICK_LEAVE',
    PERSONAL_LEAVE = 'PERSONAL_LEAVE',
    MATERNITY_LEAVE = 'MATERNITY_LEAVE',
    PATERNITY_LEAVE = 'PATERNITY_LEAVE',
    EMERGENCY_LEAVE = 'EMERGENCY_LEAVE',
    UNPAID_LEAVE = 'UNPAID_LEAVE'
}

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
    [LeaveType.ANNUAL_LEAVE]: 'Annual Leave',
    [LeaveType.SICK_LEAVE]: 'Sick Leave',
    [LeaveType.PERSONAL_LEAVE]: 'Personal Leave',
    [LeaveType.MATERNITY_LEAVE]: 'Maternity Leave',
    [LeaveType.PATERNITY_LEAVE]: 'Paternity Leave',
    [LeaveType.EMERGENCY_LEAVE]: 'Emergency Leave',
    [LeaveType.UNPAID_LEAVE]: 'Unpaid Leave'
};

/**
 * Leave request interface
 */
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
    rejectionReason?: string;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Leave request status enumeration
 */
export enum LeaveRequestStatus {
    PENDING = 'PENDING',
    APPROVED = 'APPROVED',
    REJECTED = 'REJECTED',
    CANCELLED = 'CANCELLED'
}

export const LEAVE_REQUEST_STATUS_LABELS: Record<LeaveRequestStatus, string> = {
    [LeaveRequestStatus.PENDING]: 'Pending',
    [LeaveRequestStatus.APPROVED]: 'Approved',
    [LeaveRequestStatus.REJECTED]: 'Rejected',
    [LeaveRequestStatus.CANCELLED]: 'Cancelled'
};

/**
 * Check-in/check-out data
 */
export interface AttendanceCheckData {
    staffId: string;
    gymId: string;
    timestamp: Date;
    type: 'CHECK_IN' | 'CHECK_OUT';
    location?: string;
    notes?: string;
}

/**
 * Attendance summary for a staff member
 */
export interface AttendanceSummary {
    staffId: string;
    period: {
        startDate: Date;
        endDate: Date;
    };
    totalWorkingDays: number;
    daysPresent: number;
    daysAbsent: number;
    daysOnLeave: number;
    totalHours: number;
    regularHours: number;
    overtimeHours: number;
    lateArrivals: number;
    earlyDepartures: number;
    attendanceRate: number; // Percentage
}

/**
 * Attendance filters for queries
 */
export interface AttendanceFilters {
    staffIds?: string[];
    dateRange: {
        startDate: Date;
        endDate: Date;
    };
    status?: AttendanceStatus[];
    leaveTypes?: LeaveType[];
    includeHolidays?: boolean;
}

/**
 * Bulk attendance update data
 */
export interface BulkAttendanceUpdate {
    records: {
        staffId: string;
        date: Date;
        status: AttendanceStatus;
        checkInTime?: Date;
        checkOutTime?: Date;
        notes?: string;
    }[];
    updatedBy: string;
}

/**
 * Holiday definition
 */
export interface Holiday {
    id: string;
    name: string;
    date: Date;
    isRecurring: boolean;
    gymId?: string; // If null, applies to all gyms
    description?: string;
    isPaid: boolean;
}

/**
 * Attendance report data
 */
export interface AttendanceReport {
    reportId: string;
    gymId: string;
    period: {
        startDate: Date;
        endDate: Date;
    };
    staffSummaries: AttendanceSummary[];
    overallStats: {
        totalStaff: number;
        averageAttendanceRate: number;
        totalWorkingHours: number;
        totalOvertimeHours: number;
    };
    generatedAt: Date;
    generatedBy: string;
}
