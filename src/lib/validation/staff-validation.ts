/**
 * Comprehensive validation schemas for staff management operations
 * Provides type-safe validation for all staff-related data structures
 */

import {
    AttendanceStatus,
    LeaveType
} from "@/types/staff-attendance";
import {
    AdjustmentType,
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

// ============================================================================
// Base Validation Schemas
// ============================================================================

/**
 * Common field validations
 */
export const commonValidations = {
    id: z.string().min(1, "ID is required"),
    email: z.string().email("Invalid email format"),
    phone: z.string().regex(/^\+?[\d\s\-\(\)]+$/, "Invalid phone number format").optional(),
    name: z.string().min(1, "Name is required").max(100, "Name too long"),
    currency: z.string().length(3, "Currency must be 3 characters").default("INR"),
    positiveNumber: z.number().positive("Must be a positive number"),
    nonNegativeNumber: z.number().min(0, "Cannot be negative"),
    dateRange: z.object({
        startDate: z.date(),
        endDate: z.date()
    }).refine(
        (data) => data.endDate >= data.startDate,
        { message: "End date must be after start date", path: ["endDate"] }
    ),
    timeString: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, "Invalid time format (HH:MM)")
};

// ============================================================================
// Employment Details Validation
// ============================================================================

/**
 * Working hours validation schema
 */
export const workingHoursSchema = z.object({
    regularHoursPerWeek: z.number().min(1).max(168, "Cannot exceed 168 hours per week"),
    regularHoursPerDay: z.number().min(1).max(24, "Cannot exceed 24 hours per day"),
    workDays: z.array(z.enum([
        "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
    ])).min(1, "At least one work day is required"),
    startTime: commonValidations.timeString,
    endTime: commonValidations.timeString
}).refine(
    (data) => {
        const start = new Date(`1970-01-01T${data.startTime}:00`);
        const end = new Date(`1970-01-01T${data.endTime}:00`);
        return end > start;
    },
    { message: "End time must be after start time", path: ["endTime"] }
);

/**
 * Shift pattern validation schema
 */
export const shiftSchema = z.object({
    name: z.string().min(1, "Shift name is required"),
    startTime: commonValidations.timeString,
    endTime: commonValidations.timeString,
    days: z.array(z.enum([
        "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
    ])).min(1, "At least one day is required")
}).refine(
    (data) => {
        const start = new Date(`1970-01-01T${data.startTime}:00`);
        const end = new Date(`1970-01-01T${data.endTime}:00`);
        return end > start;
    },
    { message: "End time must be after start time", path: ["endTime"] }
);

export const shiftPatternSchema = z.object({
    type: z.nativeEnum(ShiftType),
    shifts: z.array(shiftSchema).optional()
}).refine(
    (data) => {
        if (data.type === ShiftType.ROTATING && (!data.shifts || data.shifts.length === 0)) {
            return false;
        }
        return true;
    },
    { message: "Rotating shift type requires at least one shift", path: ["shifts"] }
);

/**
 * Deduction policy validation schema
 */
export const deductionPolicySchema = z.object({
    id: commonValidations.id,
    name: z.string().min(1, "Policy name is required").max(100, "Name too long"),
    description: z.string().min(1, "Description is required").max(500, "Description too long"),
    type: z.nativeEnum(DeductionType),
    amount: commonValidations.nonNegativeNumber,
    conditions: z.string().max(1000, "Conditions too long").optional(),
    isActive: z.boolean()
}).refine(
    (data) => {
        if (data.type === DeductionType.PERCENTAGE && data.amount > 100) {
            return false;
        }
        return true;
    },
    { message: "Percentage deductions cannot exceed 100%", path: ["amount"] }
);

/**
 * Complete employment details validation schema
 */
export const employmentDetailsSchema = z.object({
    baseSalary: commonValidations.positiveNumber,
    salaryType: z.nativeEnum(SalaryType),
    currency: commonValidations.currency,
    workingHours: workingHoursSchema,
    shiftPattern: shiftPatternSchema,
    overtimeRate: z.number().min(1, "Overtime rate must be at least 1x").max(5, "Overtime rate cannot exceed 5x").optional(),
    annualLeaveEntitlement: z.number().min(0).max(365, "Cannot exceed 365 days"),
    sickLeaveEntitlement: z.number().min(0).max(365, "Cannot exceed 365 days"),
    paidHolidays: z.array(z.string()).max(50, "Too many holidays"),
    deductionPolicies: z.array(deductionPolicySchema),
    benefits: z.array(z.string().max(200, "Benefit description too long")).optional(),
    contractType: z.nativeEnum(ContractType),
    probationPeriod: z.number().min(0).max(365, "Probation period cannot exceed 365 days").optional(),
    noticePeriod: z.number().min(0).max(365, "Notice period cannot exceed 365 days").optional()
}).refine(
    (data) => {
        // Validate salary consistency with working hours
        if (data.salaryType === SalaryType.HOURLY) {
            const maxHourlyRate = 10000; // Reasonable maximum
            return data.baseSalary <= maxHourlyRate;
        }
        return true;
    },
    { message: "Hourly rate seems unreasonably high", path: ["baseSalary"] }
);

// ============================================================================
// Staff Profile Validation
// ============================================================================

/**
 * Staff profile creation validation schema
 */
export const createStaffProfileSchema = z.object({
    gymId: commonValidations.id,
    email: commonValidations.email,
    name: commonValidations.name,
    phone: commonValidations.phone,
    roleType: z.nativeEnum(StaffRoleType),
    department: z.string().min(1, "Department is required").max(100, "Department name too long"),
    startDate: z.date().max(new Date(), "Start date cannot be in the future"),
    endDate: z.date().optional(),
    employmentDetails: employmentDetailsSchema,
    message: z.string().max(1000, "Message too long").optional()
}).refine(
    (data) => {
        if (data.endDate && data.endDate <= data.startDate) {
            return false;
        }
        return true;
    },
    { message: "End date must be after start date", path: ["endDate"] }
);

/**
 * Partial working hours schema for updates
 */
export const partialWorkingHoursSchema = z.object({
    regularHoursPerWeek: z.number().min(1).max(168).optional(),
    regularHoursPerDay: z.number().min(1).max(24).optional(),
    workDays: z.array(z.enum([
        "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
    ])).optional(),
    startTime: commonValidations.timeString.optional(),
    endTime: commonValidations.timeString.optional()
}).optional();

/**
 * Partial shift pattern schema for updates
 */
export const partialShiftPatternSchema = z.object({
    type: z.nativeEnum(ShiftType).optional(),
    shifts: z.array(shiftSchema).optional()
}).optional();

/**
 * Partial employment details schema for updates
 */
export const partialEmploymentDetailsSchema = z.object({
    baseSalary: z.number().positive().optional(),
    salaryType: z.nativeEnum(SalaryType).optional(),
    currency: z.string().optional(),
    workingHours: partialWorkingHoursSchema,
    shiftPattern: partialShiftPatternSchema,
    overtimeRate: z.number().min(1).max(5).optional(),
    annualLeaveEntitlement: z.number().min(0).max(365).optional(),
    sickLeaveEntitlement: z.number().min(0).max(365).optional(),
    paidHolidays: z.array(z.string()).optional(),
    deductionPolicies: z.array(deductionPolicySchema).optional(),
    benefits: z.array(z.string()).optional(),
    contractType: z.nativeEnum(ContractType).optional(),
    probationPeriod: z.number().min(0).max(365).optional(),
    noticePeriod: z.number().min(0).max(365).optional()
}).optional();

/**
 * Staff profile update validation schema
 */
export const updateStaffProfileSchema = z.object({
    staffId: commonValidations.id,
    employeeId: z.string().min(1, "Employee ID is required").max(50, "Employee ID too long").optional(),
    status: z.nativeEnum(StaffStatus).optional(),
    endDate: z.date().optional(),
    roleType: z.nativeEnum(StaffRoleType).optional(),
    department: z.string().min(1, "Department is required").max(100, "Department name too long").optional(),
    phoneNumber: z.string().max(20, "Phone number too long").optional(),
    startDate: z.date().optional(),
    employmentDetails: partialEmploymentDetailsSchema
});

/**
 * Staff filters validation schema
 */
export const staffFiltersSchema = z.object({
    status: z.array(z.nativeEnum(StaffStatus)).optional(),
    roleType: z.array(z.nativeEnum(StaffRoleType)).optional(),
    department: z.array(z.string()).optional(),
    contractType: z.array(z.nativeEnum(ContractType)).optional(),
    search: z.string().max(100, "Search term too long").optional(),
    dateRange: commonValidations.dateRange.optional()
});

// ============================================================================
// Attendance Validation
// ============================================================================

/**
 * Check-in validation schema
 */
export const checkInSchema = z.object({
    gymId: commonValidations.id,
    checkInTime: z.date().max(new Date(), "Check-in time cannot be in the future").optional(),
    notes: z.string().max(500, "Notes too long").optional()
});

/**
 * Check-out validation schema
 */
export const checkOutSchema = z.object({
    gymId: commonValidations.id,
    checkOutTime: z.date().max(new Date(), "Check-out time cannot be in the future").optional(),
    notes: z.string().max(500, "Notes too long").optional()
});

/**
 * Leave request validation schema
 */
export const leaveRequestSchema = z.object({
    staffId: commonValidations.id,
    leaveType: z.nativeEnum(LeaveType),
    startDate: z.date(),
    endDate: z.date(),
    reason: z.string().min(1, "Reason is required").max(1000, "Reason too long")
}).refine(
    (data) => data.endDate >= data.startDate,
    { message: "End date must be after or equal to start date", path: ["endDate"] }
).refine(
    (data) => {
        const daysDiff = Math.ceil((data.endDate.getTime() - data.startDate.getTime()) / (1000 * 60 * 60 * 24));
        return daysDiff <= 365; // Maximum 1 year leave
    },
    { message: "Leave duration cannot exceed 365 days", path: ["endDate"] }
);

/**
 * Attendance filters validation schema
 */
export const attendanceFiltersSchema = z.object({
    staffIds: z.array(commonValidations.id).optional(),
    dateRange: commonValidations.dateRange,
    status: z.array(z.nativeEnum(AttendanceStatus)).optional(),
    leaveTypes: z.array(z.nativeEnum(LeaveType)).optional(),
    includeHolidays: z.boolean().optional()
});

// ============================================================================
// Payroll Validation
// ============================================================================

/**
 * Manual adjustment validation schema
 */
export const manualAdjustmentSchema = z.object({
    type: z.nativeEnum(AdjustmentType),
    amount: z.number().refine(
        (val) => Math.abs(val) <= 1000000, // Reasonable limit
        { message: "Adjustment amount is too large" }
    ),
    reason: z.string().min(1, "Reason is required").max(500, "Reason too long"),
    adjustedBy: commonValidations.id
});

/**
 * Payroll calculation validation schema
 */
export const payrollCalculationSchema = z.object({
    staffId: commonValidations.id,
    gymId: commonValidations.id,
    payPeriodStart: z.date(),
    payPeriodEnd: z.date(),
    manualAdjustments: z.array(manualAdjustmentSchema).optional()
}).refine(
    (data) => data.payPeriodEnd > data.payPeriodStart,
    { message: "Pay period end must be after start", path: ["payPeriodEnd"] }
).refine(
    (data) => {
        const daysDiff = Math.ceil((data.payPeriodEnd.getTime() - data.payPeriodStart.getTime()) / (1000 * 60 * 60 * 24));
        return daysDiff <= 93; // Maximum ~3 months
    },
    { message: "Pay period cannot exceed 93 days", path: ["payPeriodEnd"] }
);

/**
 * Payroll filters validation schema
 */
export const payrollFiltersSchema = z.object({
    staffIds: z.array(commonValidations.id).optional(),
    status: z.array(z.nativeEnum(PayrollStatus)).optional(),
    payPeriod: commonValidations.dateRange.optional(),
    minAmount: commonValidations.nonNegativeNumber.optional(),
    maxAmount: commonValidations.nonNegativeNumber.optional()
}).refine(
    (data) => {
        if (data.minAmount && data.maxAmount && data.minAmount > data.maxAmount) {
            return false;
        }
        return true;
    },
    { message: "Minimum amount cannot be greater than maximum amount", path: ["maxAmount"] }
);

// ============================================================================
// Role Management Validation
// ============================================================================

/**
 * Role assignment validation schema
 */
export const roleAssignmentSchema = z.object({
    gymId: commonValidations.id,
    staffId: commonValidations.id,
    roleType: z.nativeEnum(StaffRoleType),
    department: z.string().min(1, "Department is required").max(100, "Department name too long"),
    effectiveDate: z.date().optional()
});

// ============================================================================
// Pagination and Sorting Validation
// ============================================================================

/**
 * Pagination validation schema
 */
export const paginationSchema = z.object({
    limit: z.number().min(1).max(100).default(50),
    offset: z.number().min(0).default(0)
});

/**
 * Sorting validation schema
 */
export const sortingSchema = z.object({
    sortBy: z.enum([
        'name', 'employeeId', 'roleType', 'status', 'startDate', 'department',
        'baseSalary', 'checkInTime', 'totalHours', 'payDate', 'netPay'
    ]).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional()
});

// ============================================================================
// Type Exports
// ============================================================================

export type CreateStaffProfileInput = z.infer<typeof createStaffProfileSchema>;
export type UpdateStaffProfileInput = z.infer<typeof updateStaffProfileSchema>;
export type StaffFiltersInput = z.infer<typeof staffFiltersSchema>;
export type EmploymentDetailsInput = z.infer<typeof employmentDetailsSchema>;
export type PartialEmploymentDetailsInput = z.infer<typeof partialEmploymentDetailsSchema>;
export type PartialWorkingHoursInput = z.infer<typeof partialWorkingHoursSchema>;
export type CheckInInput = z.infer<typeof checkInSchema>;
export type CheckOutInput = z.infer<typeof checkOutSchema>;
export type LeaveRequestInput = z.infer<typeof leaveRequestSchema>;
export type AttendanceFiltersInput = z.infer<typeof attendanceFiltersSchema>;
export type PayrollCalculationInput = z.infer<typeof payrollCalculationSchema>;
export type PayrollFiltersInput = z.infer<typeof payrollFiltersSchema>;
export type RoleAssignmentInput = z.infer<typeof roleAssignmentSchema>;
export type ManualAdjustmentInput = z.infer<typeof manualAdjustmentSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
export type SortingInput = z.infer<typeof sortingSchema>;