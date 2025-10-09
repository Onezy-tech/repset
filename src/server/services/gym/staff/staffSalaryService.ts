/**
 * Staff Salary Service
 * Provides salary information, payroll history, and benefits data for staff members
 * Integrates with existing payroll and staff profile services
 */

import { EmploymentDetails } from "../../../../types/enhanced-staff";
import { ServiceContext } from "../../../../types/service";
import {
    StaffErrorCode,
    StaffManagementError
} from "../../../../types/staff-errors";
import {
    PayrollFilters,
    PayrollRecord,
    PayrollStatus
} from "../../../../types/staff-payroll";
import { SalaryType } from "../../../../types/staff-roles";
import { withServiceErrorHandling } from "../../../utils/errorHandling";
import { createPayslipPDFService } from "./payslipPdfService";

/**
 * Salary overview data structure
 */
export interface SalaryOverview {
    currentSalary: {
        amount: number;
        type: SalaryType;
        currency: string;
        period: string;
    };
    yearToDateEarnings: {
        total: number;
        change: number;
        changeType: 'positive' | 'negative' | 'neutral';
    };
    bonusesAndIncentives: {
        total: number;
        change: number;
        changeType: 'positive' | 'negative' | 'neutral';
    };
    deductions: {
        total: number;
        change: number;
        changeType: 'positive' | 'negative' | 'neutral';
    };
}

/**
 * Staff benefits data structure
 */
export interface StaffBenefits {
    employmentBenefits: {
        annualLeave: number;
        sickLeave: number;
        personalLeave?: number;
        paidHolidays: string[];
    };
    benefitTags: string[];
    deductionPolicies: {
        id: string;
        name: string;
        type: string;
        amount: number;
        description?: string;
        calculationBasis?: string;
    }[];
}

/**
 * Salary statistics data structure
 */
export interface SalaryStats {
    currentMonth: {
        grossPay: number;
        netPay: number;
        deductions: number;
    };
    previousMonth: {
        grossPay: number;
        netPay: number;
        deductions: number;
    };
    yearToDate: {
        totalGross: number;
        totalNet: number;
        totalDeductions: number;
        averageMonthly: number;
    };
    trends: {
        grossPayChange: number;
        netPayChange: number;
        deductionsChange: number;
    };
}

/**
 * Time period for salary statistics
 */
export interface TimePeriod {
    start: Date;
    end: Date;
}

/**
 * Staff Salary Service Class
 */
export class StaffSalaryService {
    /**
     * Get salary overview for a staff member
     */
    async getStaffSalaryOverview(
        ctx: ServiceContext,
        staffId: string,
        gymId: string
    ): Promise<SalaryOverview> {
        return withServiceErrorHandling(
            async () => {
                console.log('getStaffSalaryOverview called with:', { staffId, gymId });

                // Get staff profile with employment details - simplified since validation is done in router
                const staffProfile = await ctx.prisma.staffProfile.findUnique({
                    where: { id: staffId },
                    include: { user: true }
                });

                console.log('Staff profile found:', !!staffProfile);

                if (!staffProfile) {
                    throw new StaffManagementError(
                        "Staff member not found",
                        StaffErrorCode.STAFF_NOT_FOUND,
                        { staffId }
                    );
                }

                const employmentDetails = staffProfile.employmentDetails as unknown as EmploymentDetails;

                // Provide default employment details if missing
                const safeEmploymentDetails = employmentDetails || {
                    baseSalary: 0,
                    salaryType: 'MONTHLY' as any,
                    currency: 'USD',
                    annualLeaveEntitlement: 20,
                    sickLeaveEntitlement: 10,
                    personalLeaveEntitlement: 5,
                    paidHolidays: [],
                    benefits: [],
                    deductionPolicies: []
                };

                // Get current year date range
                const currentYear = new Date().getFullYear();
                const yearStart = new Date(currentYear, 0, 1);
                const yearEnd = new Date(currentYear, 11, 31);

                // Get year-to-date payment records with timeout
                const ytdPayrolls = await Promise.race([
                    ctx.prisma.staffPaymentRecord.findMany({
                        where: {
                            staffId,
                            gymId,
                            paymentDate: { gte: yearStart, lte: yearEnd }
                        },
                        orderBy: { paymentDate: 'desc' }
                    }),
                    new Promise((_, reject) =>
                        setTimeout(() => reject(new Error('Database query timeout')), 10000)
                    )
                ]) as any[];

                // Get previous year data for comparison
                const previousYear = currentYear - 1;
                const prevYearStart = new Date(previousYear, 0, 1);
                const prevYearEnd = new Date(previousYear, 11, 31);

                const prevYearPayrolls = await Promise.race([
                    ctx.prisma.staffPaymentRecord.findMany({
                        where: {
                            staffId,
                            gymId,
                            paymentDate: { gte: prevYearStart, lte: prevYearEnd }
                        }
                    }),
                    new Promise((_, reject) =>
                        setTimeout(() => reject(new Error('Database query timeout')), 10000)
                    )
                ]) as any[];

                console.log('Payroll records found:', { ytd: ytdPayrolls.length, prevYear: prevYearPayrolls.length });

                // Calculate year-to-date totals (handle empty arrays)
                // Since we don't have payment types, we'll treat all payments as salary
                const ytdTotal = ytdPayrolls?.reduce((sum, record) => sum + (record.amount?.toNumber() || 0), 0) || 0;
                const ytdBonuses = 0; // No bonus tracking in current schema
                const ytdDeductions = 0; // No deduction tracking in current schema

                // Calculate previous year totals for comparison (handle empty arrays)
                const prevYearTotal = prevYearPayrolls?.reduce((sum, record) => sum + (record.amount?.toNumber() || 0), 0) || 0;
                const prevYearBonuses = 0; // No bonus tracking in current schema
                const prevYearDeductions = 0; // No deduction tracking in current schema

                // Calculate changes
                const earningsChange = this.calculatePercentageChange(ytdTotal, prevYearTotal);
                const bonusesChange = this.calculatePercentageChange(ytdBonuses, prevYearBonuses);
                const deductionsChange = this.calculatePercentageChange(ytdDeductions, prevYearDeductions);

                console.log('Salary overview calculation completed');

                return {
                    currentSalary: {
                        amount: safeEmploymentDetails.baseSalary,
                        type: safeEmploymentDetails.salaryType,
                        currency: safeEmploymentDetails.currency,
                        period: this.getSalaryPeriodLabel(safeEmploymentDetails.salaryType)
                    },
                    yearToDateEarnings: {
                        total: ytdTotal,
                        change: earningsChange,
                        changeType: this.getChangeType(earningsChange)
                    },
                    bonusesAndIncentives: {
                        total: ytdBonuses,
                        change: bonusesChange,
                        changeType: this.getChangeType(bonusesChange)
                    },
                    deductions: {
                        total: ytdDeductions,
                        change: deductionsChange,
                        changeType: this.getChangeType(deductionsChange)
                    }
                };
            },
            {
                operationName: "getStaffSalaryOverview",
                userId: ctx.user.id
            }
        );
    }

    /**
     * Get payroll history for a staff member
     */
    async getStaffPayrollHistory(
        ctx: ServiceContext,
        staffId: string,
        gymId: string,
        filters: PayrollFilters = {},
        pagination: { limit: number; offset: number } = { limit: 50, offset: 0 }
    ): Promise<{ records: PayrollRecord[]; total: number }> {
        return withServiceErrorHandling(
            async () => {
                // Staff access validation is done in router, so we can proceed directly

                // Build where clause for payment records
                const whereClause: any = {
                    staffId,
                    gymId
                };

                if (filters.payPeriod) {
                    whereClause.createdAt = {
                        gte: filters.payPeriod.start,
                        lte: filters.payPeriod.end
                    };
                }

                if (filters.minAmount !== undefined) {
                    whereClause.amount = { gte: filters.minAmount };
                }

                if (filters.maxAmount !== undefined) {
                    whereClause.amount = {
                        ...whereClause.amount,
                        lte: filters.maxAmount
                    };
                }

                // Get payment records
                const [records, total] = await Promise.all([
                    ctx.prisma.staffPaymentRecord.findMany({
                        where: whereClause,
                        orderBy: { paymentDate: 'desc' },
                        skip: pagination.offset,
                        take: pagination.limit
                    }),
                    ctx.prisma.staffPaymentRecord.count({ where: whereClause })
                ]);

                // Map payment records to PayrollRecord format
                const mappedRecords: PayrollRecord[] = records.map(record => {
                    const payDate = record.paymentDate;
                    const amount = record.amount.toNumber();

                    return {
                        id: record.id,
                        staffId: record.staffId,
                        gymId: record.gymId,
                        payPeriodStart: new Date(payDate.getFullYear(), payDate.getMonth(), 1),
                        payPeriodEnd: new Date(payDate.getFullYear(), payDate.getMonth() + 1, 0),
                        payDate: payDate,
                        basePay: amount, // Treat all payments as base pay
                        overtimePay: 0,
                        leavePayments: 0,
                        bonuses: 0,
                        grossPay: amount,
                        deductions: [], // No deductions in current schema
                        totalDeductions: 0,
                        netPay: amount,
                        status: 'PAID' as PayrollStatus,
                        calculatedBy: undefined,
                        approvedBy: undefined,
                        notes: record.notes || undefined,
                        manualAdjustments: [],
                        createdAt: record.createdAt,
                        updatedAt: record.updatedAt
                    };
                });

                return {
                    records: mappedRecords,
                    total
                };
            },
            {
                operationName: "getStaffPayrollHistory",
                userId: ctx.user.id
            }
        );
    }

    /**
     * Get staff benefits information
     */
    async getStaffBenefits(
        ctx: ServiceContext,
        staffId: string,
        gymId: string
    ): Promise<StaffBenefits> {
        return withServiceErrorHandling(
            async () => {
                // Get staff profile with employment details - validation done in router
                const staffProfile = await ctx.prisma.staffProfile.findUnique({
                    where: { id: staffId },
                    include: { user: true }
                });

                if (!staffProfile) {
                    throw new StaffManagementError(
                        "Staff member not found",
                        StaffErrorCode.STAFF_NOT_FOUND,
                        { staffId }
                    );
                }

                const employmentDetails = staffProfile.employmentDetails as unknown as EmploymentDetails;

                // Provide default employment details if missing
                const safeEmploymentDetails = employmentDetails || {
                    baseSalary: 0,
                    salaryType: 'MONTHLY' as any,
                    currency: 'USD',
                    annualLeaveEntitlement: 20,
                    sickLeaveEntitlement: 10,
                    personalLeaveEntitlement: 5,
                    paidHolidays: [],
                    benefits: [],
                    deductionPolicies: []
                };

                return {
                    employmentBenefits: {
                        annualLeave: safeEmploymentDetails.annualLeaveEntitlement,
                        sickLeave: safeEmploymentDetails.sickLeaveEntitlement,
                        personalLeave: safeEmploymentDetails.personalLeaveEntitlement,
                        paidHolidays: safeEmploymentDetails.paidHolidays
                    },
                    benefitTags: safeEmploymentDetails.benefits || [],
                    deductionPolicies: (safeEmploymentDetails.deductionPolicies || []).map(policy => ({
                        id: policy.id,
                        name: policy.name,
                        type: policy.type,
                        amount: policy.amount,
                        description: policy.description,
                        calculationBasis: policy.type === 'PERCENTAGE' ? 'Gross Pay' : 'Fixed Amount'
                    }))
                };
            },
            {
                operationName: "getStaffBenefits",
                userId: ctx.user.id
            }
        );
    }

    /**
     * Get salary statistics for a staff member
     */
    async getStaffSalaryStats(
        ctx: ServiceContext,
        staffId: string,
        gymId: string,
        period: TimePeriod
    ): Promise<SalaryStats> {
        return withServiceErrorHandling(
            async () => {
                // Staff access validation is done in router

                // Get current month data
                const currentMonth = new Date();
                const currentMonthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
                const currentMonthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

                // Get previous month data
                const previousMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
                const previousMonthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 0);

                // Get payment records for current and previous months
                const [currentMonthPayments, previousMonthPayments, ytdPayments] = await Promise.all([
                    ctx.prisma.staffPaymentRecord.findMany({
                        where: {
                            staffId,
                            gymId,
                            paymentDate: { gte: currentMonthStart, lte: currentMonthEnd }
                        }
                    }),
                    ctx.prisma.staffPaymentRecord.findMany({
                        where: {
                            staffId,
                            gymId,
                            paymentDate: { gte: previousMonth, lte: previousMonthEnd }
                        }
                    }),
                    ctx.prisma.staffPaymentRecord.findMany({
                        where: {
                            staffId,
                            gymId,
                            paymentDate: { gte: period.start, lte: period.end }
                        }
                    })
                ]);

                // Calculate current month stats from payment records
                const currentMonthTotal = currentMonthPayments.reduce((sum, record) => {
                    return sum + record.amount.toNumber();
                }, 0);

                const currentMonthStats = {
                    grossPay: currentMonthTotal,
                    netPay: currentMonthTotal,
                    deductions: 0 // No deductions in current schema
                };

                // Calculate previous month stats from payment records
                const previousMonthTotal = previousMonthPayments.reduce((sum, record) => {
                    return sum + record.amount.toNumber();
                }, 0);

                const previousMonthStats = {
                    grossPay: previousMonthTotal,
                    netPay: previousMonthTotal,
                    deductions: 0 // No deductions in current schema
                };

                // Calculate year-to-date stats
                const ytdTotalNet = ytdPayments.reduce((sum, record) => {
                    return sum + record.amount.toNumber();
                }, 0);
                const ytdTotalDeductions = 0; // No deductions in current schema
                const ytdTotalGross = ytdTotalNet;
                const averageMonthly = ytdPayments.length > 0 ? ytdTotalNet / Math.max(1, new Date().getMonth() + 1) : 0;

                // Calculate trends
                const grossPayChange = this.calculatePercentageChange(
                    currentMonthStats.grossPay,
                    previousMonthStats.grossPay
                );
                const netPayChange = this.calculatePercentageChange(
                    currentMonthStats.netPay,
                    previousMonthStats.netPay
                );
                const deductionsChange = this.calculatePercentageChange(
                    currentMonthStats.deductions,
                    previousMonthStats.deductions
                );

                return {
                    currentMonth: currentMonthStats,
                    previousMonth: previousMonthStats,
                    yearToDate: {
                        totalGross: ytdTotalGross,
                        totalNet: ytdTotalNet,
                        totalDeductions: ytdTotalDeductions,
                        averageMonthly
                    },
                    trends: {
                        grossPayChange,
                        netPayChange,
                        deductionsChange
                    }
                };
            },
            {
                operationName: "getStaffSalaryStats",
                userId: ctx.user.id
            }
        );
    }

    /**
     * Generate payslip PDF for a specific payroll record
     */
    async generatePayslip(
        ctx: ServiceContext,
        staffId: string,
        payrollId: string
    ): Promise<{ payslipUrl: string; payslipData: any }> {
        return withServiceErrorHandling(
            async () => {
                // Get payroll record with all necessary data
                const payrollRecord = await ctx.prisma.staffPayroll.findUnique({
                    where: { id: payrollId },
                    include: {
                        staff: {
                            include: { user: true }
                        },
                        gym: true
                    }
                });

                if (!payrollRecord) {
                    throw new StaffManagementError(
                        "Payroll record not found",
                        StaffErrorCode.STAFF_NOT_FOUND,
                        { payrollId }
                    );
                }

                // Verify staff access
                if (payrollRecord.staffId !== staffId) {
                    throw new StaffManagementError(
                        "Access denied to payroll record",
                        StaffErrorCode.ACCESS_DENIED,
                        { staffId, payrollId }
                    );
                }

                // Convert to PayrollRecord format for PDF service
                const mappedRecord: PayrollRecord = {
                    id: payrollRecord.id,
                    staffId: payrollRecord.staffId,
                    gymId: payrollRecord.gymId,
                    payPeriodStart: payrollRecord.payPeriodStart,
                    payPeriodEnd: payrollRecord.payPeriodEnd,
                    payDate: payrollRecord.payDate,
                    basePay: payrollRecord.basePay.toNumber(),
                    overtimePay: payrollRecord.overtimePay.toNumber(),
                    leavePayments: payrollRecord.leavePayments.toNumber(),
                    bonuses: payrollRecord.bonuses.toNumber(),
                    grossPay: payrollRecord.grossPay.toNumber(),
                    deductions: (payrollRecord.deductions as any) || [],
                    totalDeductions: payrollRecord.totalDeductions.toNumber(),
                    netPay: payrollRecord.netPay.toNumber(),
                    status: payrollRecord.status as PayrollStatus,
                    calculatedBy: payrollRecord.calculatedBy || undefined,
                    approvedBy: payrollRecord.approvedBy || undefined,
                    notes: payrollRecord.notes || undefined,
                    manualAdjustments: payrollRecord.manualAdjustments as any,
                    createdAt: payrollRecord.createdAt,
                    updatedAt: payrollRecord.updatedAt
                };

                // Use the dedicated PDF service
                const pdfService = createPayslipPDFService(ctx.prisma);
                const pdfResult = await pdfService.generatePayslipPDF(
                    mappedRecord,
                    payrollRecord.staff,
                    payrollRecord.gym
                );

                // Prepare payslip data for response
                const payslipData = {
                    staff: {
                        name: payrollRecord.staff.user.name,
                        email: payrollRecord.staff.user.email,
                        employeeId: payrollRecord.staff.employeeId
                    },
                    payPeriod: {
                        start: payrollRecord.payPeriodStart,
                        end: payrollRecord.payPeriodEnd
                    },
                    payDate: payrollRecord.payDate,
                    earnings: {
                        basePay: mappedRecord.basePay,
                        overtimePay: mappedRecord.overtimePay,
                        leavePayments: mappedRecord.leavePayments,
                        bonuses: mappedRecord.bonuses,
                        grossPay: mappedRecord.grossPay
                    },
                    deductions: mappedRecord.deductions,
                    totalDeductions: mappedRecord.totalDeductions,
                    netPay: mappedRecord.netPay,
                    employmentDetails: {
                        baseSalary: (payrollRecord.staff.employmentDetails as unknown as EmploymentDetails)?.baseSalary || 0,
                        salaryType: (payrollRecord.staff.employmentDetails as unknown as EmploymentDetails)?.salaryType || 'MONTHLY',
                        currency: (payrollRecord.staff.employmentDetails as unknown as EmploymentDetails)?.currency || 'USD'
                    }
                };

                return {
                    payslipUrl: pdfResult.pdfUrl,
                    payslipData
                };
            },
            {
                operationName: "generatePayslip",
                userId: ctx.user.id
            }
        );
    }

    // Private helper methods

    /**
     * Get staff profile with validation
     */
    private async getStaffProfileWithValidation(
        ctx: ServiceContext,
        staffId: string,
        gymId: string
    ) {
        const staffProfile = await ctx.prisma.staffProfile.findUnique({
            where: { id: staffId },
            include: { user: true }
        });

        if (!staffProfile) {
            throw new StaffManagementError(
                "Staff member not found",
                StaffErrorCode.STAFF_NOT_FOUND,
                { staffId }
            );
        }

        // Verify gym access
        const userRole = await ctx.prisma.userRole.findFirst({
            where: {
                userId: staffProfile.userId,
                gymId,
                role: { in: ['STAFF', 'ADMIN'] }
            }
        });

        if (!userRole) {
            throw new StaffManagementError(
                "Staff member does not belong to this gym",
                StaffErrorCode.ACCESS_DENIED,
                { staffId, gymId }
            );
        }

        const employmentDetails = staffProfile.employmentDetails as unknown as EmploymentDetails;
        if (!employmentDetails) {
            throw new StaffManagementError(
                "Missing employment details for staff member",
                StaffErrorCode.MISSING_EMPLOYMENT_DETAILS,
                { staffId }
            );
        }

        return staffProfile;
    }

    /**
     * Calculate percentage change between two values
     */
    private calculatePercentageChange(current: number, previous: number): number {
        if (previous === 0) {
            return current > 0 ? 100 : 0;
        }
        return ((current - previous) / previous) * 100;
    }

    /**
     * Get change type based on percentage change
     */
    private getChangeType(change: number): 'positive' | 'negative' | 'neutral' {
        if (change > 0) return 'positive';
        if (change < 0) return 'negative';
        return 'neutral';
    }

    /**
     * Get salary period label based on salary type
     */
    private getSalaryPeriodLabel(salaryType: SalaryType): string {
        switch (salaryType) {
            case SalaryType.HOURLY:
                return 'per hour';
            case SalaryType.MONTHLY:
                return 'per month';
            case SalaryType.ANNUAL:
                return 'per year';
            default:
                return 'per month';
        }
    }
}

// Export singleton instance
export const staffSalaryService = new StaffSalaryService();