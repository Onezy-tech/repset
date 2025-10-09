/**
 * Attendance Management tRPC Router
 * Dedicated endpoints for attendance tracking and management
 */

import { AuthenticationError } from "@/lib/errors";
import { featureGuards } from "@/server/api/trpc";
import {
    createLeaveRequest,
    getAttendanceSummary,
    getCurrentAttendanceStatus,
    getStaffAttendanceHistory,
    getStaffAttendanceRecords,
    processLeaveRequest
} from "@/server/services/gym/staff/attendanceService";
import {
    getAdminDashboardAttendanceData,
    getStaffPanelDashboardData,
    staffPanelCheckIn,
    staffPanelCheckOut
} from "@/server/services/gym/staff/staffPanelIntegrationService";
import {
    createApiResponse,
    withServiceErrorHandling
} from "@/server/utils/errorHandling";
import {
    AttendanceStatus,
    LeaveType
} from "@/types/staff-attendance";
import { z } from "zod";
import { endStaffBreakWithRealtime, getLiveAttendanceStatus, getStaffAttendanceStatsWithRealtime, startStaffBreakWithRealtime, triggerAttendanceSync } from "../../../../services/gym/staff/realtimeAttendanceService";
import { protectedProcedure, router } from "../../../trpc";

// Input validation schemas
const attendanceFiltersSchema = z.object({
    staffIds: z.array(z.string()).optional(),
    dateRange: z.object({
        startDate: z.date(),
        endDate: z.date()
    }),
    status: z.array(z.nativeEnum(AttendanceStatus)).optional(),
    leaveTypes: z.array(z.nativeEnum(LeaveType)).optional(),
    includeHolidays: z.boolean().optional()
});

export const attendanceRouter = router({
    // Staff Panel Check-in/Check-out
    checkIn: protectedProcedure
        .use(featureGuards.staffAttendance())
        .input(z.object({
            gymId: z.string(),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const result = await staffPanelCheckIn(ctx, staffProfile.id, input.gymId, input.notes);
                    return createApiResponse(result, result.message);
                },
                {
                    operationName: "attendanceCheckIn",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    checkOut: protectedProcedure
        .use(featureGuards.staffAttendance())
        .input(z.object({
            gymId: z.string(),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const result = await staffPanelCheckOut(ctx, staffProfile.id, input.gymId, input.notes);
                    return createApiResponse(result, result.message);
                },
                {
                    operationName: "attendanceCheckOut",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Attendance Status and Records
    getCurrentStatus: protectedProcedure
        .use(featureGuards.staffAttendance())
        .input(z.object({
            gymId: z.string(),
            staffId: z.string().optional() // Optional for admin to check other staff
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    let staffId = input.staffId;

                    // If no staffId provided, use current user's staff profile
                    if (!staffId) {
                        const staffProfile = await ctx.prisma.staffProfile.findFirst({
                            where: { userId: ctx.user.id }
                        });

                        if (!staffProfile) {
                            throw new Error("Staff profile not found");
                        }
                        staffId = staffProfile.id;
                    }

                    const status = await getCurrentAttendanceStatus(ctx, staffId, input.gymId);
                    return createApiResponse(status, "Attendance status retrieved successfully");
                },
                {
                    operationName: "getCurrentAttendanceStatus",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getRecords: protectedProcedure
        .use(featureGuards.staffAttendance())
        .input(z.object({
            staffId: z.string(),
            filters: attendanceFiltersSchema
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const records = await getStaffAttendanceRecords(ctx, input.staffId, input.filters);
                    return createApiResponse(records, "Attendance records retrieved successfully");
                },
                {
                    operationName: "getAttendanceRecords",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getSummary: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            startDate: z.date(),
            endDate: z.date()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const summary = await getAttendanceSummary(ctx, input.staffId, input.startDate, input.endDate);
                    return createApiResponse(summary, "Attendance summary retrieved successfully");
                },
                {
                    operationName: "getAttendanceSummary",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Leave Management
    createLeaveRequest: protectedProcedure
        .input(z.object({
            leaveType: z.nativeEnum(LeaveType),
            startDate: z.date(),
            endDate: z.date(),
            reason: z.string()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const leaveRequest = await createLeaveRequest(ctx, {
                        ...input,
                        staffId: staffProfile.id
                    });

                    return createApiResponse(leaveRequest, "Leave request created successfully");
                },
                {
                    operationName: "createLeaveRequest",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    processLeaveRequest: protectedProcedure
        .input(z.object({
            leaveRequestId: z.string(),
            action: z.enum(['APPROVE', 'REJECT']),
            rejectionReason: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const processedRequest = await processLeaveRequest(
                        ctx,
                        input.leaveRequestId,
                        input.action,
                        ctx.user.id,
                        input.rejectionReason
                    );

                    return createApiResponse(processedRequest, `Leave request ${input.action.toLowerCase()}d successfully`);
                },
                {
                    operationName: "processLeaveRequest",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Admin Dashboard Integration
    getAdminDashboardData: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const attendanceData = await getAdminDashboardAttendanceData(ctx, input.gymId);
                    return createApiResponse(attendanceData, "Admin attendance data retrieved successfully");
                },
                {
                    operationName: "getAdminDashboardAttendance",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Staff Panel Dashboard Integration
    getStaffPanelData: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const dashboardData = await getStaffPanelDashboardData(ctx, staffProfile.id, input.gymId);
                    return createApiResponse(dashboardData, "Staff panel data retrieved successfully");
                },
                {
                    operationName: "getStaffPanelDashboard",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Real-time Sync Endpoints
    syncAttendanceUpdates: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            lastSyncTimestamp: z.date().optional()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get all attendance updates since last sync
                    const attendanceUpdates = await ctx.prisma.staffAttendance.findMany({
                        where: {
                            gymId: input.gymId,
                            ...(input.lastSyncTimestamp && {
                                updatedAt: {
                                    gt: input.lastSyncTimestamp
                                }
                            })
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
                        },
                        orderBy: {
                            updatedAt: 'desc'
                        },
                        take: 100 // Limit to prevent large payloads
                    });

                    return createApiResponse({
                        updates: attendanceUpdates,
                        syncTimestamp: new Date(),
                        hasMore: attendanceUpdates.length === 100
                    }, "Attendance updates synchronized successfully");
                },
                {
                    operationName: "syncAttendanceUpdates",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Bulk Operations
    bulkUpdateAttendance: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            updates: z.array(z.object({
                staffId: z.string(),
                date: z.date(),
                status: z.nativeEnum(AttendanceStatus),
                checkInTime: z.date().optional(),
                checkOutTime: z.date().optional(),
                notes: z.string().optional()
            }))
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const results = [];

                    for (const update of input.updates) {
                        try {
                            // Calculate hours if both check-in and check-out are provided
                            let totalHours = 0;
                            let regularHours = 0;
                            let overtimeHours = 0;

                            if (update.checkInTime && update.checkOutTime) {
                                const diffMs = update.checkOutTime.getTime() - update.checkInTime.getTime();
                                totalHours = diffMs / (1000 * 60 * 60); // Convert to hours
                                regularHours = Math.min(totalHours, 8); // Assuming 8 hours regular
                                overtimeHours = Math.max(0, totalHours - 8);
                            }

                            const attendanceRecord = await ctx.prisma.staffAttendance.upsert({
                                where: {
                                    staffId_gymId_date: {
                                        staffId: update.staffId,
                                        gymId: input.gymId,
                                        date: update.date
                                    }
                                },
                                update: {
                                    attendanceStatus: update.status,
                                    checkInTime: update.checkInTime,
                                    checkOutTime: update.checkOutTime,
                                    totalHours,
                                    regularHours,
                                    overtimeHours,
                                    notes: update.notes,
                                    recordedBy: ctx.user!.id,
                                    updatedAt: new Date()
                                },
                                create: {
                                    staffId: update.staffId,
                                    gymId: input.gymId,
                                    date: update.date,
                                    attendanceStatus: update.status,
                                    checkInTime: update.checkInTime,
                                    checkOutTime: update.checkOutTime,
                                    totalHours,
                                    regularHours,
                                    overtimeHours,
                                    notes: update.notes,
                                    recordedBy: ctx.user!.id
                                }
                            });

                            results.push({
                                staffId: update.staffId,
                                success: true,
                                data: attendanceRecord
                            });
                        } catch (error) {
                            results.push({
                                staffId: update.staffId,
                                success: false,
                                error: error instanceof Error ? error.message : 'Unknown error'
                            });
                        }
                    }

                    return createApiResponse(results, "Bulk attendance update completed");
                },
                {
                    operationName: "bulkUpdateAttendance",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Enhanced Staff Attendance Endpoints
    getAttendanceStats: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            period: z.enum(['today', 'week', 'month'])
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const stats = await getStaffAttendanceStatsWithRealtime(ctx, staffProfile.id, input.gymId, input.period);
                    return createApiResponse(stats, "Attendance statistics retrieved successfully");
                },
                {
                    operationName: "getAttendanceStats",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getAttendanceHistory: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            period: z.enum(['week', 'month', 'quarter'])
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const history = await getStaffAttendanceHistory(ctx, staffProfile.id, input.gymId, input.period);
                    return createApiResponse(history, "Attendance history retrieved successfully");
                },
                {
                    operationName: "getAttendanceHistory",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    startBreak: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const breakSession = await startStaffBreakWithRealtime(ctx, staffProfile.id, input.gymId);
                    return createApiResponse(breakSession, "Break started successfully");
                },
                {
                    operationName: "startBreak",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    endBreak: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const breakSession = await endStaffBreakWithRealtime(ctx, staffProfile.id, input.gymId);
                    return createApiResponse(breakSession, "Break ended successfully");
                },
                {
                    operationName: "endBreak",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Live Status for Admin Dashboard
    getLiveStatus: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const liveStatus = await getLiveAttendanceStatus(ctx, input.gymId);
                    return createApiResponse(liveStatus, "Live attendance status retrieved successfully");
                },
                {
                    operationName: "getLiveAttendanceStatus",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Real-time Synchronization Endpoints
    triggerSync: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            lastSyncTimestamp: z.date().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    await triggerAttendanceSync(ctx, input.gymId, input.lastSyncTimestamp);
                    return createApiResponse(null, "Sync triggered successfully");
                },
                {
                    operationName: "triggerAttendanceSync",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        })
});