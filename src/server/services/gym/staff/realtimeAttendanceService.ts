/**
 * Real-time Attendance Service
 * Wraps the existing attendance service with real-time synchronization capabilities
 */

import { AttendanceRealtimeManager } from '@/lib/realtime-attendance';
import { ServiceContext } from '@/types/service';
import { AttendanceCheckData, AttendanceRecord } from '@/types/staff-attendance';
import {
    AttendanceStats,
    endStaffBreak as baseEndStaffBreak,
    getStaffAttendanceStats as baseGetStaffAttendanceStats,
    recordCheckIn as baseRecordCheckIn,
    recordCheckOut as baseRecordCheckOut,
    startStaffBreak as baseStartStaffBreak
} from './attendanceService';
import { BreakSession } from './breakTrackingService';

const realtimeManager = AttendanceRealtimeManager.getInstance();

/**
 * Enhanced check-in with real-time synchronization
 */
export async function recordCheckInWithRealtime(
    ctx: ServiceContext,
    data: AttendanceCheckData
): Promise<AttendanceRecord> {
    // Perform the actual check-in
    const result = await baseRecordCheckIn(ctx, data);

    // Get staff name for real-time event
    const staffProfile = await ctx.prisma.staffProfile.findUnique({
        where: { id: data.staffId },
        include: {
            user: {
                select: { name: true }
            }
        }
    });

    // Trigger real-time update
    await realtimeManager.handleCheckIn(data.staffId, data.gymId, {
        checkInTime: result.checkInTime!,
        staffName: staffProfile?.user.name || 'Unknown Staff'
    });

    return result;
}

/**
 * Enhanced check-out with real-time synchronization
 */
export async function recordCheckOutWithRealtime(
    ctx: ServiceContext,
    data: AttendanceCheckData
): Promise<AttendanceRecord> {
    // Perform the actual check-out
    const result = await baseRecordCheckOut(ctx, data);

    // Get staff name for real-time event
    const staffProfile = await ctx.prisma.staffProfile.findUnique({
        where: { id: data.staffId },
        include: {
            user: {
                select: { name: true }
            }
        }
    });

    // Trigger real-time update
    await realtimeManager.handleCheckOut(data.staffId, data.gymId, {
        checkOutTime: result.checkOutTime!,
        totalHours: Number(result.totalHours) || 0,
        staffName: staffProfile?.user.name || 'Unknown Staff'
    });

    return result;
}

/**
 * Enhanced break start with real-time synchronization
 */
export async function startStaffBreakWithRealtime(
    ctx: ServiceContext,
    staffId: string,
    gymId: string
): Promise<BreakSession> {
    // Start the break
    const result = await baseStartStaffBreak(ctx, staffId, gymId);

    // Get staff name for real-time event
    const staffProfile = await ctx.prisma.staffProfile.findUnique({
        where: { id: staffId },
        include: {
            user: {
                select: { name: true }
            }
        }
    });

    // Trigger real-time update
    await realtimeManager.handleBreakStart(staffId, gymId, {
        breakStartTime: result.startTime,
        staffName: staffProfile?.user.name || 'Unknown Staff'
    });

    return result;
}

/**
 * Enhanced break end with real-time synchronization
 */
export async function endStaffBreakWithRealtime(
    ctx: ServiceContext,
    staffId: string,
    gymId: string
): Promise<BreakSession> {
    // End the break
    const result = await baseEndStaffBreak(ctx, staffId, gymId);

    // Get staff name for real-time event
    const staffProfile = await ctx.prisma.staffProfile.findUnique({
        where: { id: staffId },
        include: {
            user: {
                select: { name: true }
            }
        }
    });

    // Trigger real-time update
    await realtimeManager.handleBreakEnd(staffId, gymId, {
        breakDuration: result.duration,
        staffName: staffProfile?.user.name || 'Unknown Staff'
    });

    return result;
}

/**
 * Enhanced stats retrieval with caching and real-time updates
 */
export async function getStaffAttendanceStatsWithRealtime(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    period: 'today' | 'week' | 'month'
): Promise<AttendanceStats> {
    // Get stats from base service
    const stats = await baseGetStaffAttendanceStats(ctx, staffId, gymId, period);

    // Trigger stats update event for real-time clients
    await realtimeManager.handleStatsUpdate(staffId, gymId, {
        gymId,
        staffId,
        todayHours: stats.todayHours,
        weekHours: stats.weekHours,
        monthHours: stats.monthHours,
        attendanceRate: stats.attendanceRate,
        breakTime: stats.breakTime
    });

    return stats;
}

/**
 * Trigger manual sync for all clients in a gym
 */
export async function triggerAttendanceSync(
    ctx: ServiceContext,
    gymId: string,
    lastSyncTimestamp?: Date
): Promise<void> {
    await realtimeManager.requestSync(gymId, lastSyncTimestamp);
}

/**
 * Get real-time attendance updates since a timestamp
 */
export async function getAttendanceUpdatesSince(
    ctx: ServiceContext,
    gymId: string,
    since?: Date
): Promise<{
    updates: any[];
    syncTimestamp: Date;
    hasMore: boolean;
}> {
    const whereClause: any = {
        gymId,
    };

    if (since) {
        whereClause.updatedAt = {
            gt: since
        };
    }

    const updates = await ctx.prisma.staffAttendance.findMany({
        where: whereClause,
        include: {
            staff: {
                include: {
                    user: {
                        select: {
                            name: true
                        }
                    }
                }
            }
        },
        orderBy: {
            updatedAt: 'desc'
        },
        take: 100 // Limit to prevent large payloads
    });

    return {
        updates,
        syncTimestamp: new Date(),
        hasMore: updates.length === 100
    };
}

/**
 * Get live attendance status for admin dashboard
 */
export async function getLiveAttendanceStatus(
    ctx: ServiceContext,
    gymId: string
): Promise<{
    summary: {
        totalStaff: number;
        presentStaff: number;
        absentStaff: number;
        lateStaff: number;
        onBreakStaff: number;
    };
    staffStatus: Array<{
        staffId: string;
        name: string;
        roleType: string;
        isPresent: boolean;
        isOnBreak: boolean;
        checkInTime?: Date;
        checkOutTime?: Date;
        status: string;
        totalHours: number;
        breakDuration: number;
    }>;
    lastUpdated: Date;
}> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get today's attendance for all staff
    const todayAttendance = await ctx.prisma.staffAttendance.findMany({
        where: {
            gymId,
            date: today
        },
        include: {
            staff: {
                include: {
                    user: {
                        select: {
                            name: true
                        }
                    }
                }
            }
        }
    });

    // Get all active staff for the gym
    const allStaff = await ctx.prisma.staffProfile.findMany({
        where: {
            status: 'ACTIVE'
        },
        include: {
            user: {
                select: {
                    name: true
                }
            }
        }
    });

    // Get break tracking service for break status
    const breakTrackingService = await import('./breakTrackingService').then(m => m.getBreakTrackingService());

    // Calculate live status
    const staffStatus = await Promise.all(
        allStaff.map(async (staff) => {
            const attendance = todayAttendance.find(att => att.staffId === staff.id);
            const breakStatus = await breakTrackingService.getCurrentBreakStatus(ctx, staff.id, gymId);

            return {
                staffId: staff.id,
                name: staff.user.name || 'Unknown',
                roleType: staff.roleType || 'STAFF',
                isPresent: attendance?.attendanceStatus === 'PRESENT',
                isOnBreak: breakStatus.currentBreak?.isActive || false,
                checkInTime: attendance?.checkInTime || undefined,
                checkOutTime: attendance?.checkOutTime || undefined,
                status: attendance?.attendanceStatus || 'ABSENT',
                totalHours: attendance?.totalHours?.toNumber() || 0,
                breakDuration: breakStatus.todayBreakTime || 0
            };
        })
    );

    const summary = {
        totalStaff: allStaff.length,
        presentStaff: staffStatus.filter(s => s.isPresent).length,
        absentStaff: staffStatus.filter(s => !s.isPresent).length,
        lateStaff: todayAttendance.filter(att => att.attendanceStatus === 'LATE').length,
        onBreakStaff: staffStatus.filter(s => s.isOnBreak).length
    };

    return {
        summary,
        staffStatus,
        lastUpdated: new Date()
    };
}
