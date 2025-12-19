/**
 * Employment Details Processing Service
 * Handles validation, processing, and storage of comprehensive employment details
 * for staff invitations with proper JSONB storage and department mapping
 */

import { ContractType, DeductionType, SalaryType, ShiftType, StaffRoleType } from "@/types/staff-roles";

interface WorkingHours {
    regularHoursPerWeek: number;
    regularHoursPerDay: number;
    workDays: string[];
    startTime: string;
    endTime: string;
}

interface ShiftConfig {
    name: string;
    startTime: string;
    endTime: string;
    days: string[];
}

interface ShiftPattern {
    type: ShiftType;
    shifts?: ShiftConfig[];
}

interface DeductionPolicy {
    id: string;
    name: string;
    description: string;
    type: DeductionType;
    amount: number;
    conditions?: string;
    isActive: boolean;
}

interface EmploymentDetails {
    // Salary Information
    baseSalary: number;
    salaryType: SalaryType;
    currency: string;

    // Working Hours & Shifts
    workingHours: WorkingHours;
    shiftPattern: ShiftPattern;
    overtimeRate?: number;

    // Leave & Holiday Entitlements
    annualLeaveEntitlement: number;
    sickLeaveEntitlement: number;
    paidHolidays?: string[];

    // Deduction Policies
    deductionPolicies?: DeductionPolicy[];

    // Benefits
    benefits?: string[];

    // Contract Information
    contractType: ContractType;
    probationPeriod?: number;
    noticePeriod?: number;
}

interface ProcessedEmploymentDetails extends EmploymentDetails {
    // Additional computed fields
    computedFields: {
        weeklyHours: number;
        monthlyHours: number;
        annualHours: number;
        effectiveHourlyRate: number;
        totalBenefitsValue: number;
    };

    // Validation metadata
    validationMetadata: {
        isValid: boolean;
        validatedAt: Date;
        validationErrors: string[];
        validationWarnings: string[];
    };
}

/**
 * Department mapping based on role types
 */
const ROLE_TO_DEPARTMENT_MAPPING: Record<StaffRoleType, string> = {
    [StaffRoleType.PERSONAL_TRAINER]: 'Training & Fitness',
    [StaffRoleType.GROUP_FITNESS_INSTRUCTOR]: 'Group Fitness',
    [StaffRoleType.FRONT_DESK_ASSOCIATE]: 'Reception & Customer Service',
    [StaffRoleType.GYM_MANAGER]: 'Management',
    [StaffRoleType.GYM_OWNER]: 'Executive Management',
    [StaffRoleType.MAINTENANCE_STAFF]: 'Facilities & Maintenance',
    [StaffRoleType.NUTRITIONIST]: 'Wellness & Nutrition',
    [StaffRoleType.PHYSIOTHERAPIST]: 'Therapy & Rehabilitation',
    [StaffRoleType.SALES_ASSOCIATE]: 'Sales & Marketing'
};

/**
 * Default employment benefits by role type
 */
const DEFAULT_BENEFITS_BY_ROLE: Record<StaffRoleType, string[]> = {
    [StaffRoleType.PERSONAL_TRAINER]: ['Gym Membership', 'Training Certification Support', 'Performance Bonuses'],
    [StaffRoleType.GROUP_FITNESS_INSTRUCTOR]: ['Gym Membership', 'Class Certification Support', 'Equipment Access'],
    [StaffRoleType.FRONT_DESK_ASSOCIATE]: ['Gym Membership', 'Customer Service Training', 'Flexible Hours'],
    [StaffRoleType.GYM_MANAGER]: ['Gym Membership', 'Management Training', 'Performance Bonuses', 'Health Insurance'],
    [StaffRoleType.GYM_OWNER]: ['Full Gym Access', 'Executive Benefits', 'Profit Sharing', 'Health Insurance', 'Business Development Support'],
    [StaffRoleType.MAINTENANCE_STAFF]: ['Gym Membership', 'Safety Training', 'Tool Allowance'],
    [StaffRoleType.NUTRITIONIST]: ['Gym Membership', 'Continuing Education Support', 'Supplement Discounts'],
    [StaffRoleType.PHYSIOTHERAPIST]: ['Gym Membership', 'Professional Development', 'Equipment Access', 'Health Insurance'],
    [StaffRoleType.SALES_ASSOCIATE]: ['Gym Membership', 'Sales Training', 'Commission Structure', 'Performance Bonuses']
};

/**
 * Validate working hours structure and values
 */
function validateWorkingHours(workingHours: WorkingHours): string[] {
    const errors: string[] = [];

    if (!workingHours.regularHoursPerWeek || workingHours.regularHoursPerWeek <= 0) {
        errors.push("Regular hours per week must be greater than 0");
    }

    if (workingHours.regularHoursPerWeek > 168) {
        errors.push("Regular hours per week cannot exceed 168 hours");
    }

    if (!workingHours.regularHoursPerDay || workingHours.regularHoursPerDay <= 0) {
        errors.push("Regular hours per day must be greater than 0");
    }

    if (workingHours.regularHoursPerDay > 24) {
        errors.push("Regular hours per day cannot exceed 24 hours");
    }

    if (!workingHours.workDays || workingHours.workDays.length === 0) {
        errors.push("At least one work day must be specified");
    }

    if (workingHours.workDays && workingHours.workDays.length > 7) {
        errors.push("Cannot have more than 7 work days");
    }

    // Validate time format (HH:MM)
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(workingHours.startTime)) {
        errors.push("Start time must be in HH:MM format");
    }

    if (!timeRegex.test(workingHours.endTime)) {
        errors.push("End time must be in HH:MM format");
    }

    // Validate that end time is after start time
    if (workingHours.startTime && workingHours.endTime) {
        const startTimeParts = workingHours.startTime.split(':');
        const endTimeParts = workingHours.endTime.split(':');

        if (startTimeParts.length === 2 && endTimeParts.length === 2) {
            const startHourStr = startTimeParts[0];
            const startMinStr = startTimeParts[1];
            const endHourStr = endTimeParts[0];
            const endMinStr = endTimeParts[1];

            // Ensure all parts exist before parsing
            if (startHourStr && startMinStr && endHourStr && endMinStr) {
                const startHour = parseInt(startHourStr, 10);
                const startMin = parseInt(startMinStr, 10);
                const endHour = parseInt(endHourStr, 10);
                const endMin = parseInt(endMinStr, 10);

                // Check if parsing was successful
                if (!isNaN(startHour) && !isNaN(startMin) && !isNaN(endHour) && !isNaN(endMin)) {
                    const startMinutes = startHour * 60 + startMin;
                    const endMinutes = endHour * 60 + endMin;

                    if (endMinutes <= startMinutes) {
                        errors.push("End time must be after start time");
                    }
                }
            }
        }
    }

    return errors;
}

/**
 * Validate salary information
 */
function validateSalaryInfo(baseSalary: number, salaryType: SalaryType, currency: string): string[] {
    const errors: string[] = [];

    if (!baseSalary || baseSalary <= 0) {
        errors.push("Base salary must be greater than 0");
    }

    // Validate salary ranges based on type
    switch (salaryType) {
        case SalaryType.HOURLY:
            if (baseSalary < 10 || baseSalary > 1000) {
                errors.push("Hourly salary should be between 10 and 1000");
            }
            break;
        case SalaryType.MONTHLY:
            if (baseSalary < 1000 || baseSalary > 500000) {
                errors.push("Monthly salary should be between 1,000 and 500,000");
            }
            break;
        case SalaryType.ANNUAL:
            if (baseSalary < 12000 || baseSalary > 10000000) {
                errors.push("Annual salary should be between 12,000 and 10,000,000");
            }
            break;
    }

    if (!currency || currency.length !== 3) {
        errors.push("Currency must be a valid 3-letter ISO code");
    }

    return errors;
}

/**
 * Validate shift pattern configuration
 */
function validateShiftPattern(shiftPattern: ShiftPattern): string[] {
    const errors: string[] = [];

    if (!Object.values(ShiftType).includes(shiftPattern.type)) {
        errors.push("Invalid shift type");
    }

    if (shiftPattern.shifts) {
        shiftPattern.shifts.forEach((shift, index) => {
            if (!shift.name || shift.name.trim().length === 0) {
                errors.push(`Shift ${index + 1}: Name is required`);
            }

            const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
            if (!timeRegex.test(shift.startTime)) {
                errors.push(`Shift ${index + 1}: Invalid start time format`);
            }

            if (!timeRegex.test(shift.endTime)) {
                errors.push(`Shift ${index + 1}: Invalid end time format`);
            }

            if (!shift.days || shift.days.length === 0) {
                errors.push(`Shift ${index + 1}: At least one day must be specified`);
            }
        });
    }

    return errors;
}

/**
 * Validate deduction policies
 */
function validateDeductionPolicies(policies: DeductionPolicy[]): string[] {
    const errors: string[] = [];

    policies.forEach((policy, index) => {
        if (!policy.name || policy.name.trim().length === 0) {
            errors.push(`Deduction policy ${index + 1}: Name is required`);
        }

        if (!policy.description || policy.description.trim().length === 0) {
            errors.push(`Deduction policy ${index + 1}: Description is required`);
        }

        if (!Object.values(DeductionType).includes(policy.type)) {
            errors.push(`Deduction policy ${index + 1}: Invalid deduction type`);
        }

        if (policy.amount < 0) {
            errors.push(`Deduction policy ${index + 1}: Amount cannot be negative`);
        }

        if (policy.type === DeductionType.PERCENTAGE && policy.amount > 100) {
            errors.push(`Deduction policy ${index + 1}: Percentage cannot exceed 100%`);
        }
    });

    return errors;
}

/**
 * Compute derived fields from employment details
 */
function computeEmploymentFields(details: EmploymentDetails): ProcessedEmploymentDetails['computedFields'] {
    const weeklyHours = details.workingHours.regularHoursPerWeek;
    const monthlyHours = weeklyHours * 4.33; // Average weeks per month
    const annualHours = weeklyHours * 52;

    let effectiveHourlyRate = 0;
    switch (details.salaryType) {
        case SalaryType.HOURLY:
            effectiveHourlyRate = details.baseSalary;
            break;
        case SalaryType.MONTHLY:
            effectiveHourlyRate = details.baseSalary / monthlyHours;
            break;
        case SalaryType.ANNUAL:
            effectiveHourlyRate = details.baseSalary / annualHours;
            break;
    }

    // Estimate benefits value (simplified calculation)
    const totalBenefitsValue = (details.benefits?.length || 0) * 1000; // Rough estimate

    return {
        weeklyHours,
        monthlyHours,
        annualHours,
        effectiveHourlyRate,
        totalBenefitsValue,
    };
}

/**
 * Main employment details validation function
 */
export function validateEmploymentDetails(details: EmploymentDetails): {
    isValid: boolean;
    errors: string[];
    warnings: string[];
} {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate salary information
    errors.push(...validateSalaryInfo(details.baseSalary, details.salaryType, details.currency));

    // Validate working hours
    errors.push(...validateWorkingHours(details.workingHours));

    // Validate shift pattern
    errors.push(...validateShiftPattern(details.shiftPattern));

    // Validate contract type
    if (!Object.values(ContractType).includes(details.contractType)) {
        errors.push("Invalid contract type");
    }

    // Validate leave entitlements
    if (details.annualLeaveEntitlement < 0 || details.annualLeaveEntitlement > 365) {
        errors.push("Annual leave entitlement must be between 0 and 365 days");
    }

    if (details.sickLeaveEntitlement < 0 || details.sickLeaveEntitlement > 365) {
        errors.push("Sick leave entitlement must be between 0 and 365 days");
    }

    // Validate optional fields
    if (details.probationPeriod && (details.probationPeriod < 0 || details.probationPeriod > 365)) {
        errors.push("Probation period must be between 0 and 365 days");
    }

    if (details.noticePeriod && (details.noticePeriod < 0 || details.noticePeriod > 365)) {
        errors.push("Notice period must be between 0 and 365 days");
    }

    if (details.overtimeRate && (details.overtimeRate < 1 || details.overtimeRate > 5)) {
        warnings.push("Overtime rate should typically be between 1.0 and 5.0");
    }

    // Validate deduction policies
    if (details.deductionPolicies) {
        errors.push(...validateDeductionPolicies(details.deductionPolicies));
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings,
    };
}

/**
 * Process and enhance employment details with computed fields and validation
 */
export function processEmploymentDetails(details: EmploymentDetails): ProcessedEmploymentDetails {
    const validation = validateEmploymentDetails(details);
    const computedFields = computeEmploymentFields(details);

    return {
        ...details,
        computedFields,
        validationMetadata: {
            isValid: validation.isValid,
            validatedAt: new Date(),
            validationErrors: validation.errors,
            validationWarnings: validation.warnings,
        },
    };
}

/**
 * Map role type to appropriate department
 */
export function mapRoleTypeToDepartment(roleType: StaffRoleType, customDepartment?: string): string {
    if (customDepartment && customDepartment.trim().length > 0) {
        return customDepartment.trim();
    }

    return ROLE_TO_DEPARTMENT_MAPPING[roleType] || 'General';
}

/**
 * Get default benefits for a role type
 */
export function getDefaultBenefitsForRole(roleType: StaffRoleType): string[] {
    return DEFAULT_BENEFITS_BY_ROLE[roleType] || ['Gym Membership'];
}

/**
 * Enhance employment details with role-specific defaults
 */
export function enhanceEmploymentDetailsWithDefaults(
    details: EmploymentDetails,
    roleType: StaffRoleType
): EmploymentDetails {
    const enhanced = { ...details };

    // Add default benefits if none provided
    if (!enhanced.benefits || enhanced.benefits.length === 0) {
        enhanced.benefits = getDefaultBenefitsForRole(roleType);
    }

    // Set default overtime rate if not provided
    if (!enhanced.overtimeRate) {
        enhanced.overtimeRate = 1.5; // Standard 1.5x overtime rate
    }

    // Set default currency if not provided
    if (!enhanced.currency) {
        enhanced.currency = 'INR'; // Default to Indian Rupees
    }

    return enhanced;
}

/**
 * Prepare employment details for JSONB storage
 * Ensures all data is properly serializable and structured
 */
export function prepareEmploymentDetailsForStorage(details: EmploymentDetails): any {
    const processed = processEmploymentDetails(details);

    // Remove any undefined values and ensure proper structure
    const cleanData = JSON.parse(JSON.stringify(processed));

    // Add storage metadata
    cleanData.storageMetadata = {
        version: '1.0',
        storedAt: new Date().toISOString(),
        dataStructure: 'enhanced-employment-details',
    };

    return cleanData;
}

/**
 * Retrieve and validate employment details from JSONB storage
 */
export function retrieveEmploymentDetailsFromStorage(storedData: any): ProcessedEmploymentDetails | null {
    try {
        if (!storedData || typeof storedData !== 'object') {
            return null;
        }

        // Validate that this is our expected data structure
        if (storedData.storageMetadata?.dataStructure !== 'enhanced-employment-details') {
            return null;
        }

        // Re-validate the data (in case validation rules have changed)
        const validation = validateEmploymentDetails(storedData);

        return {
            ...storedData,
            validationMetadata: {
                ...storedData.validationMetadata,
                revalidatedAt: new Date(),
                currentValidation: validation,
            },
        };
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to retrieve employment details from storage:', error);
        return null;
    }
}
