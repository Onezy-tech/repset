import { featureGuards, protectedProcedure, router } from "@/server/api/trpc";
import { payrollCalculationService } from "@/server/services/gym/staff/payrollCalculationService";
import { AdjustmentType, PayrollStatus } from "@/types/enhanced-staff";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

// Input validation schemas
const payrollPeriodSchema = z.object({
    year: z.number().min(2020).max(2030),
    month: z.number().min(1).max(12)
});

const manualAdjustmentSchema = z.object({
    type: z.nativeEnum(AdjustmentType),
    amount: z.number().min(0),
    reason: z.string().min(1).max(500),
    adjustedBy: z.string()
});

const payrollFilterSchema = z.object({
    status: z.nativeEnum(PayrollStatus).optional(),
    startDate: z.date().optional(),
    endDate: z.date().optional(),
    staffId: z.string().optional()
});

export const payrollRouter = router({
    /**
     * Calculate monthly payroll for a specific staff member
     */
    calculateStaffPayroll: protectedProcedure
        .use(featureGuards.staffPayroll())
        .input(z.object({
            gymId: z.string(),
            staffId: z.string(),
            year: z.number().min(2020).max(2030),
            month: z.number().min(1).max(12)
        }))
        .mutation(async ({ input, ctx }) => {
            // Verify gym access
            await ctx.prisma.gym.findFirstOrThrow({
                where: {
                    id: input.gymId,
                    OR: [
                        { creatorId: ctx.user.id },
                        { admins: { some: { userId: ctx.user.id } } }
                    ]
                }
            });

            const payPeriodStart = new Date(input.year, input.month - 1, 1);
            const payPeriodEnd = new Date(input.year, input.month, 0);

            try {
                const payrollRecord = await payrollCalculationService.calculateMonthlyPayroll(
                    input.staffId,
                    payPeriodStart,
                    payPeriodEnd
                );

                // Save to database
                const savedRecord = await ctx.prisma.staffPayroll.create({
                    data: {
                        ...payrollRecord,
                        deductions: payrollRecord.deductions as any,
                        manualAdjustments: payrollRecord.manualAdjustments as any
                    }
                });

                return savedRecord;
            } catch (error) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to calculate payroll"
                });
            }
        }),

    /**
     * Generate monthly payroll for all staff in a gym
     */
    generateMonthlyPayroll: protectedProcedure
        .use(featureGuards.staffPayroll())
        .input(z.object({
            gymId: z.string(),
            ...payrollPeriodSchema.shape
        }))
        .mutation(async ({ input, ctx }) => {
            // Verify gym access
            await ctx.prisma.gym.findFirstOrThrow({
                where: {
                    id: input.gymId,
                    OR: [
                        { creatorId: ctx.user.id },
                        { admins: { some: { userId: ctx.user.id } } }
                    ]
                }
            });

            try {
                const summary = await payrollCalculationService.generateMonthlyPayrollForGym(
                    input.gymId,
                    input.year,
                    input.month
                );

                return summary;
            } catch (error) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to generate monthly payroll"
                });
            }
        }),

    /**
     * Get payroll records for a gym with filtering
     */
    getPayrollRecords: protectedProcedure
        .use(featureGuards.staffPayroll())
        .input(z.object({
            gymId: z.string(),
            filters: payrollFilterSchema.optional(),
            pagination: z.object({
                page: z.number().min(1).default(1),
                limit: z.number().min(1).max(100).default(20)
            }).optional()
        }))
        .query(async ({ input, ctx }) => {
            // Verify gym access
            await ctx.prisma.gym.findFirstOrThrow({
                where: {
                    id: input.gymId,
                    OR: [
                        { creatorId: ctx.user.id },
                        { admins: { some: { userId: ctx.user.id } } }
                    ]
                }
            });

            const { filters = {}, pagination = { page: 1, limit: 20 } } = input;
            const offset = (pagination.page - 1) * pagination.limit;

            const whereClause: any = {
                gymId: input.gymId
            };

            if (filters.status) {
                whereClause.status = filters.status;
            }

            if (filters.staffId) {
                whereClause.staffId = filters.staffId;
            }

            if (filters.startDate || filters.endDate) {
                whereClause.payPeriodStart = {};
                if (filters.startDate) {
                    whereClause.payPeriodStart.gte = filters.startDate;
                }
                if (filters.endDate) {
                    whereClause.payPeriodEnd = {
                        lte: filters.endDate
                    };
                }
            }

            const [records, total] = await Promise.all([
                ctx.prisma.staffPayroll.findMany({
                    where: whereClause,
                    include: {
                        staff: {
                            include: {
                                user: {
                                    select: {
                                        name: true,
                                        email: true
                                    }
                                }
                            }
                        }
                    },
                    orderBy: {
                        payPeriodStart: 'desc'
                    },
                    skip: offset,
                    take: pagination.limit
                }),
                ctx.prisma.staffPayroll.count({
                    where: whereClause
                })
            ]);

            return {
                records,
                pagination: {
                    page: pagination.page,
                    limit: pagination.limit,
                    total,
                    totalPages: Math.ceil(total / pagination.limit)
                }
            };
        }),

    /**
     * Get detailed payroll record by ID
     */
    getPayrollRecord: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            payrollId: z.string()
        }))
        .query(async ({ input, ctx }) => {
            // Verify gym access
            await ctx.prisma.gym.findFirstOrThrow({
                where: {
                    id: input.gymId,
                    OR: [
                        { creatorId: ctx.user.id },
                        { admins: { some: { userId: ctx.user.id } } }
                    ]
                }
            });

            const record = await ctx.prisma.staffPayroll.findFirst({
                where: {
                    id: input.payrollId,
                    gymId: input.gymId
                },
                include: {
                    staff: {
                        include: {
                            user: {
                                select: {
                                    name: true,
                                    email: true
                                }
                            }
                        }
                    }
                }
            });

            if (!record) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Payroll record not found"
                });
            }

            return record;
        }),

    /**
     * Apply manual adjustment to payroll
     */
    applyManualAdjustment: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            payrollId: z.string(),
            adjustment: manualAdjustmentSchema
        }))
        .mutation(async ({ input, ctx }) => {
            // Verify gym access
            await ctx.prisma.gym.findFirstOrThrow({
                where: {
                    id: input.gymId,
                    OR: [
                        { creatorId: ctx.user.id },
                        { admins: { some: { userId: ctx.user.id } } }
                    ]
                }
            });

            // Verify payroll belongs to gym
            const payroll = await ctx.prisma.staffPayroll.findFirst({
                where: {
                    id: input.payrollId,
                    gymId: input.gymId
                }
            });

            if (!payroll) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Payroll record not found"
                });
            }

            try {
                const updatedPayroll = await payrollCalculationService.applyManualAdjustment(
                    input.payrollId,
                    input.adjustment
                );

                return updatedPayroll;
            } catch (error) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: error instanceof Error ? error.message : "Failed to apply adjustment"
                });
            }
        }),

    /**
     * Update payroll status (approve, reject, etc.)
     */
    updatePayrollStatus: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            payrollId: z.string(),
            status: z.nativeEnum(PayrollStatus),
            notes: z.string().optional()
        }))
        .mutation(async ({ input, ctx }) => {
            // Verify gym access
            await ctx.prisma.gym.findFirstOrThrow({
                where: {
                    id: input.gymId,
                    OR: [
                        { creatorId: ctx.user.id },
                        { admins: { some: { userId: ctx.user.id } } }
                    ]
                }
            });

            const updatedPayroll = await ctx.prisma.staffPayroll.update({
                where: {
                    id: input.payrollId,
                    gymId: input.gymId
                },
                data: {
                    status: input.status,
                    notes: input.notes,
                    approvedBy: input.status === PayrollStatus.APPROVED ? ctx.user.id : undefined,
                    updatedAt: new Date()
                }
            });

            return updatedPayroll;
        }),

    /**
     * Get payroll summary for a period
     */
    getPayrollSummary: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            startDate: z.date(),
            endDate: z.date()
        }))
        .query(async ({ input, ctx }) => {
            // Verify gym access
            await ctx.prisma.gym.findFirstOrThrow({
                where: {
                    id: input.gymId,
                    OR: [
                        { creatorId: ctx.user.id },
                        { admins: { some: { userId: ctx.user.id } } }
                    ]
                }
            });

            try {
                const summary = await payrollCalculationService.getPayrollSummary(
                    input.gymId,
                    input.startDate,
                    input.endDate
                );

                return summary;
            } catch (error) {
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to get payroll summary"
                });
            }
        }),

    /**
     * Get payroll statistics for dashboard
     */
    getPayrollStats: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            year: z.number().optional(),
            month: z.number().optional()
        }))
        .query(async ({ input, ctx }) => {
            // Verify gym access
            await ctx.prisma.gym.findFirstOrThrow({
                where: {
                    id: input.gymId,
                    OR: [
                        { creatorId: ctx.user.id },
                        { admins: { some: { userId: ctx.user.id } } }
                    ]
                }
            });

            const currentDate = new Date();
            const year = input.year || currentDate.getFullYear();
            const month = input.month || currentDate.getMonth() + 1;

            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0);

            const [
                currentMonthRecords,
                previousMonthRecords,
                yearToDateRecords
            ] = await Promise.all([
                // Current month
                ctx.prisma.staffPayroll.findMany({
                    where: {
                        gymId: input.gymId,
                        payPeriodStart: { gte: startDate },
                        payPeriodEnd: { lte: endDate }
                    }
                }),
                // Previous month
                ctx.prisma.staffPayroll.findMany({
                    where: {
                        gymId: input.gymId,
                        payPeriodStart: { gte: new Date(year, month - 2, 1) },
                        payPeriodEnd: { lte: new Date(year, month - 1, 0) }
                    }
                }),
                // Year to date
                ctx.prisma.staffPayroll.findMany({
                    where: {
                        gymId: input.gymId,
                        payPeriodStart: { gte: new Date(year, 0, 1) },
                        payPeriodEnd: { lte: endDate }
                    }
                })
            ]);

            const calculateTotals = (records: any[]) => ({
                totalStaff: records.length,
                totalGrossPay: records.reduce((sum, r) => sum + r.grossPay, 0),
                totalDeductions: records.reduce((sum, r) => sum + r.totalDeductions, 0),
                totalNetPay: records.reduce((sum, r) => sum + r.netPay, 0)
            });

            return {
                currentMonth: calculateTotals(currentMonthRecords),
                previousMonth: calculateTotals(previousMonthRecords),
                yearToDate: calculateTotals(yearToDateRecords),
                period: {
                    year,
                    month,
                    startDate,
                    endDate
                }
            };
        }),

    /**
     * Bulk approve payroll records
     */
    bulkApprovePayroll: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            payrollIds: z.array(z.string()),
            notes: z.string().optional()
        }))
        .mutation(async ({ input, ctx }) => {
            // Verify gym access
            await ctx.prisma.gym.findFirstOrThrow({
                where: {
                    id: input.gymId,
                    OR: [
                        { creatorId: ctx.user.id },
                        { admins: { some: { userId: ctx.user.id } } }
                    ]
                }
            });

            const updatedRecords = await ctx.prisma.staffPayroll.updateMany({
                where: {
                    id: { in: input.payrollIds },
                    gymId: input.gymId,
                    status: { in: [PayrollStatus.CALCULATED, PayrollStatus.DRAFT] }
                },
                data: {
                    status: PayrollStatus.APPROVED,
                    approvedBy: ctx.user.id,
                    notes: input.notes,
                    updatedAt: new Date()
                }
            });

            return {
                updatedCount: updatedRecords.count
            };
        })
});