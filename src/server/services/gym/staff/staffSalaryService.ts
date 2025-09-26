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

                // Get year-to-date payroll records with timeout
                const ytdPayrolls = await Promise.race([
                    ctx.prisma.staffPayroll.findMany({
                        where: {
                            staffId,
                            gymId,
                            payPeriodStart: { gte: yearStart },
                            payPeriodEnd: { lte: yearEnd },
                            status: { in: [PayrollStatus.APPROVED, PayrollStatus.PAID] }
                        },
                        orderBy: { payPeriodEnd: 'desc' }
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
                    ctx.prisma.staffPayroll.findMany({
                        where: {
                            staffId,
                            gymId,
                            payPeriodStart: { gte: prevYearStart },
                            payPeriodEnd: { lte: prevYearEnd },
                            status: { in: [PayrollStatus.APPROVED, PayrollStatus.PAID] }
                        }
                    }),
                    new Promise((_, reject) =>
                        setTimeout(() => reject(new Error('Database query timeout')), 10000)
                    )
                ]) as any[];

                console.log('Payroll records found:', { ytd: ytdPayrolls.length, prevYear: prevYearPayrolls.length });

                // Calculate year-to-date totals (handle empty arrays)
                const ytdTotal = ytdPayrolls?.reduce((sum, record) => sum + (record.netPay?.toNumber() || 0), 0) || 0;
                const ytdBonuses = ytdPayrolls?.reduce((sum, record) => sum + (record.bonuses?.toNumber() || 0), 0) || 0;
                const ytdDeductions = ytdPayrolls?.reduce((sum, record) => sum + (record.totalDeductions?.toNumber() || 0), 0) || 0;

                // Calculate previous year totals for comparison (handle empty arrays)
                const prevYearTotal = prevYearPayrolls?.reduce((sum, record) => sum + (record.netPay?.toNumber() || 0), 0) || 0;
                const prevYearBonuses = prevYearPayrolls?.reduce((sum, record) => sum + (record.bonuses?.toNumber() || 0), 0) || 0;
                const prevYearDeductions = prevYearPayrolls?.reduce((sum, record) => sum + (record.totalDeductions?.toNumber() || 0), 0) || 0;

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

                // Build where clause
                const whereClause: any = {
                    staffId,
                    gymId
                };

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

                // Get payroll records
                const [records, total] = await Promise.all([
                    ctx.prisma.staffPayroll.findMany({
                        where: whereClause,
                        orderBy: { payPeriodEnd: 'desc' },
                        skip: pagination.offset,
                        take: pagination.limit
                    }),
                    ctx.prisma.staffPayroll.count({ where: whereClause })
                ]);

                // Map to PayrollRecord format
                const mappedRecords: PayrollRecord[] = records.map(record => ({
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
                    deductions: (record.deductions as any) || [],
                    totalDeductions: record.totalDeductions.toNumber(),
                    netPay: record.netPay.toNumber(),
                    status: record.status as PayrollStatus,
                    calculatedBy: record.calculatedBy || undefined,
                    approvedBy: record.approvedBy || undefined,
                    notes: record.notes || undefined,
                    manualAdjustments: record.manualAdjustments as any,
                    createdAt: record.createdAt,
                    updatedAt: record.updatedAt
                }));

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

                // Get payroll records for current and previous months
                const [currentMonthPayroll, previousMonthPayroll, ytdPayrolls] = await Promise.all([
                    ctx.prisma.staffPayroll.findFirst({
                        where: {
                            staffId,
                            gymId,
                            payPeriodStart: { gte: currentMonthStart },
                            payPeriodEnd: { lte: currentMonthEnd },
                            status: { in: [PayrollStatus.APPROVED, PayrollStatus.PAID] }
                        }
                    }),
                    ctx.prisma.staffPayroll.findFirst({
                        where: {
                            staffId,
                            gymId,
                            payPeriodStart: { gte: previousMonth },
                            payPeriodEnd: { lte: previousMonthEnd },
                            status: { in: [PayrollStatus.APPROVED, PayrollStatus.PAID] }
                        }
                    }),
                    ctx.prisma.staffPayroll.findMany({
                        where: {
                            staffId,
                            gymId,
                            payPeriodStart: { gte: period.start },
                            payPeriodEnd: { lte: period.end },
                            status: { in: [PayrollStatus.APPROVED, PayrollStatus.PAID] }
                        }
                    })
                ]);

                // Calculate current month stats
                const currentMonthStats = {
                    grossPay: currentMonthPayroll?.grossPay.toNumber() || 0,
                    netPay: currentMonthPayroll?.netPay.toNumber() || 0,
                    deductions: currentMonthPayroll?.totalDeductions.toNumber() || 0
                };

                // Calculate previous month stats
                const previousMonthStats = {
                    grossPay: previousMonthPayroll?.grossPay.toNumber() || 0,
                    netPay: previousMonthPayroll?.netPay.toNumber() || 0,
                    deductions: previousMonthPayroll?.totalDeductions.toNumber() || 0
                };

                // Calculate year-to-date stats
                const ytdTotalGross = ytdPayrolls.reduce((sum, record) => sum + record.grossPay.toNumber(), 0);
                const ytdTotalNet = ytdPayrolls.reduce((sum, record) => sum + record.netPay.toNumber(), 0);
                const ytdTotalDeductions = ytdPayrolls.reduce((sum, record) => sum + record.totalDeductions.toNumber(), 0);
                const averageMonthly = ytdPayrolls.length > 0 ? ytdTotalNet / ytdPayrolls.length : 0;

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