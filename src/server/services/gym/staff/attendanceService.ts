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
import { getEnhancedCacheService } from "../../cache/enhancedCacheService";
import { BreakSession, getBreakTrackingService } from "./breakTrackingService";

/**
 * Enhanced attendance statistics interface
 */
export interface AttendanceStats {
    todayHours: number;
    weekHours: number;
    monthHours: number;
    attendanceRate: number;
    trends: {
        todayTrend: string;
        weekTrend: string;
        monthTrend: string;
        rateTrend: string;
    };
    breakTime: {
        todayTotal: number; // minutes
        currentBreak?: {
            startTime: Date;
            duration: number;
        };
    };
}

// BreakSession interface is now imported from breakTrackingService

/**
 * Enhanced attendance record for history display
 */
export interface EnhancedAttendanceRecord {
    id: string;
    date: Date;
    day: string;
    checkInTime?: Date;
    checkOutTime?: Date;
    totalHours: number;
    breakTime: number; // in hours
    status: AttendanceStatus;
    notes?: string;
}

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
    isOnBreak?: boolean;
    currentBreakStartTime?: Date;
    totalBreakTime?: number;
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
                    todayHours: 0,
                    isOnBreak: false,
                    totalBreakTime: 0
                };
            }

            const isCheckedIn = !!todayRecord.checkInTime && !todayRecord.checkOutTime;
            const todayHours = todayRecord.totalHours?.toNumber() || 0;

            // Get break status if checked in
            let breakStatus = {
                isOnBreak: false,
                currentBreakStartTime: undefined as Date | undefined,
                totalBreakTime: 0
            };

            if (isCheckedIn) {
                try {
                    const breakTrackingService = getBreakTrackingService();
                    const currentBreakStatus = await breakTrackingService.getCurrentBreakStatus(ctx, staffId, gymId);

                    breakStatus = {
                        isOnBreak: currentBreakStatus.isOnBreak,
                        currentBreakStartTime: currentBreakStatus.currentBreak?.startTime,
                        totalBreakTime: currentBreakStatus.todayBreakTime
                    };
                } catch (error) {
                    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get break status:', error);
                    // Continue without break status rather than failing the entire request
                }
            }

            return {
                isCheckedIn,
                checkInTime: todayRecord.checkInTime || undefined,
                currentStatus: todayRecord.attendanceStatus as AttendanceStatus,
                todayHours,
                ...breakStatus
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

/**
 * Get staff attendance statistics for real-time display
 */
export async function getStaffAttendanceStats(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    period: 'today' | 'week' | 'month'
): Promise<AttendanceStats> {
    return withServiceErrorHandling(
        async () => {
            const cacheService = getEnhancedCacheService();
            const cacheKey = `attendance:stats:${staffId}:${gymId}:${period}:${new Date().toDateString()}`;

            // Try to get from cache first
            const cachedResult = await cacheService.get<AttendanceStats>(
                cacheKey,
                async () => {
                    return await calculateAttendanceStats(ctx, staffId, gymId, period);
                },
                300 // 5 minutes TTL
            );

            return cachedResult.data!;
        },
        {
            operationName: "getStaffAttendanceStats",
            userId: ctx.user.id
        }
    );
}

/**
 * Get staff attendance history with period filtering
 */
export async function getStaffAttendanceHistory(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    period: 'week' | 'month' | 'quarter'
): Promise<EnhancedAttendanceRecord[]> {
    return withServiceErrorHandling(
        async () => {
            const cacheService = getEnhancedCacheService();
            const cacheKey = `attendance:history:${staffId}:${gymId}:${period}:${new Date().toDateString()}`;

            // Try to get from cache first
            const cachedResult = await cacheService.get<EnhancedAttendanceRecord[]>(
                cacheKey,
                async () => {
                    return await fetchAttendanceHistory(ctx, staffId, gymId, period);
                },
                1800 // 30 minutes TTL
            );

            return cachedResult.data!;
        },
        {
            operationName: "getStaffAttendanceHistory",
            userId: ctx.user.id
        }
    );
}

/**
 * Start staff break session
 */
export async function startStaffBreak(
    ctx: ServiceContext,
    staffId: string,
    gymId: string
): Promise<BreakSession> {
    const breakTrackingService = getBreakTrackingService();
    return await breakTrackingService.startBreak(ctx, staffId, gymId);
}

/**
 * End staff break session
 */
export async function endStaffBreak(
    ctx: ServiceContext,
    staffId: string,
    gymId: string
): Promise<BreakSession> {
    const breakTrackingService = getBreakTrackingService();
    return await breakTrackingService.endBreak(ctx, staffId, gymId);
}

// Helper functions

/**
 * Calculate attendance statistics from database
 */
async function calculateAttendanceStats(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    period: 'today' | 'week' | 'month'
): Promise<AttendanceStats> {
    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);

    // Calculate date ranges
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    // Get today's record
    const todayRecord = await ctx.prisma.staffAttendance.findFirst({
        where: { staffId, gymId, date: today }
    });

    // Get week records
    const weekRecords = await ctx.prisma.staffAttendance.findMany({
        where: {
            staffId,
            gymId,
            date: { gte: weekStart, lte: today }
        }
    });

    // Get month records
    const monthRecords = await ctx.prisma.staffAttendance.findMany({
        where: {
            staffId,
            gymId,
            date: { gte: monthStart, lte: today }
        }
    });

    // Calculate hours
    const todayHours = todayRecord?.totalHours?.toNumber() || 0;
    const weekHours = weekRecords.reduce((sum, record) => sum + (record.totalHours?.toNumber() || 0), 0);
    const monthHours = monthRecords.reduce((sum, record) => sum + (record.totalHours?.toNumber() || 0), 0);

    // Calculate attendance rate (simplified)
    const workingDaysThisMonth = getWorkingDaysBetween(monthStart, today);
    const presentDays = monthRecords.filter(r =>
        [AttendanceStatus.PRESENT, AttendanceStatus.LATE].includes(r.attendanceStatus as AttendanceStatus)
    ).length;
    const attendanceRate = workingDaysThisMonth > 0 ? (presentDays / workingDaysThisMonth) * 100 : 0;

    // Get break time information using break tracking service
    const breakTrackingService = getBreakTrackingService();
    const breakStatus = await breakTrackingService.getCurrentBreakStatus(ctx, staffId, gymId);

    let currentBreakInfo;
    if (breakStatus.currentBreak?.isActive) {
        currentBreakInfo = {
            startTime: breakStatus.currentBreak.startTime,
            duration: breakStatus.currentBreak.duration
        };
    }

    // Calculate trends (simplified - comparing with previous periods)
    const trends = await calculateTrends(ctx, staffId, gymId, todayHours, weekHours, monthHours, attendanceRate);

    return {
        todayHours,
        weekHours,
        monthHours,
        attendanceRate,
        trends,
        breakTime: {
            todayTotal: breakStatus.todayBreakTime,
            currentBreak: currentBreakInfo
        }
    };
}

/**
 * Fetch attendance history with formatting
 */
async function fetchAttendanceHistory(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    period: 'week' | 'month' | 'quarter'
): Promise<EnhancedAttendanceRecord[]> {
    const now = new Date();
    let startDate: Date;

    switch (period) {
        case 'week':
            startDate = new Date(now);
            startDate.setDate(now.getDate() - 7);
            break;
        case 'month':
            startDate = new Date(now);
            startDate.setMonth(now.getMonth() - 1);
            break;
        case 'quarter':
            startDate = new Date(now);
            startDate.setMonth(now.getMonth() - 3);
            break;
    }

    const records = await ctx.prisma.staffAttendance.findMany({
        where: {
            staffId,
            gymId,
            date: { gte: startDate, lte: now }
        },
        orderBy: { date: 'desc' }
    });

    return records.map(record => {
        // Extract break time from notes
        let breakTime = 0;
        if (record.notes) {
            try {
                const breakData = JSON.parse(record.notes);
                breakTime = (breakData.totalBreakTime || 0) / 60; // Convert minutes to hours
            } catch {
                // Ignore parsing errors
            }
        }

        return {
            id: record.id,
            date: record.date,
            day: record.date.toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'Asia/Kolkata' }),
            checkInTime: record.checkInTime || undefined,
            checkOutTime: record.checkOutTime || undefined,
            totalHours: record.totalHours?.toNumber() || 0,
            breakTime,
            status: record.attendanceStatus as AttendanceStatus,
            notes: record.notes || undefined
        };
    });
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

/**
 * Update attendance record with break time information
 */
async function updateAttendanceRecordWithBreakTime(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    date: Date,
    breakDuration: number
): Promise<void> {
    const existingRecord = await ctx.prisma.staffAttendance.findFirst({
        where: { staffId, gymId, date }
    });

    if (!existingRecord) {
        return; // No attendance record to update
    }

    // Get existing break data from notes
    let breakData: {
        breaks: Array<{
            startTime: string;
            endTime: string;
            duration: number;
        }>;
        totalBreakTime: number;
        originalNotes?: string;
    } = { breaks: [], totalBreakTime: 0 };

    if (existingRecord.notes) {
        try {
            const parsed = JSON.parse(existingRecord.notes);
            if (parsed && typeof parsed === 'object') {
                breakData = {
                    breaks: parsed.breaks || [],
                    totalBreakTime: parsed.totalBreakTime || 0,
                    originalNotes: parsed.originalNotes
                };
            }
        } catch {
            // If notes aren't JSON, preserve them and add break data
            breakData = {
                originalNotes: existingRecord.notes,
                breaks: [],
                totalBreakTime: 0
            };
        }
    }

    // Add new break session
    breakData.breaks.push({
        startTime: new Date(Date.now() - breakDuration * 60 * 1000).toISOString(),
        endTime: new Date().toISOString(),
        duration: breakDuration
    });

    // Update total break time
    breakData.totalBreakTime = (breakData.totalBreakTime || 0) + breakDuration;

    // Update the attendance record
    await ctx.prisma.staffAttendance.update({
        where: { id: existingRecord.id },
        data: {
            notes: JSON.stringify(breakData),
            updatedAt: new Date()
        }
    });
}

/**
 * Calculate trends by comparing current period with previous periods
 */
async function calculateTrends(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    todayHours: number,
    weekHours: number,
    monthHours: number,
    attendanceRate: number
): Promise<{
    todayTrend: string;
    weekTrend: string;
    monthTrend: string;
    rateTrend: string;
}> {
    try {
        const now = new Date();

        // Calculate previous day
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        yesterday.setHours(0, 0, 0, 0);

        // Calculate previous week
        const lastWeekStart = new Date(now);
        lastWeekStart.setDate(now.getDate() - 14); // Two weeks ago
        const lastWeekEnd = new Date(now);
        lastWeekEnd.setDate(now.getDate() - 7); // One week ago

        // Calculate previous month
        const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 2, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth() - 1, 0);

        // Get previous day's hours
        const yesterdayRecord = await ctx.prisma.staffAttendance.findFirst({
            where: { staffId, gymId, date: yesterday }
        });
        const yesterdayHours = yesterdayRecord?.totalHours?.toNumber() || 0;

        // Get previous week's hours
        const lastWeekRecords = await ctx.prisma.staffAttendance.findMany({
            where: {
                staffId,
                gymId,
                date: { gte: lastWeekStart, lte: lastWeekEnd }
            }
        });
        const lastWeekHours = lastWeekRecords.reduce((sum, record) =>
            sum + (record.totalHours?.toNumber() || 0), 0
        );

        // Get previous month's hours
        const lastMonthRecords = await ctx.prisma.staffAttendance.findMany({
            where: {
                staffId,
                gymId,
                date: { gte: lastMonthStart, lte: lastMonthEnd }
            }
        });
        const lastMonthHours = lastMonthRecords.reduce((sum, record) =>
            sum + (record.totalHours?.toNumber() || 0), 0
        );

        // Calculate previous month's attendance rate
        const lastMonthWorkingDays = getWorkingDaysBetween(lastMonthStart, lastMonthEnd);
        const lastMonthPresentDays = lastMonthRecords.filter(r =>
            [AttendanceStatus.PRESENT, AttendanceStatus.LATE].includes(r.attendanceStatus as AttendanceStatus)
        ).length;
        const lastMonthAttendanceRate = lastMonthWorkingDays > 0 ?
            (lastMonthPresentDays / lastMonthWorkingDays) * 100 : 0;

        // Calculate trends
        const todayTrend = calculateTrendString(todayHours, yesterdayHours);
        const weekTrend = calculateTrendString(weekHours, lastWeekHours);
        const monthTrend = calculateTrendString(monthHours, lastMonthHours);
        const rateTrend = calculateTrendString(attendanceRate, lastMonthAttendanceRate, '%');

        return {
            todayTrend,
            weekTrend,
            monthTrend,
            rateTrend
        };
    } catch (error) {
        // Return neutral trends if calculation fails
        return {
            todayTrend: '+0',
            weekTrend: '+0',
            monthTrend: '+0',
            rateTrend: '+0%'
        };
    }
}

/**
 * Calculate trend string with proper formatting
 */
function calculateTrendString(current: number, previous: number, suffix: string = ''): string {
    if (previous === 0) {
        return current > 0 ? `+${current.toFixed(1)}${suffix}` : '0';
    }

    const difference = current - previous;
    const sign = difference >= 0 ? '+' : '';

    return `${sign}${difference.toFixed(1)}${suffix}`;
}
