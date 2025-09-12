/**
 * Payroll Management tRPC Router
 * Dedicated endpoints for payroll calculation and management
 */

import { AuthenticationError } from "@/lib/errors";
import {
    calculateMonthlyPayroll,
    createPayrollRecord,
    getGymPayrollRecords,
    getPayrollSummary
} from "@/server/services/gym/staff/payrollService";
import {
    createApiResponse,
    withServiceErrorHandling
} from "@/server/utils/errorHandling";
import {
    PayrollStatus
} from "@/types/staff-payroll";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { protectedProcedure, router } from "../../../trpc";

// Input validation schemas
const payrollFiltersSchema = z.object({
    staffIds: z.array(z.string()).optional(),
    status: z.array(z.nativeEnum(PayrollStatus)).optional(),
    payPeriod: z.object({
        start: z.date(),
        end: z.date()
    }).optional(),
    minAmount: z.number().optional(),
    maxAmount: z.number().optional()
});

const manualAdjustmentSchema = z.object({
    type: z.enum(['BONUS', 'PENALTY', 'ALLOWANCE', 'CORRECTION']),
    amount: z.number(),
    reason: z.string()
});

export const payrollRouter = router({
    // Payroll Calculation
    calculatePayroll: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            gymId: z.string(),
            payPeriodStart: z.date(),
            payPeriodEnd: z.date()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const calculation = await calculateMonthlyPayroll(
                        ctx,
                        input.staffId,
                        input.gymId,
                        input.payPeriodStart,
                        input.payPeriodEnd
                    );

                    return createApiResponse(calculation, "Payroll calculated successfully");
                },
                {
                    operationName: "calculatePayroll",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Bulk Payroll Calculation
    calculateBulkPayroll: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            staffIds: z.array(z.string()),
            payPeriodStart: z.date(),
            payPeriodEnd: z.date()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const calculations = [];
                    for (const staffId of input.staffIds) {
                        try {
                            const calculation = await calculateMonthlyPayroll(
                                ctx,
                                staffId,
                                input.gymId,
                                input.payPeriodStart,
                                input.payPeriodEnd
                            );
                            calculations.push({
                                staffId,
                                success: true,
                                data: calculation
                            });
                        } catch (error) {
                            calculations.push({
                                staffId,
                                success: false,
                                error: error instanceof Error ? error.message : 'Unknown error'
                            });
                        }
                    }

                    return createApiResponse(calculations, "Bulk payroll calculation completed");
                },
                {
                    operationName: "calculateBulkPayroll",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Payroll Record Management
    createRecord: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            gymId: z.string(),
            payPeriodStart: z.date(),
            payPeriodEnd: z.date()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const payrollRecord = await createPayrollRecord(
                        ctx,
                        input.staffId,
                        input.gymId,
                        input.payPeriodStart,
                        input.payPeriodEnd,
                        ctx.user.id
                    );

                    return createApiResponse(payrollRecord, "Payroll record created successfully");
                },
                {
                    operationName: "createPayrollRecord",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getRecords: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            filters: payrollFiltersSchema.optional(),
            limit: z.number().optional(),
            offset: z.number().optional()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const { gymId, filters = {}, limit = 50, offset = 0 } = input;
                    const result = await getGymPayrollRecords(ctx, gymId, filters, { limit, offset });

                    return createApiResponse(result, "Payroll records retrieved successfully");
                },
                {
                    operationName: "getPayrollRecords",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getSummary: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            payPeriodStart: z.date(),
            payPeriodEnd: z.date()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const summary = await getPayrollSummary(ctx, input.gymId, input.payPeriodStart, input.payPeriodEnd);
                    return createApiResponse(summary, "Payroll summary retrieved successfully");
                },
                {
                    operationName: "getPayrollSummary",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Manual Payroll Adjustments
    updateRecord: protectedProcedure
        .input(z.object({
            payrollId: z.string(),
            adjustments: z.array(manualAdjustmentSchema),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const payrollRecord = await ctx.prisma.staffPayroll.findUnique({
                        where: { id: input.payrollId }
                    });

                    if (!payrollRecord) {
                        throw new Error("Payroll record not found");
                    }

                    // Calculate new totals with adjustments
                    const adjustmentTotal = input.adjustments.reduce((sum, adj) => {
                        return sum + (adj.type === 'PENALTY' ? -Math.abs(adj.amount) : Math.abs(adj.amount));
                    }, 0);

                    const newNetPay = Number(payrollRecord.netPay) + adjustmentTotal;

                    // Update payroll record with manual adjustments
                    const updatedRecord = await ctx.prisma.staffPayroll.update({
                        where: { id: input.payrollId },
                        data: {
                            manualAdjustments: input.adjustments.map(adj => ({
                                ...adj,
                                id: randomUUID(),
                                adjustedBy: ctx.user!.id,
                                adjustedAt: new Date()
                            })),
                            netPay: newNetPay,
                            notes: input.notes,
                            updatedAt: new Date()
                        }
                    });

                    return createApiResponse(updatedRecord, "Payroll record updated successfully");
                },
                {
                    operationName: "updatePayrollRecord",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Payroll Approval Workflow
    approveRecord: protectedProcedure
        .input(z.object({
            payrollId: z.string(),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const updatedRecord = await ctx.prisma.staffPayroll.update({
                        where: { id: input.payrollId },
                        data: {
                            status: PayrollStatus.APPROVED,
                            approvedBy: ctx.user.id,
                            notes: input.notes,
                            updatedAt: new Date()
                        }
                    });

                    return createApiResponse(updatedRecord, "Payroll record approved successfully");
                },
                {
                    operationName: "approvePayrollRecord",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    markAsPaid: protectedProcedure
        .input(z.object({
            payrollId: z.string(),
            payDate: z.date().optional(),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const updatedRecord = await ctx.prisma.staffPayroll.update({
                        where: { id: input.payrollId },
                        data: {
                            status: PayrollStatus.PAID,
                            payDate: input.payDate || new Date(),
                            notes: input.notes,
                            updatedAt: new Date()
                        }
                    });

                    return createApiResponse(updatedRecord, "Payroll record marked as paid successfully");
                },
                {
                    operationName: "markPayrollAsPaid",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Payroll Analytics
    getPayrollAnalytics: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            startDate: z.date(),
            endDate: z.date(),
            groupBy: z.enum(['month', 'quarter', 'year']).optional()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get payroll records for the period
                    const payrollRecords = await ctx.prisma.staffPayroll.findMany({
                        where: {
                            gymId: input.gymId,
                            payPeriodStart: {
                                gte: input.startDate
                            },
                            payPeriodEnd: {
                                lte: input.endDate
                            }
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

                    // Calculate analytics
                    const totalGrossPay = payrollRecords.reduce((sum, record) => sum + Number(record.grossPay), 0);
                    const totalNetPay = payrollRecords.reduce((sum, record) => sum + Number(record.netPay), 0);
                    const totalDeductions = payrollRecords.reduce((sum, record) => sum + Number(record.totalDeductions), 0);
                    const averageGrossPay = payrollRecords.length > 0 ? totalGrossPay / payrollRecords.length : 0;
                    const averageNetPay = payrollRecords.length > 0 ? totalNetPay / payrollRecords.length : 0;

                    // Group by status
                    const statusBreakdown = payrollRecords.reduce((acc, record) => {
                        acc[record.status] = (acc[record.status] || 0) + 1;
                        return acc;
                    }, {} as Record<string, number>);

                    // Top earners
                    const topEarners = payrollRecords
                        .sort((a, b) => Number(b.grossPay) - Number(a.grossPay))
                        .slice(0, 10)
                        .map(record => ({
                            staffId: record.staffId,
                            name: record.staff.user.name || 'Unknown',
                            grossPay: record.grossPay,
                            netPay: record.netPay
                        }));

                    const analytics = {
                        summary: {
                            totalRecords: payrollRecords.length,
                            totalGrossPay,
                            totalNetPay,
                            totalDeductions,
                            averageGrossPay,
                            averageNetPay
                        },
                        statusBreakdown,
                        topEarners,
                        period: {
                            startDate: input.startDate,
                            endDate: input.endDate
                        }
                    };

                    return createApiResponse(analytics, "Payroll analytics retrieved successfully");
                },
                {
                    operationName: "getPayrollAnalytics",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Export Functionality
    exportPayrollData: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            filters: payrollFiltersSchema.optional(),
            format: z.enum(['csv', 'json']).default('csv')
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const { gymId, filters = {} } = input;
                    const result = await getGymPayrollRecords(ctx, gymId, filters, { limit: 10000, offset: 0 });

                    // Get the raw records with staff data for export
                    const rawRecords = await ctx.prisma.staffPayroll.findMany({
                        where: {
                            gymId,
                            ...(filters.staffIds?.length && { staffId: { in: filters.staffIds } }),
                            ...(filters.status?.length && { status: { in: filters.status } }),
                            ...(filters.payPeriod && {
                                payPeriodStart: { gte: filters.payPeriod.start },
                                payPeriodEnd: { lte: filters.payPeriod.end }
                            }),
                            ...(filters.minAmount !== undefined && { netPay: { gte: filters.minAmount } }),
                            ...(filters.maxAmount !== undefined && { netPay: { lte: filters.maxAmount } })
                        },
                        include: {
                            staff: {
                                include: {
                                    user: true
                                }
                            }
                        },
                        take: 10000
                    });

                    // Format data for export
                    const exportData = rawRecords.map(record => ({
                        staffId: record.staffId,
                        staffName: record.staff.user.name || 'Unknown',
                        payPeriodStart: record.payPeriodStart,
                        payPeriodEnd: record.payPeriodEnd,
                        basePay: record.basePay.toNumber(),
                        overtimePay: record.overtimePay.toNumber(),
                        bonuses: record.bonuses.toNumber(),
                        grossPay: record.grossPay.toNumber(),
                        totalDeductions: record.totalDeductions.toNumber(),
                        netPay: record.netPay.toNumber(),
                        status: record.status,
                        payDate: record.payDate
                    }));

                    return createApiResponse({
                        data: exportData,
                        format: input.format,
                        totalRecords: result.total,
                        exportedAt: new Date()
                    }, "Payroll data exported successfully");
                },
                {
                    operationName: "exportPayrollData",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        })
});