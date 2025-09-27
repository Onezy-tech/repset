/**
 * Enhanced Staff Management tRPC Router
 * API endpoints for comprehensive staff management functionality
 */

import { AuthenticationError } from "@/lib/errors";
import {
    attendanceFiltersSchema,
    createStaffProfileSchema,
    staffFiltersSchema,
    updateStaffProfileSchema
} from "@/lib/validation/staff-validation";
import {
    createLeaveRequest,
    endStaffBreak,
    getAttendanceSummary,
    getCurrentAttendanceStatus,
    getStaffAttendanceRecords,
    processLeaveRequest,
    startStaffBreak
} from "@/server/services/gym/staff/attendanceService";
import {
    createEnhancedStaffProfile,
    getEnhancedStaffProfile,
    getEnhancedStaffProfiles,
    getStaffSummary,
    updateEnhancedStaffProfile
} from "@/server/services/gym/staff/enhancedStaffService";
import {
    calculateMonthlyPayroll,
    createPayrollRecord,
    getGymPayrollRecords,
    getPayrollSummary
} from "@/server/services/gym/staff/payrollService";
import {
    getAdminDashboardAttendanceData,
    getStaffPanelDashboardData,
    staffPanelCheckIn,
    staffPanelCheckOut
} from "@/server/services/gym/staff/staffPanelIntegrationService";
import {
    assignStaffRole,
    getAvailableStaffRoles,
    getRoleDistribution,
    getStaffByRole,
    getStaffRoleHistory
} from "@/server/services/gym/staff/staffRoleService";
import {
    createApiResponse,
    withServiceErrorHandling
} from "@/server/utils/errorHandling";
import {
    AttendanceStatus,
    LeaveType
} from "@/types/staff-attendance";
import {
    AdjustmentType,
    PayrollStatus
} from "@/types/staff-payroll";
import {
    StaffRoleType
} from "@/types/staff-roles";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { StaffProfileUpdateData } from "../../../../../types/staff";
import { createStaffProcedure } from "../../../../middleware/staffErrorMiddleware";
import { payrollCalculationService } from "../../../../services/gym/staff/payrollCalculationService";
import { protectedProcedure, router } from "../../../trpc";

// Validation schemas are imported from @/lib/validation/staff-validation

export const enhancedStaffRouter = router({
    // Enhanced Staff Profile Management
    createStaffProfile: createStaffProcedure('createStaffProfile')
        .input(createStaffProfileSchema)
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const staffProfile = await createEnhancedStaffProfile(ctx, {
                        ...input,
                        invitedByAdminProfileId: ctx.user.id
                    });

                    return createApiResponse(staffProfile, "Staff profile created successfully");
                },
                {
                    operationName: "createStaffProfile",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    updateStaffProfile: createStaffProcedure('updateStaffProfile')
        .input(updateStaffProfileSchema)
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const { staffId, ...updateData } = input;

                    // Type-safe mapping to ensure compatibility
                    const staffUpdateData: StaffProfileUpdateData = {
                        employeeId: updateData.employeeId,
                        status: updateData.status,
                        endDate: updateData.endDate,
                        roleType: updateData.roleType,
                        department: updateData.department,
                        employmentDetails: updateData.employmentDetails
                    };

                    const updatedProfile = await updateEnhancedStaffProfile(ctx, staffId, staffUpdateData);

                    return createApiResponse(updatedProfile, "Staff profile updated successfully");
                },
                {
                    operationName: "updateStaffProfile",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getStaffProfiles: createStaffProcedure('getStaffProfiles')
        .input(z.object({
            gymId: z.string(),
            filters: staffFiltersSchema.optional(),
            sortBy: z.enum(['name', 'employeeId', 'roleType', 'status', 'startDate', 'department']).optional(),
            sortOrder: z.enum(['asc', 'desc']).optional(),
            limit: z.number().optional(),
            offset: z.number().optional()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const { gymId, filters = {}, sortBy = 'name', sortOrder = 'asc', limit = 50, offset = 0 } = input;
                    const result = await getEnhancedStaffProfiles(
                        ctx,
                        gymId,
                        filters,
                        { field: sortBy, direction: sortOrder },
                        { limit, offset }
                    );

                    return createApiResponse(result, "Staff profiles retrieved successfully");
                },
                {
                    operationName: "getStaffProfiles",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getStaffProfile: protectedProcedure
        .input(z.object({
            staffId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const profile = await getEnhancedStaffProfile(ctx, input.staffId);
                    return createApiResponse(profile, "Staff profile retrieved successfully");
                },
                {
                    operationName: "getStaffProfile",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getStaffSummary: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const summary = await getStaffSummary(ctx, input.gymId);
                    return createApiResponse(summary, "Staff summary retrieved successfully");
                },
                {
                    operationName: "getStaffSummary",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Staff Role Management
    getAvailableRoles: protectedProcedure
        .query(async ({ ctx }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const roles = await getAvailableStaffRoles(ctx);
                    return createApiResponse(roles, "Available roles retrieved successfully");
                },
                {
                    operationName: "getAvailableRoles",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    assignRole: createStaffProcedure('assignRole')
        .input(z.object({
            gymId: z.string(),
            staffId: z.string(),
            roleType: z.nativeEnum(StaffRoleType),
            department: z.string(),
            effectiveDate: z.date().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    await assignStaffRole(ctx, input.gymId, {
                        ...input,
                        assignedBy: ctx.user.id
                    });

                    return createApiResponse(null, "Role assigned successfully");
                },
                {
                    operationName: "assignRole",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getRoleHistory: protectedProcedure
        .input(z.object({
            staffId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const history = await getStaffRoleHistory(ctx, input.staffId);
                    return createApiResponse(history, "Role history retrieved successfully");
                },
                {
                    operationName: "getRoleHistory",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getStaffByRole: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            roleType: z.nativeEnum(StaffRoleType)
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const staff = await getStaffByRole(ctx, input.gymId, input.roleType);
                    return createApiResponse(staff, "Staff by role retrieved successfully");
                },
                {
                    operationName: "getStaffByRole",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getRoleDistribution: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const distribution = await getRoleDistribution(ctx, input.gymId);
                    return createApiResponse(distribution, "Role distribution retrieved successfully");
                },
                {
                    operationName: "getRoleDistribution",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Staff Panel Integration
    checkIn: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const result = await staffPanelCheckIn(ctx, staffProfile.id, input.gymId, input.notes);
                    return createApiResponse(result, result.message);
                },
                {
                    operationName: "checkIn",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    checkOut: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const result = await staffPanelCheckOut(ctx, staffProfile.id, input.gymId, input.notes);
                    return createApiResponse(result, result.message);
                },
                {
                    operationName: "checkOut",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getCurrentAttendanceStatus: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const status = await getCurrentAttendanceStatus(ctx, staffProfile.id, input.gymId);
                    return createApiResponse(status, "Attendance status retrieved successfully");
                },
                {
                    operationName: "getCurrentAttendanceStatus",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getStaffPanelDashboard: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const dashboardData = await getStaffPanelDashboardData(ctx, staffProfile.id, input.gymId);
                    return createApiResponse(dashboardData, "Dashboard data retrieved successfully");
                },
                {
                    operationName: "getStaffPanelDashboard",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getAdminDashboardAttendance: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const attendanceData = await getAdminDashboardAttendanceData(ctx, input.gymId);
                    return createApiResponse(attendanceData, "Admin attendance data retrieved successfully");
                },
                {
                    operationName: "getAdminDashboardAttendance",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Attendance Management
    getAttendanceRecords: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            filters: attendanceFiltersSchema
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const records = await getStaffAttendanceRecords(ctx, input.staffId, input.filters);
                    return createApiResponse(records, "Attendance records retrieved successfully");
                },
                {
                    operationName: "getAttendanceRecords",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    createLeaveRequest: createStaffProcedure('createLeaveRequest')
        .input(z.object({
            leaveType: z.nativeEnum(LeaveType),
            startDate: z.date(),
            endDate: z.date(),
            reason: z.string()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const leaveRequest = await createLeaveRequest(ctx, {
                        ...input,
                        staffId: staffProfile.id
                    });

                    return createApiResponse(leaveRequest, "Leave request created successfully");
                },
                {
                    operationName: "createLeaveRequest",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    processLeaveRequest: protectedProcedure
        .input(z.object({
            leaveRequestId: z.string(),
            action: z.enum(['APPROVE', 'REJECT']),
            rejectionReason: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const processedRequest = await processLeaveRequest(
                        ctx,
                        input.leaveRequestId,
                        input.action,
                        ctx.user.id,
                        input.rejectionReason
                    );

                    return createApiResponse(processedRequest, `Leave request ${input.action.toLowerCase()}d successfully`);
                },
                {
                    operationName: "processLeaveRequest",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getAttendanceSummary: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            startDate: z.date(),
            endDate: z.date()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const summary = await getAttendanceSummary(ctx, input.staffId, input.startDate, input.endDate);
                    return createApiResponse(summary, "Attendance summary retrieved successfully");
                },
                {
                    operationName: "getAttendanceSummary",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Payroll Management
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

    createPayrollRecord: protectedProcedure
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

    getPayrollRecords: createStaffProcedure('getPayrollRecords')
        .input(z.object({
            gymId: z.string(),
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

    getPayrollSummary: protectedProcedure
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

    // Enhanced Payroll Calculation System
    calculateStaffPayroll: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            staffId: z.string(),
            year: z.number().min(2020).max(2030),
            month: z.number().min(1).max(12)
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const payPeriodStart = new Date(input.year, input.month - 1, 1);
                    const payPeriodEnd = new Date(input.year, input.month, 0);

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

                    return createApiResponse(savedRecord, "Payroll calculated successfully");
                },
                {
                    operationName: "calculateStaffPayroll",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    generateMonthlyPayroll: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            year: z.number().min(2020).max(2030),
            month: z.number().min(1).max(12)
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const summary = await payrollCalculationService.generateMonthlyPayrollForGym(
                        input.gymId,
                        input.year,
                        input.month
                    );

                    return createApiResponse(summary, "Monthly payroll generated successfully");
                },
                {
                    operationName: "generateMonthlyPayroll",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getPayrollRecordsEnhanced: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            filters: z.object({
                status: z.nativeEnum(PayrollStatus).optional(),
                startDate: z.date().optional(),
                endDate: z.date().optional(),
                staffId: z.string().optional()
            }).optional(),
            pagination: z.object({
                page: z.number().min(1).default(1),
                limit: z.number().min(1).max(100).default(20)
            }).optional()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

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

                    return createApiResponse({
                        records,
                        pagination: {
                            page: pagination.page,
                            limit: pagination.limit,
                            total,
                            totalPages: Math.ceil(total / pagination.limit)
                        }
                    }, "Payroll records retrieved successfully");
                },
                {
                    operationName: "getPayrollRecordsEnhanced",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getPayrollRecord: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            payrollId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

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
                        throw new Error("Payroll record not found");
                    }

                    return createApiResponse(record, "Payroll record retrieved successfully");
                },
                {
                    operationName: "getPayrollRecord",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    applyManualAdjustment: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            payrollId: z.string(),
            adjustment: z.object({
                type: z.nativeEnum(AdjustmentType),
                amount: z.number().min(0),
                reason: z.string().min(1).max(500),
                adjustedBy: z.string()
            })
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Verify payroll belongs to gym
                    const payroll = await ctx.prisma.staffPayroll.findFirst({
                        where: {
                            id: input.payrollId,
                            gymId: input.gymId
                        }
                    });

                    if (!payroll) {
                        throw new Error("Payroll record not found");
                    }

                    const updatedPayroll = await payrollCalculationService.applyManualAdjustment(
                        input.payrollId,
                        input.adjustment
                    );

                    return createApiResponse(updatedPayroll, "Manual adjustment applied successfully");
                },
                {
                    operationName: "applyManualAdjustment",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    updatePayrollStatus: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            payrollId: z.string(),
            status: z.nativeEnum(PayrollStatus),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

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

                    return createApiResponse(updatedPayroll, "Payroll status updated successfully");
                },
                {
                    operationName: "updatePayrollStatus",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getPayrollStats: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            year: z.number().optional(),
            month: z.number().optional()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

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

                    return createApiResponse({
                        currentMonth: calculateTotals(currentMonthRecords),
                        previousMonth: calculateTotals(previousMonthRecords),
                        yearToDate: calculateTotals(yearToDateRecords),
                        period: {
                            year,
                            month,
                            startDate,
                            endDate
                        }
                    }, "Payroll statistics retrieved successfully");
                },
                {
                    operationName: "getPayrollStats",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    bulkApprovePayroll: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            payrollIds: z.array(z.string()),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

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

                    return createApiResponse({
                        updatedCount: updatedRecords.count
                    }, "Payroll records approved successfully");
                },
                {
                    operationName: "bulkApprovePayroll",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Leave Request Management
    getLeaveRequests: protectedProcedure
        .input(z.object({
            staffId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const leaveRequests = await ctx.prisma.staffLeaveRequest.findMany({
                        where: {
                            staffId: input.staffId
                        },
                        orderBy: {
                            createdAt: 'desc'
                        }
                    });

                    return createApiResponse(leaveRequests, "Leave requests retrieved successfully");
                },
                {
                    operationName: "getLeaveRequests",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Real-time Attendance Sync Endpoints
    syncAttendanceData: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            lastSyncTimestamp: z.date().optional()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get all attendance updates since last sync
                    const attendanceUpdates = await ctx.prisma.staffAttendance.findMany({
                        where: {
                            gymId: input.gymId,
                            ...(input.lastSyncTimestamp && {
                                updatedAt: {
                                    gt: input.lastSyncTimestamp
                                }
                            })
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
                        },
                        orderBy: {
                            updatedAt: 'desc'
                        },
                        take: 50 // Limit to prevent large payloads
                    });

                    const syncData = {
                        attendanceUpdates,
                        pendingUpdates: attendanceUpdates.length,
                        syncTimestamp: new Date()
                    };

                    return createApiResponse(syncData, "Attendance data synced successfully");
                },
                {
                    operationName: "syncAttendanceData",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Manual attendance record creation for admin
    createAttendanceRecord: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            gymId: z.string(),
            date: z.date(),
            checkInTime: z.date().optional(),
            checkOutTime: z.date().optional(),
            status: z.nativeEnum(AttendanceStatus),
            notes: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Calculate hours if both check-in and check-out are provided
                    let regularHours = 0;
                    let overtimeHours = 0;
                    let totalHours = 0;

                    if (input.checkInTime && input.checkOutTime) {
                        const timeDiff = input.checkOutTime.getTime() - input.checkInTime.getTime();
                        totalHours = timeDiff / (1000 * 60 * 60); // Convert to hours
                        regularHours = Math.min(totalHours, 8); // Assume 8 hours regular
                        overtimeHours = Math.max(0, totalHours - 8);
                    }

                    const attendanceRecord = await ctx.prisma.staffAttendance.upsert({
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
                            regularHours,
                            overtimeHours,
                            totalHours,
                            notes: input.notes,
                            recordedBy: ctx.user.id,
                            updatedAt: new Date()
                        },
                        create: {
                            staffId: input.staffId,
                            gymId: input.gymId,
                            date: input.date,
                            checkInTime: input.checkInTime,
                            checkOutTime: input.checkOutTime,
                            attendanceStatus: input.status,
                            regularHours,
                            overtimeHours,
                            totalHours,
                            notes: input.notes,
                            recordedBy: ctx.user.id
                        }
                    });

                    return createApiResponse(attendanceRecord, "Attendance record created successfully");
                },
                {
                    operationName: "createAttendanceRecord",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Bulk attendance update for admin
    bulkUpdateAttendance: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            updates: z.array(z.object({
                staffId: z.string(),
                date: z.date(),
                status: z.nativeEnum(AttendanceStatus),
                checkInTime: z.date().optional(),
                checkOutTime: z.date().optional(),
                notes: z.string().optional()
            }))
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const results = [];

                    for (const update of input.updates) {
                        // Calculate hours if both times are provided
                        let regularHours = 0;
                        let overtimeHours = 0;
                        let totalHours = 0;

                        if (update.checkInTime && update.checkOutTime) {
                            const timeDiff = update.checkOutTime.getTime() - update.checkInTime.getTime();
                            totalHours = timeDiff / (1000 * 60 * 60);
                            regularHours = Math.min(totalHours, 8);
                            overtimeHours = Math.max(0, totalHours - 8);
                        }

                        const record = await ctx.prisma.staffAttendance.upsert({
                            where: {
                                staffId_gymId_date: {
                                    staffId: update.staffId,
                                    gymId: input.gymId,
                                    date: update.date
                                }
                            },
                            update: {
                                checkInTime: update.checkInTime,
                                checkOutTime: update.checkOutTime,
                                attendanceStatus: update.status,
                                regularHours,
                                overtimeHours,
                                totalHours,
                                notes: update.notes,
                                recordedBy: ctx.user.id,
                                updatedAt: new Date()
                            },
                            create: {
                                staffId: update.staffId,
                                gymId: input.gymId,
                                date: update.date,
                                checkInTime: update.checkInTime,
                                checkOutTime: update.checkOutTime,
                                attendanceStatus: update.status,
                                regularHours,
                                overtimeHours,
                                totalHours,
                                notes: update.notes,
                                recordedBy: ctx.user.id
                            }
                        });

                        results.push(record);
                    }

                    return createApiResponse(results, `${results.length} attendance records updated successfully`);
                },
                {
                    operationName: "bulkUpdateAttendance",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),



    // Attendance reporting
    generateAttendanceReport: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            startDate: z.date(),
            endDate: z.date(),
            staffIds: z.array(z.string()).optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const whereClause: any = {
                        gymId: input.gymId,
                        date: {
                            gte: input.startDate,
                            lte: input.endDate
                        }
                    };

                    if (input.staffIds?.length) {
                        whereClause.staffId = { in: input.staffIds };
                    }

                    const attendanceRecords = await ctx.prisma.staffAttendance.findMany({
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
                        orderBy: [
                            { staffId: 'asc' },
                            { date: 'asc' }
                        ]
                    });

                    // Generate summary statistics
                    const staffSummaries = new Map();
                    let totalWorkingHours = 0;
                    let totalOvertimeHours = 0;

                    attendanceRecords.forEach(record => {
                        const staffId = record.staffId;
                        if (!staffSummaries.has(staffId)) {
                            staffSummaries.set(staffId, {
                                staffId,
                                staffName: record.staff.user.name,
                                totalHours: 0,
                                regularHours: 0,
                                overtimeHours: 0,
                                daysPresent: 0,
                                daysAbsent: 0,
                                daysOnLeave: 0,
                                lateArrivals: 0,
                                earlyDepartures: 0
                            });
                        }

                        const summary = staffSummaries.get(staffId);
                        summary.totalHours += record.totalHours?.toNumber() || 0;
                        summary.regularHours += record.regularHours?.toNumber() || 0;
                        summary.overtimeHours += record.overtimeHours?.toNumber() || 0;

                        switch (record.attendanceStatus) {
                            case AttendanceStatus.PRESENT:
                                summary.daysPresent++;
                                break;
                            case AttendanceStatus.LATE:
                                summary.daysPresent++;
                                summary.lateArrivals++;
                                break;
                            case AttendanceStatus.EARLY_DEPARTURE:
                                summary.daysPresent++;
                                summary.earlyDepartures++;
                                break;
                            case AttendanceStatus.ABSENT:
                                summary.daysAbsent++;
                                break;
                            case AttendanceStatus.ON_LEAVE:
                                summary.daysOnLeave++;
                                break;
                        }

                        totalWorkingHours += record.regularHours?.toNumber() || 0;
                        totalOvertimeHours += record.overtimeHours?.toNumber() || 0;
                    });

                    const report = {
                        reportId: `report_${Date.now()}`,
                        gymId: input.gymId,
                        period: {
                            startDate: input.startDate,
                            endDate: input.endDate
                        },
                        staffSummaries: Array.from(staffSummaries.values()),
                        overallStats: {
                            totalStaff: staffSummaries.size,
                            averageAttendanceRate: staffSummaries.size > 0 ?
                                Array.from(staffSummaries.values()).reduce((sum, s) => sum + (s.daysPresent / (s.daysPresent + s.daysAbsent + s.daysOnLeave) * 100), 0) / staffSummaries.size : 0,
                            totalWorkingHours,
                            totalOvertimeHours
                        },
                        generatedAt: new Date(),
                        generatedBy: ctx.user.id
                    };

                    return createApiResponse(report, "Attendance report generated successfully");
                },
                {
                    operationName: "generateAttendanceReport",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Bulk Payroll Operations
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

    // Manual Payroll Adjustments
    updatePayrollRecord: protectedProcedure
        .input(z.object({
            payrollId: z.string(),
            adjustments: z.array(z.object({
                type: z.nativeEnum(AdjustmentType),
                amount: z.number(),
                reason: z.string()
            })),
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

    // Enhanced Role Management
    updateRoleDefinitions: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            roleUpdates: z.array(z.object({
                roleType: z.nativeEnum(StaffRoleType),
                customLabel: z.string().optional(),
                customDescription: z.string().optional(),
                permissions: z.array(z.string()).optional(),
                isActive: z.boolean()
            }))
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Store custom role definitions in gym settings or separate table
                    // For now, we'll use a simple approach with gym metadata
                    const gym = await ctx.prisma.gym.findUnique({
                        where: { id: input.gymId }
                    });

                    if (!gym) {
                        throw new Error("Gym not found");
                    }

                    // Update gym with custom role definitions
                    const updatedGym = await ctx.prisma.gym.update({
                        where: { id: input.gymId },
                        data: {
                            // Store role definitions in metadata or create separate table
                            // This is a simplified approach
                            updatedAt: new Date()
                        }
                    });

                    return createApiResponse(input.roleUpdates, "Role definitions updated successfully");
                },
                {
                    operationName: "updateRoleDefinitions",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Attendance Bulk Operations
    bulkAttendanceUpdate: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            updates: z.array(z.object({
                staffId: z.string(),
                date: z.date(),
                status: z.nativeEnum(AttendanceStatus),
                checkInTime: z.date().optional(),
                checkOutTime: z.date().optional(),
                notes: z.string().optional()
            }))
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const results = [];

                    for (const update of input.updates) {
                        try {
                            // Calculate hours if both check-in and check-out are provided
                            let totalHours = 0;
                            if (update.checkInTime && update.checkOutTime) {
                                const diffMs = update.checkOutTime.getTime() - update.checkInTime.getTime();
                                totalHours = diffMs / (1000 * 60 * 60); // Convert to hours
                            }

                            const attendanceRecord = await ctx.prisma.staffAttendance.upsert({
                                where: {
                                    staffId_gymId_date: {
                                        staffId: update.staffId,
                                        gymId: input.gymId,
                                        date: update.date
                                    }
                                },
                                update: {
                                    attendanceStatus: update.status,
                                    checkInTime: update.checkInTime,
                                    checkOutTime: update.checkOutTime,
                                    totalHours,
                                    notes: update.notes,
                                    recordedBy: ctx.user!.id,
                                    updatedAt: new Date()
                                },
                                create: {
                                    staffId: update.staffId,
                                    gymId: input.gymId,
                                    date: update.date,
                                    attendanceStatus: update.status,
                                    checkInTime: update.checkInTime,
                                    checkOutTime: update.checkOutTime,
                                    totalHours,
                                    regularHours: Math.min(totalHours, 8), // Assuming 8 hours regular
                                    overtimeHours: Math.max(0, totalHours - 8),
                                    notes: update.notes,
                                    recordedBy: ctx.user!.id
                                }
                            });

                            results.push({
                                staffId: update.staffId,
                                success: true,
                                data: attendanceRecord
                            });
                        } catch (error) {
                            results.push({
                                staffId: update.staffId,
                                success: false,
                                error: error instanceof Error ? error.message : 'Unknown error'
                            });
                        }
                    }

                    return createApiResponse(results, "Bulk attendance update completed");
                },
                {
                    operationName: "bulkAttendanceUpdate",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Real-time Dashboard Data
    getLiveAttendanceStatus: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const today = new Date();
                    today.setHours(0, 0, 0, 0);

                    // Get today's attendance for all staff
                    const todayAttendance = await ctx.prisma.staffAttendance.findMany({
                        where: {
                            gymId: input.gymId,
                            date: today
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

                    // Get all active staff for the gym
                    const allStaff = await ctx.prisma.staffProfile.findMany({
                        where: {
                            status: 'ACTIVE'
                        },
                        include: {
                            user: {
                                select: {
                                    name: true
                                }
                            }
                        }
                    });

                    // Calculate live status
                    const liveStatus = allStaff.map(staff => {
                        const attendance = todayAttendance.find(att => att.staffId === staff.id);
                        return {
                            staffId: staff.id,
                            name: staff.user.name || 'Unknown',
                            roleType: staff.roleType,
                            isPresent: attendance?.attendanceStatus === 'PRESENT',
                            checkInTime: attendance?.checkInTime,
                            checkOutTime: attendance?.checkOutTime,
                            status: attendance?.attendanceStatus || 'ABSENT',
                            totalHours: attendance?.totalHours || 0
                        };
                    });

                    const summary = {
                        totalStaff: allStaff.length,
                        presentStaff: liveStatus.filter(s => s.isPresent).length,
                        absentStaff: liveStatus.filter(s => !s.isPresent).length,
                        lateStaff: todayAttendance.filter(att => att.attendanceStatus === 'LATE').length
                    };

                    return createApiResponse({
                        summary,
                        staffStatus: liveStatus,
                        lastUpdated: new Date()
                    }, "Live attendance status retrieved successfully");
                },
                {
                    operationName: "getLiveAttendanceStatus",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    exportPayrollData: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            filters: z.object({
                status: z.array(z.nativeEnum(PayrollStatus)).optional(),
                staffIds: z.array(z.string()).optional(),
                startDate: z.date().optional(),
                endDate: z.date().optional()
            }).optional(),
            options: z.object({
                format: z.enum(['CSV', 'PDF', 'EXCEL']),
                includeBreakdown: z.boolean(),
                includeDeductions: z.boolean(),
                includeAdjustments: z.boolean(),
                includeSummary: z.boolean()
            })
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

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

                    const { filters = {}, options } = input;

                    // Build where clause for payroll records
                    const whereClause: any = {
                        gymId: input.gymId
                    };

                    if (filters.status && filters.status.length > 0) {
                        whereClause.status = { in: filters.status };
                    }

                    if (filters.staffIds && filters.staffIds.length > 0) {
                        whereClause.staffId = { in: filters.staffIds };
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

                    // Get payroll records
                    const records = await ctx.prisma.staffPayroll.findMany({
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
                        }
                    });

                    // Generate export content based on format
                    let content: string;
                    let mimeType: string;
                    let filename: string;

                    const timestamp = new Date().toISOString().split('T')[0];

                    switch (options.format) {
                        case 'CSV':
                            content = generateCSVExport(records, options);
                            mimeType = 'text/csv';
                            filename = `payroll-export-${timestamp}.csv`;
                            break;
                        case 'EXCEL':
                            // For now, use CSV format - can be enhanced later with actual Excel generation
                            content = generateCSVExport(records, options);
                            mimeType = 'application/vnd.ms-excel';
                            filename = `payroll-export-${timestamp}.csv`;
                            break;
                        case 'PDF':
                            // For now, use CSV format - can be enhanced later with PDF generation
                            content = generateCSVExport(records, options);
                            mimeType = 'text/csv';
                            filename = `payroll-export-${timestamp}.csv`;
                            break;
                        default:
                            throw new Error('Unsupported export format');
                    }

                    return createApiResponse({
                        content,
                        mimeType,
                        filename,
                        recordCount: records.length
                    }, "Payroll data exported successfully");
                },
                {
                    operationName: "exportPayrollData",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Staff Profile Management Utilities
    createMissingStaffProfiles: protectedProcedure
        .input(z.object({
            gymId: z.string().optional()
        }).optional())
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    console.log('🔍 Checking for staff users without profiles...');

                    // Find all users with STAFF role who don't have a StaffProfile
                    const staffUsersWithoutProfile = await ctx.prisma.user.findMany({
                        where: {
                            userRoles: {
                                some: {
                                    role: 'STAFF',
                                    ...(input?.gymId && { gymId: input.gymId })
                                }
                            },
                            staffProfile: null
                        },
                        include: {
                            userRoles: {
                                where: {
                                    role: 'STAFF',
                                    ...(input?.gymId && { gymId: input.gymId })
                                }
                            }
                        }
                    });

                    console.log(`Found ${staffUsersWithoutProfile.length} staff users without profiles`);

                    const createdProfiles: { email: string; name: string | null; employeeId: string; profileId: string; }[] = [];

                    for (const user of staffUsersWithoutProfile) {
                        console.log(`Creating staff profile for: ${user.email} (${user.name || 'No Name'})`);

                        const employeeId = `EMP-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

                        const staffProfile = await ctx.prisma.staffProfile.create({
                            data: {
                                userId: user.id,
                                employeeId,
                                status: 'ACTIVE',
                                roleType: 'STAFF',
                                department: 'General',
                                startDate: new Date(),
                                employmentDetails: {
                                    contractType: 'FULL_TIME',
                                    salaryType: 'MONTHLY',
                                    baseSalary: 0,
                                    currency: 'INR',
                                    workingHours: {
                                        regularHoursPerWeek: 40,
                                        regularHoursPerDay: 8,
                                        workDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
                                        startTime: '09:00',
                                        endTime: '17:00'
                                    },
                                    shiftPattern: {
                                        type: 'DAY_SHIFT',
                                        shifts: []
                                    },
                                    overtimeRate: 1.5,
                                    annualLeaveEntitlement: 21,
                                    sickLeaveEntitlement: 10,
                                    paidHolidays: [],
                                    deductionPolicies: [],
                                    benefits: [],
                                    probationPeriod: 90,
                                    noticePeriod: 30
                                }
                            }
                        });

                        createdProfiles.push({
                            email: user.email,
                            name: user.name,
                            employeeId,
                            profileId: staffProfile.id
                        });

                        console.log(`✅ Created staff profile for ${user.email} with ID: ${employeeId}`);
                    }

                    // Get summary of all staff profiles
                    const allStaffProfiles = await ctx.prisma.staffProfile.findMany({
                        include: {
                            user: true
                        }
                    });

                    console.log('🎉 All staff profiles created successfully!');

                    return createApiResponse({
                        createdProfiles,
                        totalStaffProfiles: allStaffProfiles.length,
                        allProfiles: allStaffProfiles.map(profile => ({
                            email: (profile as any).user?.email || 'Unknown',
                            name: (profile as any).user?.name || 'Unknown',
                            employeeId: profile.employeeId,
                            status: profile.status,
                            department: profile.department
                        }))
                    }, `Created ${createdProfiles.length} missing staff profiles`);
                },
                {
                    operationName: "createMissingStaffProfiles",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    syncStaffProfileData: protectedProcedure
        .input(z.object({
            gymId: z.string().optional()
        }).optional())
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    console.log('🔍 Syncing staff profiles with missing data...');

                    // Find all staff profiles that need updates
                    const staffProfilesToUpdate = await ctx.prisma.staffProfile.findMany({
                        where: {
                            OR: [
                                { employeeId: null },
                                { status: 'PENDING' },
                                { department: null },
                                { department: '' }
                            ]
                        },
                        include: {
                            user: true
                        }
                    });

                    console.log(`Found ${staffProfilesToUpdate.length} staff profiles to sync`);

                    const updatedProfiles = [];

                    for (const profile of staffProfilesToUpdate) {
                        console.log(`Syncing staff profile for: ${(profile as any).user?.email} (${(profile as any).user?.name || 'No Name'})`);

                        // Generate employee ID if missing
                        const employeeId = profile.employeeId || `EMP-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

                        const updatedProfile = await ctx.prisma.staffProfile.update({
                            where: { id: profile.id },
                            data: {
                                employeeId,
                                status: 'ACTIVE',
                                department: profile.department || 'General',
                                startDate: profile.startDate || new Date(),
                                // Ensure employment details exist
                                employmentDetails: profile.employmentDetails || {
                                    contractType: 'FULL_TIME',
                                    salaryType: 'MONTHLY',
                                    baseSalary: profile.salary || 0,
                                    currency: 'INR',
                                    workingHours: {
                                        regularHoursPerWeek: 40,
                                        regularHoursPerDay: 8,
                                        workDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
                                        startTime: '09:00',
                                        endTime: '17:00'
                                    },
                                    shiftPattern: {
                                        type: 'DAY_SHIFT',
                                        shifts: []
                                    },
                                    overtimeRate: 1.5,
                                    annualLeaveEntitlement: 21,
                                    sickLeaveEntitlement: 10,
                                    paidHolidays: [],
                                    deductionPolicies: [],
                                    benefits: [],
                                    probationPeriod: 90,
                                    noticePeriod: 30
                                }
                            }
                        });

                        updatedProfiles.push({
                            email: (profile as any).user?.email || 'Unknown',
                            name: (profile as any).user?.name || 'Unknown',
                            employeeId,
                            oldEmployeeId: profile.employeeId,
                            oldStatus: profile.status,
                            oldDepartment: profile.department,
                            newStatus: 'ACTIVE',
                            newDepartment: updatedProfile.department,
                            profileId: profile.id
                        });

                        console.log(`✅ Synced staff profile for ${(profile as any).user?.email} with Employee ID: ${employeeId}`);
                    }

                    // Get summary of all staff profiles after sync
                    const allStaffProfiles = await ctx.prisma.staffProfile.findMany({
                        include: {
                            user: true
                        }
                    });

                    console.log('🎉 Staff profile data synchronized successfully!');

                    return createApiResponse({
                        updatedProfiles,
                        totalStaffProfiles: allStaffProfiles.length,
                        allProfiles: allStaffProfiles.map(profile => ({
                            email: (profile as any).user?.email || 'Unknown',
                            name: (profile as any).user?.name || 'Unknown',
                            employeeId: profile.employeeId,
                            status: profile.status,
                            department: profile.department
                        }))
                    }, `Synchronized ${updatedProfiles.length} staff profiles`);
                },
                {
                    operationName: "syncStaffProfileData",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    validateStaffProfileIntegrity: protectedProcedure
        .input(z.object({
            gymId: z.string().optional()
        }).optional())
        .query(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    console.log('🔍 Validating staff profile data integrity...');

                    // Check for users with staff roles but no profiles
                    const usersWithoutProfiles = await ctx.prisma.user.findMany({
                        where: {
                            userRoles: {
                                some: {
                                    role: 'STAFF',
                                    ...(input?.gymId && { gymId: input.gymId })
                                }
                            },
                            staffProfile: null
                        },
                        include: {
                            userRoles: {
                                where: {
                                    role: 'STAFF'
                                }
                            }
                        }
                    });

                    // Check for profiles with missing data
                    const profilesWithMissingData = await ctx.prisma.staffProfile.findMany({
                        where: {
                            OR: [
                                { employeeId: null },
                                { employeeId: '' },
                                { department: null },
                                { department: '' }
                            ]
                        },
                        include: {
                            user: true
                        }
                    });

                    // Check for profiles without employment details
                    const profilesWithoutEmploymentDetails = await ctx.prisma.staffProfile.findMany({
                        where: {
                            employmentDetails: { equals: 'JsonNull' }
                        },
                        include: {
                            user: true
                        }
                    });

                    const integrityReport = {
                        summary: {
                            usersWithoutProfiles: usersWithoutProfiles.length,
                            profilesWithMissingData: profilesWithMissingData.length,
                            profilesWithoutEmploymentDetails: profilesWithoutEmploymentDetails.length,
                            totalIssues: usersWithoutProfiles.length + profilesWithMissingData.length + profilesWithoutEmploymentDetails.length
                        },
                        issues: {
                            usersWithoutProfiles: usersWithoutProfiles.map(user => ({
                                userId: user.id,
                                email: user.email,
                                name: user.name
                            })),
                            profilesWithMissingData: profilesWithMissingData.map(profile => ({
                                profileId: profile.id,
                                userId: profile.userId,
                                email: (profile as any).user?.email || 'Unknown',
                                name: (profile as any).user?.name || 'Unknown',
                                missingFields: {
                                    employeeId: !profile.employeeId,
                                    department: !profile.department,
                                    status: !profile.status
                                }
                            })),
                            profilesWithoutEmploymentDetails: profilesWithoutEmploymentDetails.map(profile => ({
                                profileId: profile.id,
                                userId: profile.userId,
                                email: (profile as any).user?.email || 'Unknown',
                                name: (profile as any).user?.name || 'Unknown'
                            }))
                        },
                        checkedAt: new Date()
                    };

                    console.log(`📊 Integrity check completed: ${integrityReport.summary.totalIssues} issues found`);

                    return createApiResponse(
                        integrityReport,
                        `Found ${integrityReport.summary.totalIssues} staff profile integrity issues`
                    );
                },
                {
                    operationName: "validateStaffProfileIntegrity",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Break Tracking
    startBreak: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const breakSession = await startStaffBreak(ctx, staffProfile.id, input.gymId);
                    return createApiResponse(breakSession, "Break started successfully");
                },
                {
                    operationName: "startBreak",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    endBreak: protectedProcedure
        .input(z.object({
            gymId: z.string()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Get staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findFirst({
                        where: { userId: ctx.user.id }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found");
                    }

                    const breakSession = await endStaffBreak(ctx, staffProfile.id, input.gymId);
                    return createApiResponse(breakSession, "Break ended successfully");
                },
                {
                    operationName: "endBreak",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    // Get current staff member's profile
    getCurrentStaffProfile: protectedProcedure
        .query(async ({ ctx }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    // Find staff profile for current user
                    const staffProfile = await ctx.prisma.staffProfile.findUnique({
                        where: { userId: ctx.user.id },
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    clerkId: true,
                                    name: true,
                                    email: true,
                                    phone: true,
                                    imageUrl: true,
                                    createdAt: true,
                                    updatedAt: true,
                                    userRoles: true
                                }
                            }
                        }
                    });

                    if (!staffProfile) {
                        throw new Error("Staff profile not found for current user");
                    }

                    // Get gym ID from user roles
                    const gymId = staffProfile.user?.userRoles?.[0]?.gymId;
                    
                    if (!gymId) {
                        throw new Error("Gym not found for staff profile");
                    }

                    // Get enhanced staff profile data
                    const profileData = await getEnhancedStaffProfile(ctx, staffProfile.id);
                    
                    // Add basic staff information to the response
                    const enhancedData = {
                        ...profileData,
                        gymId,
                        // Add user information from the staffProfile query
                        name: staffProfile.user?.name || profileData.name,
                        email: staffProfile.user?.email || profileData.email,
                        phone: staffProfile.user?.phone || profileData.phone,
                        imageUrl: staffProfile.user?.imageUrl || profileData.imageUrl,
                        // Performance metrics placeholder - will be implemented later
                        performanceMetrics: null
                    };

                    return createApiResponse(enhancedData, "Staff profile retrieved successfully");
                },
                {
                    operationName: "getCurrentStaffProfile",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        })
});

// Helper function to generate CSV export
function generateCSVExport(records: any[], options: any): string {
    const headers = [
        'Staff Name',
        'Staff Email',
        'Pay Period Start',
        'Pay Period End',
        'Pay Date',
        'Base Pay',
        'Overtime Pay',
        'Leave Payments',
        'Bonuses',
        'Gross Pay',
        'Total Deductions',
        'Net Pay',
        'Status'
    ];

    if (options.includeBreakdown) {
        headers.push('Regular Hours', 'Overtime Hours');
    }

    if (options.includeDeductions) {
        headers.push('Deduction Details');
    }

    if (options.includeAdjustments) {
        headers.push('Manual Adjustments');
    }

    const csvRows = [headers.join(',')];

    records.forEach(record => {
        const row = [
            `"${record.staff?.user?.name || 'Unknown'}"`,
            `"${record.staff?.user?.email || ''}"`,
            record.payPeriodStart.toISOString().split('T')[0],
            record.payPeriodEnd.toISOString().split('T')[0],
            record.payDate.toISOString().split('T')[0],
            record.basePay.toString(),
            record.overtimePay.toString(),
            record.leavePayments.toString(),
            record.bonuses.toString(),
            record.grossPay.toString(),
            record.totalDeductions.toString(),
            record.netPay.toString(),
            record.status
        ];

        if (options.includeBreakdown) {
            // Add breakdown data if available
            row.push('0', '0'); // Placeholder for regular/overtime hours
        }

        if (options.includeDeductions) {
            const deductions = Array.isArray(record.deductions)
                ? record.deductions.map((d: any) => `${d.name}: $${d.amount}`).join('; ')
                : '';
            row.push(`"${deductions}"`);
        }

        if (options.includeAdjustments) {
            const adjustments = Array.isArray(record.manualAdjustments)
                ? record.manualAdjustments.map((a: any) => `${a.type}: $${a.amount} (${a.reason})`).join('; ')
                : '';
            row.push(`"${adjustments}"`);
        }

        csvRows.push(row.join(','));
    });

    if (options.includeSummary) {
        csvRows.push('');
        csvRows.push('SUMMARY');
        csvRows.push(`Total Records,${records.length}`);
        csvRows.push(`Total Gross Pay,$${records.reduce((sum, r) => sum + parseFloat(r.grossPay.toString()), 0).toFixed(2)}`);
        csvRows.push(`Total Deductions,$${records.reduce((sum, r) => sum + parseFloat(r.totalDeductions.toString()), 0).toFixed(2)}`);
        csvRows.push(`Total Net Pay,$${records.reduce((sum, r) => sum + parseFloat(r.netPay.toString()), 0).toFixed(2)}`);
    }

    return csvRows.join('\n');
}