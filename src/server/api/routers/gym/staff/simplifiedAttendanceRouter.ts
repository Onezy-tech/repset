/**
 * Simplified Attendance Management tRPC Router
 * Basic check-in/checkout and attendance viewing functionality
 * Now uses unified AttendanceService for consistency with QR check-in
 */

import { AuthenticationError } from "@/lib/errors";
import { AttendanceService } from "@/server/services/qr/attendanceService";
import { createApiResponse, withServiceErrorHandling } from "@/server/utils/errorHandling";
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

    // Check in staff member - uses unified AttendanceService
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

                    // Use unified attendance service
                    const attendanceService = new AttendanceService(ctx.prisma);

                    // Check for duplicate check-in
                    const duplicateCheck = await attendanceService.checkDuplicateCheckIn(
                        input.staffId,
                        input.gymId,
                        "staff"
                    );

                    if (duplicateCheck.isDuplicate) {
                        const lastCheckInTime = duplicateCheck.lastCheckIn && 'checkInTime' in duplicateCheck.lastCheckIn
                            ? duplicateCheck.lastCheckIn.checkInTime
                            : null;

                        const formattedTime = lastCheckInTime
                            ? new Date(lastCheckInTime).toLocaleString('en-IN', {
                                timeZone: 'Asia/Kolkata',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true
                            })
                            : 'unknown time';

                        throw new Error(`Already checked in today at ${formattedTime}`);
                    }

                    // Process check-in using unified service
                    const attendance = await attendanceService.processCheckIn({
                        userId: input.staffId,
                        gymId: input.gymId,
                        qrCodeId: '', // Empty for manual check-in
                        verificationToken: 'MANUAL_CHECKIN',
                        userType: 'staff',
                    });

                    // Update notes if provided
                    if (input.notes && 'id' in attendance) {
                        await ctx.prisma.staffAttendance.update({
                            where: { id: attendance.id },
                            data: { notes: input.notes, recordedBy: ctx.user.id }
                        });
                    }

                    return createApiResponse(attendance, "Checked in successfully");
                },
                {
                    operationName: "staffCheckIn",
                    userId: ctx.user?.id
                }
            );
        }),

    // Check out staff member - uses unified AttendanceService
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

                    // Use unified attendance service for check-out
                    const attendanceService = new AttendanceService(ctx.prisma);
                    const updatedRecord = await attendanceService.processCheckOut(
                        existingRecord.id,
                        'staff'
                    );

                    // Update notes if provided
                    if (input.notes) {
                        await ctx.prisma.staffAttendance.update({
                            where: { id: existingRecord.id },
                            data: {
                                notes: existingRecord.notes
                                    ? `${existingRecord.notes}\n${input.notes}`
                                    : input.notes
                            }
                        });
                    }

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