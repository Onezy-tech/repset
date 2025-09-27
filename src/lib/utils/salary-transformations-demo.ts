/**
 * Demonstration of salary transformation utilities usage
 * This shows how the utilities would be integrated into the salary components
 */

import {
    transformBenefitsData,
    transformPayrollHistory,
    transformSalaryOverview,
    type BenefitsDisplayData,
    type PayrollHistoryDisplayData,
    type SalaryOverviewData
} from './salary-transformations';

import { PayrollRecord, PayrollStatus } from '../../types/staff-payroll';

/**
 * Example usage in SalaryOverview component
 */
export function useSalaryOverviewData(
    currentSalary: number,
    salaryType: 'HOURLY' | 'MONTHLY' | 'ANNUAL',
    payrollRecords: PayrollRecord[],
    previousPeriodRecords?: PayrollRecord[]
): SalaryOverviewData {
    return transformSalaryOverview(
        currentSalary,
        salaryType,
        payrollRecords,
        previousPeriodRecords
    );
}

/**
 * Example usage in PayrollHistory component
 */
export function usePayrollHistoryData(
    payrollRecords: PayrollRecord[]
): PayrollHistoryDisplayData[] {
    return transformPayrollHistory(payrollRecords);
}

/**
 * Example usage in BenefitsOverview component
 */
export function useBenefitsData(
    benefitTags: string[],
    employmentBenefits: {
        annualLeave: number;
        sickLeave: number;
        personalLeave?: number;
        paidHolidays: string[];
    },
    deductionPolicies: {
        id: string;
        name: string;
        type: string;
        amount: number;
        description?: string;
        calculationBasis?: string;
    }[]
): BenefitsDisplayData {
    return transformBenefitsData(benefitTags, employmentBenefits, deductionPolicies);
}

/**
 * Example of how to create mock data for testing/development
 */
export function createMockPayrollData(): PayrollRecord[] {
    return [
        {
            id: 'payroll-2024-01',
            staffId: 'staff-123',
            gymId: 'gym-456',
            payPeriodStart: new Date('2024-01-01'),
            payPeriodEnd: new Date('2024-01-31'),
            payDate: new Date('2024-02-01'),
            basePay: 4000,
            overtimePay: 200,
            leavePayments: 0,
            bonuses: 300,
            grossPay: 4500,
            deductions: [
                {
                    policyId: 'health-insurance',
                    name: 'Health Insurance',
                    type: 'FIXED' as any,
                    amount: 150,
                    description: 'Monthly health insurance premium'
                },
                {
                    policyId: 'tax-withholding',
                    name: 'Tax Withholding',
                    type: 'PERCENTAGE' as any,
                    amount: 740,
                    description: 'Federal and state taxes'
                }
            ],
            totalDeductions: 890,
            netPay: 3610,
            status: PayrollStatus.PAID,
            manualAdjustments: [],
            createdAt: new Date('2024-01-31'),
            updatedAt: new Date('2024-02-01')
        },
        {
            id: 'payroll-2024-02',
            staffId: 'staff-123',
            gymId: 'gym-456',
            payPeriodStart: new Date('2024-02-01'),
            payPeriodEnd: new Date('2024-02-29'),
            payDate: new Date('2024-03-01'),
            basePay: 4000,
            overtimePay: 100,
            leavePayments: 0,
            bonuses: 200,
            grossPay: 4300,
            deductions: [
                {
                    policyId: 'health-insurance',
                    name: 'Health Insurance',
                    type: 'FIXED' as any,
                    amount: 150,
                    description: 'Monthly health insurance premium'
                },
                {
                    policyId: 'tax-withholding',
                    name: 'Tax Withholding',
                    type: 'PERCENTAGE' as any,
                    amount: 695,
                    description: 'Federal and state taxes'
                }
            ],
            totalDeductions: 845,
            netPay: 3455,
            status: PayrollStatus.PAID,
            manualAdjustments: [],
            createdAt: new Date('2024-02-29'),
            updatedAt: new Date('2024-03-01')
        }
    ];
}

/**
 * Example of transforming mock data for display
 */
export function demonstrateTransformations() {
    const mockData = createMockPayrollData();

    // Transform for salary overview
    const salaryOverview = transformSalaryOverview(4500, 'MONTHLY', mockData);

    // Transform for payroll history
    const payrollHistory = transformPayrollHistory(mockData);

    // Transform for benefits
    const benefits = transformBenefitsData(
        ['Health Insurance', 'Retirement Plan'],
        {
            annualLeave: 15,
            sickLeave: 10,
            personalLeave: 3,
            paidHolidays: ['New Year', 'Christmas', 'Independence Day']
        },
        [
            {
                id: 'health-insurance',
                name: 'Health Insurance',
                type: 'FIXED',
                amount: 150,
                description: 'Monthly health insurance premium'
            },
            {
                id: 'retirement-401k',
                name: '401(k) Contribution',
                type: 'PERCENTAGE',
                amount: 5,
                description: 'Retirement savings contribution',
                calculationBasis: '4000'
            }
        ]
    );

    return {
        salaryOverview,
        payrollHistory,
        benefits
    };
}