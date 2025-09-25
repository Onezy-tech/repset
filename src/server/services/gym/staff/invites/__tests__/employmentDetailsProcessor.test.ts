/**
 * Employment Details Processor Tests
 * Tests for employment details validation, processing, and JSONB storage
 */

import { ContractType, SalaryType, ShiftType, StaffRoleType } from '@/types/staff-roles';
import {
    enhanceEmploymentDetailsWithDefaults,
    mapRoleTypeToDepartment,
    prepareEmploymentDetailsForStorage,
    processEmploymentDetails,
    retrieveEmploymentDetailsFromStorage,
    validateEmploymentDetails
} from '../employmentDetailsProcessor';

describe('Employment Details Processor', () => {
    const validEmploymentDetails = {
        baseSalary: 50000,
        salaryType: SalaryType.MONTHLY,
        currency: 'INR',
        workingHours: {
            regularHoursPerWeek: 40,
            regularHoursPerDay: 8,
            workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            startTime: '09:00',
            endTime: '17:00',
        },
        shiftPattern: {
            type: ShiftType.FIXED,
        },
        annualLeaveEntitlement: 21,
        sickLeaveEntitlement: 10,
        contractType: ContractType.FULL_TIME,
    };

    describe('validateEmploymentDetails', () => {
        it('should validate correct employment details', () => {
            const result = validateEmploymentDetails(validEmploymentDetails);
            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should reject invalid salary', () => {
            const invalidDetails = {
                ...validEmploymentDetails,
                baseSalary: -1000,
            };
            const result = validateEmploymentDetails(invalidDetails);
            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Base salary must be greater than 0');
        });

        it('should reject invalid working hours', () => {
            const invalidDetails = {
                ...validEmploymentDetails,
                workingHours: {
                    ...validEmploymentDetails.workingHours,
                    regularHoursPerWeek: 200, // Too many hours
                },
            };
            const result = validateEmploymentDetails(invalidDetails);
            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Regular hours per week cannot exceed 168 hours');
        });

        it('should reject invalid time format', () => {
            const invalidDetails = {
                ...validEmploymentDetails,
                workingHours: {
                    ...validEmploymentDetails.workingHours,
                    startTime: '25:00', // Invalid time
                },
            };
            const result = validateEmploymentDetails(invalidDetails);
            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Start time must be in HH:MM format');
        });
    });

    describe('processEmploymentDetails', () => {
        it('should process employment details with computed fields', () => {
            const result = processEmploymentDetails(validEmploymentDetails);

            expect(result.computedFields).toBeDefined();
            expect(result.computedFields.weeklyHours).toBe(40);
            expect(result.computedFields.monthlyHours).toBeCloseTo(173.2);
            expect(result.computedFields.annualHours).toBe(2080);
            expect(result.computedFields.effectiveHourlyRate).toBeCloseTo(288.46);

            expect(result.validationMetadata).toBeDefined();
            expect(result.validationMetadata.isValid).toBe(true);
            expect(result.validationMetadata.validatedAt).toBeInstanceOf(Date);
        });
    });

    describe('mapRoleTypeToDepartment', () => {
        it('should map role types to correct departments', () => {
            expect(mapRoleTypeToDepartment(StaffRoleType.PERSONAL_TRAINER))
                .toBe('Training & Fitness');
            expect(mapRoleTypeToDepartment(StaffRoleType.GYM_MANAGER))
                .toBe('Management');
            expect(mapRoleTypeToDepartment(StaffRoleType.FRONT_DESK_ASSOCIATE))
                .toBe('Reception & Customer Service');
        });

        it('should use custom department when provided', () => {
            expect(mapRoleTypeToDepartment(StaffRoleType.PERSONAL_TRAINER, 'Custom Department'))
                .toBe('Custom Department');
        });
    });

    describe('enhanceEmploymentDetailsWithDefaults', () => {
        it('should add default benefits for role type', () => {
            const minimalDetails = {
                ...validEmploymentDetails,
                benefits: undefined,
            };

            const enhanced = enhanceEmploymentDetailsWithDefaults(minimalDetails, StaffRoleType.PERSONAL_TRAINER);

            expect(enhanced.benefits).toBeDefined();
            expect(enhanced.benefits).toContain('Gym Membership');
            expect(enhanced.benefits).toContain('Training Certification Support');
        });

        it('should set default overtime rate', () => {
            const minimalDetails = {
                ...validEmploymentDetails,
                overtimeRate: undefined,
            };

            const enhanced = enhanceEmploymentDetailsWithDefaults(minimalDetails, StaffRoleType.PERSONAL_TRAINER);

            expect(enhanced.overtimeRate).toBe(1.5);
        });
    });

    describe('JSONB storage operations', () => {
        it('should prepare employment details for storage', () => {
            const prepared = prepareEmploymentDetailsForStorage(validEmploymentDetails);

            expect(prepared.storageMetadata).toBeDefined();
            expect(prepared.storageMetadata.version).toBe('1.0');
            expect(prepared.storageMetadata.dataStructure).toBe('enhanced-employment-details');
            expect(prepared.computedFields).toBeDefined();
            expect(prepared.validationMetadata).toBeDefined();
        });

        it('should retrieve employment details from storage', () => {
            const prepared = prepareEmploymentDetailsForStorage(validEmploymentDetails);
            const retrieved = retrieveEmploymentDetailsFromStorage(prepared);

            expect(retrieved).toBeDefined();
            expect(retrieved!.baseSalary).toBe(validEmploymentDetails.baseSalary);
            expect(retrieved!.validationMetadata.revalidatedAt).toBeInstanceOf(Date);
        });

        it('should handle invalid storage data', () => {
            const invalidData = { invalid: 'data' };
            const retrieved = retrieveEmploymentDetailsFromStorage(invalidData);

            expect(retrieved).toBeNull();
        });
    });
});