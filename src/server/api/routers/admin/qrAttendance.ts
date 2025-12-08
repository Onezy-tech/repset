import { AttendanceService } from "@/server/services/qr/attendanceService";
import { QRCodeService } from "@/server/services/qr/qrCodeService";
import { router, secureAdminProcedure } from "@/server/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

/**
 * Admin QR Attendance Router
 * Handles QR code management and attendance reporting for gym administrators
 */
export const adminQRAttendanceRouter = router({
    /**
     * Generate a new QR code for a gym location
     */
    generateQRCode: secureAdminProcedure
        .input(
            z.object({
                gymId: z.string().min(1, "Gym ID is required"),
                name: z.string().optional(),
                description: z.string().optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify gym exists and user has access
                const gym = await ctx.prisma.gym.findUnique({
                    where: { id: input.gymId },
                    select: { id: true, name: true },
                });

                if (!gym) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Gym not found",
                    });
                }

                // Initialize QR code service
                const qrCodeService = new QRCodeService(ctx.prisma);

                // Ensure user is authenticated (should be guaranteed by secureAdminProcedure)
                if (!ctx.user) {
                    throw new TRPCError({
                        code: "UNAUTHORIZED",
                        message: "User authentication required",
                    });
                }

                // Generate QR code
                const qrCode = await qrCodeService.generateQRCode({
                    gymId: input.gymId,
                    name: input.name,
                    description: input.description,
                    createdBy: ctx.user.id,
                });

                // Generate QR code URL
                const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
                const qrCodeUrl = `${baseUrl}/qr/check-in?c=${qrCode.code}&s=${qrCode.signature}&g=${qrCode.gymId}`;

                // Generate QR code images
                const images = await qrCodeService.generateQRImages(qrCodeUrl);

                return {
                    qrCode,
                    url: qrCodeUrl,
                    images,
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to generate QR code",
                    cause: error,
                });
            }
        }),

    /**
     * List all QR codes for a gym with usage statistics
     */
    listQRCodes: secureAdminProcedure
        .input(
            z.object({
                gymId: z.string().min(1, "Gym ID is required"),
            })
        )
        .query(async ({ ctx, input }) => {
            try {
                // Verify gym exists
                const gym = await ctx.prisma.gym.findUnique({
                    where: { id: input.gymId },
                    select: { id: true },
                });

                if (!gym) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Gym not found",
                    });
                }

                // Get all QR codes for the gym
                const qrCodes = await ctx.prisma.gymQRCode.findMany({
                    where: { gymId: input.gymId },
                    orderBy: { createdAt: "desc" },
                    include: {
                        gym: {
                            select: {
                                name: true,
                            },
                        },
                    },
                });

                return qrCodes;
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to list QR codes",
                    cause: error,
                });
            }
        }),

    /**
     * Deactivate a QR code
     */
    deactivateQRCode: secureAdminProcedure
        .input(
            z.object({
                qrCodeId: z.string().min(1, "QR code ID is required"),
            })
        )
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify QR code exists
                const qrCode = await ctx.prisma.gymQRCode.findUnique({
                    where: { id: input.qrCodeId },
                    select: { id: true, gymId: true },
                });

                if (!qrCode) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "QR code not found",
                    });
                }

                // Initialize QR code service
                const qrCodeService = new QRCodeService(ctx.prisma);

                // Ensure user is authenticated (should be guaranteed by secureAdminProcedure)
                if (!ctx.user) {
                    throw new TRPCError({
                        code: "UNAUTHORIZED",
                        message: "User authentication required",
                    });
                }

                // Deactivate QR code
                await qrCodeService.deactivateQRCode(input.qrCodeId, ctx.user.id);

                return {
                    success: true,
                    message: "QR code deactivated successfully",
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to deactivate QR code",
                    cause: error,
                });
            }
        }),

    /**
     * Get QR code usage statistics with optional date range
     */
    getQRCodeStats: secureAdminProcedure
        .input(
            z.object({
                qrCodeId: z.string().min(1, "QR code ID is required"),
                dateRange: z
                    .object({
                        start: z.date(),
                        end: z.date(),
                    })
                    .optional(),
            })
        )
        .query(async ({ ctx, input }) => {
            try {
                // Verify QR code exists
                const qrCode = await ctx.prisma.gymQRCode.findUnique({
                    where: { id: input.qrCodeId },
                    select: { id: true, gymId: true },
                });

                if (!qrCode) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "QR code not found",
                    });
                }

                // Initialize QR code service
                const qrCodeService = new QRCodeService(ctx.prisma);

                // Get statistics
                const stats = await qrCodeService.getQRCodeStats(
                    input.qrCodeId,
                    input.dateRange
                );

                return stats;
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to get QR code statistics",
                    cause: error,
                });
            }
        }),

    /**
     * Get attendance report with filters for member/staff
     */
    getAttendanceReport: secureAdminProcedure
        .input(
            z.object({
                gymId: z.string().min(1, "Gym ID is required"),
                dateRange: z.object({
                    start: z.date(),
                    end: z.date(),
                }),
                filters: z
                    .object({
                        qrCodeId: z.string().optional(),
                        userType: z.enum(["member", "staff", "all"]).optional(),
                    })
                    .optional(),
            })
        )
        .query(async ({ ctx, input }) => {
            try {
                // Verify gym exists
                const gym = await ctx.prisma.gym.findUnique({
                    where: { id: input.gymId },
                    select: { id: true },
                });

                if (!gym) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Gym not found",
                    });
                }

                // Initialize attendance service
                const attendanceService = new AttendanceService(ctx.prisma);

                // Get attendance statistics
                const stats = await attendanceService.getAttendanceStats(
                    input.gymId,
                    input.dateRange,
                    input.filters?.userType
                );

                // Get detailed attendance records
                const userType = input.filters?.userType || "all";

                // Get member records
                let memberRecords: any[] = [];
                if (userType === "member" || userType === "all") {
                    const memberWhere: any = {
                        gymId: input.gymId,
                        checkInAt: {
                            gte: input.dateRange.start,
                            lte: input.dateRange.end,
                        },
                    };

                    if (input.filters?.qrCodeId) {
                        memberWhere.qrCodeId = input.filters.qrCodeId;
                    }

                    memberRecords = await ctx.prisma.attendance.findMany({
                        where: memberWhere,
                        include: {
                            user: {
                                select: {
                                    name: true,
                                    email: true,
                                },
                            },
                            qrCode: {
                                select: {
                                    name: true,
                                },
                            },
                        },
                        orderBy: {
                            checkInAt: "desc",
                        },
                        take: 100, // Limit to 100 records for performance
                    });
                }

                // Get staff records
                let staffRecords: any[] = [];
                if (userType === "staff" || userType === "all") {
                    const staffWhere: any = {
                        gymId: input.gymId,
                        date: {
                            gte: input.dateRange.start,
                            lte: input.dateRange.end,
                        },
                    };

                    if (input.filters?.qrCodeId) {
                        staffWhere.qrCodeId = input.filters.qrCodeId;
                    }

                    staffRecords = await ctx.prisma.staffAttendance.findMany({
                        where: staffWhere,
                        include: {
                            staff: {
                                select: {
                                    user: {
                                        select: {
                                            name: true,
                                            email: true,
                                        },
                                    },
                                },
                            },
                            qrCode: {
                                select: {
                                    name: true,
                                },
                            },
                        },
                        orderBy: {
                            date: "desc",
                        },
                        take: 100, // Limit to 100 records for performance
                    });
                }

                const detailedRecords = {
                    members: memberRecords.map((record) => ({
                        ...record,
                        type: "member" as const,
                    })),
                    staff: staffRecords.map((record) => ({
                        ...record,
                        type: "staff" as const,
                        regularHours: record.regularHours.toNumber(),
                        overtimeHours: record.overtimeHours.toNumber(),
                        totalHours: record.totalHours.toNumber(),
                    })),
                };

                return {
                    stats,
                    detailedRecords,
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to get attendance report",
                    cause: error,
                });
            }
        }),

    /**
     * Export attendance data in CSV or JSON format
     */
    exportAttendance: secureAdminProcedure
        .input(
            z.object({
                gymId: z.string().min(1, "Gym ID is required"),
                dateRange: z.object({
                    start: z.date(),
                    end: z.date(),
                }),
                format: z.enum(["csv", "json"]),
                userType: z.enum(["member", "staff", "all"]).optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify gym exists
                const gym = await ctx.prisma.gym.findUnique({
                    where: { id: input.gymId },
                    select: { id: true, name: true },
                });

                if (!gym) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Gym not found",
                    });
                }

                // Initialize attendance service
                const attendanceService = new AttendanceService(ctx.prisma);

                // Export attendance data
                const exportData = await attendanceService.exportAttendance(
                    input.gymId,
                    input.dateRange,
                    input.format,
                    input.userType
                );

                return {
                    data: exportData,
                    format: input.format,
                    filename: `attendance-${gym.name}-${input.dateRange.start.toISOString().split("T")[0]}-${input.dateRange.end.toISOString().split("T")[0]}.${input.format}`,
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to export attendance data",
                    cause: error,
                });
            }
        }),
});
