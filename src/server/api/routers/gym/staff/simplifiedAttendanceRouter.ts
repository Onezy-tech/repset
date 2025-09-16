/**
 * Simplified Attendance Management tRPC Router
 * Basic check-in/checkout and attendance viewing functionality
 */

import { AuthenticationError } from "@/lib/errors";
import { withServiceErrorHandling, createApiResponse } from "@/server/utils/errorHandling";
import { z } from "zod";
import { protectedProcedure, router } from "../../../trpc";

export const simplifiedAttendanceRouter = router({
    // Get current attendance status for a staff member
    getCurrentStatus: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            staffId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const today = new Date();
                    today.setHours(0, 0, 0, 0);

                    const todayRecord = await ctx.prisma.staffAttendance.findFirst({
                        where: {
                            staffId: input.staffId,
                            gymId: input.gymId,
                            date: today
                        }
                    });

                    const status = {
                        isCheckedIn: !!(todayRecord?.checkInTime && !todayRecord?.checkOutTime),
                        checkInTime: todayRecord?.checkInTime,
                        checkOutTime: todayRecord?.checkOutTime,
                        totalHours: todayRecord?.totalHours?.toNumber() || 0,
                        status: todayRecord?.attendanceStatus || 'ABSENT'
                    };

                    return createApiResponse(status, "Current attendance status retrieved");
                },
                {
                    operationName: "getCurrentAttendanceStatus",
                    userId: ctx.user?.id
                }
            );
        }),

    // Check in staff member
    checkIn: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            staffId: z.string(),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const now = new Date();

                    // Check if already checked in today
                    const existingRecord = await ctx.prisma.staffAttendance.findFirst({
                        where: {
                            staffId: input.staffId,
                            gymId: input.gymId,
                            date: today,
                            checkInTime: { not: null }
                        }
                    });

                    if (existingRecord) {
                        throw new Error("Already checked in for today");
                    }

                    // Create or update attendance record
                    const record = await ctx.prisma.staffAttendance.upsert({
                        where: {
                            staffId_gymId_date: {
                                staffId: input.staffId,
                                gymId: input.gymId,
                                date: today
                            }
                        },
                        update: {
                            checkInTime: now,
                            attendanceStatus: 'PRESENT',
                            notes: input.notes
                        },
                        create: {
                            staffId: input.staffId,
                            gymId: input.gymId,
                            date: today,
                            checkInTime: now,
                            attendanceStatus: 'PRESENT',
                            notes: input.notes,
                            recordedBy: ctx.user.id
                        }
                    });

                    return createApiResponse(record, "Checked in successfully");
                },
                {
                    operationName: "staffCheckIn",
                    userId: ctx.user?.id
                }
            );
        }),

    // Check out staff member
    checkOut: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            staffId: z.string(),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const now = new Date();

                    // Find existing check-in record
                    const existingRecord = await ctx.prisma.staffAttendance.findFirst({
                        where: {
                            staffId: input.staffId,
                            gymId: input.gymId,
                            date: today,
                            checkInTime: { not: null },
                            checkOutTime: null
                        }
                    });

                    if (!existingRecord) {
                        throw new Error("Must check in before checking out");
                    }

                    // Calculate hours worked
                    const checkInTime = existingRecord.checkInTime!;
                    const hoursWorked = (now.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);
                    
                    // Update record with checkout
                    const updatedRecord = await ctx.prisma.staffAttendance.update({
                        where: { id: existingRecord.id },
                        data: {
                            checkOutTime: now,
                            totalHours: Math.round(hoursWorked * 100) / 100,
                            regularHours: Math.min(hoursWorked, 8),
                            overtimeHours: Math.max(0, hoursWorked - 8),
                            notes: input.notes ? 
                                `${existingRecord.notes || ''}${existingRecord.notes ? '\n' : ''}${input.notes}` : 
                                existingRecord.notes
                        }
                    });

                    return createApiResponse(updatedRecord, "Checked out successfully");
                },
                {
                    operationName: "staffCheckOut",
                    userId: ctx.user?.id
                }
            );
        }),

    // Get attendance records for a staff member
    getAttendanceRecords: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            gymId: z.string(),
            startDate: z.date(),
            endDate: z.date(),
            limit: z.number().optional().default(50)
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const records = await ctx.prisma.staffAttendance.findMany({
                        where: {
                            staffId: input.staffId,
                            gymId: input.gymId,
                            date: {
                                gte: input.startDate,
                                lte: input.endDate
                            }
                        },
                        orderBy: { date: 'desc' },
                        take: input.limit
                    });

                    return createApiResponse(records, "Attendance records retrieved");
                },
                {
                    operationName: "getAttendanceRecords",
                    userId: ctx.user?.id
                }
            );
        }),

    // Get attendance summary for a staff member
    getAttendanceSummary: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            gymId: z.string(),
            startDate: z.date(),
            endDate: z.date()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const records = await ctx.prisma.staffAttendance.findMany({
                        where: {
                            staffId: input.staffId,
                            gymId: input.gymId,
                            date: {
                                gte: input.startDate,
                                lte: input.endDate
                            }
                        }
                    });

                    const totalDays = Math.ceil((input.endDate.getTime() - input.startDate.getTime()) / (1000 * 60 * 60 * 24));
                    const presentDays = records.filter(r => r.attendanceStatus === 'PRESENT').length;
                    const totalHours = records.reduce((sum, record) => sum + (record.totalHours?.toNumber() || 0), 0);

                    const summary = {
                        totalWorkingDays: totalDays,
                        daysPresent: presentDays,
                        daysAbsent: totalDays - presentDays,
                        totalHours: Math.round(totalHours * 100) / 100,
                        averageHoursPerDay: presentDays > 0 ? Math.round((totalHours / presentDays) * 100) / 100 : 0,
                        attendanceRate: totalDays > 0 ? Math.round((presentDays / totalDays) * 100 * 100) / 100 : 0
                    };

                    return createApiResponse(summary, "Attendance summary calculated");
                },
                {
                    operationName: "getAttendanceSummary",
                    userId: ctx.user?.id
                }
            );
        }),

    // Manual attendance record creation (admin only)
    createAttendanceRecord: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            gymId: z.string(),
            date: z.date(),
            checkInTime: z.date().optional(),
            checkOutTime: z.date().optional(),
            status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EARLY_DEPARTURE']).default('PRESENT'),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Calculate hours if both times provided
                    let totalHours = 0;
                    if (input.checkInTime && input.checkOutTime) {
                        totalHours = (input.checkOutTime.getTime() - input.checkInTime.getTime()) / (1000 * 60 * 60);
                    }

                    const record = await ctx.prisma.staffAttendance.upsert({
                        where: {
                            staffId_gymId_date: {
                                staffId: input.staffId,
                                gymId: input.gymId,
                                date: input.date
                            }
                        },
                        update: {
                            checkInTime: input.checkInTime,
                            checkOutTime: input.checkOutTime,
                            attendanceStatus: input.status,
                            totalHours,
                            regularHours: Math.min(totalHours, 8),
                            overtimeHours: Math.max(0, totalHours - 8),
                            notes: input.notes,
                            recordedBy: ctx.user.id
                        },
                        create: {
                            staffId: input.staffId,
                            gymId: input.gymId,
                            date: input.date,
                            checkInTime: input.checkInTime,
                            checkOutTime: input.checkOutTime,
                            attendanceStatus: input.status,
                            totalHours,
                            regularHours: Math.min(totalHours, 8),
                            overtimeHours: Math.max(0, totalHours - 8),
                            notes: input.notes,
                            recordedBy: ctx.user.id
                        }
                    });

                    return createApiResponse(record, "Attendance record created/updated");
                },
                {
                    operationName: "createAttendanceRecord",
                    userId: ctx.user?.id
                }
            );
        })
});