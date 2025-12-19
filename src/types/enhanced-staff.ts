/**
 * Enhanced Staff Management Types
 * Comprehensive type definitions for enhanced staff management functionality
 */

import { Prisma } from "@/lib/prisma/generated/client";
import { ContractType, DeductionType, SalaryType, ShiftType, StaffRoleType, StaffStatus } from './staff-roles';

/**
 * Working hours configuration
 */
export interface WorkingHours {
    regularHoursPerWeek: number;
    regularHoursPerDay: number;
    workDays: string[]; // ['Monday', 'Tuesday', ...]
    startTime: string; // '09:00'
    endTime: string; // '17:00'
}

/**
 * Shift configuration
 */
export interface Shift {
    name: string;
    startTime: string;
    endTime: string;
    days: string[];
}

/**
 * Shift pattern configuration
 */
export interface ShiftPattern {
    type: ShiftType;
    shifts?: Shift[];
}

/**
 * Deduction policy configuration
 */
export interface DeductionPolicy {
    id: string;
    name: string;
    description: string;
    type: DeductionType;
    amount: number; // Fixed amount or percentage
    conditions?: string;
    isActive: boolean;
}

/**
 * Comprehensive employment details
 */
export interface EmploymentDetails {
    // Salary Information
    baseSalary: number;
    salaryType: SalaryType;
    currency: string;

    // Working Hours & Shifts
    workingHours: WorkingHours;
    shiftPattern: ShiftPattern;
    overtimeRate?: number; // Multiplier for overtime (e.g., 1.5)

    // Leave & Holiday Entitlements
    annualLeaveEntitlement: number; // Days per year
    sickLeaveEntitlement: number; // Days per year
    personalLeaveEntitlement?: number; // Days per year
    paidHolidays: string[]; // Array of holiday names/dates

    // Deduction Policies
    deductionPolicies: DeductionPolicy[];

    // Benefits
    benefits?: string[];

    // Contract Information
    contractType: ContractType;
    probationPeriod?: number; // Days
    noticePeriod?: number; // Days
}

/**
 * Enhanced staff profile interface
 */
export interface EnhancedStaffProfile {
    [x: string]: any;
    id: string;
    userId: string;
    gymId: string;

    // Basic Information
    employeeId: string;
    startDate: Date;
    endDate?: Date;
    status: StaffStatus;

    // Role Information
    roleType: StaffRoleType;
    department: string;

    // Contact Information
    phoneNumber?: string | null;

    // Employment Details (Mandatory)
    employmentDetails: EmploymentDetails;

    // User Information
    user?: {
        id: string;
        name: string | null;
        email: string;
        imageUrl?: string | null;
        clerkId: string;
    };

    createdAt: Date;
    updatedAt: Date;
}

/**
 * Staff invitation with employment details
 */
export interface StaffInvitationWithEmployment {
    gymId: string;
    name: string;
    email: string;
    phone: string;
    role: 'STAFF' | 'ADMIN';
    roleType: StaffRoleType;
    department: string;
    startDate: string;
    employmentDetails: EmploymentDetails;
    invitedByAdminProfileId: string;
}

/**
 * Form data for staff invitation
 */
export interface StaffInvitationFormData {
    name: string;
    email: string;
    phone: string;
    gymId: string;
    role: 'STAFF' | 'ADMIN';
    roleDefinitionId: string;
    startDate: string;

    // Employment Details
    employmentDetails: {
        // Salary Information
        baseSalary: number;
        salaryType: SalaryType;
        currency: string;

        // Working Hours
        regularHoursPerWeek: number;
        regularHoursPerDay: number;
        workDays: string[];
        startTime: string;
        endTime: string;

        // Shift Pattern
        shiftType: ShiftType;
        shifts: Shift[];
        overtimeRate: number;

        // Leave Entitlements
        annualLeaveEntitlement: number;
        sickLeaveEntitlement: number;
        paidHolidays: string[];

        // Deduction Policies
        deductionPolicies: DeductionPolicy[];

        // Benefits
        benefits: string[];

        // Contract Information
        contractType: ContractType;
        probationPeriod: number;
        noticePeriod: number;
    };
}

/**
 * Validation errors for employment details
 */
export interface EmploymentDetailsValidationErrors {
    baseSalary?: string;
    salaryType?: string;
    regularHoursPerWeek?: string;
    regularHoursPerDay?: string;
    workDays?: string;
    startTime?: string;
    endTime?: string;
    shiftType?: string;
    overtimeRate?: string;
    annualLeaveEntitlement?: string;
    sickLeaveEntitlement?: string;
    contractType?: string;
    probationPeriod?: string;
    noticePeriod?: string;
    deductionPolicies?: string;
}
/**

 * Staff filters for enhanced staff management
 */
export interface StaffFilters {
    status?: StaffStatus[];
    roleType?: StaffRoleType[];
    department?: string[];
    contractType?: ContractType[];
    search?: string;
    dateRange?: {
        startDate?: Date;
        endDate?: Date;
    };
}

/**
 * Staff invitation data for API
 */
export interface StaffInvitationData {
    gymId: string;
    name: string;
    email: string;
    phone?: string;
    roleType: StaffRoleType;
    department: string;
    startDate: Date;
    employmentDetails: EmploymentDetails;
    invitedByAdminProfileId: string;
    message?: string;
}

/**
 * Partial working hours for updates
 */
export interface PartialWorkingHours {
    regularHoursPerWeek?: number;
    regularHoursPerDay?: number;
    workDays?: string[];
    startTime?: string;
    endTime?: string;
}

/**
 * Partial employment details for updates
 */
export interface PartialEmploymentDetails {
    baseSalary?: number;
    salaryType?: SalaryType;
    currency?: string;
    workingHours?: PartialWorkingHours;
    shiftPattern?: Partial<ShiftPattern>;
    overtimeRate?: number;
    annualLeaveEntitlement?: number;
    sickLeaveEntitlement?: number;
    personalLeaveEntitlement?: number;
    paidHolidays?: string[];
    deductionPolicies?: DeductionPolicy[];
    benefits?: string[];
    contractType?: ContractType;
    probationPeriod?: number;
    noticePeriod?: number;
}

/**
 * Staff profile update data
 */
export interface StaffProfileUpdateData {
    employeeId?: string;
    status?: StaffStatus;
    endDate?: Date;
    roleType?: StaffRoleType;
    department?: string;
    phoneNumber?: string;
    startDate?: Date;
    employmentDetails?: PartialEmploymentDetails;
}

/**
 * Staff sort options
 */
export interface StaffSortOptions {
    field: 'name' | 'employeeId' | 'roleType' | 'status' | 'startDate' | 'department';
    direction: 'asc' | 'desc';
}

/**
 * Staff summary data
 */
export interface StaffSummary {
    totalStaff: number;
    activeStaff: number;
    pendingStaff: number;
    inactiveStaff: number;
    byRole: Record<StaffRoleType, number>;
    byDepartment: Record<string, number>;
    byContractType: Record<ContractType, number>;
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

/**
 * Manual adjustment types
 */
export enum AdjustmentType {
    BONUS = 'BONUS',
    PENALTY = 'PENALTY',
    ALLOWANCE = 'ALLOWANCE',
    CORRECTION = 'CORRECTION'
}

/**
 * Payroll deduction interface
 */
export interface PayrollDeduction {
    policyId: string;
    name: string;
    type: DeductionType;
    amount: number;
    description?: string;
}

/**
 * Manual adjustment interface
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
 * Payroll record interface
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
    basePay: Prisma.Decimal;
    overtimePay: Prisma.Decimal;
    leavePayments: Prisma.Decimal;
    bonuses: Prisma.Decimal;
    grossPay: Prisma.Decimal;

    // Deductions
    deductions: PayrollDeduction[];
    totalDeductions: Prisma.Decimal;

    // Final Amount
    netPay: Prisma.Decimal;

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
 * Payroll summary interface
 */
export interface PayrollSummary {
    totalStaff: number;
    totalGrossPay: number;
    totalDeductions: number;
    totalNetPay: number;
    payrollPeriod: {
        start: Date;
        end: Date;
    };
    status: PayrollStatus;
}

// Attendance Management Types

/**
 * Attendance status enumeration
 */
export enum AttendanceStatus {
    PRESENT = 'PRESENT',
    ABSENT = 'ABSENT',
    LATE = 'LATE',
    EARLY_DEPARTURE = 'EARLY_DEPARTURE',
    ON_LEAVE = 'ON_LEAVE',
    HOLIDAY = 'HOLIDAY'
}

/**
 * Leave type enumeration
 */
export enum LeaveType {
    ANNUAL_LEAVE = 'ANNUAL_LEAVE',
    SICK_LEAVE = 'SICK_LEAVE',
    PERSONAL_LEAVE = 'PERSONAL_LEAVE',
    MATERNITY_LEAVE = 'MATERNITY_LEAVE',
    PATERNITY_LEAVE = 'PATERNITY_LEAVE',
    EMERGENCY_LEAVE = 'EMERGENCY_LEAVE',
    UNPAID_LEAVE = 'UNPAID_LEAVE'
}

/**
 * Leave request status enumeration
 */
export enum LeaveRequestStatus {
    PENDING = 'PENDING',
    APPROVED = 'APPROVED',
    REJECTED = 'REJECTED',
    CANCELLED = 'CANCELLED'
}

/**
 * Attendance record interface
 */
export interface AttendanceRecord {
    id: string;
    staffId: string;
    gymId: string;
    date: Date;

    // Check-in/out times
    checkInTime?: Date;
    checkOutTime?: Date;

    // Calculated hours
    regularHours: number;
    overtimeHours: number;
    totalHours: number;

    // Leave information
    leaveType?: LeaveType;
    leaveReason?: string;
    isApproved?: boolean;

    // Status
    attendanceStatus: AttendanceStatus;

    // Metadata
    notes?: string;
    recordedBy?: string; // Admin who recorded/approved

    createdAt: Date;
    updatedAt: Date;
}

/**
 * Leave request interface
 */
export interface LeaveRequest {
    id: string;
    staffId: string;
    leaveType: LeaveType;
    startDate: Date;
    endDate: Date;
    reason: string;
    status: LeaveRequestStatus;
    approvedBy?: string;
    approvedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

export { DeductionType, SalaryType };

