/**
 * Enhanced Staff Management tRPC Router
 * API endpoints for comprehensive staff management functionality
 */

import { AuthenticationError } from "@/lib/errors";
import {
    createLeaveRequest,
    getAttendanceSummary,
    getCurrentAttendanceStatus,
    getStaffAttendanceRecords,
    processLeaveRequest
} from "@/server/services/gym/staff/attendanceService";
import {
    createEnhancedStaffProfile,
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
    PayrollStatus
} from "@/types/staff-payroll";
import {
    ContractType,
    DeductionType,
    SalaryType,
    ShiftType,
    StaffRoleType,
    StaffStatus
} from "@/types/staff-roles";
import { z } from "zod";
import { protectedProcedure, router } from "../../../trpc";

// Input validation schemas
const employmentDetailsSchema = z.object({
    baseSalary: z.number().positive(),
    salaryType: z.nativeEnum(SalaryType),
    currency: z.string().default('INR'),
    workingHours: z.object({
        regularHoursPerWeek: z.number().positive(),
        regularHoursPerDay: z.number().positive(),
        workDays: z.array(z.string()),
        startTime: z.string(),
        endTime: z.string()
    }),
    shiftPattern: z.object({
        type: z.nativeEnum(ShiftType),
        shifts: z.array(z.object({
            name: z.string(),
            startTime: z.string(),
            endTime: z.string(),
            days: z.array(z.string())
        })).optional()
    }),
    overtimeRate: z.number().optional(),
    annualLeaveEntitlement: z.number().min(0),
    sickLeaveEntitlement: z.number().min(0),
    paidHolidays: z.array(z.string()),
    deductionPolicies: z.array(z.object({
        id: z.string(),
        name: z.string(),
        description: z.string(),
        type: z.nativeEnum(DeductionType),
        amount: z.number().min(0),
        conditions: z.string().optional(),
        isActive: z.boolean()
    })),
    benefits: z.array(z.string()).optional(),
    contractType: z.nativeEnum(ContractType),
    probationPeriod: z.number().optional(),
    noticePeriod: z.number().optional()
});

const staffFiltersSchema = z.object({
    status: z.array(z.nativeEnum(StaffStatus)).optional(),
    roleType: z.array(z.nativeEnum(StaffRoleType)).optional(),
    department: z.array(z.string()).optional(),
    contractType: z.array(z.nativeEnum(ContractType)).optional(),
    search: z.string().optional(),
    dateRange: z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional()
    }).optional()
});

const attendanceFiltersSchema = z.object({
    staffIds: z.array(z.string()).optional(),
    dateRange: z.object({
        startDate: z.date(),
        endDate: z.date()
    }),
    status: z.array(z.nativeEnum(AttendanceStatus)).optional(),
    leaveTypes: z.array(z.nativeEnum(LeaveType)).optional(),
    includeHolidays: z.boolean().optional()
});

export const enhancedStaffRouter = router({
    // Enhanced Staff Profile Management
    createStaffProfile: protectedProcedure
        .input(z.object({
            gymId: z.string(),
            email: z.string().email(),
            firstName: z.string(),
            lastName: z.string(),
            phone: z.string().optional(),
            roleType: z.nativeEnum(StaffRoleType),
            department: z.string(),
            employmentDetails: employmentDetailsSchema,
            message: z.string().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const staffProfile = await createEnhancedStaffProfile(ctx, {
                        ...input,
                        invitedBy: ctx.user.id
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

    updateStaffProfile: protectedProcedure
        .input(z.object({
            staffId: z.string(),
            employeeId: z.string().optional(),
            status: z.nativeEnum(StaffStatus).optional(),
            endDate: z.date().optional(),
            roleType: z.nativeEnum(StaffRoleType).optional(),
            department: z.string().optional(),
            employmentDetails: employmentDetailsSchema.partial().optional()
        }))
        .mutation(async ({ ctx, input }) => {
            return await withServiceErrorHandling(
                async () => {
                    if (!ctx.user) {
                        throw new AuthenticationError("User not authenticated");
                    }

                    const { staffId, ...updateData } = input;
                    const updatedProfile = await updateEnhancedStaffProfile(ctx, staffId, updateData);

                    return createApiResponse(updatedProfile, "Staff profile updated successfully");
                },
                {
                    operationName: "updateStaffProfile",
                    userId: ctx.user?.id,
                    requestId: ctx.requestId
                }
            );
        }),

    getStaffProfiles: protectedProcedure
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

    assignRole: protectedProcedure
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

    createLeaveRequest: protectedProcedure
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

    getPayrollRecords: protectedProcedure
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
        })
});