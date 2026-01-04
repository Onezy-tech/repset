import { AttendanceService } from "@/server/services/qr/attendanceService";
import { router, secureAdminProcedure } from "@/server/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

/**
 * Admin Biometric Attendance Router
 * Handles biometric attendance reporting and management for gym administrators
 */
export const adminBiometricAttendanceRouter = router({
    /**
     * Get biometric attendance report with filters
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
                    select: { id: true, name: true },
                });

                if (!gym) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Gym not found",
                    });
                }

                const userType = input.filters?.userType || "all";

                // Get member biometric attendance
                let memberRecords: any[] = [];
                if (userType === "member" || userType === "all") {
                    memberRecords = await ctx.prisma.attendance.findMany({
                        where: {
                            gymId: input.gymId,
                            source: "BIOMETRIC",
                            checkInAt: {
                                gte: input.dateRange.start,
                                lte: input.dateRange.end,
                            },
                        },
                        include: {
                            user: {
                                select: {
                                    name: true,
                                    email: true,
                                    memberProfile: {
                                        select: {
                                            biometricId: true,
                                        },
                                    },
                                },
                            },
                        },
                        orderBy: {
                            checkInAt: "desc",
                        },
                        take: 100,
                    });
                }

                // Get staff biometric attendance
                let staffRecords: any[] = [];
                if (userType === "staff" || userType === "all") {
                    staffRecords = await ctx.prisma.staffAttendance.findMany({
                        where: {
                            gymId: input.gymId,
                            verificationToken: {
                                startsWith: "BIOMETRIC_",
                            },
                            date: {
                                gte: input.dateRange.start,
                                lte: input.dateRange.end,
                            },
                        },
                        include: {
                            staff: {
                                select: {
                                    user: {
                                        select: {
                                            name: true,
                                            email: true,
                                            memberProfile: {
                                                select: {
                                                    biometricId: true,
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                        orderBy: {
                            date: "desc",
                        },
                        take: 100,
                    });
                }

                // Calculate statistics
                const totalCheckIns = memberRecords.length + staffRecords.length;
                const uniqueMembers = new Set(memberRecords.map((r) => r.userId)).size;
                const uniqueStaff = new Set(staffRecords.map((r) => r.staffId)).size;

                const totalStaffHours = staffRecords.reduce(
                    (sum, r) => sum + r.totalHours.toNumber(),
                    0
                );

                const stats = {
                    totalCheckIns,
                    uniqueMembers,
                    uniqueStaff,
                    totalStaffHours: Math.round(totalStaffHours * 100) / 100,
                    memberCheckIns: memberRecords.length,
                    staffCheckIns: staffRecords.length,
                };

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
                    gymName: gym.name,
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to get biometric attendance report",
                    cause: error,
                });
            }
        }),

    /**
     * Export biometric attendance data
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

                // Initialize attendance service for export functionality
                const attendanceService = new AttendanceService(ctx.prisma);

                // Get biometric-only attendance data
                const userType = input.userType || "all";
                const records: any[] = [];

                // Get member biometric attendance
                if (userType === "member" || userType === "all") {
                    const memberAttendances = await ctx.prisma.attendance.findMany({
                        where: {
                            gymId: input.gymId,
                            source: "BIOMETRIC",
                            checkInAt: {
                                gte: input.dateRange.start,
                                lte: input.dateRange.end,
                            },
                        },
                        include: {
                            user: {
                                select: {
                                    name: true,
                                    email: true,
                                    memberProfile: {
                                        select: {
                                            biometricId: true,
                                        },
                                    },
                                },
                            },
                            gym: {
                                select: {
                                    name: true,
                                },
                            },
                        },
                        orderBy: {
                            checkInAt: "desc",
                        },
                    });

                    records.push(
                        ...memberAttendances.map((att) => ({
                            type: "member",
                            userId: att.userId,
                            userName: att.user.name || "Unknown",
                            userEmail: att.user.email,
                            biometricId: att.user.memberProfile?.biometricId,
                            gymName: att.gym.name,
                            checkInAt: att.checkInAt.toISOString(),
                            checkOutAt: att.checkOutAt?.toISOString() || "N/A",
                            source: "BIOMETRIC",
                        }))
                    );
                }

                // Get staff biometric attendance
                if (userType === "staff" || userType === "all") {
                    const staffAttendances = await ctx.prisma.staffAttendance.findMany({
                        where: {
                            gymId: input.gymId,
                            verificationToken: {
                                startsWith: "BIOMETRIC_",
                            },
                            date: {
                                gte: input.dateRange.start,
                                lte: input.dateRange.end,
                            },
                        },
                        include: {
                            staff: {
                                select: {
                                    user: {
                                        select: {
                                            name: true,
                                            email: true,
                                            memberProfile: {
                                                select: {
                                                    biometricId: true,
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                            gym: {
                                select: {
                                    name: true,
                                },
                            },
                        },
                        orderBy: {
                            date: "desc",
                        },
                    });

                    records.push(
                        ...staffAttendances.map((att) => ({
                            type: "staff",
                            userId: att.staffId,
                            userName: att.staff.user.name || "Unknown",
                            userEmail: att.staff.user.email,
                            biometricId: att.staff.user.memberProfile?.biometricId,
                            gymName: att.gym.name,
                            date: att.date.toLocaleDateString("en-IN", {
                                timeZone: "Asia/Kolkata",
                            }),
                            checkInTime: att.checkInTime
                                ? att.checkInTime.toLocaleString("en-IN", {
                                    timeZone: "Asia/Kolkata",
                                })
                                : "N/A",
                            checkOutTime: att.checkOutTime
                                ? att.checkOutTime.toLocaleString("en-IN", {
                                    timeZone: "Asia/Kolkata",
                                })
                                : "N/A",
                            regularHours: att.regularHours.toNumber(),
                            overtimeHours: att.overtimeHours.toNumber(),
                            totalHours: att.totalHours.toNumber(),
                            attendanceStatus: att.attendanceStatus,
                            source: "BIOMETRIC",
                        }))
                    );
                }

                // Format output
                let exportData: string;
                if (input.format === "json") {
                    exportData = JSON.stringify(records, null, 2);
                } else {
                    // CSV format
                    exportData = convertToCSV(records);
                }

                return {
                    data: exportData,
                    format: input.format,
                    filename: `biometric-attendance-${gym.name}-${input.dateRange.start.toISOString().split("T")[0]}-${input.dateRange.end.toISOString().split("T")[0]}.${input.format}`,
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to export biometric attendance data",
                    cause: error,
                });
            }
        }),

    /**
     * Get enrolled users for a gym
     * Returns list of users with biometric IDs enrolled
     */
    getEnrolledUsers: secureAdminProcedure
        .input(
            z.object({
                gymId: z.string().min(1, "Gym ID is required"),
            })
        )
        .query(async ({ ctx, input }) => {
            try {
                // Get all users with biometric IDs who have access to this gym
                const enrolledUsers = await ctx.prisma.user.findMany({
                    where: {
                        memberProfile: {
                            biometricId: {
                                not: null,
                            },
                        },
                        OR: [
                            {
                                // Staff members
                                staffProfile: {
                                    status: "ACTIVE",
                                },
                                userRoles: {
                                    some: {
                                        gymId: input.gymId,
                                        role: "STAFF",
                                    },
                                },
                            },
                            {
                                // Members with active subscriptions
                                memberProfile: {
                                    gymSubscriptions: {
                                        some: {
                                            plan: {
                                                gymId: input.gymId,
                                            },
                                            status: "ACTIVE",
                                        },
                                    },
                                },
                            },
                        ],
                    },
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        staffProfile: {
                            select: {
                                id: true,
                                status: true,
                            },
                        },
                        memberProfile: {
                            select: {
                                id: true,
                                biometricId: true,
                            },
                        },
                    },
                    orderBy: {
                        name: "asc",
                    },
                });

                return enrolledUsers.map((user) => ({
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    biometricId: user.memberProfile?.biometricId,
                    staffProfile: user.staffProfile,
                    memberProfile: user.memberProfile,
                    userType: user.staffProfile ? "staff" : "member",
                }));
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to get enrolled users",
                    cause: error,
                });
            }
        }),
});

/**
 * Convert records to CSV format
 */
function convertToCSV(records: any[]): string {
    if (records.length === 0) {
        return "";
    }

    // Get headers from first record
    const headers = Object.keys(records[0]);
    const csvRows = [headers.join(",")];

    // Add data rows
    for (const record of records) {
        const values = headers.map((header) => {
            const value = record[header];
            // Escape commas and quotes in values
            if (value === null || value === undefined) {
                return "";
            }
            const stringValue = String(value);
            if (stringValue.includes(",") || stringValue.includes('"')) {
                return `"${stringValue.replace(/"/g, '""')}"`;
            }
            return stringValue;
        });
        csvRows.push(values.join(","));
    }

    return csvRows.join("\n");
}
