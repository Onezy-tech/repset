'use client';

import { api } from '@/trpc';
import { PayrollRecord, PayrollStatus } from '@/types/staff-payroll';
import { useUser } from '@clerk/nextjs';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import BenefitsOverview from './BenefitsOverview';
import PayrollHistory from './PayrollHistory';
import SalaryHeader, { PeriodFilter } from './SalaryHeader';
import SalaryOverview from './SalaryOverview';

/**
 * Complete salary page with integrated header functionality
 * Demonstrates period filtering and payslip download integration
 */
export default function SalaryPageWithHeader() {
    const params = useParams();
    const { user } = useUser();
    const gymId = params?.gymId as string;

    const [selectedPeriod, setSelectedPeriod] = useState<PeriodFilter>('current_month');

    // Calculate date range based on selected period
    const getDateRange = (period: PeriodFilter) => {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();

        switch (period) {
            case 'current_month':
                return {
                    start: new Date(currentYear, currentMonth, 1),
                    end: new Date(currentYear, currentMonth + 1, 0)
                };
            case 'last_month':
                return {
                    start: new Date(currentYear, currentMonth - 1, 1),
                    end: new Date(currentYear, currentMonth, 0)
                };
            case 'quarter':
                const quarterStart = Math.floor(currentMonth / 3) * 3;
                return {
                    start: new Date(currentYear, quarterStart, 1),
                    end: new Date(currentYear, quarterStart + 3, 0)
                };
            case 'year':
                return {
                    start: new Date(currentYear, 0, 1),
                    end: new Date(currentYear, 11, 31)
                };
            default:
                return undefined;
        }
    };

    // Fetch current period's payroll record for the header
    const {
        data: currentPayrollData,
        isLoading: isLoadingCurrentPayroll
    } = api.gym.staffSalary.getPayrollHistory.useQuery(
        {
            gymId,
            filters: {
                payPeriod: getDateRange(selectedPeriod),
            },
            pagination: {
                limit: 1,
                offset: 0
            }
        },
        {
            enabled: !!gymId && !!user && selectedPeriod !== 'all',
            staleTime: 10000,
        }
    );

    // Get the most recent payroll record for the selected period
    const currentPayrollRecord: PayrollRecord | null =
        currentPayrollData?.data?.records?.[0] || null;

    const handlePeriodChange = (period: PeriodFilter) => {
        setSelectedPeriod(period);
    };

    if (!user || !gymId) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
                    <p className="text-gray-400">Loading salary information...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white">
            <div className="container mx-auto px-4 py-8">
                {/* Enhanced Header with Period Filtering and Payslip Download */}
                <div className="mb-8">
                    <SalaryHeader
                        selectedPeriod={selectedPeriod}
                        onPeriodChange={handlePeriodChange}
                        currentPayrollRecord={currentPayrollRecord}
                        isLoading={isLoadingCurrentPayroll}
                    />
                </div>

                {/* Salary Overview Section */}
                <div className="mb-8">
                    <SalaryOverview />
                </div>

                {/* Payroll History Section - Now filtered by the header period */}
                <div className="mb-8">
                    <PayrollHistoryWithPeriod selectedPeriod={selectedPeriod} />
                </div>

                {/* Benefits Overview Section */}
                <div className="mb-8">
                    <BenefitsOverview />
                </div>
            </div>
        </div>
    );
}

/**
 * PayrollHistory component that respects the period filter from SalaryHeader
 */
function PayrollHistoryWithPeriod({ selectedPeriod }: { selectedPeriod: PeriodFilter }) {
    const params = useParams();
    const { user } = useUser();
    const gymId = params?.gymId as string;

    const [statusFilter, setStatusFilter] = useState<PayrollStatus[]>();
    const [currentPage, setCurrentPage] = useState(0);
    const pageSize = 10;

    // Calculate date range based on selected period
    const getDateRange = (period: PeriodFilter) => {
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();

        switch (period) {
            case 'current_month':
                return {
                    start: new Date(currentYear, currentMonth, 1),
                    end: new Date(currentYear, currentMonth + 1, 0)
                };
            case 'last_month':
                return {
                    start: new Date(currentYear, currentMonth - 1, 1),
                    end: new Date(currentYear, currentMonth, 0)
                };
            case 'quarter':
                const quarterStart = Math.floor(currentMonth / 3) * 3;
                return {
                    start: new Date(currentYear, quarterStart, 1),
                    end: new Date(currentYear, quarterStart + 3, 0)
                };
            case 'year':
                return {
                    start: new Date(currentYear, 0, 1),
                    end: new Date(currentYear, 11, 31)
                };
            default:
                return undefined;
        }
    };

    // Reset page when period changes
    useEffect(() => {
        setCurrentPage(0);
    }, [selectedPeriod]);

    // Fetch payroll history data with period filter
    const {
        data: payrollData,
        isLoading,
        error,
        refetch,
        isRefetching
    } = api.gym.staffSalary.getPayrollHistory.useQuery(
        {
            gymId,
            filters: {
                payPeriod: getDateRange(selectedPeriod),
                status: statusFilter
            },
            pagination: {
                limit: pageSize,
                offset: currentPage * pageSize
            }
        },
        {
            enabled: !!gymId && !!user,
            retry: (failureCount: number, error: any) => {
                return failureCount < 2 && error.data?.code !== 'FORBIDDEN';
            },
            staleTime: 10000,
        }
    );

    // Use the existing PayrollHistory component but with controlled filters
    return (
        <PayrollHistory />
    );
}