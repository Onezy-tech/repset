/**
 * Unit tests for salary transformation utilities
 */

import { beforeEach, describe, expect, it } from 'vitest';
import {
    AdjustmentType,
    ManualAdjustment,
    PayrollDeduction,
    PayrollRecord,
    PayrollStatus
} from '../../../types/staff-payroll';
import {
    calculateSalaryStatistics,
    filterPayrollByDateRange,
    formatManualAdjustments,
    formatPayrollDeductions,
    getYearToDatePayroll,
    transformBenefitsData,
    transformPayrollHistory,
    transformSalaryOverview
} from '../salary-transformations';

describe('Salary Transformation Utilities', () => {
    let mockPayrollRecords: PayrollRecord[];
    let mockPreviousRecords: PayrollRecord[];

    beforeEach(() => {
        // Mock current year payroll records
        mockPayrollRecords = [
            {
                id: 'payroll-1',
                staffId: 'staff-1',
                gymId: 'gym-1',
                payPeriodStart: new Date('2024-01-01'),
                payPeriodEnd: new Date('2024-01-31'),
                payDate: new Date('2024-02-01'),
                basePay: 4000,
                overtimePay: 200,
                leavePayments: 0,
                bonuses: 300,
                grossPay: 4500,
                deductions: [],
                totalDeductions: 890,
                netPay: 3610,
                status: PayrollStatus.PAID,
                manualAdjustments: [],
                createdAt: new Date('2024-01-31'),
                updatedAt: new Date('2024-02-01')
            },
            {
                id: 'payroll-2',
                staffId: 'staff-1',
                gymId: 'gym-1',
                payPeriodStart: new Date('2024-02-01'),
                payPeriodEnd: new Date('2024-02-29'),
                payDate: new Date('2024-03-01'),
                basePay: 4000,
                overtimePay: 100,
                leavePayments: 0,
                bonuses: 200,
                grossPay: 4300,
                deductions: [],
                totalDeductions: 845,
                netPay: 3455,
                status: PayrollStatus.PAID,
                manualAdjustments: [],
                createdAt: new Date('2024-02-29'),
                updatedAt: new Date('2024-03-01')
            }
        ];

        // Mock previous year records for comparison
        mockPreviousRecords = [
            {
                id: 'payroll-prev-1',
                staffId: 'staff-1',
                gymId: 'gym-1',
                payPeriodStart: new Date('2023-01-01'),
                payPeriodEnd: new Date('2023-01-31'),
                payDate: new Date('2023-02-01'),
                basePay: 3800,
                overtimePay: 150,
                leavePayments: 0,
                bonuses: 250,
                grossPay: 4200,
                deductions: [],
                totalDeductions: 820,
                netPay: 3380,
                status: PayrollStatus.PAID,
                manualAdjustments: [],
                createdAt: new Date('2023-01-31'),
                updatedAt: new Date('2023-02-01')
            }
        ];
    });

    describe('transformSalaryOverview', () => {
        it('should transform salary data into display format', () => {
            const result = transformSalaryOverview(
                4500, // current salary
                'MONTHLY',
                mockPayrollRecords,
                mockPreviousRecords
            );

            expect(result.currentSalary.value).toBe('4500');
            expect(result.currentSalary.period).toBe('/month');
            expect(result.currentSalary.icon).toBe('ri-money-dollar-circle-line');
            expect(result.currentSalary.changeType).toBe('positive');

            expect(result.yearToDateEarnings.value).toBe('7065'); // 3610 + 3455
            expect(result.yearToDateEarnings.period).toBe('this year');
            expect(result.yearToDateEarnings.changeType).toBe('positive');

            expect(result.bonusesAndIncentives.value).toBe('500'); // 300 + 200
            expect(result.bonusesAndIncentives.period).toBe('this year');
        });

        it('should handle different salary types', () => {
            const hourlyResult = transformSalaryOverview(25, 'HOURLY', mockPayrollRecords);
            expect(hourlyResult.currentSalary.period).toBe('/hour');

            const annualResult = transformSalaryOverview(54000, 'ANNUAL', mockPayrollRecords);
            expect(annualResult.currentSalary.period).toBe('/year');
        });

        it('should handle empty payroll records', () => {
            const result = transformSalaryOverview(4500, 'MONTHLY', []);

            expect(result.yearToDateEarnings.value).toBe('0');
            expect(result.bonusesAndIncentives.value).toBe('0');
            expect(result.deductions.value).toBe('0');
        });
    });

    describe('transformPayrollHistory', () => {
        it('should transform payroll records into display format', () => {
            const result = transformPayrollHistory(mockPayrollRecords);

            expect(result).toHaveLength(2);
            expect(result[0].month).toBe('February 2024'); // Newest first
            expect(result[0].grossPay).toBe(4300);
            expect(result[0].deductions).toBe(845);
            expect(result[0].netPay).toBe(3455);
            expect(result[0].status).toBe('Paid');
            expect(result[0].payslipId).toMatch(/PS-2024-03-/);
            expect(result[0].statusColor).toBe('bg-green-500/20 text-green-400');
        });

        it('should sort records by newest first', () => {
            const result = transformPayrollHistory(mockPayrollRecords);

            expect(new Date(result[0].date).getTime()).toBeGreaterThan(
                new Date(result[1].date).getTime()
            );
        });

        it('should handle different payroll statuses', () => {
            const draftRecord = { ...mockPayrollRecords[0], status: PayrollStatus.DRAFT };
            const result = transformPayrollHistory([draftRecord]);

            expect(result[0].status).toBe('Draft');
            expect(result[0].statusColor).toBe('bg-gray-500/20 text-gray-400');
        });
    });

    describe('transformBenefitsData', () => {
        it('should transform benefits data into display format', () => {
            const benefitTags = ['Health Insurance', 'Retirement Plan'];
            const employmentBenefits = {
                annualLeave: 15,
                sickLeave: 10,
                personalLeave: 3,
                paidHolidays: ['New Year', 'Christmas']
            };
            const deductionPolicies = [
                {
                    id: 'deduction-1',
                    name: 'Health Insurance',
                    type: 'FIXED',
                    amount: 150,
                    description: 'Monthly health insurance premium'
                },
                {
                    id: 'deduction-2',
                    name: 'Retirement Contribution',
                    type: 'PERCENTAGE',
                    amount: 5,
                    description: '401k contribution',
                    calculationBasis: '4000'
                }
            ];

            const result = transformBenefitsData(benefitTags, employmentBenefits, deductionPolicies);

            expect(result.benefitTags).toEqual(benefitTags);
            expect(result.employmentBenefits).toEqual(employmentBenefits);
            expect(result.deductionBreakdown).toHaveLength(2);
            expect(result.deductionBreakdown[0].name).toBe('Health Insurance');
            expect(result.deductionBreakdown[0].amount).toBe('150');
            expect(result.deductionBreakdown[0].type).toBe('Fixed Amount');
            expect(result.deductionBreakdown[1].amount).toBe('5%');
            expect(result.deductionBreakdown[1].calculationDetails).toBe('Based on 4000');
        });
    });

    describe('calculateSalaryStatistics', () => {
        it('should calculate salary statistics and trends', () => {
            const currentRecords = [mockPayrollRecords[1]]; // February record
            const previousRecords = [mockPayrollRecords[0]]; // January record
            const previousYearRecords = [mockPreviousRecords[0]]; // Previous year

            const result = calculateSalaryStatistics(
                currentRecords,
                previousRecords,
                previousYearRecords
            );

            expect(result.monthlyComparison.current).toBe(3455);
            expect(result.monthlyComparison.previous).toBe(3610);
            expect(result.monthlyComparison.changeType).toBe('negative');

            expect(result.yearOverYearComparison.current).toBe(3455);
            expect(result.yearOverYearComparison.previousYear).toBe(3380);
            expect(result.yearOverYearComparison.changeType).toBe('positive');

            expect(result.totalBonuses).toBe(200);
            expect(result.averageMonthlyEarnings).toBe(3455);
        });

        it('should handle empty records gracefully', () => {
            const result = calculateSalaryStatistics([], [], []);

            expect(result.monthlyComparison.current).toBe(0);
            expect(result.yearOverYearComparison.current).toBe(0);
            expect(result.averageMonthlyEarnings).toBe(0);
            expect(result.totalBonuses).toBe(0);
            expect(result.totalDeductions).toBe(0);
        });
    });

    describe('formatPayrollDeductions', () => {
        it('should format payroll deductions for display', () => {
            const deductions: PayrollDeduction[] = [
                {
                    policyId: 'policy-1',
                    name: 'Health Insurance',
                    type: 'FIXED' as any,
                    amount: 150,
                    description: 'Monthly premium'
                },
                {
                    policyId: 'policy-2',
                    name: 'Tax Withholding',
                    type: 'PERCENTAGE' as any,
                    amount: 740,
                    description: 'Federal and state taxes'
                }
            ];

            const result = formatPayrollDeductions(deductions);

            expect(result).toHaveLength(2);
            expect(result[0].name).toBe('Health Insurance');
            expect(result[0].amount).toBe('150');
            expect(result[0].type).toBe('Fixed Amount');
            expect(result[0].description).toBe('Monthly premium');
        });
    });

    describe('formatManualAdjustments', () => {
        it('should format manual adjustments for display', () => {
            const adjustments: ManualAdjustment[] = [
                {
                    id: 'adj-1',
                    type: AdjustmentType.BONUS,
                    amount: 500,
                    reason: 'Performance bonus',
                    adjustedBy: 'manager-1',
                    adjustedAt: new Date('2024-01-15')
                },
                {
                    id: 'adj-2',
                    type: AdjustmentType.PENALTY,
                    amount: -100,
                    reason: 'Late arrival penalty',
                    adjustedBy: 'hr-1',
                    adjustedAt: new Date('2024-01-20')
                }
            ];

            const result = formatManualAdjustments(adjustments);

            expect(result).toHaveLength(2);
            expect(result[0].type).toBe('Bonus');
            expect(result[0].amount).toBe('500');
            expect(result[0].reason).toBe('Performance bonus');
            expect(result[1].type).toBe('Penalty');
            expect(result[1].amount).toBe('100'); // Absolute value
        });
    });

    describe('Date filtering functions', () => {
        beforeEach(() => {
            // Set up records with different dates for testing
            mockPayrollRecords = [
                {
                    ...mockPayrollRecords[0],
                    payDate: new Date('2024-01-15')
                },
                {
                    ...mockPayrollRecords[1],
                    payDate: new Date('2024-02-15')
                },
                {
                    id: 'payroll-3',
                    staffId: 'staff-1',
                    gymId: 'gym-1',
                    payPeriodStart: new Date('2024-03-01'),
                    payPeriodEnd: new Date('2024-03-31'),
                    payDate: new Date('2024-03-15'),
                    basePay: 4000,
                    overtimePay: 0,
                    leavePayments: 0,
                    bonuses: 0,
                    grossPay: 4000,
                    deductions: [],
                    totalDeductions: 800,
                    netPay: 3200,
                    status: PayrollStatus.PAID,
                    manualAdjustments: [],
                    createdAt: new Date('2024-03-31'),
                    updatedAt: new Date('2024-04-01')
                }
            ];
        });

        it('should filter payroll records by date range', () => {
            const startDate = new Date('2024-01-01');
            const endDate = new Date('2024-02-28');

            const result = filterPayrollByDateRange(mockPayrollRecords, startDate, endDate);

            expect(result).toHaveLength(2);
            expect(result.every(record =>
                record.payDate >= startDate && record.payDate <= endDate
            )).toBe(true);
        });

        it('should get year-to-date payroll records', () => {
            // Since we're using 2024 dates in our mock data, this should work as expected
            const result = getYearToDatePayroll(mockPayrollRecords);

            expect(result).toHaveLength(3); // All 2024 records
            expect(result.every(record =>
                record.payDate.getFullYear() === 2024
            )).toBe(true);
        });
    });
});