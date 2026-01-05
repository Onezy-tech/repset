import { BiometricAttendanceService } from "@/server/services/biometric/biometricAttendanceService";
import { protectedProcedure, router } from "@/server/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

/**
 * Biometric Attendance Router
 * Handles biometric-based attendance for both members and staff
 * Mirrors the QR attendance implementation
 */
export const biometricAttendanceRouter = router({
    /**
     * Process biometric check-in
     * Called when a user scans their fingerprint/face at the biometric device
     */
    checkIn: protectedProcedure
        .input(
            z.object({
                biometricId: z.string().min(1, "Biometric ID is required"),
                gymId: z.string().min(1, "Gym ID is required"),
                matchScore: z.number().min(0).max(100).optional(),
            })
        )
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify user owns this biometric ID
                const memberProfile = await ctx.prisma.memberProfile.findUnique({
                    where: { userId: ctx.user.id },
                    select: { biometricId: true },
                });

                if (!memberProfile || memberProfile.biometricId !== input.biometricId) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "Biometric ID does not match your account",
                    });
                }

                // Initialize biometric attendance service
                const biometricService = new BiometricAttendanceService(ctx.prisma);

                // Process check-in
                const result = await biometricService.processCheckIn({
                    biometricId: input.biometricId,
                    gymId: input.gymId,
                    matchScore: input.matchScore,
                });

                if (!result.success) {
                    throw new TRPCError({
                        code: "CONFLICT",
                        message: result.message,
                    });
                }

                return {
                    success: true,
                    userType: result.userType,
                    attendance: result.attendance,
                    message: result.message,
                    checkInTime: result.checkInTime,
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to process biometric check-in",
                    cause: error,
                });
            }
        }),

    /**
     * Process biometric check-out (staff only)
     * Called when staff checks out using biometric device
     */
    checkOut: protectedProcedure
        .input(
            z.object({
                biometricId: z.string().min(1, "Biometric ID is required"),
                gymId: z.string().min(1, "Gym ID is required"),
            })
        )
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify user owns this biometric ID
                const memberProfile = await ctx.prisma.memberProfile.findUnique({
                    where: { userId: ctx.user.id },
                    select: { biometricId: true },
                });

                if (!memberProfile || memberProfile.biometricId !== input.biometricId) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "Biometric ID does not match your account",
                    });
                }

                // Initialize biometric attendance service
                const biometricService = new BiometricAttendanceService(ctx.prisma);

                // Process check-out
                const result = await biometricService.processCheckOut({
                    biometricId: input.biometricId,
                    gymId: input.gymId,
                });

                return {
                    success: true,
                    attendance: result.attendance,
                    message: result.message,
                    totalHours: result.attendance.totalHours,
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to process biometric check-out",
                    cause: error,
                });
            }
        }),

    /**
     * Get my biometric ID
     * Returns the user's enrolled biometric ID if available
     */
    getMyBiometricId: protectedProcedure.query(async ({ ctx }) => {
        try {
            const user = await ctx.prisma.user.findUnique({
                where: { id: ctx.user.id },
                select: {
                    name: true,
                    email: true,
                    memberProfile: {
                        select: {
                            biometricId: true,
                        },
                    },
                },
            });

            if (!user) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "User not found",
                });
            }

            return {
                biometricId: user.memberProfile?.biometricId,
                isEnrolled: user.memberProfile?.biometricId !== null,
                name: user.name,
                email: user.email,
            };
        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }

            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Failed to get biometric ID",
                cause: error,
            });
        }
    }),

    /**
     * Get biometric attendance history
     * Returns attendance records created via biometric check-in
     */
    getMyBiometricAttendance: protectedProcedure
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
                // Determine user type
                const staffProfile = await ctx.prisma.staffProfile.findUnique({
                    where: { userId: ctx.user.id },
                    select: { id: true },
                });

                const memberProfile = await ctx.prisma.memberProfile.findUnique({
                    where: { userId: ctx.user.id },
                    select: { id: true },
                });

                let records: any[] = [];
                let total = 0;

                if (staffProfile) {
                    // Get staff attendance records (biometric only)
                    const where: any = {
                        staffId: staffProfile.id,
                        verificationToken: {
                            startsWith: "BIOMETRIC_",
                        },
                    };

                    if (input.gymId) {
                        where.gymId = input.gymId;
                    }

                    if (input.dateRange) {
                        where.date = {
                            gte: input.dateRange.start,
                            lte: input.dateRange.end,
                        };
                    }

                    total = await ctx.prisma.staffAttendance.count({ where });

                    const staffRecords = await ctx.prisma.staffAttendance.findMany({
                        where,
                        orderBy: { date: "desc" },
                        take: input.limit,
                        skip: input.offset,
                        include: {
                            gym: {
                                select: {
                                    name: true,
                                },
                            },
                        },
                    });

                    records = staffRecords.map((record) => ({
                        ...record,
                        regularHours: record.regularHours.toNumber(),
                        overtimeHours: record.overtimeHours.toNumber(),
                        totalHours: record.totalHours.toNumber(),
                        userType: "staff" as const,
                    }));
                } else if (memberProfile) {
                    // Get member attendance records (biometric only)
                    const where: any = {
                        userId: ctx.user.id,
                        source: "BIOMETRIC",
                    };

                    if (input.gymId) {
                        where.gymId = input.gymId;
                    }

                    if (input.dateRange) {
                        where.checkInAt = {
                            gte: input.dateRange.start,
                            lte: input.dateRange.end,
                        };
                    }

                    total = await ctx.prisma.attendance.count({ where });

                    const memberRecords = await ctx.prisma.attendance.findMany({
                        where,
                        orderBy: { checkInAt: "desc" },
                        take: input.limit,
                        skip: input.offset,
                        include: {
                            gym: {
                                select: {
                                    name: true,
                                },
                            },
                        },
                    });

                    records = memberRecords.map((record) => ({
                        ...record,
                        userType: "member" as const,
                    }));
                }

                return {
                    records,
                    total,
                    limit: input.limit,
                    offset: input.offset,
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Failed to get biometric attendance history",
                    cause: error,
                });
            }
        }),
});
