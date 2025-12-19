/**
 * Staff Payroll Calculation Service
 * Handles automated monthly payroll calculations with attendance integration
 */

import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { EmploymentDetails } from "@/types/enhanced-staff";
import { ServiceContext } from "@/types/service";
import { AttendanceStatus, LeaveType } from "@/types/staff-attendance";
import {
    PayrollError,
    PayrollErrorCode
} from "@/types/staff-errors";
import {
    AdjustmentType,
    BulkPayrollOperation,
    ManualAdjustment,
    PayrollBreakdown,
    PayrollCalculationResult,
    PayrollDeduction,
    PayrollFilters,
    PayrollRecord,
    PayrollStatus,
    PayrollSummary
} from "@/types/staff-payroll";
import { DeductionType, SalaryType } from "@/types/staff-roles";

/**
 * Calculate monthly payroll for a staff member
 */
export async function calculateMonthlyPayroll(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    payPeriodStart: Date,
    payPeriodEnd: Date
): Promise<PayrollCalculationResult> {
    return withServiceErrorHandling(
        async () => {
            // Get staff profile and employment details
            const staffProfile = await ctx.prisma.staffProfile.findUnique({
                where: { id: staffId },
                include: { user: true }
            });

            if (!staffProfile) {
                throw new PayrollError(
                    "Staff member not found",
                    PayrollErrorCode.PAYROLL_NOT_FOUND,
                    { staffId }
                );
            }

            const employmentDetails = staffProfile.employmentDetails as unknown as EmploymentDetails;
            if (!employmentDetails) {
                throw new PayrollError(
                    "Missing employment details for payroll calculation",
                    PayrollErrorCode.INVALID_SALARY_DATA,
                    { staffId }
                );
            }

            // Get attendance records for the pay period
            const attendanceRecords = await ctx.prisma.staffAttendance.findMany({
                where: {
                    staffId,
                    gymId,
                    date: {
                        gte: payPeriodStart,
                        lte: payPeriodEnd
                    }
                },
                orderBy: { date: 'asc' }
            });

            // Calculate base pay
            const basePay = calculateBasePay(employmentDetails, attendanceRecords, payPeriodStart, payPeriodEnd);

            // Calculate overtime pay
            const overtimePay = calculateOvertimePay(employmentDetails, attendanceRecords);

            // Calculate leave payments
            const leavePayments = calculateLeavePayments(employmentDetails, attendanceRecords);

            // Calculate bonuses (simplified - could be based on performance metrics)
            const bonuses = 0; // Would be calculated based on business rules

            // Calculate gross pay
            const grossPay = basePay + overtimePay + leavePayments + bonuses;

            // Calculate deductions
            const deductions = calculateDeductions(employmentDetails, grossPay, attendanceRecords);
            const totalDeductions = deductions.reduce((sum, deduction) => sum + deduction.amount, 0);

            // Calculate net pay
            const netPay = grossPay - totalDeductions;

            // Create breakdown
            const breakdown = createPayrollBreakdown(
                employmentDetails,
                attendanceRecords,
                basePay,
                overtimePay,
                deductions
            );

            return {
                basePay,
                overtimePay,
                leavePayments,
                bonuses,
                grossPay,
                deductions,
                totalDeductions,
                netPay,
                breakdown
            };
        },
        {
            operationName: "calculateMonthlyPayroll",
            userId: ctx.user.id
        }
    );
}

/**
 * Create payroll record
 */
export async function createPayrollRecord(
    ctx: ServiceContext,
    staffId: string,
    gymId: string,
    payPeriodStart: Date,
    payPeriodEnd: Date,
    calculatedBy?: string
): Promise<PayrollRecord> {
    return withServiceErrorHandling(
        async () => {
            // Check if payroll already exists for this period
            const existingPayroll = await ctx.prisma.staffPayroll.findFirst({
                where: {
                    staffId,
                    gymId,
                    payPeriodStart,
                    payPeriodEnd
                }
            });

            if (existingPayroll) {
                throw new PayrollError(
                    "Payroll already exists for this period",
                    PayrollErrorCode.PAYROLL_ALREADY_PROCESSED,
                    {
                        staffId,
                        payPeriodStart,
                        payPeriodEnd,
                        existingPayrollId: existingPayroll.id
                    }
                );
            }

            // Calculate payroll
            const calculation = await calculateMonthlyPayroll(
                ctx,
                staffId,
                gymId,
                payPeriodStart,
                payPeriodEnd
            );

            // Create payroll record
            const payrollRecord = await ctx.prisma.staffPayroll.create({
                data: {
                    staffId,
                    gymId,
                    payPeriodStart,
                    payPeriodEnd,
                    payDate: new Date(payPeriodEnd.getTime() + 7 * 24 * 60 * 60 * 1000), // 7 days after period end
                    basePay: calculation.basePay,
                    overtimePay: calculation.overtimePay,
                    leavePayments: calculation.leavePayments,
                    bonuses: calculation.bonuses,
                    grossPay: calculation.grossPay,
                    deductions: calculation.deductions as any,
                    totalDeductions: calculation.totalDeductions,
                    netPay: calculation.netPay,
                    status: PayrollStatus.CALCULATED,
                    calculatedBy: calculatedBy || ctx.user.id,
                    manualAdjustments: []
                }
            });

            return mapToPayrollRecord(payrollRecord);
        },
        {
            operationName: "createPayrollRecord",
            userId: ctx.user.id
        }
    );
}

/**
 * Update payroll record with manual adjustments
 */
export async function updatePayrollRecord(
    ctx: ServiceContext,
    payrollId: string,
    adjustments: ManualAdjustment[],
    updatedBy: string
): Promise<PayrollRecord> {
    return withServiceErrorHandling(
        async () => {
            const existingPayroll = await ctx.prisma.staffPayroll.findUnique({
                where: { id: payrollId }
            });

            if (!existingPayroll) {
                throw new PayrollError(
                    "Payroll record not found",
                    PayrollErrorCode.PAYROLL_NOT_FOUND,
                    { payrollId }
                );
            }

            if (existingPayroll.status === PayrollStatus.PAID) {
                throw new PayrollError(
                    "Cannot modify paid payroll",
                    PayrollErrorCode.CANNOT_MODIFY_APPROVED_PAYROLL,
                    { payrollId, status: existingPayroll.status }
                );
            }

            // Calculate adjustment totals
            const adjustmentTotal = adjustments.reduce((sum, adj) => {
                return sum + (adj.type === AdjustmentType.BONUS || adj.type === AdjustmentType.ALLOWANCE
                    ? adj.amount
                    : -adj.amount);
            }, 0);

            // Update net pay with adjustments
            const newNetPay = existingPayroll.netPay.toNumber() + adjustmentTotal;

            const updatedPayroll = await ctx.prisma.staffPayroll.update({
                where: { id: payrollId },
                data: {
                    manualAdjustments: adjustments as any,
                    netPay: newNetPay,
                    status: PayrollStatus.CALCULATED, // Reset to calculated if it was approved
                    updatedAt: new Date()
                }
            });

            return mapToPayrollRecord(updatedPayroll);
        },
        {
            operationName: "updatePayrollRecord",
            userId: ctx.user.id
        }
    );
}

/**
 * Approve payroll record
 */
export async function approvePayrollRecord(
    ctx: ServiceContext,
    payrollId: string,
    approvedBy: string
): Promise<PayrollRecord> {
    return withServiceErrorHandling(
        async () => {
            const payrollRecord = await ctx.prisma.staffPayroll.findUnique({
                where: { id: payrollId }
            });

            if (!payrollRecord) {
                throw new PayrollError(
                    "Payroll record not found",
                    PayrollErrorCode.PAYROLL_NOT_FOUND,
                    { payrollId }
                );
            }

            if (payrollRecord.status !== PayrollStatus.CALCULATED) {
                throw new PayrollError(
                    "Can only approve calculated payroll",
                    PayrollErrorCode.INVALID_PAYROLL_STATUS,
                    {
                        payrollId,
                        currentStatus: payrollRecord.status,
                        requiredStatus: PayrollStatus.CALCULATED
                    }
                );
            }

            const updatedPayroll = await ctx.prisma.staffPayroll.update({
                where: { id: payrollId },
                data: {
                    status: PayrollStatus.APPROVED,
                    approvedBy,
                    updatedAt: new Date()
                }
            });

            return mapToPayrollRecord(updatedPayroll);
        },
        {
            operationName: "approvePayrollRecord",
            userId: ctx.user.id
        }
    );
}

/**
 * Mark payroll as paid
 */
export async function markPayrollAsPaid(
    ctx: ServiceContext,
    payrollId: string,
    paidBy: string
): Promise<PayrollRecord> {
    return withServiceErrorHandling(
        async () => {
            const payrollRecord = await ctx.prisma.staffPayroll.findUnique({
                where: { id: payrollId }
            });

            if (!payrollRecord) {
                throw new PayrollError(
                    "Payroll record not found",
                    PayrollErrorCode.PAYROLL_NOT_FOUND,
                    { payrollId }
                );
            }

            if (payrollRecord.status !== PayrollStatus.APPROVED) {
                throw new PayrollError(
                    "Can only mark approved payroll as paid",
                    PayrollErrorCode.INVALID_PAYROLL_STATUS,
                    {
                        payrollId,
                        currentStatus: payrollRecord.status,
                        requiredStatus: PayrollStatus.APPROVED
                    }
                );
            }

            const updatedPayroll = await ctx.prisma.staffPayroll.update({
                where: { id: payrollId },
                data: {
                    status: PayrollStatus.PAID,
                    payDate: new Date(),
                    updatedAt: new Date()
                }
            });

            return mapToPayrollRecord(updatedPayroll);
        },
        {
            operationName: "markPayrollAsPaid",
            userId: ctx.user.id
        }
    );
}

/**
 * Get payroll records for a gym
 */
export async function getGymPayrollRecords(
    ctx: ServiceContext,
    gymId: string,
    filters: PayrollFilters = {},
    pagination: { limit: number; offset: number } = { limit: 50, offset: 0 }
): Promise<{ records: PayrollRecord[]; total: number }> {
    return withServiceErrorHandling(
        async () => {
            const whereClause: any = { gymId };

            if (filters.staffIds?.length) {
                whereClause.staffId = { in: filters.staffIds };
            }

            if (filters.status?.length) {
                whereClause.status = { in: filters.status };
            }

            if (filters.payPeriod) {
                whereClause.payPeriodStart = { gte: filters.payPeriod.start };
                whereClause.payPeriodEnd = { lte: filters.payPeriod.end };
            }

            if (filters.minAmount !== undefined) {
                whereClause.netPay = { gte: filters.minAmount };
            }

            if (filters.maxAmount !== undefined) {
                whereClause.netPay = {
                    ...whereClause.netPay,
                    lte: filters.maxAmount
                };
            }

            const [records, total] = await Promise.all([
                ctx.prisma.staffPayroll.findMany({
                    where: whereClause,
                    include: {
                        staff: {
                            include: { user: true }
                        }
                    },
                    orderBy: { payPeriodEnd: 'desc' },
                    skip: pagination.offset,
                    take: pagination.limit
                }),
                ctx.prisma.staffPayroll.count({ where: whereClause })
            ]);

            return {
                records: records.map(mapToPayrollRecord),
                total
            };
        },
        {
            operationName: "getGymPayrollRecords",
            userId: ctx.user.id
        }
    );
}

/**
 * Get payroll summary for a period
 */
export async function getPayrollSummary(
    ctx: ServiceContext,
    gymId: string,
    payPeriodStart: Date,
    payPeriodEnd: Date
): Promise<PayrollSummary> {
    return withServiceErrorHandling(
        async () => {
            const payrollRecords = await ctx.prisma.staffPayroll.findMany({
                where: {
                    gymId,
                    payPeriodStart: { gte: payPeriodStart },
                    payPeriodEnd: { lte: payPeriodEnd }
                }
            });

            const totalStaff = payrollRecords.length;
            const totalGrossPay = payrollRecords.reduce((sum, record) =>
                sum + record.grossPay.toNumber(), 0
            );
            const totalDeductions = payrollRecords.reduce((sum, record) =>
                sum + record.totalDeductions.toNumber(), 0
            );
            const totalNetPay = payrollRecords.reduce((sum, record) =>
                sum + record.netPay.toNumber(), 0
            );

            const recordCounts = {
                draft: payrollRecords.filter(r => r.status === PayrollStatus.DRAFT).length,
                calculated: payrollRecords.filter(r => r.status === PayrollStatus.CALCULATED).length,
                approved: payrollRecords.filter(r => r.status === PayrollStatus.APPROVED).length,
                paid: payrollRecords.filter(r => r.status === PayrollStatus.PAID).length,
                disputed: payrollRecords.filter(r => r.status === PayrollStatus.DISPUTED).length
            };

            return {
                gymId,
                payPeriod: {
                    start: payPeriodStart,
                    end: payPeriodEnd
                },
                totalStaff,
                totalGrossPay,
                totalDeductions,
                totalNetPay,
                status: recordCounts.paid === totalStaff ? PayrollStatus.PAID : PayrollStatus.CALCULATED,
                recordCounts,
                generatedAt: new Date()
            };
        },
        {
            operationName: "getPayrollSummary",
            userId: ctx.user.id
        }
    );
}

/**
 * Process bulk payroll operations
 */
export async function processBulkPayrollOperation(
    ctx: ServiceContext,
    operation: BulkPayrollOperation
): Promise<{ success: number; failed: number; errors: string[] }> {
    return withServiceErrorHandling(
        async () => {
            let success = 0;
            let failed = 0;
            const errors: string[] = [];

            for (const payrollId of operation.payrollIds) {
                try {
                    switch (operation.operation) {
                        case 'APPROVE':
                            await approvePayrollRecord(ctx, payrollId, operation.performedBy);
                            break;
                        case 'MARK_PAID':
                            await markPayrollAsPaid(ctx, payrollId, operation.performedBy);
                            break;
                        default:
                            throw new Error(`Unsupported operation: ${operation.operation}`);
                    }
                    success++;
                } catch (error) {
                    failed++;
                    errors.push(`Payroll ${payrollId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
                }
            }

            return { success, failed, errors };
        },
        {
            operationName: "processBulkPayrollOperation",
            userId: ctx.user.id
        }
    );
}

// Helper functions for payroll calculations

function calculateBasePay(
    employmentDetails: EmploymentDetails,
    attendanceRecords: any[],
    payPeriodStart: Date,
    payPeriodEnd: Date
): number {
    const { baseSalary, salaryType } = employmentDetails;

    switch (salaryType) {
        case SalaryType.MONTHLY:
            return baseSalary;

        case SalaryType.HOURLY:
            const totalRegularHours = attendanceRecords.reduce((sum, record) =>
                sum + (record.regularHours?.toNumber() || 0), 0
            );
            return totalRegularHours * baseSalary;

        case SalaryType.ANNUAL:
            const daysInPeriod = Math.ceil((payPeriodEnd.getTime() - payPeriodStart.getTime()) / (1000 * 60 * 60 * 24));
            const dailyRate = baseSalary / 365;
            return dailyRate * daysInPeriod;

        default:
            return baseSalary;
    }
}

function calculateOvertimePay(
    employmentDetails: EmploymentDetails,
    attendanceRecords: any[]
): number {
    const { baseSalary, salaryType, overtimeRate = 1.5 } = employmentDetails;

    const totalOvertimeHours = attendanceRecords.reduce((sum, record) =>
        sum + (record.overtimeHours?.toNumber() || 0), 0
    );

    if (totalOvertimeHours === 0) return 0;

    let hourlyRate: number;

    switch (salaryType) {
        case SalaryType.HOURLY:
            hourlyRate = baseSalary;
            break;
        case SalaryType.MONTHLY:
            hourlyRate = baseSalary / (employmentDetails.workingHours.regularHoursPerWeek * 4.33);
            break;
        case SalaryType.ANNUAL:
            hourlyRate = baseSalary / (employmentDetails.workingHours.regularHoursPerWeek * 52);
            break;
        default:
            hourlyRate = 0;
    }

    return totalOvertimeHours * hourlyRate * overtimeRate;
}

function calculateLeavePayments(
    employmentDetails: EmploymentDetails,
    attendanceRecords: any[]
): number {
    const paidLeaveRecords = attendanceRecords.filter(record =>
        record.attendanceStatus === AttendanceStatus.ON_LEAVE &&
        record.isApproved &&
        isPaidLeaveType(record.leaveType)
    );

    if (paidLeaveRecords.length === 0) return 0;

    const { baseSalary, salaryType } = employmentDetails;
    let dailyRate: number;

    switch (salaryType) {
        case SalaryType.MONTHLY:
            dailyRate = baseSalary / 30; // Approximate monthly to daily
            break;
        case SalaryType.ANNUAL:
            dailyRate = baseSalary / 365;
            break;
        case SalaryType.HOURLY:
            dailyRate = baseSalary * employmentDetails.workingHours.regularHoursPerDay;
            break;
        default:
            dailyRate = 0;
    }

    return paidLeaveRecords.length * dailyRate;
}

function calculateDeductions(
    employmentDetails: EmploymentDetails,
    grossPay: number,
    attendanceRecords: any[]
): PayrollDeduction[] {
    const deductions: PayrollDeduction[] = [];

    employmentDetails.deductionPolicies.forEach(policy => {
        if (!policy.isActive) return;

        let deductionAmount = 0;

        switch (policy.type) {
            case DeductionType.FIXED_AMOUNT:
                deductionAmount = policy.amount;
                break;
            case DeductionType.PERCENTAGE:
                deductionAmount = (grossPay * policy.amount) / 100;
                break;
            case DeductionType.LATE_PENALTY:
                const lateCount = attendanceRecords.filter(r =>
                    r.attendanceStatus === AttendanceStatus.LATE
                ).length;
                deductionAmount = lateCount * policy.amount;
                break;
            case DeductionType.ABSENCE_PENALTY:
                const absentCount = attendanceRecords.filter(r =>
                    r.attendanceStatus === AttendanceStatus.ABSENT
                ).length;
                deductionAmount = absentCount * policy.amount;
                break;
            default:
                deductionAmount = 0;
        }

        if (deductionAmount > 0) {
            deductions.push({
                policyId: policy.id,
                name: policy.name,
                type: policy.type,
                amount: deductionAmount,
                description: policy.description,
                calculationBase: policy.type === DeductionType.PERCENTAGE ? grossPay : undefined
            });
        }
    });

    return deductions;
}

function createPayrollBreakdown(
    employmentDetails: EmploymentDetails,
    attendanceRecords: any[],
    basePay: number,
    overtimePay: number,
    deductions: PayrollDeduction[]
): PayrollBreakdown {
    const regularHours = attendanceRecords.reduce((sum, record) =>
        sum + (record.regularHours?.toNumber() || 0), 0
    );
    const overtimeHours = attendanceRecords.reduce((sum, record) =>
        sum + (record.overtimeHours?.toNumber() || 0), 0
    );
    const paidLeaveHours = attendanceRecords
        .filter(r => r.attendanceStatus === AttendanceStatus.ON_LEAVE && r.isApproved)
        .length * employmentDetails.workingHours.regularHoursPerDay;

    const totalWorkingDays = attendanceRecords.filter(r =>
        [AttendanceStatus.PRESENT, AttendanceStatus.LATE, AttendanceStatus.EARLY_DEPARTURE]
            .includes(r.attendanceStatus)
    ).length;

    const totalLeaveDays = attendanceRecords.filter(r =>
        r.attendanceStatus === AttendanceStatus.ON_LEAVE
    ).length;

    const deductionBreakdown: { [key: string]: any } = {};
    deductions.forEach(deduction => {
        deductionBreakdown[deduction.name] = {
            amount: deduction.amount,
            type: deduction.type,
            description: deduction.description || ''
        };
    });

    return {
        regularHours,
        overtimeHours,
        paidLeaveHours,
        regularRate: employmentDetails.baseSalary,
        overtimeRate: employmentDetails.baseSalary * (employmentDetails.overtimeRate || 1.5),
        totalWorkingDays,
        totalLeaveDays,
        deductionBreakdown
    };
}

function isPaidLeaveType(leaveType: string): boolean {
    const paidLeaveTypes = [
        LeaveType.ANNUAL_LEAVE,
        LeaveType.SICK_LEAVE,
        LeaveType.MATERNITY_LEAVE,
        LeaveType.PATERNITY_LEAVE
    ];
    return paidLeaveTypes.includes(leaveType as LeaveType);
}

function mapToPayrollRecord(record: any): PayrollRecord {
    return {
        id: record.id,
        staffId: record.staffId,
        gymId: record.gymId,
        payPeriodStart: record.payPeriodStart,
        payPeriodEnd: record.payPeriodEnd,
        payDate: record.payDate,
        basePay: record.basePay.toNumber(),
        overtimePay: record.overtimePay.toNumber(),
        leavePayments: record.leavePayments.toNumber(),
        bonuses: record.bonuses.toNumber(),
        grossPay: record.grossPay.toNumber(),
        deductions: record.deductions as PayrollDeduction[],
        totalDeductions: record.totalDeductions.toNumber(),
        netPay: record.netPay.toNumber(),
        status: record.status as PayrollStatus,
        calculatedBy: record.calculatedBy,
        approvedBy: record.approvedBy,
        notes: record.notes,
        manualAdjustments: record.manualAdjustments as ManualAdjustment[],
        createdAt: record.createdAt,
        updatedAt: record.updatedAt
    };
}
