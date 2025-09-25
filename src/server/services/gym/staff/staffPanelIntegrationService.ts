/**
 * Staff Panel Integration Service
 * Connects staff panel check-in/checkout with admin dashboard real-time data
 */

import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { ServiceContext } from "@/types/service";
import { AttendanceCheckData, AttendanceRecord, AttendanceStatus } from "@/types/staff-attendance";
import { getCurrentAttendanceStatus } from "./attendanceService";
import { recordCheckInWithRealtime, recordCheckOutWithRealtime } from "./realtimeAttendanceService";

/**
 * Staff panel check-in with admin dashboard integration
 */
export async function staffPanelCheckIn(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    notes?: string
): Promise<{
    success: boolean;
    attendanceRecord: AttendanceRecord;
    message: string;
}> {
    return withServiceErrorHandling(
        async () => {
            const checkData: AttendanceCheckData = {
                staffId,
                gymId,
                timestamp: new Date(),
                type: 'CHECK_IN',
                notes
            };

            const attendanceRecord = await recordCheckInWithRealtime(ctx, checkData);

            // Emit real-time update for admin dashboard
            await emitAttendanceUpdate(ctx, gymId, staffId, 'CHECK_IN', attendanceRecord);

            return {
                success: true,
                attendanceRecord,
                message: 'Successfully checked in'
            };
        },
        {
            operationName: "staffPanelCheckIn",
            userId: ctx.user.id
        }
    );
}

/**
 * Staff panel check-out with admin dashboard integration
 */
export async function staffPanelCheckOut(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    notes?: string
): Promise<{
    success: boolean;
    attendanceRecord: AttendanceRecord;
    message: string;
    workingSummary: {
        totalHours: number;
        regularHours: number;
        overtimeHours: number;
    };
}> {
    return withServiceErrorHandling(
        async () => {
            const checkData: AttendanceCheckData = {
                staffId,
                gymId,
                timestamp: new Date(),
                type: 'CHECK_OUT',
                notes
            };

            const attendanceRecord = await recordCheckOutWithRealtime(ctx, checkData);

            // Emit real-time update for admin dashboard
            await emitAttendanceUpdate(ctx, gymId, staffId, 'CHECK_OUT', attendanceRecord);

            const workingSummary = {
                totalHours: attendanceRecord.totalHours,
                regularHours: attendanceRecord.regularHours,
                overtimeHours: attendanceRecord.overtimeHours
            };

            return {
                success: true,
                attendanceRecord,
                message: 'Successfully checked out',
                workingSummary
            };
        },
        {
            operationName: "staffPanelCheckOut",
            userId: ctx.user.id
        }
    );
}

/**
 * Get staff panel dashboard data
 */
export async function getStaffPanelDashboardData(
    ctx: ServiceContext,
    staffId: string,
    gymId: string
): Promise<{
    currentStatus: {
        isCheckedIn: boolean;
        checkInTime?: Date;
        currentStatus: AttendanceStatus;
        todayHours: number;
    };
    todayStats: {
        workHours: number;
        breakTime: number;
        classesHandled: number;
        membersAssisted: number;
    };
    weekSummary: {
        totalHours: number;
        daysWorked: number;
        averageHours: number;
    };
}> {
    return withServiceErrorHandling(
        async () => {
            // Get current attendance status
            const currentStatus = await getCurrentAttendanceStatus(ctx, staffId, gymId);

            // Get today's stats (simplified - would integrate with other systems)
            const todayStats = await getTodayStats(ctx, staffId, gymId);

            // Get week summary
            const weekSummary = await getWeekSummary(ctx, staffId, gymId);

            return {
                currentStatus,
                todayStats,
                weekSummary
            };
        },
        {
            operationName: "getStaffPanelDashboardData",
            userId: ctx.user.id
        }
    );
}

/**
 * Get real-time attendance data for admin dashboard
 */
export async function getAdminDashboardAttendanceData(
    ctx: ServiceContext,
    gymId: string
): Promise<{
    currentlyPresent: StaffAttendanceInfo[];
    todayAttendance: {
        totalStaff: number;
        present: number;
        absent: number;
        late: number;
        onLeave: number;
    };
    recentActivity: AttendanceActivity[];
}> {
    return withServiceErrorHandling(
        async () => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Get today's attendance records
            const todayRecords = await ctx.prisma.staffAttendance.findMany({
                where: {
                    gymId,
                    date: today
                },
                include: {
                    staff: {
                        include: { user: true }
                    }
                }
            });

            // Get all staff for the gym to calculate totals
            const allStaff = await ctx.prisma.userRole.count({
                where: {
                    gymId,
                    role: 'STAFF'
                }
            });

            // Calculate currently present staff
            const currentlyPresent: StaffAttendanceInfo[] = todayRecords
                .filter(record => record.checkInTime && !record.checkOutTime)
                .map(record => ({
                    staffId: record.staffId,
                    name: record.staff.user.name || 'Unknown',
                    checkInTime: record.checkInTime!,
                    status: record.attendanceStatus as AttendanceStatus,
                    currentHours: calculateCurrentHours(record.checkInTime!)
                }));

            // Calculate attendance summary
            const todayAttendance = {
                totalStaff: allStaff,
                present: todayRecords.filter(r =>
                    [AttendanceStatus.PRESENT, AttendanceStatus.LATE].includes(r.attendanceStatus as AttendanceStatus)
                ).length,
                absent: allStaff - todayRecords.length,
                late: todayRecords.filter(r => r.attendanceStatus === AttendanceStatus.LATE).length,
                onLeave: todayRecords.filter(r => r.attendanceStatus === AttendanceStatus.ON_LEAVE).length
            };

            // Get recent activity (last 24 hours)
            const recentActivity = await getRecentAttendanceActivity(ctx, gymId);

            return {
                currentlyPresent,
                todayAttendance,
                recentActivity
            };
        },
        {
            operationName: "getAdminDashboardAttendanceData",
            userId: ctx.user.id
        }
    );
}

/**
 * Sync attendance data between staff panel and admin dashboard
 */
export async function syncAttendanceData(
    ctx: ServiceContext,
    gymId: string
): Promise<{
    lastSyncTime: Date;
    recordsSynced: number;
    errors: string[];
}> {
    return withServiceErrorHandling(
        async () => {
            const syncStartTime = new Date();
            let recordsSynced = 0;
            const errors: string[] = [];

            try {
                // Get all pending attendance updates (in a real implementation, 
                // this might be from a queue or sync table)
                const pendingUpdates = await ctx.prisma.staffAttendance.findMany({
                    where: {
                        gymId,
                        updatedAt: {
                            gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
                        }
                    }
                });

                // Process each update
                for (const record of pendingUpdates) {
                    try {
                        // Emit real-time update
                        await emitAttendanceUpdate(
                            ctx,
                            gymId,
                            record.staffId,
                            record.checkOutTime ? 'CHECK_OUT' : 'CHECK_IN',
                            record as any
                        );
                        recordsSynced++;
                    } catch (error) {
                        errors.push(`Failed to sync record ${record.id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
                    }
                }

                return {
                    lastSyncTime: syncStartTime,
                    recordsSynced,
                    errors
                };
            } catch (error) {
                errors.push(`Sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
                return {
                    lastSyncTime: syncStartTime,
                    recordsSynced,
                    errors
                };
            }
        },
        {
            operationName: "syncAttendanceData",
            userId: ctx.user.id
        }
    );
}

// Helper functions

async function emitAttendanceUpdate(
    ctx: ServiceContext,
    gymId: string,
    staffId: string,
    action: 'CHECK_IN' | 'CHECK_OUT',
    attendanceRecord: any
): Promise<void> {
    // In a real implementation, this would emit to WebSocket or use Server-Sent Events
    // For now, we'll just log the update
    console.log('Attendance Update:', {
        timestamp: new Date().toISOString(),
        gymId,
        staffId,
        action,
        recordId: attendanceRecord.id
    });

    // Could also update a real-time cache or notification system
    // await notificationService.emit('attendance_update', { gymId, staffId, action, attendanceRecord });
}

async function getTodayStats(
    ctx: ServiceContext,
    staffId: string,
    gymId: string
): Promise<{
    workHours: number;
    breakTime: number;
    classesHandled: number;
    membersAssisted: number;
}> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayRecord = await ctx.prisma.staffAttendance.findFirst({
        where: {
            staffId,
            gymId,
            date: today
        }
    });

    // Get classes handled today (simplified)
    const classesHandled = await ctx.prisma.class.count({
        where: {
            staffProfileId: staffId,
            startTime: {
                gte: today,
                lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
            }
        }
    });

    return {
        workHours: todayRecord?.totalHours?.toNumber() || 0,
        breakTime: 0.75, // Simplified - would track actual break time
        classesHandled,
        membersAssisted: 12 // Simplified - would track from member interactions
    };
}

async function getWeekSummary(
    ctx: ServiceContext,
    staffId: string,
    gymId: string
): Promise<{
    totalHours: number;
    daysWorked: number;
    averageHours: number;
}> {
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start of week
    weekStart.setHours(0, 0, 0, 0);

    const weekRecords = await ctx.prisma.staffAttendance.findMany({
        where: {
            staffId,
            gymId,
            date: {
                gte: weekStart
            }
        }
    });

    const totalHours = weekRecords.reduce((sum, record) =>
        sum + (record.totalHours?.toNumber() || 0), 0
    );
    const daysWorked = weekRecords.filter(record =>
        record.totalHours && record.totalHours.toNumber() > 0
    ).length;
    const averageHours = daysWorked > 0 ? totalHours / daysWorked : 0;

    return {
        totalHours,
        daysWorked,
        averageHours
    };
}

async function getRecentAttendanceActivity(
    ctx: ServiceContext,
    gymId: string
): Promise<AttendanceActivity[]> {
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const recentRecords = await ctx.prisma.staffAttendance.findMany({
        where: {
            gymId,
            updatedAt: {
                gte: last24Hours
            }
        },
        include: {
            staff: {
                include: { user: true }
            }
        },
        orderBy: { updatedAt: 'desc' },
        take: 20
    });

    return recentRecords.map(record => ({
        id: record.id,
        staffName: record.staff.user.name || 'Unknown',
        action: record.checkOutTime ? 'CHECK_OUT' : 'CHECK_IN',
        timestamp: record.checkOutTime || record.checkInTime || record.updatedAt,
        status: record.attendanceStatus as AttendanceStatus
    }));
}

function calculateCurrentHours(checkInTime: Date): number {
    const now = new Date();
    const diffMs = now.getTime() - checkInTime.getTime();
    return Math.round((diffMs / (1000 * 60 * 60)) * 100) / 100; // Hours with 2 decimal places
}

// Type definitions
export interface StaffAttendanceInfo {
    staffId: string;
    name: string;
    checkInTime: Date;
    status: AttendanceStatus;
    currentHours: number;
}

export interface AttendanceActivity {
    id: string;
    staffName: string;
    action: 'CHECK_IN' | 'CHECK_OUT';
    timestamp: Date;
    status: AttendanceStatus;
}