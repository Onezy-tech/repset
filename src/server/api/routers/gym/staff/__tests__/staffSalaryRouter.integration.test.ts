/**
 * Staff Salary Router Integration Tests
 */

import { describe, expect, it } from "vitest";

describe("Staff Salary Router Integration", () => {
    it("should be properly integrated into the gym router", async () => {
        // This test verifies that the router can be imported without errors
        const { gymRouter } = await import("../../index");

        expect(gymRouter).toBeDefined();
        expect(gymRouter._def.procedures.staffSalary).toBeDefined();
    });

    it("should have all required endpoints", async () => {
        const { gymRouter } = await import("../../index");
        const staffSalaryRouter = gymRouter._def.procedures.staffSalary;

        expect(staffSalaryRouter._def.procedures.getSalaryOverview).toBeDefined();
        expect(staffSalaryRouter._def.procedures.getPayrollHistory).toBeDefined();
        expect(staffSalaryRouter._def.procedures.getBenefits).toBeDefined();
        expect(staffSalaryRouter._def.procedures.getSalaryStats).toBeDefined();
        expect(staffSalaryRouter._def.procedures.downloadPayslip).toBeDefined();
    });
});