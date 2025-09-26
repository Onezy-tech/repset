/**
 * Staff Salary tRPC Router
 * Provides salary information, payroll history, and benefits data for staff members
 * Integrates with existing StaffSalaryService
 */

import { paginationSchema } from "@/lib/validation/staff-validation";
import { staffSalaryService } from "@/server/services/gym/staff/staffSalaryService";
import { createApiResponse, withServiceErrorHandling } from "@/server/utils/errorHandling";
import { PayrollStatus } from "@/types/staff-payroll";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getSalaryUpdatesSince, triggerSalarySync } from "../../../../services/gym/staff/realtimeSalaryService";
import { protectedProcedure, router } from "../../../trpc";

// Helper function to verify staff access to gym
async function verifyStaffAccess(ctx: any, gymId: string) {
    if (!ctx.user) {
        throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Authentication required. Please log in to access salary information."
        });
    }

    // First verify user has staff or admin role in this gym
    const userRole = await ctx.prisma.userRole.findFirst({
        where: {
            userId: ctx.user.id,
            gymId: gymId,
            role: { in: ["STAFF", "ADMIN"] }
        }
    });

    if (!userRole) {
        // Check if user has any role in this gym for better error message
        const anyRole = await ctx.prisma.userRole.findFirst({
            where: {
                userId: ctx.user.id,
                gymId: gymId
            }
        });

        if (anyRole) {
            throw new TRPCError({
                code: "FORBIDDEN",
                message: `Access denied: You have ${anyRole.role} role but need STAFF or ADMIN role to access salary information.`
            });
        } else {
            throw new TRPCError({
                code: "FORBIDDEN",
                message: "Access denied: You are not a member of this gym."
            });
        }
    }

    // Find staff profile for the user - create one if it doesn't exist for staff/admin users
    let staffProfile = await ctx.prisma.staffProfile.findFirst({
        where: {
            userId: ctx.user.id
        }
    });

    if (!staffProfile) {
        // For users with staff/admin roles, create a basic staff profile if it doesn't exist
        try {
            staffProfile = await ctx.prisma.staffProfile.create({
                data: {
                    userId: ctx.user.id,
                    employeeId: `EMP-${Date.now()}`, // Generate a temporary employee ID
                    status: 'active',
                    employmentDetails: {
                        baseSalary: 0,
                        salaryType: 'MONTHLY',
                        currency: 'USD',
                        annualLeaveEntitlement: 20,
                        sickLeaveEntitlement: 10,
                        personalLeaveEntitlement: 5,
                        paidHolidays: [],
                        benefits: [],
                        deductionPolicies: []
                    }
                }
            });
        } catch (error) {
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Failed to initialize staff profile. Please contact support."
            });
        }
    }

    return staffProfile;
}

// Input validation schemas
const gymIdSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required")
});

const staffSalaryOverviewSchema = gymIdSchema;

const staffPayrollHistorySchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    filters: z.object({
        staffIds: z.array(z.string()).optional(),
        status: z.array(z.nativeEnum(PayrollStatus)).optional(),
        payPeriod: z.object({
            start: z.date(),
            end: z.date()
        }).optional(),
        minAmount: z.number().optional(),
        maxAmount: z.number().optional()
    }).optional(),
    pagination: paginationSchema.optional()
});

const staffBenefitsSchema = gymIdSchema;

const staffSalaryStatsSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    period: z.object({
        start: z.date(),
        end: z.date()
    }).refine(
        (data) => data.end >= data.start,
        { message: "End date must be after or equal to start date", path: ["end"] }
    ).optional()
});

const downloadPayslipSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    payrollId: z.string().min(1, "Payroll ID is required")
});

const salaryUpdatesSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    lastSyncTimestamp: z.date().optional()
});

const salarySyncSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    lastSyncTimestamp: z.date().optional()
});

export const staffSalaryRouter = router({
    /**
     * Get salary overview for the authenticated staff member
     */
    getSalaryOverview: protectedProcedure
        .input(staffSalaryOverviewSchema)
        .query(async ({ input, ctx }) => {
            return withServiceErrorHandling(
                async () => {
                    const staffProfile = await verifyStaffAccess(ctx, input.gymId);

                    const salaryOverview = await staffSalaryService.getStaffSalaryOverview(
                        ctx,
                        staffProfile.id,
                        input.gymId
                    );

                    return createApiResponse(salaryOverview, "Salary overview retrieved successfully");
                },
                {
                    operationName: "getSalaryOverview",
                    userId: ctx.user?.id
                }
            );
        }),

    /**
     * Get payroll history for the authenticated staff member
     */
    getPayrollHistory: protectedProcedure
        .input(staffPayrollHistorySchema)
        .query(async ({ input, ctx }) => {
            return withServiceErrorHandling(
                async () => {
                    const staffProfile = await verifyStaffAccess(ctx, input.gymId);

                    const pagination = input.pagination || { limit: 50, offset: 0 };
                    const payrollHistory = await staffSalaryService.getStaffPayrollHistory(
                        ctx,
                        staffProfile.id,
                        input.gymId,
                        input.filters,
                        pagination
                    );

                    return createApiResponse(payrollHistory, "Payroll history retrieved successfully");
                },
                {
                    operationName: "getPayrollHistory",
                    userId: ctx.user?.id
                }
            );
        }),

    /**
     * Get benefits information for the authenticated staff member
     */
    getBenefits: protectedProcedure
        .input(staffBenefitsSchema)
        .query(async ({ input, ctx }) => {
            return withServiceErrorHandling(
                async () => {
                    const staffProfile = await verifyStaffAccess(ctx, input.gymId);

                    const benefits = await staffSalaryService.getStaffBenefits(
                        ctx,
                        staffProfile.id,
                        input.gymId
                    );

                    return createApiResponse(benefits, "Benefits information retrieved successfully");
                },
                {
                    operationName: "getBenefits",
                    userId: ctx.user?.id
                }
            );
        }),

    /**
     * Get salary statistics for the authenticated staff member
     */
    getSalaryStats: protectedProcedure
        .input(staffSalaryStatsSchema)
        .query(async ({ input, ctx }) => {
            return withServiceErrorHandling(
                async () => {
                    const staffProfile = await verifyStaffAccess(ctx, input.gymId);

                    // Default to current year if no period specified
                    const period = input.period || {
                        start: new Date(new Date().getFullYear(), 0, 1),
                        end: new Date(new Date().getFullYear(), 11, 31)
                    };

                    const salaryStats = await staffSalaryService.getStaffSalaryStats(
                        ctx,
                        staffProfile.id,
                        input.gymId,
                        period
                    );

                    return createApiResponse(salaryStats, "Salary statistics retrieved successfully");
                },
                {
                    operationName: "getSalaryStats",
                    userId: ctx.user?.id
                }
            );
        }),

    /**
     * Download payslip for a specific payroll record
     */
    downloadPayslip: protectedProcedure
        .input(downloadPayslipSchema)
        .mutation(async ({ input, ctx }) => {
            return withServiceErrorHandling(
                async () => {
                    const staffProfile = await verifyStaffAccess(ctx, input.gymId);

                    // Verify the payroll record belongs to this staff member
                    const payrollRecord = await ctx.prisma.staffPayroll.findFirst({
                        where: {
                            id: input.payrollId,
                            staffId: staffProfile.id,
                            gymId: input.gymId
                        }
                    });

                    if (!payrollRecord) {
                        throw new TRPCError({
                            code: "NOT_FOUND",
                            message: "Payroll record not found or access denied"
                        });
                    }

                    const payslip = await staffSalaryService.generatePayslip(
                        ctx,
                        staffProfile.id,
                        input.payrollId
                    );

                    return createApiResponse(payslip, "Payslip generated successfully");
                },
                {
                    operationName: "downloadPayslip",
                    userId: ctx.user?.id
                }
            );
        }),

    /**
     * Get salary updates since a specific timestamp for real-time sync
     */
    getSalaryUpdates: protectedProcedure
        .input(salaryUpdatesSchema)
        .query(async ({ input, ctx }) => {
            return withServiceErrorHandling(
                async () => {
                    const staffProfile = await verifyStaffAccess(ctx, input.gymId);

                    const updates = await getSalaryUpdatesSince(
                        ctx,
                        input.gymId,
                        staffProfile.id,
                        input.lastSyncTimestamp
                    );

                    return createApiResponse(updates, "Salary updates retrieved successfully");
                },
                {
                    operationName: "getSalaryUpdates",
                    userId: ctx.user?.id
                }
            );
        }),

    /**
     * Trigger manual sync for salary data
     */
    triggerSync: protectedProcedure
        .input(salarySyncSchema)
        .mutation(async ({ input, ctx }) => {
            return withServiceErrorHandling(
                async () => {
                    const staffProfile = await verifyStaffAccess(ctx, input.gymId);

                    await triggerSalarySync(
                        ctx,
                        input.gymId,
                        staffProfile.id,
                        input.lastSyncTimestamp
                    );

                    return createApiResponse(
                        { success: true, timestamp: new Date() },
                        "Salary sync triggered successfully"
                    );
                },
                {
                    operationName: "triggerSync",
                    userId: ctx.user?.id
                }
            );
        })
});