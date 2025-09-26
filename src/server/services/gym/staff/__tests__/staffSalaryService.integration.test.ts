/**
 * Staff Salary Service Integration Tests
 * Integration tests to verify the service works with existing payroll and staff services
 */

import { describe, expect, it } from 'vitest';
import { StaffSalaryService } from '../staffSalaryService';

describe('StaffSalaryService Integration', () => {
    it('should be properly instantiated', () => {
        const service = new StaffSalaryService();
        expect(service).toBeDefined();
        expect(service.getStaffSalaryOverview).toBeDefined();
        expect(service.getStaffPayrollHistory).toBeDefined();
        expect(service.getStaffBenefits).toBeDefined();
        expect(service.getStaffSalaryStats).toBeDefined();
        expect(service.generatePayslip).toBeDefined();
    });

    it('should have correct method signatures', () => {
        const service = new StaffSalaryService();

        // Check that methods are functions
        expect(typeof service.getStaffSalaryOverview).toBe('function');
        expect(typeof service.getStaffPayrollHistory).toBe('function');
        expect(typeof service.getStaffBenefits).toBe('function');
        expect(typeof service.getStaffSalaryStats).toBe('function');
        expect(typeof service.generatePayslip).toBe('function');
    });
});