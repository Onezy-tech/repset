/**
 * Staff Salary Service Tests
 * Unit tests for the staff salary service functionality
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ServiceContext } from '../../../../../types/service';
import { PayrollStatus } from '../../../../../types/staff-payroll';
import { SalaryType } from '../../../../../types/staff-roles';
import { StaffSalaryService } from '../staffSalaryService';

// Mock Prisma client
const mockPrisma = {
    staffProfile: {
        findUnique: vi.fn(),
    },
    userRole: {
        findFirst: vi.fn(),
    },
    staffPayroll: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        count: vi.fn(),
    },
} as any;

// Mock service context
const mockContext: ServiceContext = {
    prisma: mockPrisma,
    user: {
        id: 'user-123',
        clerkId: 'clerk-123',
        platformRoles: 'USER',
    },
};

describe('StaffSalaryService', () => {
    let service: StaffSalaryService;

    beforeEach(() => {
        service = new StaffSalaryService();
        vi.clearAllMocks();
    });

    describe('getStaffSalaryOverview', () => {
        it('should return salary overview for valid staff member', async () => {
            // Mock staff profile with employment details
            const mockStaffProfile = {
                id: 'staff-123',
                userId: 'user-123',
                employmentDetails: {
                    baseSalary: 50000,
                    salaryType: SalaryType.MONTHLY,
                    currency: 'INR',
                },
            };

            // Mock user role
            const mockUserRole = {
                userId: 'user-123',
                gymId: 'gym-123',
                role: 'STAFF',
            };

            // Mock payroll records
            const mockPayrollRecords = [
                {
                    netPay: { toNumber: () => 45000 },
                    bonuses: { toNumber: () => 5000 },
                    totalDeductions: { toNumber: () => 5000 },
                },
                {
                    netPay: { toNumber: () => 47000 },
                    bonuses: { toNumber: () => 3000 },
                    totalDeductions: { toNumber: () => 3000 },
                },
            ];

            mockPrisma.staffProfile.findUnique.mockResolvedValue(mockStaffProfile);
            mockPrisma.userRole.findFirst.mockResolvedValue(mockUserRole);
            mockPrisma.staffPayroll.findMany
                .mockResolvedValueOnce(mockPayrollRecords) // Current year
                .mockResolvedValueOnce([]); // Previous year

            const result = await service.getStaffSalaryOverview(
                mockContext,
                'staff-123',
                'gym-123'
            );

            expect(result).toEqual({
                currentSalary: {
                    amount: 50000,
                    type: SalaryType.MONTHLY,
                    currency: 'INR',
                    period: 'per month',
                },
                yearToDateEarnings: {
                    total: 92000, // 45000 + 47000
                    change: 100, // 100% increase from 0
                    changeType: 'positive',
                },
                bonusesAndIncentives: {
                    total: 8000, // 5000 + 3000
                    change: 100,
                    changeType: 'positive',
                },
                deductions: {
                    total: 8000, // 5000 + 3000
                    change: 100,
                    changeType: 'positive',
                },
            });
        });

        it('should throw error for non-existent staff member', async () => {
            mockPrisma.staffProfile.findUnique.mockResolvedValue(null);

            await expect(
                service.getStaffSalaryOverview(mockContext, 'invalid-staff', 'gym-123')
            ).rejects.toThrow('Staff member not found');
        });
    });

    describe('getStaffPayrollHistory', () => {
        it('should return paginated payroll history', async () => {
            // Mock staff profile
            const mockStaffProfile = {
                id: 'staff-123',
                userId: 'user-123',
                employmentDetails: { baseSalary: 50000 },
            };

            // Mock user role
            const mockUserRole = {
                userId: 'user-123',
                gymId: 'gym-123',
                role: 'STAFF',
            };

            // Mock payroll records
            const mockPayrollRecords = [
                {
                    id: 'payroll-1',
                    staffId: 'staff-123',
                    gymId: 'gym-123',
                    payPeriodStart: new Date('2024-01-01'),
                    payPeriodEnd: new Date('2024-01-31'),
                    payDate: new Date('2024-02-05'),
                    basePay: { toNumber: () => 45000 },
                    overtimePay: { toNumber: () => 2000 },
                    leavePayments: { toNumber: () => 0 },
                    bonuses: { toNumber: () => 3000 },
                    grossPay: { toNumber: () => 50000 },
                    deductions: [],
                    totalDeductions: { toNumber: () => 5000 },
                    netPay: { toNumber: () => 45000 },
                    status: PayrollStatus.PAID,
                    calculatedBy: 'admin-123',
                    approvedBy: 'admin-123',
                    notes: null,
                    manualAdjustments: [],
                    createdAt: new Date('2024-02-01'),
                    updatedAt: new Date('2024-02-05'),
                },
            ];

            mockPrisma.staffProfile.findUnique.mockResolvedValue(mockStaffProfile);
            mockPrisma.userRole.findFirst.mockResolvedValue(mockUserRole);
            mockPrisma.staffPayroll.findMany.mockResolvedValue(mockPayrollRecords);
            mockPrisma.staffPayroll.count.mockResolvedValue(1);

            const result = await service.getStaffPayrollHistory(
                mockContext,
                'staff-123',
                'gym-123'
            );

            expect(result.total).toBe(1);
            expect(result.records).toHaveLength(1);
            expect(result.records[0]).toMatchObject({
                id: 'payroll-1',
                staffId: 'staff-123',
                gymId: 'gym-123',
                basePay: 45000,
                netPay: 45000,
                status: PayrollStatus.PAID,
            });
        });
    });

    describe('getStaffBenefits', () => {
        it('should return staff benefits information', async () => {
            // Mock staff profile with employment details
            const mockStaffProfile = {
                id: 'staff-123',
                userId: 'user-123',
                employmentDetails: {
                    annualLeaveEntitlement: 21,
                    sickLeaveEntitlement: 10,
                    personalLeaveEntitlement: 5,
                    paidHolidays: ['New Year', 'Independence Day'],
                    benefits: ['Health Insurance', 'Gym Membership'],
                    deductionPolicies: [
                        {
                            id: 'policy-1',
                            name: 'Tax Deduction',
                            type: 'PERCENTAGE',
                            amount: 10,
                            description: 'Income tax deduction',
                        },
                    ],
                },
            };

            // Mock user role
            const mockUserRole = {
                userId: 'user-123',
                gymId: 'gym-123',
                role: 'STAFF',
            };

            mockPrisma.staffProfile.findUnique.mockResolvedValue(mockStaffProfile);
            mockPrisma.userRole.findFirst.mockResolvedValue(mockUserRole);

            const result = await service.getStaffBenefits(
                mockContext,
                'staff-123',
                'gym-123'
            );

            expect(result).toEqual({
                employmentBenefits: {
                    annualLeave: 21,
                    sickLeave: 10,
                    personalLeave: 5,
                    paidHolidays: ['New Year', 'Independence Day'],
                },
                benefitTags: ['Health Insurance', 'Gym Membership'],
                deductionPolicies: [
                    {
                        id: 'policy-1',
                        name: 'Tax Deduction',
                        type: 'PERCENTAGE',
                        amount: 10,
                        description: 'Income tax deduction',
                        calculationBasis: 'Gross Pay',
                    },
                ],
            });
        });
    });
});