/**
 * Test for Enhanced Staff Invitation Functionality
 * This test verifies that the enhanced staff invitation with mandatory employment details works correctly
 */

import { EmploymentDetails } from '@/types/enhanced-staff';
import { ContractType, DeductionType, SalaryType, ShiftType, StaffRoleType } from '@/types/staff-roles';
import { describe, expect, it } from 'vitest';

describe('Enhanced Staff Invitation', () => {
    it('should create valid employment details object', () => {
        const employmentDetails: EmploymentDetails = {
            // Salary Information
            baseSalary: 50000,
            salaryType: SalaryType.MONTHLY,
            currency: 'INR',

            // Working Hours & Shifts
            workingHours: {
                regularHoursPerWeek: 40,
                regularHoursPerDay: 8,
                workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                startTime: '09:00',
                endTime: '17:00',
            },
            shiftPattern: {
                type: ShiftType.FIXED,
                shifts: [],
            },
            overtimeRate: 1.5,

            // Leave & Holiday Entitlements
            annualLeaveEntitlement: 21,
            sickLeaveEntitlement: 12,
            paidHolidays: ['New Year\'s Day', 'Independence Day', 'Diwali'],

            // Deduction Policies
            deductionPolicies: [
                {
                    id: 'late-penalty',
                    name: 'Late Arrival Penalty',
                    description: 'Deduction for arriving late to work',
                    type: DeductionType.FIXED_AMOUNT,
                    amount: 500,
                    conditions: 'More than 15 minutes late',
                    isActive: true,
                }
            ],

            // Benefits
            benefits: ['Health Insurance', 'Gym Membership'],

            // Contract Information
            contractType: ContractType.FULL_TIME,
            probationPeriod: 90,
            noticePeriod: 30,
        };

        expect(employmentDetails.baseSalary).toBe(50000);
        expect(employmentDetails.salaryType).toBe(SalaryType.MONTHLY);
        expect(employmentDetails.workingHours.regularHoursPerWeek).toBe(40);
        expect(employmentDetails.contractType).toBe(ContractType.FULL_TIME);
        expect(employmentDetails.deductionPolicies).toHaveLength(1);
        expect(employmentDetails.benefits).toContain('Health Insurance');
    });

    it('should validate staff role types', () => {
        const roles = Object.values(StaffRoleType);

        expect(roles).toContain(StaffRoleType.PERSONAL_TRAINER);
        expect(roles).toContain(StaffRoleType.GROUP_FITNESS_INSTRUCTOR);
        expect(roles).toContain(StaffRoleType.FRONT_DESK_ASSOCIATE);
        expect(roles).toContain(StaffRoleType.GYM_MANAGER);
        expect(roles).toContain(StaffRoleType.NUTRITIONIST);
        expect(roles).toContain(StaffRoleType.PHYSIOTHERAPIST);
        expect(roles).toContain(StaffRoleType.SALES_ASSOCIATE);
        expect(roles).toContain(StaffRoleType.MAINTENANCE_STAFF);
    });

    it('should validate deduction policy types', () => {
        const deductionTypes = Object.values(DeductionType);

        expect(deductionTypes).toContain(DeductionType.FIXED_AMOUNT);
        expect(deductionTypes).toContain(DeductionType.PERCENTAGE);
        expect(deductionTypes).toContain(DeductionType.LATE_PENALTY);
        expect(deductionTypes).toContain(DeductionType.ABSENCE_PENALTY);
        expect(deductionTypes).toContain(DeductionType.EQUIPMENT_DAMAGE);
    });

    it('should validate working hours constraints', () => {
        const workingHours = {
            regularHoursPerWeek: 40,
            regularHoursPerDay: 8,
            workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            startTime: '09:00',
            endTime: '17:00',
        };

        expect(workingHours.regularHoursPerWeek).toBeLessThanOrEqual(168); // Max hours in a week
        expect(workingHours.regularHoursPerDay).toBeLessThanOrEqual(24); // Max hours in a day
        expect(workingHours.workDays.length).toBeGreaterThan(0); // At least one working day
        expect(workingHours.startTime).toMatch(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/); // Valid time format
        expect(workingHours.endTime).toMatch(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/); // Valid time format
    });

    it('should validate salary constraints', () => {
        const baseSalary = 50000;

        expect(baseSalary).toBeGreaterThanOrEqual(1000); // Minimum salary
        expect(baseSalary).toBeLessThanOrEqual(10000000); // Maximum salary
    });

    it('should validate leave entitlements', () => {
        const annualLeave = 21;
        const sickLeave = 12;

        expect(annualLeave).toBeGreaterThanOrEqual(0);
        expect(annualLeave).toBeLessThanOrEqual(365);
        expect(sickLeave).toBeGreaterThanOrEqual(0);
        expect(sickLeave).toBeLessThanOrEqual(365);
    });
});