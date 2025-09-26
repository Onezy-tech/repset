'use client';

import { PayrollRecord, PayrollStatus } from '@/types/staff-payroll';
import { useState } from 'react';
import SalaryHeader, { PeriodFilter } from './SalaryHeader';

/**
 * Demo component to showcase SalaryHeader functionality
 * This demonstrates period filtering and payslip download integration
 */
export default function SalaryHeaderDemo() {
    const [selectedPeriod, setSelectedPeriod] = useState<PeriodFilter>('current_month');

    // Mock payroll records for different periods
    const mockPayrollRecords: Record<PeriodFilter, PayrollRecord | null> = {
        current_month: {
            id: 'payroll-current',
            staffId: 'staff-1',
            gymId: 'gym-1',
            payPeriodStart: new Date('2024-01-01'),
            payPeriodEnd: new Date('2024-01-31'),
            payDate: new Date('2024-02-01'),
            basePay: 50000,
            overtimePay: 5000,
            leavePayments: 0,
            bonuses: 2000,
            grossPay: 57000,
            deductions: [],
            totalDeductions: 7000,
            netPay: 50000,
            status: PayrollStatus.APPROVED,
            manualAdjustments: [],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        last_month: {
            id: 'payroll-last',
            staffId: 'staff-1',
            gymId: 'gym-1',
            payPeriodStart: new Date('2023-12-01'),
            payPeriodEnd: new Date('2023-12-31'),
            payDate: new Date('2024-01-01'),
            basePay: 48000,
            overtimePay: 3000,
            leavePayments: 1000,
            bonuses: 1000,
            grossPay: 53000,
            deductions: [],
            totalDeductions: 6500,
            netPay: 46500,
            status: PayrollStatus.PAID,
            manualAdjustments: [],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        quarter: {
            id: 'payroll-quarter',
            staffId: 'staff-1',
            gymId: 'gym-1',
            payPeriodStart: new Date('2024-01-01'),
            payPeriodEnd: new Date('2024-03-31'),
            payDate: new Date('2024-04-01'),
            basePay: 150000,
            overtimePay: 15000,
            leavePayments: 2000,
            bonuses: 8000,
            grossPay: 175000,
            deductions: [],
            totalDeductions: 21000,
            netPay: 154000,
            status: PayrollStatus.CALCULATED,
            manualAdjustments: [],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        year: null, // No annual payroll record
        all: null, // All time view doesn't have a single record
    };

    const handlePeriodChange = (period: PeriodFilter) => {
        setSelectedPeriod(period);
        console.log('Period changed to:', period);
    };

    const currentPayrollRecord = mockPayrollRecords[selectedPeriod];

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white p-8">
            <div className="max-w-6xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold mb-4">SalaryHeader Component Demo</h1>
                    <p className="text-gray-400 mb-6">
                        This demo shows the SalaryHeader component with period filtering and payslip download functionality.
                        Try changing the period to see how the payroll record and download button state changes.
                    </p>
                </div>

                {/* SalaryHeader Component */}
                <div className="mb-8">
                    <SalaryHeader
                        selectedPeriod={selectedPeriod}
                        onPeriodChange={handlePeriodChange}
                        currentPayrollRecord={currentPayrollRecord}
                        isLoading={false}
                    />
                </div>

                {/* Demo Information */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Current State */}
                    <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-6">
                        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <i className="ri-information-line text-blue-400"></i>
                            Current State
                        </h3>
                        <div className="space-y-3 text-sm">
                            <div>
                                <span className="text-gray-400">Selected Period:</span>
                                <span className="ml-2 text-white font-medium">{selectedPeriod}</span>
                            </div>
                            <div>
                                <span className="text-gray-400">Payroll Record:</span>
                                <span className="ml-2 text-white font-medium">
                                    {currentPayrollRecord ? 'Available' : 'Not Available'}
                                </span>
                            </div>
                            {currentPayrollRecord && (
                                <>
                                    <div>
                                        <span className="text-gray-400">Status:</span>
                                        <span className={`ml-2 px-2 py-1 rounded text-xs ${currentPayrollRecord.status === PayrollStatus.APPROVED
                                                ? 'bg-green-500/20 text-green-400'
                                                : currentPayrollRecord.status === PayrollStatus.PAID
                                                    ? 'bg-blue-500/20 text-blue-400'
                                                    : currentPayrollRecord.status === PayrollStatus.CALCULATED
                                                        ? 'bg-yellow-500/20 text-yellow-400'
                                                        : 'bg-gray-500/20 text-gray-400'
                                            }`}>
                                            {currentPayrollRecord.status}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-gray-400">Net Pay:</span>
                                        <span className="ml-2 text-white font-medium">
                                            ₹{currentPayrollRecord.netPay.toLocaleString()}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-gray-400">Download Available:</span>
                                        <span className={`ml-2 font-medium ${currentPayrollRecord.status === PayrollStatus.APPROVED ||
                                                currentPayrollRecord.status === PayrollStatus.PAID
                                                ? 'text-green-400'
                                                : 'text-red-400'
                                            }`}>
                                            {currentPayrollRecord.status === PayrollStatus.APPROVED ||
                                                currentPayrollRecord.status === PayrollStatus.PAID ? 'Yes' : 'No'}
                                        </span>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Feature Explanation */}
                    <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-6">
                        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <i className="ri-lightbulb-line text-yellow-400"></i>
                            Features Demonstrated
                        </h3>
                        <ul className="space-y-2 text-sm text-gray-300">
                            <li className="flex items-start gap-2">
                                <i className="ri-check-line text-green-400 mt-0.5"></i>
                                <span>Period filtering (Current Month, Last Month, Quarter, Year, All Time)</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <i className="ri-check-line text-green-400 mt-0.5"></i>
                                <span>Dynamic payroll record display based on selected period</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <i className="ri-check-line text-green-400 mt-0.5"></i>
                                <span>Payslip download button with status-based enabling/disabling</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <i className="ri-check-line text-green-400 mt-0.5"></i>
                                <span>Loading states and proper error handling</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <i className="ri-check-line text-green-400 mt-0.5"></i>
                                <span>Helpful tooltips and user feedback</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <i className="ri-check-line text-green-400 mt-0.5"></i>
                                <span>Integration with tRPC for payslip download</span>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Usage Instructions */}
                <div className="mt-8 bg-blue-900/20 border border-blue-800 rounded-lg p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <i className="ri-code-line text-blue-400"></i>
                        Integration Instructions
                    </h3>
                    <div className="text-sm text-gray-300 space-y-2">
                        <p>To integrate the SalaryHeader component in your salary page:</p>
                        <ol className="list-decimal list-inside space-y-1 ml-4">
                            <li>Import the SalaryHeader component and PeriodFilter type</li>
                            <li>Manage the selected period state in your parent component</li>
                            <li>Fetch the current payroll record for the selected period</li>
                            <li>Pass the period, change handler, and payroll record as props</li>
                            <li>The component handles payslip download automatically via tRPC</li>
                        </ol>
                    </div>
                </div>
            </div>
        </div>
    );
}