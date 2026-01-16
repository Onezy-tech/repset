import { AttendanceSource, Prisma, PrismaClient } from "@/lib/prisma/generated/client";
import { SecurityAuditor } from "../security/securityAuditor";

/**
 * User type for attendance processing
 */
export type UserType = "member" | "staff";

/**
 * Check-in parameters
 */
export interface ProcessCheckInParams {
    userId: string;
    gymId: string;
    qrCodeId: string;
    verificationToken: string;
    userType: UserType;
}

/**
 * Attendance record (member)
 */
export interface AttendanceRecord {
    id: string;
    userId: string;
    gymId: string;
    qrCodeId?: string | null;
    checkInAt: Date;
    checkOutAt?: Date | null;
    source: AttendanceSource;
    verificationToken?: string | null;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Staff attendance record
 */
export interface StaffAttendanceRecord {
    id: string;
    staffId: string;
    gymId: string;
    qrCodeId?: string | null;
    date: Date;
    checkInTime?: Date | null;
    checkOutTime?: Date | null;
    regularHours: number;
    overtimeHours: number;
    totalHours: number;
    attendanceStatus: string;
    verificationToken?: string | null;
    notes?: string | null;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Duplicate check-in result
 */
export interface DuplicateCheckResult {
    isDuplicate: boolean;
    lastCheckIn?: AttendanceRecord | StaffAttendanceRecord;
}

/**
 * Attendance filters for queries
 */
export interface AttendanceFilters {
    gymId?: string;
    dateRange?: {
        start: Date;
        end: Date;
    };
    limit?: number;
    offset?: number;
}

/**
 * Paginated attendance response
 */
export interface PaginatedAttendance {
    records: Array<AttendanceRecord | StaffAttendanceRecord>;
    total: number;
    limit: number;
    offset: number;
}

/**
 * Attendance statistics
 */
export interface AttendanceStats {
    totalCheckIns: number;
    uniqueUsers: number;
    averageCheckInsPerDay: number;
    peakHours: Array<{
        hour: number;
        count: number;
    }>;
    topUsers: Array<{
        userId: string;
        userName: string;
        checkInCount: number;
    }>;
    memberStats?: {
        totalMembers: number;
        totalCheckIns: number;
    };
    staffStats?: {
        totalStaff: number;
        totalCheckIns: number;
        totalHours: number;
        totalOvertimeHours: number;
    };
}

/**
 * Date range for filtering
 */
export interface DateRange {
    start: Date;
    end: Date;
}

/**
 * Staff hours calculation result
 */
export interface StaffHoursCalculation {
    regularHours: number;
    overtimeHours: number;
    totalHours: number;
}

/**
 * Unified Attendance Service
 * Handles attendance processing for both members and staff
 */
export class AttendanceService {
    private prisma: PrismaClient;
    private securityAuditor: SecurityAuditor;
    private readonly MEMBER_DUPLICATE_WINDOW_HOURS: number;
    private readonly STAFF_DUPLICATE_WINDOW_HOURS: number;
    private readonly REGULAR_HOURS_THRESHOLD: number;

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
        this.securityAuditor = new SecurityAuditor(prisma);

        // Get configuration from environment or use defaults
        this.MEMBER_DUPLICATE_WINDOW_HOURS = parseInt(
            process.env.QR_CODE_DUPLICATE_WINDOW_HOURS || "4"
        );
        this.STAFF_DUPLICATE_WINDOW_HOURS = 24; // Same day for staff
        this.REGULAR_HOURS_THRESHOLD = 8; // 8 hours regular, beyond is overtime
    }

    /**
     * Process check-in for member or staff
     */
    async processCheckIn(
        params: ProcessCheckInParams
    ): Promise<AttendanceRecord | StaffAttendanceRecord> {
        try {
            const { userId, gymId, qrCodeId, verificationToken, userType } = params;

            // Check for duplicate check-in
            const duplicateCheck = await this.checkDuplicateCheckIn(
                userId,
                gymId,
                userType
            );

            if (duplicateCheck.isDuplicate) {
                const lastCheckInTime = duplicateCheck.lastCheckIn
                    ? 'checkInAt' in duplicateCheck.lastCheckIn
                        ? duplicateCheck.lastCheckIn.checkInAt
                        : duplicateCheck.lastCheckIn.checkInTime
                    : null;

                // Format time in IST for display
                const formattedTime = lastCheckInTime
                    ? new Date(lastCheckInTime).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                    })
                    : 'unknown time';

                // Log duplicate check-in attempt
                await this.logCheckInAttempt({
                    userId,
                    gymId,
                    qrCodeId,
                    userType,
                    success: false,
                    reason: `Duplicate check-in attempt. Last check-in was at ${formattedTime}`,
                });

                throw new Error(
                    `Duplicate check-in detected. Last check-in was at ${formattedTime}`
                );
            }

            // Update QR code scan count (skip for biometric check-ins)
            if (qrCodeId && qrCodeId !== "BIOMETRIC") {
                await this.prisma.gymQRCode.update({
                    where: { id: qrCodeId },
                    data: {
                        scanCount: { increment: 1 },
                        lastScannedAt: new Date(),
                    },
                }).catch((error) => {
                    // Log error but don't fail the check-in
                    console.error("Failed to update QR code scan count:", error);
                });
            }

            // Create attendance record based on user type
            let attendance: AttendanceRecord | StaffAttendanceRecord;
            if (userType === "member") {
                attendance = await this.createMemberAttendance({
                    userId,
                    gymId,
                    qrCodeId,
                    verificationToken,
                });
            } else {
                attendance = await this.createStaffAttendance({
                    staffId: userId,
                    gymId,
                    qrCodeId,
                    verificationToken,
                });
            }

            // Log successful check-in
            await this.logCheckInAttempt({
                userId,
                gymId,
                qrCodeId,
                userType,
                success: true,
                reason: `Successful ${userType} check-in`,
                attendanceId: attendance.id,
            });

            return attendance;
        } catch (error) {
            if (process.env.NODE_ENV === "development") {
                console.error("Error processing check-in:", error);
            }
            throw error;
        }
    }

    /**
     * Log check-in attempt to security audit log
     */
    private async logCheckInAttempt(params: {
        userId: string;
        gymId: string;
        qrCodeId: string;
        userType: UserType;
        success: boolean;
        reason: string;
        attendanceId?: string;
        ipAddress?: string;
    }): Promise<void> {
        try {
            await this.securityAuditor.logAccess({
                id: `checkin_${Date.now()}`,
                userId: params.userId,
                action: params.success ? "QR_CHECK_IN_SUCCESS" : "QR_CHECK_IN_FAILED",
                resource: "qr_attendance",
                resourceId: params.attendanceId || params.qrCodeId,
                gymId: params.gymId,
                result: params.success ? "ALLOWED" : "DENIED",
                reason: params.reason,
                ipAddress: params.ipAddress || "system",
                userAgent: "AttendanceService",
                timestamp: new Date(),
                severity: params.success ? "LOW" : "MEDIUM",
            });
        } catch (error) {
            // Don't throw - logging failure shouldn't break check-in
            if (process.env.NODE_ENV === "development") {
                console.error("Error logging check-in attempt:", error);
            }
        }
    }

    /**
     * Check for duplicate check-in
     */
    async checkDuplicateCheckIn(
        userId: string,
        gymId: string,
        userType: UserType,
        windowHours?: number
    ): Promise<DuplicateCheckResult> {
        try {
            const effectiveWindowHours =
                windowHours ||
                (userType === "member"
                    ? this.MEMBER_DUPLICATE_WINDOW_HOURS
                    : this.STAFF_DUPLICATE_WINDOW_HOURS);

            if (userType === "member") {
                // Check member attendance within time window
                const cutoffTime = new Date();
                cutoffTime.setHours(cutoffTime.getHours() - effectiveWindowHours);

                const lastCheckIn = await this.prisma.attendance.findFirst({
                    where: {
                        userId,
                        gymId,
                        checkInAt: {
                            gte: cutoffTime,
                        },
                    },
                    orderBy: {
                        checkInAt: "desc",
                    },
                });

                return {
                    isDuplicate: !!lastCheckIn,
                    lastCheckIn: lastCheckIn || undefined,
                };
            } else {
                // Check staff attendance for same day
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                const lastCheckIn = await this.prisma.staffAttendance.findFirst({
                    where: {
                        staffId: userId,
                        gymId,
                        date: {
                            gte: today,
                        },
                    },
                    orderBy: {
                        checkInTime: "desc",
                    },
                });

                return {
                    isDuplicate: !!lastCheckIn,
                    lastCheckIn: lastCheckIn
                        ? {
                            ...lastCheckIn,
                            regularHours: lastCheckIn.regularHours.toNumber(),
                            overtimeHours: lastCheckIn.overtimeHours.toNumber(),
                            totalHours: lastCheckIn.totalHours.toNumber(),
                        }
                        : undefined,
                };
            }
        } catch (error) {
            if (process.env.NODE_ENV === "development") {
                console.error("Error checking duplicate check-in:", error);
            }
            throw new Error("Failed to check duplicate check-in");
        }
    }

    /**
     * Get user attendance history with pagination
     */
    async getUserAttendance(
        userId: string,
        userType: UserType,
        filters: AttendanceFilters
    ): Promise<PaginatedAttendance> {
        try {
            const { gymId, dateRange, limit = 50, offset = 0 } = filters;

            if (userType === "member") {
                // Build where clause for member attendance
                const where: any = { userId };

                if (gymId) {
                    where.gymId = gymId;
                }

                if (dateRange) {
                    where.checkInAt = {
                        gte: dateRange.start,
                        lte: dateRange.end,
                    };
                }

                // Get total count
                const total = await this.prisma.attendance.count({ where });

                // Get records
                const records = await this.prisma.attendance.findMany({
                    where,
                    orderBy: {
                        checkInAt: "desc",
                    },
                    take: limit,
                    skip: offset,
                });

                return {
                    records,
                    total,
                    limit,
                    offset,
                };
            } else {
                // Build where clause for staff attendance
                const where: any = { staffId: userId };

                if (gymId) {
                    where.gymId = gymId;
                }

                if (dateRange) {
                    where.date = {
                        gte: dateRange.start,
                        lte: dateRange.end,
                    };
                }

                // Get total count
                const total = await this.prisma.staffAttendance.count({ where });

                // Get records
                const records = await this.prisma.staffAttendance.findMany({
                    where,
                    orderBy: {
                        date: "desc",
                    },
                    take: limit,
                    skip: offset,
                });

                // Convert Decimal to number for response
                const convertedRecords = records.map((record) => ({
                    ...record,
                    regularHours: record.regularHours.toNumber(),
                    overtimeHours: record.overtimeHours.toNumber(),
                    totalHours: record.totalHours.toNumber(),
                }));

                return {
                    records: convertedRecords,
                    total,
                    limit,
                    offset,
                };
            }
        } catch (error) {
            if (process.env.NODE_ENV === "development") {
                console.error("Error getting user attendance:", error);
            }
            throw new Error("Failed to get user attendance");
        }
    }

    /**
     * Get attendance statistics
     */
    async getAttendanceStats(
        gymId: string,
        dateRange: DateRange,
        userType?: "member" | "staff" | "all"
    ): Promise<AttendanceStats> {
        try {
            const effectiveUserType = userType || "all";

            let memberStats;
            let staffStats;

            // Get member statistics
            if (effectiveUserType === "member" || effectiveUserType === "all") {
                memberStats = await this.getMemberStats(gymId, dateRange);
            }

            // Get staff statistics
            if (effectiveUserType === "staff" || effectiveUserType === "all") {
                staffStats = await this.getStaffStats(gymId, dateRange);
            }

            // Combine statistics
            const totalCheckIns =
                (memberStats?.totalCheckIns || 0) + (staffStats?.totalCheckIns || 0);
            const uniqueUsers =
                (memberStats?.uniqueUsers || 0) + (staffStats?.totalStaff || 0);

            // Calculate average check-ins per day
            const daysDiff = Math.ceil(
                (dateRange.end.getTime() - dateRange.start.getTime()) /
                (1000 * 60 * 60 * 24)
            );
            const averageCheckInsPerDay = daysDiff > 0 ? totalCheckIns / daysDiff : 0;

            // Get peak hours (combined from both member and staff)
            const peakHours = await this.calculatePeakHours(
                gymId,
                dateRange,
                effectiveUserType
            );

            // Get top users (combined from both member and staff)
            const topUsers = await this.getTopUsers(
                gymId,
                dateRange,
                effectiveUserType
            );

            return {
                totalCheckIns,
                uniqueUsers,
                averageCheckInsPerDay,
                peakHours,
                topUsers,
                ...(memberStats && {
                    memberStats: {
                        totalMembers: memberStats.uniqueUsers,
                        totalCheckIns: memberStats.totalCheckIns,
                    },
                }),
                ...(staffStats && { staffStats }),
            };
        } catch (error) {
            if (process.env.NODE_ENV === "development") {
                console.error("Error getting attendance stats:", error);
            }
            throw new Error("Failed to get attendance statistics");
        }
    }

    /**
     * Export attendance data in CSV or JSON format
     */
    async exportAttendance(
        gymId: string,
        dateRange: DateRange,
        format: "csv" | "json",
        userType?: "member" | "staff" | "all"
    ): Promise<string> {
        try {
            const effectiveUserType = userType || "all";
            const records: any[] = [];

            // Get member attendance
            if (effectiveUserType === "member" || effectiveUserType === "all") {
                const memberAttendances = await this.prisma.attendance.findMany({
                    where: {
                        gymId,
                        checkInAt: {
                            gte: dateRange.start,
                            lte: dateRange.end,
                        },
                    },
                    include: {
                        user: {
                            select: {
                                name: true,
                                email: true,
                            },
                        },
                        gym: {
                            select: {
                                name: true,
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
                });

                records.push(
                    ...memberAttendances.map((att) => ({
                        type: "member",
                        userId: att.userId,
                        userName: att.user.name || "Unknown",
                        userEmail: att.user.email,
                        gymName: att.gym.name,
                        qrCodeName: att.qrCode?.name || "N/A",
                        checkInAt: att.checkInAt.toISOString(),
                        checkOutAt: att.checkOutAt?.toISOString() || "N/A",
                        source: att.source,
                    }))
                );
            }

            // Get staff attendance
            if (effectiveUserType === "staff" || effectiveUserType === "all") {
                const staffAttendances = await this.prisma.staffAttendance.findMany({
                    where: {
                        gymId,
                        date: {
                            gte: dateRange.start,
                            lte: dateRange.end,
                        },
                    },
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
                        gym: {
                            select: {
                                name: true,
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
                });

                records.push(
                    ...staffAttendances.map((att) => ({
                        type: "staff",
                        userId: att.staffId,
                        userName: att.staff.user.name || "Unknown",
                        userEmail: att.staff.user.email,
                        gymName: att.gym.name,
                        qrCodeName: att.qrCode?.name || "N/A",
                        date: att.date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }),
                        checkInTime: att.checkInTime
                            ? att.checkInTime.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
                            : "N/A",
                        checkOutTime: att.checkOutTime
                            ? att.checkOutTime.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
                            : "N/A",
                        regularHours: att.regularHours.toNumber(),
                        overtimeHours: att.overtimeHours.toNumber(),
                        totalHours: att.totalHours.toNumber(),
                        attendanceStatus: att.attendanceStatus,
                    }))
                );
            }

            // Format output
            if (format === "json") {
                return JSON.stringify(records, null, 2);
            } else {
                // CSV format
                return this.convertToCSV(records);
            }
        } catch (error) {
            if (process.env.NODE_ENV === "development") {
                console.error("Error exporting attendance:", error);
            }
            throw new Error("Failed to export attendance data");
        }
    }

    /**
     * Process check-out for member or staff
     */
    async processCheckOut(
        attendanceId: string,
        userType: UserType
    ): Promise<AttendanceRecord | StaffAttendanceRecord> {
        try {
            if (userType === "member") {
                // Update member attendance
                const attendance = await this.prisma.attendance.update({
                    where: { id: attendanceId },
                    data: {
                        checkOutAt: new Date(),
                    },
                });

                return attendance;
            } else {
                // Update staff attendance and calculate hours
                const staffAttendance = await this.prisma.staffAttendance.findUnique({
                    where: { id: attendanceId },
                });

                if (!staffAttendance || !staffAttendance.checkInTime) {
                    throw new Error("Staff attendance not found or no check-in time");
                }

                const checkOutTime = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
                const hours = await this.calculateStaffHours(attendanceId);

                const updated = await this.prisma.staffAttendance.update({
                    where: { id: attendanceId },
                    data: {
                        checkOutTime,
                        regularHours: new Prisma.Decimal(hours.regularHours),
                        overtimeHours: new Prisma.Decimal(hours.overtimeHours),
                        totalHours: new Prisma.Decimal(hours.totalHours),
                    },
                });

                return {
                    ...updated,
                    regularHours: updated.regularHours.toNumber(),
                    overtimeHours: updated.overtimeHours.toNumber(),
                    totalHours: updated.totalHours.toNumber(),
                };
            }
        } catch (error) {
            if (process.env.NODE_ENV === "development") {
                console.error("Error processing check-out:", error);
            }
            throw new Error("Failed to process check-out");
        }
    }

    /**
     * Calculate staff working hours
     */
    async calculateStaffHours(
        staffAttendanceId: string
    ): Promise<StaffHoursCalculation> {
        try {
            const staffAttendance = await this.prisma.staffAttendance.findUnique({
                where: { id: staffAttendanceId },
            });

            if (!staffAttendance || !staffAttendance.checkInTime) {
                throw new Error("Staff attendance not found or no check-in time");
            }

            const checkInTime = staffAttendance.checkInTime;
            const checkOutTime = staffAttendance.checkOutTime || new Date();

            // Calculate total hours
            const totalMinutes =
                (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60);
            const totalHours = totalMinutes / 60;

            // Calculate regular and overtime hours
            const regularHours = Math.min(totalHours, this.REGULAR_HOURS_THRESHOLD);
            const overtimeHours = Math.max(
                0,
                totalHours - this.REGULAR_HOURS_THRESHOLD
            );

            return {
                regularHours: Math.round(regularHours * 100) / 100, // Round to 2 decimals
                overtimeHours: Math.round(overtimeHours * 100) / 100,
                totalHours: Math.round(totalHours * 100) / 100,
            };
        } catch (error) {
            if (process.env.NODE_ENV === "development") {
                console.error("Error calculating staff hours:", error);
            }
            throw new Error("Failed to calculate staff hours");
        }
    }

    // ========== Private Helper Methods ==========

    /**
     * Create member attendance record
     */
    private async createMemberAttendance(params: {
        userId: string;
        gymId: string;
        qrCodeId: string;
        verificationToken: string;
    }): Promise<AttendanceRecord> {
        // For biometric check-ins, don't include qrCodeId to avoid foreign key constraint
        const data: any = {
            userId: params.userId,
            gymId: params.gymId,
            verificationToken: params.verificationToken,
            source: params.qrCodeId === "BIOMETRIC" ? AttendanceSource.BIOMETRIC : AttendanceSource.QR,
            checkInAt: new Date(),
        };

        // Only include qrCodeId if it's a real QR code (not "BIOMETRIC")
        if (params.qrCodeId !== "BIOMETRIC") {
            data.qrCodeId = params.qrCodeId;
        }

        return await this.prisma.attendance.create({
            data,
        });
    }

    /**
     * Create staff attendance record
     */
    private async createStaffAttendance(params: {
        staffId: string;
        gymId: string;
        qrCodeId: string;
        verificationToken: string;
    }): Promise<StaffAttendanceRecord> {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // For biometric check-ins, don't include qrCodeId to avoid foreign key constraint
        const data: any = {
            staffId: params.staffId,
            gymId: params.gymId,
            verificationToken: params.verificationToken,
            date: today,
            checkInTime: new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })),
            attendanceStatus: "PRESENT",
            regularHours: new Prisma.Decimal(0),
            overtimeHours: new Prisma.Decimal(0),
            totalHours: new Prisma.Decimal(0),
        };

        // Only include qrCodeId if it's a real QR code (not "BIOMETRIC")
        if (params.qrCodeId !== "BIOMETRIC") {
            data.qrCodeId = params.qrCodeId;
        }

        const attendance = await this.prisma.staffAttendance.create({
            data,
        });

        return {
            ...attendance,
            regularHours: attendance.regularHours.toNumber(),
            overtimeHours: attendance.overtimeHours.toNumber(),
            totalHours: attendance.totalHours.toNumber(),
        };
    }

    /**
     * Get member statistics
     */
    private async getMemberStats(gymId: string, dateRange: DateRange) {
        const attendances = await this.prisma.attendance.findMany({
            where: {
                gymId,
                checkInAt: {
                    gte: dateRange.start,
                    lte: dateRange.end,
                },
            },
            select: {
                userId: true,
            },
        });

        const uniqueUsers = new Set(attendances.map((a) => a.userId)).size;

        return {
            totalCheckIns: attendances.length,
            uniqueUsers,
        };
    }

    /**
     * Get staff statistics
     */
    private async getStaffStats(gymId: string, dateRange: DateRange) {
        const attendances = await this.prisma.staffAttendance.findMany({
            where: {
                gymId,
                date: {
                    gte: dateRange.start,
                    lte: dateRange.end,
                },
            },
            select: {
                staffId: true,
                regularHours: true,
                overtimeHours: true,
                totalHours: true,
            },
        });

        const uniqueStaff = new Set(attendances.map((a) => a.staffId)).size;
        const totalHours = attendances.reduce(
            (sum, a) => sum + a.totalHours.toNumber(),
            0
        );
        const totalOvertimeHours = attendances.reduce(
            (sum, a) => sum + a.overtimeHours.toNumber(),
            0
        );

        return {
            totalStaff: uniqueStaff,
            totalCheckIns: attendances.length,
            totalHours: Math.round(totalHours * 100) / 100,
            totalOvertimeHours: Math.round(totalOvertimeHours * 100) / 100,
        };
    }

    /**
     * Calculate peak hours
     */
    private async calculatePeakHours(
        gymId: string,
        dateRange: DateRange,
        userType: "member" | "staff" | "all"
    ): Promise<Array<{ hour: number; count: number }>> {
        const hourCounts = new Map<number, number>();

        // Get member check-ins
        if (userType === "member" || userType === "all") {
            const memberAttendances = await this.prisma.attendance.findMany({
                where: {
                    gymId,
                    checkInAt: {
                        gte: dateRange.start,
                        lte: dateRange.end,
                    },
                },
                select: {
                    checkInAt: true,
                },
            });

            memberAttendances.forEach((att) => {
                // Convert to IST before extracting hour
                const istDate = new Date(att.checkInAt.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
                const hour = istDate.getHours();
                hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);
            });
        }

        // Get staff check-ins
        if (userType === "staff" || userType === "all") {
            const staffAttendances = await this.prisma.staffAttendance.findMany({
                where: {
                    gymId,
                    date: {
                        gte: dateRange.start,
                        lte: dateRange.end,
                    },
                    checkInTime: {
                        not: null,
                    },
                },
                select: {
                    checkInTime: true,
                },
            });

            staffAttendances.forEach((att) => {
                if (att.checkInTime) {
                    // Convert to IST before extracting hour
                    const istDate = new Date(att.checkInTime.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
                    const hour = istDate.getHours();
                    hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);
                }
            });
        }

        return Array.from(hourCounts.entries())
            .map(([hour, count]) => ({ hour, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 10); // Top 10 peak hours
    }

    /**
     * Get top users
     */
    private async getTopUsers(
        gymId: string,
        dateRange: DateRange,
        userType: "member" | "staff" | "all"
    ): Promise<
        Array<{ userId: string; userName: string; checkInCount: number }>
    > {
        const userCounts = new Map<string, { name: string; count: number }>();

        // Get member check-ins
        if (userType === "member" || userType === "all") {
            const memberAttendances = await this.prisma.attendance.findMany({
                where: {
                    gymId,
                    checkInAt: {
                        gte: dateRange.start,
                        lte: dateRange.end,
                    },
                },
                include: {
                    user: {
                        select: {
                            name: true,
                        },
                    },
                },
            });

            memberAttendances.forEach((att) => {
                const existing = userCounts.get(att.userId);
                if (existing) {
                    existing.count++;
                } else {
                    userCounts.set(att.userId, {
                        name: att.user.name || "Unknown",
                        count: 1,
                    });
                }
            });
        }

        // Get staff check-ins
        if (userType === "staff" || userType === "all") {
            const staffAttendances = await this.prisma.staffAttendance.findMany({
                where: {
                    gymId,
                    date: {
                        gte: dateRange.start,
                        lte: dateRange.end,
                    },
                },
                include: {
                    staff: {
                        select: {
                            user: {
                                select: {
                                    name: true,
                                },
                            },
                        },
                    },
                },
            });

            staffAttendances.forEach((att) => {
                const existing = userCounts.get(att.staffId);
                if (existing) {
                    existing.count++;
                } else {
                    userCounts.set(att.staffId, {
                        name: att.staff.user.name || "Unknown",
                        count: 1,
                    });
                }
            });
        }

        return Array.from(userCounts.entries())
            .map(([userId, data]) => ({
                userId,
                userName: data.name,
                checkInCount: data.count,
            }))
            .sort((a, b) => b.checkInCount - a.checkInCount)
            .slice(0, 10); // Top 10 users
    }

    /**
     * Convert records to CSV format
     */
    private convertToCSV(records: any[]): string {
        if (records.length === 0) {
            return "";
        }

        // Get all unique keys from all records
        const allKeys = new Set<string>();
        records.forEach((record) => {
            Object.keys(record).forEach((key) => allKeys.add(key));
        });

        const headers = Array.from(allKeys);

        // Create CSV header
        const csvRows = [headers.join(",")];

        // Create CSV rows
        records.forEach((record) => {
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
        });

        return csvRows.join("\n");
    }
}
