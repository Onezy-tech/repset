/**
 * Staff Payroll Management Types
 * Comprehensive interfaces for payroll calculation, deductions, and payment processing
 */

import { DeductionType } from './staff-roles';

/**
 * Payroll record for staff members
 */
export interface PayrollRecord {
    id: string;
    staffId: string;
    gymId: string;

    // Period Information
    payPeriodStart: Date;
    payPeriodEnd: Date;
    payDate: Date;

    // Calculated Amounts
    basePay: number;
    overtimePay: number;
    leavePayments: number;
    bonuses: number;
    grossPay: number;

    // Deductions
    deductions: PayrollDeduction[];
    totalDeductions: number;

    // Final Amount
    netPay: number;

    // Status
    status: PayrollStatus;

    // Metadata
    calculatedBy?: string; // System or admin ID
    approvedBy?: string;
    notes?: string;

    // Manual Adjustments
    manualAdjustments: ManualAdjustment[];

    createdAt: Date;
    updatedAt: Date;
}

/**
 * Payroll status enumeration
 */
export enum PayrollStatus {
    DRAFT = 'DRAFT',
    CALCULATED = 'CALCULATED',
    APPROVED = 'APPROVED',
    PAID = 'PAID',
    DISPUTED = 'DISPUTED'
}

export const PAYROLL_STATUS_LABELS: Record<PayrollStatus, string> = {
    [PayrollStatus.DRAFT]: 'Draft',
    [PayrollStatus.CALCULATED]: 'Calculated',
    [PayrollStatus.APPROVED]: 'Approved',
    [PayrollStatus.PAID]: 'Paid',
    [PayrollStatus.DISPUTED]: 'Disputed'
};

/**
 * Payroll deduction details
 */
export interface PayrollDeduction {
    policyId: string;
    name: string;
    type: DeductionType;
    amount: number;
    description?: string;
    calculationBase?: number; // Base amount for percentage calculations
}

/**
 * Manual payroll adjustment
 */
export interface ManualAdjustment {
    id: string;
    type: AdjustmentType;
    amount: number;
    reason: string;
    adjustedBy: string;
    adjustedAt: Date;
}

/**
 * Adjustment type enumeration
 */
export enum AdjustmentType {
    BONUS = 'BONUS',
    PENALTY = 'PENALTY',
    ALLOWANCE = 'ALLOWANCE',
    CORRECTION = 'CORRECTION'
}

export const ADJUSTMENT_TYPE_LABELS: Record<AdjustmentType, string> = {
    [AdjustmentType.BONUS]: 'Bonus',
    [AdjustmentType.PENALTY]: 'Penalty',
    [AdjustmentType.ALLOWANCE]: 'Allowance',
    [AdjustmentType.CORRECTION]: 'Correction'
};

/**
 * Payroll calculation input data
 */
export interface PayrollCalculationInput {
    staffId: string;
    payPeriodStart: Date;
    payPeriodEnd: Date;
    attendanceRecords: {
        date: Date;
        regularHours: number;
        overtimeHours: number;
        leaveType?: string;
        isPaidLeave: boolean;
    }[];
    manualAdjustments?: ManualAdjustment[];
}

/**
 * Payroll calculation result
 */
export interface PayrollCalculationResult {
    basePay: number;
    overtimePay: number;
    leavePayments: number;
    bonuses: number;
    grossPay: number;
    deductions: PayrollDeduction[];
    totalDeductions: number;
    netPay: number;
    breakdown: PayrollBreakdown;
}

/**
 * Detailed payroll breakdown
 */
export interface PayrollBreakdown {
    regularHours: number;
    overtimeHours: number;
    paidLeaveHours: number;
    regularRate: number;
    overtimeRate: number;
    totalWorkingDays: number;
    totalLeaveDays: number;
    deductionBreakdown: {
        [key: string]: {
            amount: number;
            type: DeductionType;
            description: string;
        };
    };
}

/**
 * Payroll summary for a period
 */
export interface PayrollSummary {
    [x: string]: any;
    gymId: string;
    payPeriod: {
        start: Date;
        end: Date;
    };
    totalStaff: number;
    totalGrossPay: number;
    totalDeductions: number;
    totalNetPay: number;
    status: PayrollStatus;
    recordCounts: {
        draft: number;
        calculated: number;
        approved: number;
        paid: number;
        disputed: number;
    };
    generatedAt: Date;
}

/**
 * Payroll filters for queries
 */
export interface PayrollFilters {
    staffIds?: string[];
    payPeriod?: {
        start: Date;
        end: Date;
    };
    status?: PayrollStatus[];
    minAmount?: number;
    maxAmount?: number;
}

/**
 * Bulk payroll operation data
 */
export interface BulkPayrollOperation {
    operation: 'CALCULATE' | 'APPROVE' | 'MARK_PAID';
    payrollIds: string[];
    performedBy: string;
    notes?: string;
}

/**
 * Payroll export data
 */
export interface PayrollExportData {
    format: 'CSV' | 'PDF' | 'EXCEL';
    filters: PayrollFilters;
    includeBreakdown: boolean;
    includeDeductions: boolean;
    requestedBy: string;
}

/**
 * Payroll approval workflow
 */
export interface PayrollApprovalWorkflow {
    payrollId: string;
    currentStep: ApprovalStep;
    approvalHistory: ApprovalHistoryEntry[];
    requiredApprovers: string[];
    isComplete: boolean;
}

/**
 * Approval step enumeration
 */
export enum ApprovalStep {
    CALCULATION_REVIEW = 'CALCULATION_REVIEW',
    MANAGER_APPROVAL = 'MANAGER_APPROVAL',
    FINANCE_APPROVAL = 'FINANCE_APPROVAL',
    FINAL_APPROVAL = 'FINAL_APPROVAL'
}

/**
 * Approval history entry
 */
export interface ApprovalHistoryEntry {
    step: ApprovalStep;
    approvedBy: string;
    approvedAt: Date;
    comments?: string;
    action: 'APPROVED' | 'REJECTED' | 'REQUESTED_CHANGES';
}

/**
 * Payroll dispute information
 */
export interface PayrollDispute {
    id: string;
    payrollId: string;
    staffId: string;
    disputeType: DisputeType;
    description: string;
    requestedAdjustment?: number;
    status: DisputeStatus;
    raisedBy: string;
    raisedAt: Date;
    resolvedBy?: string;
    resolvedAt?: Date;
    resolution?: string;
}

/**
 * Dispute type enumeration
 */
export enum DisputeType {
    HOURS_DISCREPANCY = 'HOURS_DISCREPANCY',
    OVERTIME_CALCULATION = 'OVERTIME_CALCULATION',
    DEDUCTION_ERROR = 'DEDUCTION_ERROR',
    LEAVE_PAYMENT = 'LEAVE_PAYMENT',
    BONUS_MISSING = 'BONUS_MISSING',
    OTHER = 'OTHER'
}

/**
 * Dispute status enumeration
 */
export enum DisputeStatus {
    OPEN = 'OPEN',
    UNDER_REVIEW = 'UNDER_REVIEW',
    RESOLVED = 'RESOLVED',
    REJECTED = 'REJECTED'
}
