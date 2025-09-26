/**
 * Staff Salary Router Tests
 */

import { describe, expect, it } from "vitest";
import { staffSalaryRouter } from "../staffSalaryRouter";

describe("Staff Salary Router", () => {
    it("should be defined", () => {
        expect(staffSalaryRouter).toBeDefined();
    });

    it("should have required endpoints", () => {
        expect(staffSalaryRouter._def.procedures.getSalaryOverview).toBeDefined();
        expect(staffSalaryRouter._def.procedures.getPayrollHistory).toBeDefined();
        expect(staffSalaryRouter._def.procedures.getBenefits).toBeDefined();
        expect(staffSalaryRouter._def.procedures.getSalaryStats).toBeDefined();
        expect(staffSalaryRouter._def.procedures.downloadPayslip).toBeDefined();
    });
});