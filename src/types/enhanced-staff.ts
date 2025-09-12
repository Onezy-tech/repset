/**
 * Enhanced Staff Management Types
 * Comprehensive interfaces for staff profiles, employment details, and management
 */

import {
    ContractType,
    DeductionType,
    SalaryType,
    ShiftType,
    StaffRoleType,
    StaffStatus
} from './staff-roles';

/**
 * Enhanced staff profile with comprehensive employment information
 */
export interface EnhancedStaffProfile {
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

    // Employment Details (Mandatory)
    employmentDetails: EmploymentDetails;

    // Timestamps
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Comprehensive employment details interface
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
 * Shift pattern configuration
 */
export interface ShiftPattern {
    type: ShiftType;
    shifts?: Shift[];
}

/**
 * Individual shift definition
 */
export interface Shift {
    name: string;
    startTime: string;
    endTime: string;
    days: string[];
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
 * Staff invitation data with enhanced employment details
 */
export interface StaffInvitationData {
    // Basic Information
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;

    // Role Assignment
    roleType: StaffRoleType;
    department: string;

    // Employment Details (Mandatory)
    employmentDetails: EmploymentDetails;

    // Invitation Metadata
    invitedBy: string;
    gymId: string;
    message?: string;
}

/**
 * Staff profile update data
 */
export interface StaffProfileUpdateData {
    // Basic Information
    employeeId?: string;
    status?: StaffStatus;
    endDate?: Date;

    // Role Information
    roleType?: StaffRoleType;
    department?: string;

    // Employment Details
    employmentDetails?: Partial<EmploymentDetails>;
}

/**
 * Staff filter options for table and search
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
 * Staff table sort options
 */
export interface StaffSortOptions {
    field: 'name' | 'employeeId' | 'roleType' | 'status' | 'startDate' | 'department';
    direction: 'asc' | 'desc';
}

/**
 * Staff summary statistics
 */
export interface StaffSummary {
    totalStaff: number;
    activeStaff: number;
    inactiveStaff: number;
    pendingStaff: number;
    byRole: Record<StaffRoleType, number>;
    byDepartment: Record<string, number>;
    byContractType: Record<ContractType, number>;
}