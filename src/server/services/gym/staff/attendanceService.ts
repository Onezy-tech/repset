/**
 * Staff Attendance Tracking Service
 * Handles check-in/out logic integrated with existing staff panel
 */

import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { EmploymentDetails } from "@/types/enhanced-staff";
import { ServiceContext } from "@/types/service";
import {
    AttendanceCheckData,
    AttendanceFilters,
    AttendanceRecord,
    AttendanceStatus,
    AttendanceSummary,
    LeaveRequest,
    LeaveRequestStatus,
    LeaveType
} from "@/types/staff-attendance";
import {
    AttendanceError,
    AttendanceErrorCode,
    ValidationError,
    ValidationErrorCode
} from "@/types/staff-errors";

/**
 * Record staff check-in
 */
export async function recordCheckIn(
    ctx: ServiceContext,
    data: AttendanceCheckData
): Promise<AttendanceRecord> {
    return withServiceErrorHandling(
        async () => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Check if already checked in today
            const existingRecord = await ctx.prisma.staffAttendance.findFirst({
                where: {
                    staffId: data.staffId,
                    date: today,
                    checkInTime: { not: null }
                }
            });

            if (existingRecord) {
                throw new AttendanceError(
                    "Already checked in for today",
                    AttendanceErrorCode.DUPLICATE_CHECK_IN,
                    { staffId: data.staffId, date: today }
                );
            }

            // Get staff employment details for validation
            const staffProfile = await ctx.prisma.staffProfile.findUnique({
                where: { id: data.staffId }
            });

            if (!staffProfile) {
                throw new AttendanceError(
                    "Staff member not found",
                    AttendanceErrorCode.ATTENDANCE_RECORD_NOT_FOUND,
                    { staffId: data.staffId }
                );
            }

            const employmentDetails = staffProfile.employmentDetails as unknown as EmploymentDetails;

            // Determine if late based on employment details
            const isLate = isCheckInLate(data.timestamp, employmentDetails);
            const status = isLate ? AttendanceStatus.LATE : AttendanceStatus.PRESENT;

            // Create or update attendance record
            const attendanceRecord = await ctx.prisma.staffAttendance.upsert({
                where: {
                    staffId_gymId_date: {
                        staffId: data.staffId,
                        gymId: data.gymId,
                        date: today
                    }
                },
                update: {
                    checkInTime: data.timestamp,
                    attendanceStatus: status,
                    notes: data.notes,
                    updatedAt: new Date()
                },
                create: {
                    staffId: data.staffId,
                    gymId: data.gymId,
                    date: today,
                    checkInTime: data.timestamp,
                    attendanceStatus: status,
                    notes: data.notes,
                    recordedBy: data.staffId // Self check-in
                }
            });

            return mapToAttendanceRecord(attendanceRecord);
        },
        {
            operationName: "recordCheckIn",
            userId: ctx.user.id
        }
    );
}

/**
 * Record staff check-out
 */
export async function recordCheckOut(
    ctx: ServiceContext,
    data: AttendanceCheckData
): Promise<AttendanceRecord> {
    return withServiceErrorHandling(
        async () => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Find existing check-in record
            const existingRecord = await ctx.prisma.staffAttendance.findFirst({
                where: {
                    staffId: data.staffId,
                    gymId: data.gymId,
                    date: today,
                    checkInTime: { not: null }
                }
            });

            if (!existingRecord) {
                throw new AttendanceError(
                    "Must check in before checking out",
                    AttendanceErrorCode.MISSING_CHECK_IN,
                    { staffId: data.staffId, date: today }
                );
            }

            if (existingRecord.checkOutTime) {
                throw new AttendanceError(
                    "Already checked out for today",
                    AttendanceErrorCode.ALREADY_CHECKED_OUT,
                    { staffId: data.staffId, date: today }
                );
            }

            // Validate check-out time is after check-in
            if (data.timestamp <= existingRecord.checkInTime!) {
                throw new AttendanceError(
                    "Check-out time must be after check-in time",
                    AttendanceErrorCode.INVALID_TIME_RANGE,
                    {
                        checkInTime: existingRecord.checkInTime,
                        checkOutTime: data.timestamp
                    }
                );
            }

            // Calculate working hours
            const { regularHours, overtimeHours, totalHours } = await calculateWorkingHours(
                existingRecord.checkInTime!,
                data.timestamp,
                data.staffId,
                ctx
            );

            // Get staff employment details for early departure check
            const staffProfile = await ctx.prisma.staffProfile.findUnique({
                where: { id: data.staffId }
            });

            const employmentDetails = staffProfile?.employmentDetails as unknown as EmploymentDetails;
            const isEarlyDeparture = isCheckOutEarly(data.timestamp, employmentDetails);

            let status = existingRecord.attendanceStatus;
            if (isEarlyDeparture && status === AttendanceStatus.PRESENT) {
                status = AttendanceStatus.EARLY_DEPARTURE;
            }

            // Update attendance record
            const updatedRecord = await ctx.prisma.staffAttendance.update({
                where: { id: existingRecord.id },
                data: {
                    checkOutTime: data.timestamp,
                    regularHours,
                    overtimeHours,
                    totalHours,
                    attendanceStatus: status,
                    notes: data.notes ? `${existingRecord.notes || ''}\n${data.notes}` : existingRecord.notes,
                    updatedAt: new Date()
                }
            });

            return mapToAttendanceRecord(updatedRecord);
        },
        {
            operationName: "recordCheckOut",
            userId: ctx.user.id
        }
    );
}

/**
 * Get current attendance status for staff member
 */
export async function getCurrentAttendanceStatus(
    ctx: ServiceContext,
    staffId: string,
    gymId: string
): Promise<{
    isCheckedIn: boolean;
    checkInTime?: Date;
    currentStatus: AttendanceStatus;
    todayHours: number;
}> {
    return withServiceErrorHandling(
        async () => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const todayRecord = await ctx.prisma.staffAttendance.findFirst({
                where: {
                    staffId,
                    gymId,
                    date: today
                }
            });

            if (!todayRecord) {
                return {
                    isCheckedIn: false,
                    currentStatus: AttendanceStatus.ABSENT,
                    todayHours: 0
                };
            }

            const isCheckedIn = !!todayRecord.checkInTime && !todayRecord.checkOutTime;
            const todayHours = todayRecord.totalHours?.toNumber() || 0;

            return {
                isCheckedIn,
                checkInTime: todayRecord.checkInTime || undefined,
                currentStatus: todayRecord.attendanceStatus as AttendanceStatus,
                todayHours
            };
        },
        {
            operationName: "getCurrentAttendanceStatus",
            userId: ctx.user.id
        }
    );
}

/**
 * Get attendance records for a staff member
 */
export async function getStaffAttendanceRecords(
    ctx: ServiceContext,
    staffId: string,
    filters: AttendanceFilters
): Promise<AttendanceRecord[]> {
    return withServiceErrorHandling(
        async () => {
            const whereClause: any = {
                staffId,
                date: {
                    gte: filters.dateRange.startDate,
                    lte: filters.dateRange.endDate
                }
            };

            if (filters.status?.length) {
                whereClause.attendanceStatus = { in: filters.status };
            }

            if (filters.leaveTypes?.length) {
                whereClause.leaveType = { in: filters.leaveTypes };
            }

            const records = await ctx.prisma.staffAttendance.findMany({
                where: whereClause,
                orderBy: { date: 'desc' }
            });

            return records.map(mapToAttendanceRecord);
        },
        {
            operationName: "getStaffAttendanceRecords",
            userId: ctx.user.id
        }
    );
}

/**
 * Create leave request
 */
export async function createLeaveRequest(
    ctx: ServiceContext,
    data: {
        staffId: string;
        leaveType: LeaveType;
        startDate: Date;
        endDate: Date;
        reason: string;
    }
): Promise<LeaveRequest> {
    return withServiceErrorHandling(
        async () => {
            // Validate dates
            if (data.startDate >= data.endDate) {
                throw new ValidationError(
                    "End date must be after start date",
                    "endDate",
                    ValidationErrorCode.INVALID_DATE
                );
            }

            if (data.startDate < new Date()) {
                throw new ValidationError(
                    "Cannot request leave for past dates",
                    "startDate",
                    ValidationErrorCode.INVALID_DATE
                );
            }

            // Check for conflicting leave requests
            const conflictingLeave = await ctx.prisma.staffLeaveRequest.findFirst({
                where: {
                    staffId: data.staffId,
                    status: { in: [LeaveRequestStatus.PENDING, LeaveRequestStatus.APPROVED] },
                    OR: [
                        {
                            startDate: { lte: data.endDate },
                            endDate: { gte: data.startDate }
                        }
                    ]
                }
            });

            if (conflictingLeave) {
                throw new AttendanceError(
                    "Leave request conflicts with existing leave",
                    AttendanceErrorCode.LEAVE_REQUEST_CONFLICT,
                    {
                        conflictingLeaveId: conflictingLeave.id,
                        conflictingDates: {
                            start: conflictingLeave.startDate,
                            end: conflictingLeave.endDate
                        }
                    }
                );
            }

            // Check leave balance (simplified - in real implementation, calculate based on employment details)
            const leaveBalance = await calculateLeaveBalance(ctx, data.staffId, data.leaveType);
            const requestedDays = Math.ceil((data.endDate.getTime() - data.startDate.getTime()) / (1000 * 60 * 60 * 24));

            if (leaveBalance < requestedDays) {
                throw new AttendanceError(
                    "Insufficient leave balance",
                    AttendanceErrorCode.INSUFFICIENT_LEAVE_BALANCE,
                    {
                        requestedDays,
                        availableBalance: leaveBalance,
                        leaveType: data.leaveType
                    }
                );
            }

            // Create leave request
            const leaveRequest = await ctx.prisma.staffLeaveRequest.create({
                data: {
                    staffId: data.staffId,
                    leaveType: data.leaveType,
                    startDate: data.startDate,
                    endDate: data.endDate,
                    reason: data.reason,
                    status: LeaveRequestStatus.PENDING
                }
            });

            return mapToLeaveRequest(leaveRequest);
        },
        {
            operationName: "createLeaveRequest",
            userId: ctx.user.id
        }
    );
}

/**
 * Approve or reject leave request
 */
export async function processLeaveRequest(
    ctx: ServiceContext,
    leaveRequestId: string,
    action: 'APPROVE' | 'REJECT',
    approvedBy: string,
    rejectionReason?: string
): Promise<LeaveRequest> {
    return withServiceErrorHandling(
        async () => {
            const leaveRequest = await ctx.prisma.staffLeaveRequest.findUnique({
                where: { id: leaveRequestId }
            });

            if (!leaveRequest) {
                throw new AttendanceError(
                    "Leave request not found",
                    AttendanceErrorCode.LEAVE_REQUEST_NOT_FOUND,
                    { leaveRequestId }
                );
            }

            if (leaveRequest.status !== LeaveRequestStatus.PENDING) {
                throw new AttendanceError(
                    "Cannot modify non-pending leave request",
                    AttendanceErrorCode.CANNOT_MODIFY_APPROVED_LEAVE,
                    {
                        leaveRequestId,
                        currentStatus: leaveRequest.status
                    }
                );
            }

            const newStatus = action === 'APPROVE' ? LeaveRequestStatus.APPROVED : LeaveRequestStatus.REJECTED;

            const updatedRequest = await ctx.prisma.staffLeaveRequest.update({
                where: { id: leaveRequestId },
                data: {
                    status: newStatus,
                    approvedBy,
                    approvedAt: new Date(),
                    ...(rejectionReason && { rejectionReason })
                }
            });

            // If approved, create attendance records for leave days
            if (action === 'APPROVE') {
                await createLeaveAttendanceRecords(ctx, updatedRequest);
            }

            return mapToLeaveRequest(updatedRequest);
        },
        {
            operationName: "processLeaveRequest",
            userId: ctx.user.id
        }
    );
}

/**
 * Get attendance summary for a staff member
 */
export async function getAttendanceSummary(
    ctx: ServiceContext,
    staffId: string,
    startDate: Date,
    endDate: Date
): Promise<AttendanceSummary> {
    return withServiceErrorHandling(
        async () => {
            const records = await ctx.prisma.staffAttendance.findMany({
                where: {
                    staffId,
                    date: {
                        gte: startDate,
                        lte: endDate
                    }
                }
            });

            const totalWorkingDays = getWorkingDaysBetween(startDate, endDate);
            const daysPresent = records.filter(r =>
                [AttendanceStatus.PRESENT, AttendanceStatus.LATE, AttendanceStatus.EARLY_DEPARTURE]
                    .includes(r.attendanceStatus as AttendanceStatus)
            ).length;
            const daysOnLeave = records.filter(r => r.attendanceStatus === AttendanceStatus.ON_LEAVE).length;
            const daysAbsent = totalWorkingDays - daysPresent - daysOnLeave;

            const totalHours = records.reduce((sum, record) =>
                sum + (record.totalHours?.toNumber() || 0), 0
            );
            const regularHours = records.reduce((sum, record) =>
                sum + (record.regularHours?.toNumber() || 0), 0
            );
            const overtimeHours = records.reduce((sum, record) =>
                sum + (record.overtimeHours?.toNumber() || 0), 0
            );

            const lateArrivals = records.filter(r => r.attendanceStatus === AttendanceStatus.LATE).length;
            const earlyDepartures = records.filter(r => r.attendanceStatus === AttendanceStatus.EARLY_DEPARTURE).length;

            const attendanceRate = totalWorkingDays > 0 ? (daysPresent / totalWorkingDays) * 100 : 0;

            return {
                staffId,
                period: { startDate, endDate },
                totalWorkingDays,
                daysPresent,
                daysAbsent,
                daysOnLeave,
                totalHours,
                regularHours,
                overtimeHours,
                lateArrivals,
                earlyDepartures,
                attendanceRate
            };
        },
        {
            operationName: "getAttendanceSummary",
            userId: ctx.user.id
        }
    );
}

// Helper functions

function isCheckInLate(checkInTime: Date, employmentDetails: EmploymentDetails): boolean {
    const workStartTime = employmentDetails.workingHours.startTime;
    const [hours, minutes] = workStartTime.split(':').map(Number);

    const expectedStartTime = new Date(checkInTime);
    expectedStartTime.setHours(hours || 9, minutes || 0, 0, 0);

    return checkInTime > expectedStartTime;
}

function isCheckOutEarly(checkOutTime: Date, employmentDetails: EmploymentDetails): boolean {
    const workEndTime = employmentDetails.workingHours.endTime;
    const [hours, minutes] = workEndTime.split(':').map(Number);

    const expectedEndTime = new Date(checkOutTime);
    expectedEndTime.setHours(hours || 17, minutes || 0, 0, 0);

    return checkOutTime < expectedEndTime;
}

async function calculateWorkingHours(
    checkInTime: Date,
    checkOutTime: Date,
    staffId: string,
    ctx: ServiceContext
): Promise<{ regularHours: number; overtimeHours: number; totalHours: number }> {
    const totalMinutes = (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60);
    const totalHours = totalMinutes / 60;

    // Get staff employment details for regular hours calculation
    const staffProfile = await ctx.prisma.staffProfile.findUnique({
        where: { id: staffId }
    });

    const employmentDetails = staffProfile?.employmentDetails as unknown as EmploymentDetails;
    const regularHoursPerDay = employmentDetails?.workingHours.regularHoursPerDay || 8;

    const regularHours = Math.min(totalHours, regularHoursPerDay);
    const overtimeHours = Math.max(0, totalHours - regularHoursPerDay);

    return {
        regularHours: Math.round(regularHours * 100) / 100,
        overtimeHours: Math.round(overtimeHours * 100) / 100,
        totalHours: Math.round(totalHours * 100) / 100
    };
}

async function calculateLeaveBalance(
    ctx: ServiceContext,
    staffId: string,
    leaveType: LeaveType
): Promise<number> {
    // Simplified leave balance calculation
    // In a real implementation, this would consider:
    // - Employment details (annual/sick leave entitlements)
    // - Used leave days in current period
    // - Accrued leave based on tenure

    const staffProfile = await ctx.prisma.staffProfile.findUnique({
        where: { id: staffId }
    });

    const employmentDetails = staffProfile?.employmentDetails as unknown as EmploymentDetails;

    if (leaveType === LeaveType.ANNUAL_LEAVE) {
        return employmentDetails?.annualLeaveEntitlement || 20;
    } else if (leaveType === LeaveType.SICK_LEAVE) {
        return employmentDetails?.sickLeaveEntitlement || 10;
    }

    return 5; // Default for other leave types
}

async function createLeaveAttendanceRecords(
    ctx: ServiceContext,
    leaveRequest: any
): Promise<void> {
    const startDate = new Date(leaveRequest.startDate);
    const endDate = new Date(leaveRequest.endDate);

    for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
        // Skip weekends (simplified - should check employment details for work days)
        if (date.getDay() === 0 || date.getDay() === 6) continue;

        await ctx.prisma.staffAttendance.upsert({
            where: {
                staffId_gymId_date: {
                    staffId: leaveRequest.staffId,
                    gymId: leaveRequest.gymId || 'default', // Would need gym context
                    date: new Date(date)
                }
            },
            update: {
                attendanceStatus: AttendanceStatus.ON_LEAVE,
                leaveType: leaveRequest.leaveType,
                leaveReason: leaveRequest.reason,
                isApproved: true
            },
            create: {
                staffId: leaveRequest.staffId,
                gymId: leaveRequest.gymId || 'default',
                date: new Date(date),
                attendanceStatus: AttendanceStatus.ON_LEAVE,
                leaveType: leaveRequest.leaveType,
                leaveReason: leaveRequest.reason,
                isApproved: true,
                regularHours: 0,
                overtimeHours: 0,
                totalHours: 0
            }
        });
    }
}

function getWorkingDaysBetween(startDate: Date, endDate: Date): number {
    let count = 0;
    for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
        // Skip weekends (simplified)
        if (date.getDay() !== 0 && date.getDay() !== 6) {
            count++;
        }
    }
    return count;
}

function mapToAttendanceRecord(record: any): AttendanceRecord {
    return {
        id: record.id,
        staffId: record.staffId,
        gymId: record.gymId,
        date: record.date,
        checkInTime: record.checkInTime,
        checkOutTime: record.checkOutTime,
        regularHours: record.regularHours?.toNumber() || 0,
        overtimeHours: record.overtimeHours?.toNumber() || 0,
        totalHours: record.totalHours?.toNumber() || 0,
        leaveType: record.leaveType as LeaveType,
        leaveReason: record.leaveReason,
        isApproved: record.isApproved,
        attendanceStatus: record.attendanceStatus as AttendanceStatus,
        notes: record.notes,
        recordedBy: record.recordedBy,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt
    };
}

function mapToLeaveRequest(request: any): LeaveRequest {
    return {
        id: request.id,
        staffId: request.staffId,
        leaveType: request.leaveType as LeaveType,
        startDate: request.startDate,
        endDate: request.endDate,
        reason: request.reason,
        status: request.status as LeaveRequestStatus,
        approvedBy: request.approvedBy,
        approvedAt: request.approvedAt,
        rejectionReason: request.rejectionReason,
        createdAt: request.createdAt,
        updatedAt: request.updatedAt
    };
}
