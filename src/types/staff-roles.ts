/**
 * Enhanced Staff Role System
 * Defines comprehensive role types, labels, and descriptions for staff management
 */

export enum StaffRoleType {
    GYM_OWNER = 'GYM_OWNER',
    PERSONAL_TRAINER = 'PERSONAL_TRAINER',
    GROUP_FITNESS_INSTRUCTOR = 'GROUP_FITNESS_INSTRUCTOR',
    FRONT_DESK_ASSOCIATE = 'FRONT_DESK_ASSOCIATE',
    GYM_MANAGER = 'GYM_MANAGER',
    MAINTENANCE_STAFF = 'MAINTENANCE_STAFF',
    NUTRITIONIST = 'NUTRITIONIST',
    PHYSIOTHERAPIST = 'PHYSIOTHERAPIST',
    SALES_ASSOCIATE = 'SALES_ASSOCIATE'
}

export const STAFF_ROLE_LABELS: Record<StaffRoleType, string> = {
    [StaffRoleType.GYM_OWNER]: 'Owner',
    [StaffRoleType.PERSONAL_TRAINER]: 'Personal Trainer',
    [StaffRoleType.GROUP_FITNESS_INSTRUCTOR]: 'Group Fitness Instructor',
    [StaffRoleType.FRONT_DESK_ASSOCIATE]: 'Front Desk Associate',
    [StaffRoleType.GYM_MANAGER]: 'Gym Manager',
    [StaffRoleType.MAINTENANCE_STAFF]: 'Maintenance Staff',
    [StaffRoleType.NUTRITIONIST]: 'Nutritionist',
    [StaffRoleType.PHYSIOTHERAPIST]: 'Physiotherapist',
    [StaffRoleType.SALES_ASSOCIATE]: 'Sales Associate'
};

export const STAFF_ROLE_DESCRIPTIONS: Record<StaffRoleType, string> = {
    [StaffRoleType.GYM_OWNER]: 'Owns and has full control over the gym operations and management',
    [StaffRoleType.PERSONAL_TRAINER]: 'Provides one-on-one fitness training and personalized workout plans',
    [StaffRoleType.GROUP_FITNESS_INSTRUCTOR]: 'Leads group fitness classes and manages class schedules',
    [StaffRoleType.FRONT_DESK_ASSOCIATE]: 'Handles reception duties, member services, and facility access',
    [StaffRoleType.GYM_MANAGER]: 'Oversees daily gym operations and manages staff activities',
    [StaffRoleType.MAINTENANCE_STAFF]: 'Maintains equipment, facilities, and ensures safety standards',
    [StaffRoleType.NUTRITIONIST]: 'Provides nutrition counseling, meal planning, and dietary guidance',
    [StaffRoleType.PHYSIOTHERAPIST]: 'Provides injury rehabilitation, therapy, and recovery programs',
    [StaffRoleType.SALES_ASSOCIATE]: 'Handles membership sales, renewals, and customer acquisition'
};

/**
 * Staff status enumeration
 */
export enum StaffStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
    PENDING = 'PENDING',
    TERMINATED = 'TERMINATED'
}

export const STAFF_STATUS_LABELS: Record<StaffStatus, string> = {
    [StaffStatus.ACTIVE]: 'Active',
    [StaffStatus.INACTIVE]: 'Inactive',
    [StaffStatus.PENDING]: 'Pending',
    [StaffStatus.TERMINATED]: 'Terminated'
};

/**
 * Employment contract types
 */
export enum ContractType {
    FULL_TIME = 'FULL_TIME',
    PART_TIME = 'PART_TIME',
    CONTRACT = 'CONTRACT',
    INTERN = 'INTERN',
    TEMPORARY = 'TEMPORARY',
    PERMANENT = "PERMANENT"
}

export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
    [ContractType.FULL_TIME]: 'Full Time',
    [ContractType.PART_TIME]: 'Part Time',
    [ContractType.CONTRACT]: 'Contract',
    [ContractType.INTERN]: 'Intern',
    [ContractType.TEMPORARY]: 'Temporary',
    [ContractType.PERMANENT]: 'Permanent'
};

/**
 * Salary type enumeration
 */
export enum SalaryType {
    HOURLY = 'HOURLY',
    MONTHLY = 'MONTHLY',
    ANNUAL = 'ANNUAL'
}

export const SALARY_TYPE_LABELS: Record<SalaryType, string> = {
    [SalaryType.HOURLY]: 'Hourly',
    [SalaryType.MONTHLY]: 'Monthly',
    [SalaryType.ANNUAL]: 'Annual'
};

/**
 * Shift pattern types
 */
export enum ShiftType {
    FIXED = 'FIXED',
    ROTATING = 'ROTATING',
    FLEXIBLE = 'FLEXIBLE',
    DAY_SHIFT = "DAY_SHIFT"
}

export const SHIFT_TYPE_LABELS: Record<ShiftType, string> = {
    [ShiftType.FIXED]: 'Fixed Schedule',
    [ShiftType.ROTATING]: 'Rotating Shifts',
    [ShiftType.FLEXIBLE]: 'Flexible Hours',
    [ShiftType.DAY_SHIFT]: 'Day Shift'
};

/**
 * Deduction policy types
 */
export enum DeductionType {
    FIXED_AMOUNT = 'FIXED_AMOUNT',
    PERCENTAGE = 'PERCENTAGE',
    LATE_PENALTY = 'LATE_PENALTY',
    ABSENCE_PENALTY = 'ABSENCE_PENALTY',
    EQUIPMENT_DAMAGE = 'EQUIPMENT_DAMAGE'
}

export const DEDUCTION_TYPE_LABELS: Record<DeductionType, string> = {
    [DeductionType.FIXED_AMOUNT]: 'Fixed Amount',
    [DeductionType.PERCENTAGE]: 'Percentage',
    [DeductionType.LATE_PENALTY]: 'Late Penalty',
    [DeductionType.ABSENCE_PENALTY]: 'Absence Penalty',
    [DeductionType.EQUIPMENT_DAMAGE]: 'Equipment Damage'
};
