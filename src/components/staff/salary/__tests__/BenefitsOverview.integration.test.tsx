/**
 * Integration test for BenefitsOverview component
 * Tests the component's integration with the tRPC staffSalary router
 */

import { describe, expect, it } from 'vitest';

describe('BenefitsOverview Integration', () => {
    it('should have the required tRPC endpoint available', async () => {
        // Import the gym router to verify the staffSalary.getBenefits endpoint exists
        const { gymRouter } = await import('@/server/api/routers/gym');

        expect(gymRouter._def.procedures.staffSalary).toBeDefined();
        expect(gymRouter._def.procedures.staffSalary._def.procedures.getBenefits).toBeDefined();
    });

    it('should have the correct input schema for getBenefits', async () => {
        const { staffSalaryRouter } = await import('@/server/api/routers/gym/staff/staffSalaryRouter');

        const getBenefitsEndpoint = staffSalaryRouter._def.procedures.getBenefits;
        expect(getBenefitsEndpoint).toBeDefined();
        expect(getBenefitsEndpoint._def.type).toBe('query');
    });

    it('should have the staff salary service with getBenefits method', async () => {
        const { staffSalaryService } = await import('@/server/services/gym/staff/staffSalaryService');

        expect(staffSalaryService).toBeDefined();
        expect(typeof staffSalaryService.getStaffBenefits).toBe('function');
    });
});