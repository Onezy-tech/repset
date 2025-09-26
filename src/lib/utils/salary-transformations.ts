/**
 * Salary Data Transformation Utilities
 * Functions to transform payroll records into display format for staff salary components
 */

import {
    AdjustmentType,
    ManualAdjustment,
    PayrollDeduction,
    PayrollRecord,
    PayrollStatus
} from '../../types/staff-payroll';
import { formatCurrency, formatDate, formatPercentage } from '../format-utils';

/**
 * Salary overview data structure for display
 */
export interface SalaryOverviewData {
    currentSalary: {
        value: string;
        period: string;
        icon: string;
        change: string;
        changeType: 'positive' | 'negative';
    };
    yearToDateEarnings: {
        value: string;
        period: string;
        icon: string;
        change: string;
        changeType: 'positive' | 'negative';
    };
    bonusesAndIncentives: {
        value: string;
        period: string;
        icon: string;
        change: string;
        changeType: 'positive' | 'negative';
    };
    deductions: {
        value: string;
        period: string;
        icon: string;
        change: string;
        changeType: 'positive' | 'negative';
    };
}

/**
 * Payroll history data structure for display
 */
export interface PayrollHistoryDisplayData {
    month: string;
    date: string;
    grossPay: number;
    deductions: number;
    netPay: number;
    status: string;
    payslipId: string;
    statusColor: string;
}

/**
 * Benefits data structure for display
 */
export interface BenefitsDisplayData {
    benefitTags: string[];
    employmentBenefits: {
        annualLeave: number;
        sickLeave: number;
        personalLeave?: number;
        paidHolidays: string[];
    };
    deductionBreakdown: {
        id: string;
        name: string;
        amount: string;
        type: string;
        description: string;
        calculationDetails?: string;
    }[];
}

/**
 * Salary statistics for trend analysis
 */
export interface SalaryStatistics {
    monthlyComparison: {
        current: number;
        previous: number;
        change: number;
        changePercentage: number;
        changeType: 'positive' | 'negative';
    };
    yearOverYearComparison: {
        current: number;
        previousYear: number;
        change: number;
        changePercentage: number;
        changeType: 'positive' | 'negative';
    };
    averageMonthlyEarnings: number;
    totalBonuses: number;
    totalDeductions: number;
}

/**
 * Transform employment details and payroll records into salary overview display format
 */
export function transformSalaryOverview(
    currentSalary: number,
    salaryType: 'HOURLY' | 'MONTHLY' | 'ANNUAL',
    payrollRecords: PayrollRecord[],
    previousPeriodRecords?: PayrollRecord[]
): SalaryOverviewData {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();

    // Calculate year-to-date earnings
    const ytdEarnings = payrollRecords
        .filter(record => record.payDate.getFullYear() === currentYear)
        .reduce((total, record) => total + record.netPay, 0);

    // Calculate bonuses and incentives for current year
    const bonuses = payrollRecords
        .filter(record => record.payDate.getFullYear() === currentYear)
        .reduce((total, record) => total + record.bonuses, 0);

    // Calculate current month deductions
    const currentMonthDeductions = payrollRecords
        .filter(record =>
            record.payDate.getFullYear() === currentYear &&
            record.payDate.getMonth() === currentMonth
        )
        .reduce((total, record) => total + record.totalDeductions, 0);

    // Calculate changes compared to previous period
    const previousYtdEarnings = previousPeriodRecords
        ? previousPeriodRecords.reduce((total, record) => total + record.netPay, 0)
        : 0;

    const previousBonuses = previousPeriodRecords
        ? previousPeriodRecords.reduce((total, record) => total + record.bonuses, 0)
        : 0;

    const previousDeductions = previousPeriodRecords
        ? previousPeriodRecords.reduce((total, record) => total + record.totalDeductions, 0)
        : 0;

    const ytdChange = calculatePercentageChange(ytdEarnings, previousYtdEarnings);
    const bonusChange = calculatePercentageChange(bonuses, previousBonuses);
    const deductionChange = calculatePercentageChange(currentMonthDeductions, previousDeductions);

    // Format salary period
    const salaryPeriod = salaryType === 'HOURLY' ? '/hour' :
        salaryType === 'MONTHLY' ? '/month' : '/year';

    return {
        currentSalary: {
            value: formatCurrency(currentSalary),
            period: salaryPeriod,
            icon: 'ri-money-dollar-circle-line',
            change: formatPercentage(Math.abs(5.2)), // Placeholder - would need historical salary data
            changeType: 'positive'
        },
        yearToDateEarnings: {
            value: formatCurrency(ytdEarnings),
            period: 'this year',
            icon: 'ri-line-chart-line',
            change: formatPercentage(Math.abs(ytdChange.percentage)),
            changeType: ytdChange.type
        },
        bonusesAndIncentives: {
            value: formatCurrency(bonuses),
            period: 'this year',
            icon: 'ri-gift-line',
            change: formatPercentage(Math.abs(bonusChange.percentage)),
            changeType: bonusChange.type
        },
        deductions: {
            value: formatCurrency(currentMonthDeductions),
            period: 'this month',
            icon: 'ri-subtract-line',
            change: formatPercentage(Math.abs(deductionChange.percentage)),
            changeType: deductionChange.type === 'positive' ? 'negative' : 'positive' // Inverted for deductions
        }
    };
}

/**
 * Transform payroll records into payroll history display format
 */
export function transformPayrollHistory(payrollRecords: PayrollRecord[]): PayrollHistoryDisplayData[] {
    return payrollRecords
        .sort((a, b) => b.payDate.getTime() - a.payDate.getTime()) // Sort by newest first
        .map(record => ({
            month: formatPayPeriod(record.payPeriodStart, record.payPeriodEnd),
            date: formatDate(record.payDate),
            grossPay: record.grossPay,
            deductions: record.totalDeductions,
            netPay: record.netPay,
            status: getPayrollStatusLabel(record.status),
            payslipId: generatePayslipId(record),
            statusColor: getPayrollStatusColor(record.status)
        }));
}

/**
 * Transform staff benefits and deduction policies into display format
 */
export function transformBenefitsData(
    benefitTags: string[],
    employmentBenefits: {
        annualLeave: number;
        sickLeave: number;
        personalLeave?: number;
        paidHolidays: string[];
    },
    deductionPolicies: {
        id: string;
        name: string;
        type: string;
        amount: number;
        description?: string;
        calculationBasis?: string;
    }[]
): BenefitsDisplayData {
    return {
        benefitTags,
        employmentBenefits,
        deductionBreakdown: deductionPolicies.map(policy => ({
            id: policy.id,
            name: policy.name,
            amount: formatDeductionAmount(policy.amount, policy.type),
            type: formatDeductionType(policy.type),
            description: policy.description || '',
            calculationDetails: policy.calculationBasis
                ? `Based on ${formatCurrency(parseFloat(policy.calculationBasis))}`
                : undefined
        }))
    };
}

/**
 * Calculate salary statistics and trends
 */
export function calculateSalaryStatistics(
    currentPeriodRecords: PayrollRecord[],
    previousPeriodRecords: PayrollRecord[],
    previousYearRecords: PayrollRecord[]
): SalaryStatistics {
    const currentTotal = currentPeriodRecords.reduce((sum, record) => sum + record.netPay, 0);
    const previousTotal = previousPeriodRecords.reduce((sum, record) => sum + record.netPay, 0);
    const previousYearTotal = previousYearRecords.reduce((sum, record) => sum + record.netPay, 0);

    const monthlyChange = calculatePercentageChange(currentTotal, previousTotal);
    const yearOverYearChange = calculatePercentageChange(currentTotal, previousYearTotal);

    const totalBonuses = currentPeriodRecords.reduce((sum, record) => sum + record.bonuses, 0);
    const totalDeductions = currentPeriodRecords.reduce((sum, record) => sum + record.totalDeductions, 0);

    // Calculate average monthly earnings (assuming monthly payroll)
    const averageMonthlyEarnings = currentPeriodRecords.length > 0
        ? currentTotal / currentPeriodRecords.length
        : 0;

    return {
        monthlyComparison: {
            current: currentTotal,
            previous: previousTotal,
            change: monthlyChange.absolute,
            changePercentage: monthlyChange.percentage,
            changeType: monthlyChange.type
        },
        yearOverYearComparison: {
            current: currentTotal,
            previousYear: previousYearTotal,
            change: yearOverYearChange.absolute,
            changePercentage: yearOverYearChange.percentage,
            changeType: yearOverYearChange.type
        },
        averageMonthlyEarnings,
        totalBonuses,
        totalDeductions
    };
}

/**
 * Format payroll deductions for display
 */
export function formatPayrollDeductions(deductions: PayrollDeduction[]): {
    name: string;
    amount: string;
    type: string;
    description: string;
}[] {
    return deductions.map(deduction => ({
        name: deduction.name,
        amount: formatCurrency(deduction.amount),
        type: formatDeductionType(deduction.type),
        description: deduction.description || ''
    }));
}

/**
 * Format manual adjustments for display
 */
export function formatManualAdjustments(adjustments: ManualAdjustment[]): {
    type: string;
    amount: string;
    reason: string;
    date: string;
    adjustedBy: string;
}[] {
    return adjustments.map(adjustment => ({
        type: formatAdjustmentType(adjustment.type),
        amount: formatCurrency(Math.abs(adjustment.amount)),
        reason: adjustment.reason,
        date: formatDate(adjustment.adjustedAt),
        adjustedBy: adjustment.adjustedBy
    }));
}

// Helper functions

/**
 * Calculate percentage change between two values
 */
function calculatePercentageChange(current: number, previous: number): {
    absolute: number;
    percentage: number;
    type: 'positive' | 'negative';
} {
    if (previous === 0) {
        return {
            absolute: current,
            percentage: current > 0 ? 100 : 0,
            type: current >= 0 ? 'positive' : 'negative'
        };
    }

    const absolute = current - previous;
    const percentage = Math.round((absolute / previous) * 100 * 10) / 10; // Round to 1 decimal

    return {
        absolute,
        percentage: Math.abs(percentage),
        type: absolute >= 0 ? 'positive' : 'negative'
    };
}

/**
 * Format pay period for display
 */
function formatPayPeriod(start: Date, end: Date): string {
    const startMonth = start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const endMonth = end.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    // If same month, just return the month
    if (startMonth === endMonth) {
        return startMonth;
    }

    // If different months, show range
    return `${start.toLocaleDateString('en-US', { month: 'short' })} - ${end.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
}

/**
 * Get payroll status label for display
 */
function getPayrollStatusLabel(status: PayrollStatus): string {
    const labels = {
        [PayrollStatus.DRAFT]: 'Draft',
        [PayrollStatus.CALCULATED]: 'Calculated',
        [PayrollStatus.APPROVED]: 'Approved',
        [PayrollStatus.PAID]: 'Paid',
        [PayrollStatus.DISPUTED]: 'Disputed'
    };

    return labels[status] || status;
}

/**
 * Get payroll status color for display
 */
function getPayrollStatusColor(status: PayrollStatus): string {
    const colors = {
        [PayrollStatus.DRAFT]: 'bg-gray-500/20 text-gray-400',
        [PayrollStatus.CALCULATED]: 'bg-blue-500/20 text-blue-400',
        [PayrollStatus.APPROVED]: 'bg-yellow-500/20 text-yellow-400',
        [PayrollStatus.PAID]: 'bg-green-500/20 text-green-400',
        [PayrollStatus.DISPUTED]: 'bg-red-500/20 text-red-400'
    };

    return colors[status] || 'bg-gray-500/20 text-gray-400';
}

/**
 * Generate payslip ID for display
 */
function generatePayslipId(record: PayrollRecord): string {
    const year = record.payDate.getFullYear();
    const month = String(record.payDate.getMonth() + 1).padStart(2, '0');
    const id = record.id.slice(-3); // Last 3 characters of record ID

    return `PS-${year}-${month}-${id}`;
}

/**
 * Format deduction amount based on type
 */
function formatDeductionAmount(amount: number, type: string): string {
    if (type === 'PERCENTAGE') {
        return `${amount}%`;
    }
    return formatCurrency(amount);
}

/**
 * Format deduction type for display
 */
function formatDeductionType(type: string): string {
    const typeLabels: Record<string, string> = {
        'FIXED': 'Fixed Amount',
        'PERCENTAGE': 'Percentage',
        'TAX': 'Tax',
        'INSURANCE': 'Insurance',
        'RETIREMENT': 'Retirement',
        'OTHER': 'Other'
    };

    return typeLabels[type] || type;
}

/**
 * Format adjustment type for display
 */
function formatAdjustmentType(type: AdjustmentType): string {
    const typeLabels = {
        [AdjustmentType.BONUS]: 'Bonus',
        [AdjustmentType.PENALTY]: 'Penalty',
        [AdjustmentType.ALLOWANCE]: 'Allowance',
        [AdjustmentType.CORRECTION]: 'Correction'
    };

    return typeLabels[type] || type;
}

/**
 * Filter payroll records by date range
 */
export function filterPayrollByDateRange(
    records: PayrollRecord[],
    startDate: Date,
    endDate: Date
): PayrollRecord[] {
    return records.filter(record =>
        record.payDate >= startDate && record.payDate <= endDate
    );
}

/**
 * Get current month payroll records
 */
export function getCurrentMonthPayroll(records: PayrollRecord[]): PayrollRecord[] {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    return filterPayrollByDateRange(records, startOfMonth, endOfMonth);
}

/**
 * Get previous month payroll records
 */
export function getPreviousMonthPayroll(records: PayrollRecord[]): PayrollRecord[] {
    const now = new Date();
    const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    return filterPayrollByDateRange(records, startOfPrevMonth, endOfPrevMonth);
}

/**
 * Get year-to-date payroll records
 */
export function getYearToDatePayroll(records: PayrollRecord[]): PayrollRecord[] {
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    return filterPayrollByDateRange(records, startOfYear, now);
}