import { AttendanceService } from "@/server/services/qr/attendanceService";
import { QRCodeService } from "@/server/services/qr/qrCodeService";
import { protectedProcedure, router } from "@/server/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

/**
 * Rate limiting state
 * In production, this should be replaced with Redis or a proper rate limiting service
 */
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

/**
 * Rate limiting middleware
 * Limits check-in attempts to prevent abuse
 */
const rateLimitMiddleware = async (
    userId: string,
    qrCodeId: string,
    limits: { userLimit: number; qrLimit: number; windowMs: number },
    prisma: any,
    gymId?: string
) => {
    const now = Date.now();
    const { userLimit, qrLimit, windowMs } = limits;

    // Check user rate limit (5 attempts per minute)
    const userKey = `user:${userId}`;
    const userRateLimit = rateLimitStore.get(userKey);

    if (userRateLimit) {
        if (now < userRateLimit.resetAt) {
            if (userRateLimit.count >= userLimit) {
                // Log rate limit violation
                await prisma.securityAuditLog.create({
                    data: {
                        userId,
                        action: "QR_CHECK_IN_RATE_LIMIT",
                        resource: "qr_attendance",
                        resourceId: qrCodeId,
                        gymId: gymId || null,
                        result: "DENIED",
                        reason: `User rate limit exceeded: ${userRateLimit.count} attempts in ${windowMs}ms`,
                        ipAddress: "unknown",
                        userAgent: "unknown",
                        severity: "HIGH",
                    },
                }).catch((err: any) => {
                    // Don't throw if logging fails
                    console.error("Failed to log rate limit violation:", err);
                });

                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: "Too many check-in attempts. Please try again later.",
                });
            }
            userRateLimit.count++;
        } else {
            rateLimitStore.set(userKey, { count: 1, resetAt: now + windowMs });
        }
    } else {
        rateLimitStore.set(userKey, { count: 1, resetAt: now + windowMs });
    }

    // Check QR code rate limit (100 scans per minute)
    const qrKey = `qr:${qrCodeId}`;
    const qrRateLimit = rateLimitStore.get(qrKey);

    if (qrRateLimit) {
        if (now < qrRateLimit.resetAt) {
            if (qrRateLimit.count >= qrLimit) {
                // Log rate limit violation
                await prisma.securityAuditLog.create({
                    data: {
                        userId,
                        action: "QR_CHECK_IN_RATE_LIMIT",
                        resource: "qr_attendance",
                        resourceId: qrCodeId,
                        gymId: gymId || null,
                        result: "DENIED",
                        reason: `QR code rate limit exceeded: ${qrRateLimit.count} scans in ${windowMs}ms`,
                        ipAddress: "unknown",
                        userAgent: "unknown",
                        severity: "CRITICAL",
                    },
                }).catch((err: any) => {
                    // Don't throw if logging fails
                    console.error("Failed to log rate limit violation:", err);
                });

                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: "This QR code is being used too frequently. Please try again later.",
                });
            }
            qrRateLimit.count++;
        } else {
            rateLimitStore.set(qrKey, { count: 1, resetAt: now + windowMs });
        }
    } else {
        rateLimitStore.set(qrKey, { count: 1, resetAt: now + windowMs });
    }
};

/**
 * Clean up expired rate limit entries periodically
 */
setInterval(() => {
    const now = Date.now();
    for (const [key, value] of rateLimitStore.entries()) {
        if (now >= value.resetAt) {
            rateLimitStore.delete(key);
        }
    }
}, 60000); // Clean up every minute

/**
 * Unified QR Attendance Router
 * Handles QR code check-in for both members and staff
 */
export const qrAttendanceRouter = router({
    /**
     * Process QR code check-in
     * Automatically detects whether user is a member or staff and processes accordingly
     */
    checkIn: protectedProcedure
        .input(
            z.object({
                code: z.string().min(1, "QR code is required"),
                signature: z.string().min(1, "Signature is required"),
                gymId: z.string().min(1, "Gym ID is required"),
            })
        )
        .mutation(async ({ ctx, input }) => {
            try {
                // Initialize services
                const qrCodeService = new QRCodeService(ctx.prisma);
                const attendanceService = new AttendanceService(ctx.prisma);

                // Verify signature
                const isValidSignature = qrCodeService.verifySignature(
                    input.code,
                    input.signature,
                    input.gymId
                );

                if (!isValidSignature) {
                    // Log security violation
                    await ctx.prisma.securityAuditLog.create({
                        data: {
                            userId: ctx.user.id,
                            action: "QR_CHECK_IN_INVALID_SIGNATURE",
                            resource: "qr_attendance",
                            resourceId: input.code,
                            gymId: input.gymId,
                            result: "DENIED",
                            reason: "Invalid QR code signature",
                            ipAddress: "unknown",
                            userAgent: "unknown",
                            requestId: ctx.requestId,
                            severity: "HIGH",
                        },
                    });

                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "Invalid QR code. Please scan a valid gym QR code.",
                    });
                }

                // Get QR code from database
                const qrCode = await ctx.prisma.gymQRCode.findUnique({
                    where: { code: input.code },
                    include: {
                        gym: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                });

                if (!qrCode) {
                    // Log QR code not found attempt
                    await ctx.prisma.securityAuditLog.create({
                        data: {
                            userId: ctx.user.id,
                            action: "QR_CHECK_IN_QR_NOT_FOUND",
                            resource: "qr_attendance",
                            resourceId: input.code,
                            gymId: input.gymId,
                            result: "DENIED",
                            reason: "QR code not found in database",
                            ipAddress: "unknown",
                            userAgent: "unknown",
                            requestId: ctx.requestId,
                            severity: "MEDIUM",
                        },
                    });

                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "QR code not found",
                    });
                }

                // Check if QR code is active
                if (!qrCode.isActive) {
                    // Log inactive QR code attempt
                    await ctx.prisma.securityAuditLog.create({
                        data: {
                            userId: ctx.user.id,
                            action: "QR_CHECK_IN_QR_INACTIVE",
                            resource: "qr_attendance",
                            resourceId: qrCode.id,
                            gymId: input.gymId,
                            result: "DENIED",
                            reason: "Attempted to use inactive QR code",
                            ipAddress: "unknown",
                            userAgent: "unknown",
                            requestId: ctx.requestId,
                            severity: "MEDIUM",
                        },
                    });

                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "This QR code is no longer active. Please contact gym staff.",
                    });
                }

                // Verify gym ID matches
                if (qrCode.gymId !== input.gymId) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: "QR code does not belong to this gym",
                    });
                }

                // Apply rate limiting
                await rateLimitMiddleware(ctx.user.id, qrCode.id, {
                    userLimit: 5, // 5 attempts per minute per user
                    qrLimit: 100, // 100 scans per minute per QR code
                    windowMs: 60000, // 1 minute window
                }, ctx.prisma, input.gymId);

                // Determine user type (member or staff)
                // Check if user is a staff member at this gym
                // First check if user has a staff profile
                const staffProfile = await ctx.prisma.staffProfile.findUnique({
                    where: {
                        userId: ctx.user.id,
                    },
                    select: {
                        id: true,
                        status: true,
                    },
                });

                // Verify staff has access to this gym via UserRole
                let hasStaffAccess = false;
                if (staffProfile) {
                    let userRole = await ctx.prisma.userRole.findFirst({
                        where: {
                            userId: ctx.user.id,
                            gymId: input.gymId,
                            role: "STAFF",
                        },
                    });

                    // If staff profile is ACTIVE but UserRole is missing, create it
                    // This handles cases where the UserRole wasn't created during invitation acceptance
                    if (!userRole && staffProfile.status === "ACTIVE") {
                        try {
                            userRole = await ctx.prisma.userRole.create({
                                data: {
                                    userId: ctx.user.id,
                                    gymId: input.gymId,
                                    role: "STAFF",
                                },
                            });
                        } catch (error) {
                            // If creation fails (e.g., duplicate), try to find it again
                            userRole = await ctx.prisma.userRole.findFirst({
                                where: {
                                    userId: ctx.user.id,
                                    gymId: input.gymId,
                                    role: "STAFF",
                                },
                            });
                        }
                    }

                    hasStaffAccess = !!userRole;
                }

                // Check if user is a member at this gym
                const memberProfile = await ctx.prisma.memberProfile.findUnique({
                    where: { userId: ctx.user.id },
                    select: {
                        id: true,
                        gymSubscriptions: {
                            where: {
                                plan: {
                                    gymId: input.gymId,
                                },
                                status: "ACTIVE",
                            },
                            select: {
                                id: true,
                                status: true,
                            },
                        },
                    },
                });

                // Determine user type based on profiles
                let userType: "member" | "staff";
                let userIdentifier: string;

                if (staffProfile && staffProfile.status === "ACTIVE" && hasStaffAccess) {
                    // User is staff with active profile and gym access
                    userType = "staff";
                    userIdentifier = staffProfile.id;
                } else if (memberProfile && memberProfile.gymSubscriptions.length > 0) {
                    // User is member with active subscription
                    userType = "member";
                    userIdentifier = ctx.user.id;
                } else {
                    // User has no valid membership or staff profile
                    // Log no subscription/profile attempt
                    await ctx.prisma.securityAuditLog.create({
                        data: {
                            userId: ctx.user.id,
                            action: "QR_CHECK_IN_NO_SUBSCRIPTION",
                            resource: "qr_attendance",
                            resourceId: qrCode.id,
                            gymId: input.gymId,
                            result: "DENIED",
                            reason: staffProfile && !hasStaffAccess
                                ? "Staff profile exists but no gym access configured"
                                : staffProfile && staffProfile.status !== "ACTIVE"
                                    ? `Staff profile status is ${staffProfile.status}, not ACTIVE`
                                    : "User has no active membership or staff profile at this gym",
                            ipAddress: "unknown",
                            userAgent: "unknown",
                            requestId: ctx.requestId,
                            severity: "LOW",
                        },
                    });

                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: staffProfile && staffProfile.status !== "ACTIVE"
                            ? "Your staff profile is pending activation. Please accept your invitation first."
                            : "You don't have an active membership or staff profile at this gym.",
                    });
                }

                // Check for duplicate check-in
                const duplicateCheck = await attendanceService.checkDuplicateCheckIn(
                    userIdentifier,
                    input.gymId,
                    userType
                );

                if (duplicateCheck.isDuplicate && duplicateCheck.lastCheckIn) {
                    const lastCheckInTime =
                        "checkInAt" in duplicateCheck.lastCheckIn
                            ? duplicateCheck.lastCheckIn.checkInAt
                            : duplicateCheck.lastCheckIn.checkInTime;

                    // Log duplicate check-in attempt (not an error, just info)
                    await ctx.prisma.securityAuditLog.create({
                        data: {
                            userId: ctx.user.id,
                            action: "QR_CHECK_IN_DUPLICATE",
                            resource: "qr_attendance",
                            resourceId: qrCode.id,
                            gymId: input.gymId,
                            result: "DENIED",
                            reason: `Duplicate ${userType} check-in attempt. Last check-in: ${lastCheckInTime?.toISOString()}`,
                            ipAddress: "unknown",
                            userAgent: "unknown",
                            requestId: ctx.requestId,
                            severity: "LOW",
                        },
                    }).catch((err: any) => {
                        // Don't throw if logging fails
                        console.log("Duplicate check-in logged:", err);
                    });

                    // Return a structured response instead of throwing
                    throw new TRPCError({
                        code: "CONFLICT",
                        message: `You have already checked in at ${lastCheckInTime?.toLocaleString()}. Please check out before checking in again.`,
                    });
                }

                // Process check-in using the unified attendance service
                const attendance = await attendanceService.processCheckIn({
                    userId: userIdentifier,
                    gymId: input.gymId,
                    qrCodeId: qrCode.id,
                    verificationToken: input.signature,
                    userType,
                });

                // Log successful check-in
                await ctx.prisma.securityAuditLog.create({
                    data: {
                        userId: ctx.user.id,
                        action: "QR_CHECK_IN_SUCCESS",
                        resource: "qr_attendance",
                        resourceId: qrCode.id,
                        gymId: input.gymId,
                        result: "ALLOWED",
                        reason: `Successful ${userType} check-in at ${qrCode.gym.name} via QR code`,
                        ipAddress: "unknown",
                        userAgent: "unknown",
                        requestId: ctx.requestId,
                        severity: "LOW",
                    },
                });

                // Get formatted check-in time for display
                const checkInTime = 'checkInAt' in attendance
                    ? attendance.checkInAt
                    : attendance.checkInTime;

                const formattedTime = checkInTime
                    ? new Date(checkInTime).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                    })
                    : 'now';

                return {
                    success: true,
                    userType,
                    attendance,
                    message: `Welcome to ${qrCode.gym.name}! You have successfully checked in as ${userType} at ${formattedTime}.`,
                    gymName: qrCode.gym.name,
                    checkInTime: checkInTime,
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to process check-in",
                    cause: error,
                });
            }
        }),

    /**
     * Get user's attendance history
     * Returns attendance records based on user type (member or staff)
     */
    getMyAttendance: protectedProcedure
        .input(
            z.object({
                gymId: z.string().optional(),
                dateRange: z
                    .object({
                        start: z.date(),
                        end: z.date(),
                    })
                    .optional(),
                limit: z.number().min(1).max(100).default(50),
                offset: z.number().min(0).default(0),
            })
        )
        .query(async ({ ctx, input }) => {
            try {
                const attendanceService = new AttendanceService(ctx.prisma);

                // Determine user type
                // Check if user is staff
                const staffProfile = await ctx.prisma.staffProfile.findUnique({
                    where: { userId: ctx.user.id },
                    select: { id: true },
                });

                // Check if user is member
                const memberProfile = await ctx.prisma.memberProfile.findUnique({
                    where: { userId: ctx.user.id },
                    select: { id: true },
                });

                // Determine which type to query
                let userType: "member" | "staff";
                let userIdentifier: string;

                if (staffProfile) {
                    userType = "staff";
                    userIdentifier = staffProfile.id;
                } else if (memberProfile) {
                    userType = "member";
                    userIdentifier = ctx.user.id;
                } else {
                    // No profile found
                    return {
                        records: [],
                        total: 0,
                        limit: input.limit,
                        offset: input.offset,
                        userType: "member" as const,
                    };
                }

                // Get attendance records
                const result = await attendanceService.getUserAttendance(
                    userIdentifier,
                    userType,
                    {
                        gymId: input.gymId,
                        dateRange: input.dateRange,
                        limit: input.limit,
                        offset: input.offset,
                    }
                );

                return {
                    ...result,
                    userType,
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to get attendance history",
                    cause: error,
                });
            }
        }),

    /**
     * Get user's attendance statistics
     * Returns role-specific metrics (member vs staff)
     */
    getMyStats: protectedProcedure
        .input(
            z.object({
                gymId: z.string().optional(),
                period: z.enum(["week", "month", "year"]).default("month"),
            })
        )
        .query(async ({ ctx, input }) => {
            try {
                // Determine date range based on period
                const now = new Date();
                const dateRange = {
                    start: new Date(),
                    end: now,
                };

                switch (input.period) {
                    case "week":
                        dateRange.start.setDate(now.getDate() - 7);
                        break;
                    case "month":
                        dateRange.start.setMonth(now.getMonth() - 1);
                        break;
                    case "year":
                        dateRange.start.setFullYear(now.getFullYear() - 1);
                        break;
                }

                // Determine user type
                const staffProfile = await ctx.prisma.staffProfile.findUnique({
                    where: { userId: ctx.user.id },
                    select: { id: true },
                });

                const memberProfile = await ctx.prisma.memberProfile.findUnique({
                    where: { userId: ctx.user.id },
                    select: { id: true },
                });

                let userType: "member" | "staff";
                let stats: any;

                if (staffProfile) {
                    // Staff statistics
                    userType = "staff";

                    const whereClause: any = {
                        staffId: staffProfile.id,
                        date: {
                            gte: dateRange.start,
                            lte: dateRange.end,
                        },
                    };

                    if (input.gymId) {
                        whereClause.gymId = input.gymId;
                    }

                    const attendances = await ctx.prisma.staffAttendance.findMany({
                        where: whereClause,
                        select: {
                            date: true,
                            totalHours: true,
                            overtimeHours: true,
                            attendanceStatus: true,
                        },
                        orderBy: {
                            date: "desc",
                        },
                    });

                    const totalHours = attendances.reduce(
                        (sum, att) => sum + att.totalHours.toNumber(),
                        0
                    );
                    const totalOvertimeHours = attendances.reduce(
                        (sum, att) => sum + att.overtimeHours.toNumber(),
                        0
                    );
                    const presentDays = attendances.filter(
                        (att) => att.attendanceStatus === "PRESENT"
                    ).length;
                    const totalDays = attendances.length;
                    const attendanceRate =
                        totalDays > 0 ? (presentDays / totalDays) * 100 : 0;

                    stats = {
                        totalCheckIns: attendances.length,
                        totalHours: Math.round(totalHours * 100) / 100,
                        totalOvertimeHours: Math.round(totalOvertimeHours * 100) / 100,
                        presentDays,
                        attendanceRate: Math.round(attendanceRate * 100) / 100,
                        period: input.period,
                    };
                } else if (memberProfile) {
                    // Member statistics
                    userType = "member";

                    const whereClause: any = {
                        userId: ctx.user.id,
                        checkInAt: {
                            gte: dateRange.start,
                            lte: dateRange.end,
                        },
                    };

                    if (input.gymId) {
                        whereClause.gymId = input.gymId;
                    }

                    const attendances = await ctx.prisma.attendance.findMany({
                        where: whereClause,
                        select: {
                            checkInAt: true,
                            gymId: true,
                        },
                        orderBy: {
                            checkInAt: "desc",
                        },
                    });

                    // Calculate streak (consecutive days with check-ins)
                    let currentStreak = 0;
                    if (attendances.length > 0) {
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);

                        const sortedDates = attendances
                            .map((att) => {
                                const date = new Date(att.checkInAt);
                                date.setHours(0, 0, 0, 0);
                                return date.getTime();
                            })
                            .filter((value, index, self) => self.indexOf(value) === index)
                            .sort((a, b) => b - a);

                        let expectedDate = today.getTime();
                        for (const dateTime of sortedDates) {
                            if (dateTime === expectedDate) {
                                currentStreak++;
                                expectedDate -= 24 * 60 * 60 * 1000; // Previous day
                            } else if (dateTime < expectedDate) {
                                break;
                            }
                        }
                    }

                    stats = {
                        totalCheckIns: attendances.length,
                        currentStreak,
                        period: input.period,
                        uniqueGyms: new Set(attendances.map((att) => att.gymId)).size,
                    };
                } else {
                    // No profile found
                    return {
                        userType: "member" as const,
                        stats: {
                            totalCheckIns: 0,
                            currentStreak: 0,
                            period: input.period,
                        },
                    };
                }

                return {
                    userType,
                    stats,
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to get attendance statistics",
                    cause: error,
                });
            }
        }),

    /**
     * Check out from gym
     * Records check-out time for both members and staff
     */
    checkOut: protectedProcedure
        .input(
            z.object({
                attendanceId: z.string().min(1, "Attendance ID is required"),
                userType: z.enum(["member", "staff"]),
            })
        )
        .mutation(async ({ ctx, input }) => {
            try {
                const attendanceService = new AttendanceService(ctx.prisma);

                // Verify ownership of attendance record
                if (input.userType === "member") {
                    const attendance = await ctx.prisma.attendance.findUnique({
                        where: { id: input.attendanceId },
                        select: { userId: true },
                    });

                    if (!attendance || attendance.userId !== ctx.user.id) {
                        throw new TRPCError({
                            code: "FORBIDDEN",
                            message: "You can only check out your own attendance records",
                        });
                    }
                } else {
                    const staffProfile = await ctx.prisma.staffProfile.findUnique({
                        where: { userId: ctx.user.id },
                        select: { id: true },
                    });

                    if (!staffProfile) {
                        throw new TRPCError({
                            code: "FORBIDDEN",
                            message: "Staff profile not found",
                        });
                    }

                    const attendance = await ctx.prisma.staffAttendance.findUnique({
                        where: { id: input.attendanceId },
                        select: { staffId: true },
                    });

                    if (!attendance || attendance.staffId !== staffProfile.id) {
                        throw new TRPCError({
                            code: "FORBIDDEN",
                            message: "You can only check out your own attendance records",
                        });
                    }
                }

                // Process check-out
                const updatedAttendance = await attendanceService.processCheckOut(
                    input.attendanceId,
                    input.userType
                );

                return {
                    success: true,
                    attendance: updatedAttendance,
                    message: "Successfully checked out",
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to process check-out",
                    cause: error,
                });
            }
        }),
});
