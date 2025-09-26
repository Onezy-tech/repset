'use client';

import { useSalaryNotifications } from '@/hooks/useSalaryNotifications';
import { useUser } from '@clerk/nextjs';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '../../../trpc';
import { PayrollRecord } from '../../../types';
import BenefitsOverview from './BenefitsOverview';
import PayrollHistory from './PayrollHistory';
import SalaryHeader, { PeriodFilter } from './SalaryHeader';
import { SalaryNotification, SalaryNotificationCenter, createSalaryNotification } from './SalaryNotificationCenter';
import SalaryOverview from './SalaryOverview';

/**
 * Example integration component showing how to use the salary notifications system
 * This demonstrates the complete integration of notifications with salary components
 */
export default function SalaryPageWithNotifications() {
    const params = useParams();
    const router = useRouter();
    const { user } = useUser();
    const gymId = params?.gymId as string;

    // Local state for notifications (in a real app, this might come from a global state or API)
    const [notifications, setNotifications] = useState<SalaryNotification[]>([]);

    // Initialize salary notifications with event handlers
    const { notify } = useSalaryNotifications({
        config: {
            showSuccess: true,
            showError: true,
            showInfo: true,
            showWarning: true,
            duration: 5000,
        },
        onViewPayroll: (payPeriod) => {
            console.log('Navigate to payroll details for:', payPeriod);
            // In a real app, you might navigate to a detailed payroll view
            // router.push(`/gym/${gymId}/staff/salary/payroll/${payPeriod}`);
        },
        onDownloadPayslip: (payPeriod) => {
            console.log('Download payslip for:', payPeriod);
            // This would trigger the payslip download
            // The PayrollHistory component already handles this
        },
        onViewAdjustment: (details) => {
            console.log('View salary adjustment details:', details);
            // Navigate to adjustment details or show modal
        },
        onViewBenefits: () => {
            console.log('Navigate to benefits section');
            // Scroll to or highlight benefits section
            const benefitsSection = document.getElementById('benefits-section');
            benefitsSection?.scrollIntoView({ behavior: 'smooth' });
        },
        onContactHR: (disputeId) => {
            console.log('Contact HR for dispute:', disputeId);
            // Open contact form or navigate to HR contact page
            // router.push(`/gym/${gymId}/staff/support?dispute=${disputeId}`);
        },
        onRetrySync: () => {
            console.log('Retry salary data sync');
            // Trigger manual data refresh
            window.location.reload();
        },
        onRetryPayslip: () => {
            console.log('Retry payslip generation');
            // This would be handled by the PayrollHistory component
        },
        onRetryLoad: (component) => {
            console.log('Retry loading component:', component);
            // Trigger component-specific retry logic
            window.location.reload();
        },
    });

    // Simulate receiving real-time notifications (in a real app, this would come from WebSocket/SSE)
    useEffect(() => {
        // Example: Simulate receiving a payroll calculation notification
        const simulateNotifications = () => {
            const exampleNotifications: SalaryNotification[] = [
                {
                    id: '1',
                    ...createSalaryNotification.payrollCalculated('January 2024', 50000),
                    timestamp: new Date(),
                    read: false,
                },
                {
                    id: '2',
                    ...createSalaryNotification.salaryAdjustment('bonus', 5000, 'Performance bonus'),
                    timestamp: new Date(Date.now() - 3600000), // 1 hour ago
                    read: false,
                },
                {
                    id: '3',
                    ...createSalaryNotification.payrollApproved('December 2023', 48000, new Date('2024-01-01')),
                    timestamp: new Date(Date.now() - 86400000), // 1 day ago
                    read: true,
                },
            ];

            setNotifications(exampleNotifications);
        };

        // Simulate notifications after component mount
        const timer = setTimeout(simulateNotifications, 1000);
        return () => clearTimeout(timer);
    }, []);

    // Handle real-time payroll updates (this would be connected to your real-time system)
    useEffect(() => {
        // Example: Listen for payroll status changes
        const handlePayrollUpdate = (event: CustomEvent) => {
            const { payPeriod, status, netAmount } = event.detail;

            if (status === 'APPROVED') {
                // Show approval notification
                notify.payrollApproved(payPeriod, netAmount);

                // Add to notification center
                const newNotification: SalaryNotification = {
                    id: Date.now().toString(),
                    ...createSalaryNotification.payrollApproved(payPeriod, netAmount),
                    timestamp: new Date(),
                    read: false,
                };

                setNotifications(prev => [newNotification, ...prev]);
            } else if (status === 'CALCULATED') {
                // Show calculation notification
                notify.payrollCalculated(payPeriod, netAmount);

                // Add to notification center
                const newNotification: SalaryNotification = {
                    id: Date.now().toString(),
                    ...createSalaryNotification.payrollCalculated(payPeriod, netAmount),
                    timestamp: new Date(),
                    read: false,
                };

                setNotifications(prev => [newNotification, ...prev]);
            }
        };

        // In a real app, you would listen to WebSocket events or server-sent events
        window.addEventListener('payroll:statusUpdate', handlePayrollUpdate as EventListener);

        return () => {
            window.removeEventListener('payroll:statusUpdate', handlePayrollUpdate as EventListener);
        };
    }, [notify]);

    // Handle salary adjustment notifications
    useEffect(() => {
        const handleSalaryAdjustment = (event: CustomEvent) => {
            const { type, amount, reason } = event.detail;

            // Show adjustment notification
            notify.salaryAdjustment(type, amount, reason);

            // Add to notification center
            const newNotification: SalaryNotification = {
                id: Date.now().toString(),
                ...createSalaryNotification.salaryAdjustment(type, amount, reason),
                timestamp: new Date(),
                read: false,
            };

            setNotifications(prev => [newNotification, ...prev]);
        };

        window.addEventListener('salary:adjustment', handleSalaryAdjustment as EventListener);

        return () => {
            window.removeEventListener('salary:adjustment', handleSalaryAdjustment as EventListener);
        };
    }, [notify]);

    // Notification center handlers
    const handleMarkAsRead = (notificationId: string) => {
        setNotifications(prev =>
            prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
        );
    };

    const handleMarkAllAsRead = () => {
        setNotifications(prev =>
            prev.map(n => ({ ...n, read: true }))
        );
    };

    const handleClearAll = () => {
        setNotifications([]);
    };

    // Example function to simulate payroll events (for demo purposes)
    const simulatePayrollEvent = (type: 'calculated' | 'approved' | 'adjustment') => {
        switch (type) {
            case 'calculated':
                window.dispatchEvent(new CustomEvent('payroll:statusUpdate', {
                    detail: {
                        payPeriod: 'February 2024',
                        status: 'CALCULATED',
                        netAmount: 52000
                    }
                }));
                break;
            case 'approved':
                window.dispatchEvent(new CustomEvent('payroll:statusUpdate', {
                    detail: {
                        payPeriod: 'February 2024',
                        status: 'APPROVED',
                        netAmount: 52000
                    }
                }));
                break;
            case 'adjustment':
                window.dispatchEvent(new CustomEvent('salary:adjustment', {
                    detail: {
                        type: 'bonus',
                        amount: 3000,
                        reason: 'Quarterly performance bonus'
                    }
                }));
                break;
        }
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
                {/* Header with Notification Center */}
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-2">Salary Overview</h1>
                        <p className="text-gray-400">
                            View your salary information, payroll history, and benefits
                        </p>
                    </div>

                    {/* Notification Center */}
                    <SalaryNotificationCenter
                        notifications={notifications}
                        onMarkAsRead={handleMarkAsRead}
                        onMarkAllAsRead={handleMarkAllAsRead}
                        onClearAll={handleClearAll}
                        onViewPayroll={(payPeriod) => {
                            console.log('Navigate to payroll:', payPeriod);
                        }}
                        onDownloadPayslip={(payPeriod) => {
                            console.log('Download payslip:', payPeriod);
                        }}
                        onViewBenefits={() => {
                            const benefitsSection = document.getElementById('benefits-section');
                            benefitsSection?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        onContactHR={(disputeId) => {
                            console.log('Contact HR for dispute:', disputeId);
                        }}
                    />
                </div>

                {/* Enhanced Salary Header with Period Filtering and Payslip Download */}
                <div className="mb-8">
                    <SalaryHeaderIntegration />
                </div>

                {/* Demo Controls (remove in production) */}
                <div className="mb-8 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                    <h3 className="text-lg font-semibold mb-4">Demo Controls (Development Only)</h3>
                    <div className="flex gap-4">
                        <button
                            onClick={() => simulatePayrollEvent('calculated')}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                        >
                            Simulate Payroll Calculated
                        </button>
                        <button
                            onClick={() => simulatePayrollEvent('approved')}
                            className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
                        >
                            Simulate Payroll Approved
                        </button>
                        <button
                            onClick={() => simulatePayrollEvent('adjustment')}
                            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
                        >
                            Simulate Salary Adjustment
                        </button>
                    </div>
                </div>

                {/* Salary Overview Section */}
                <div className="mb-8">
                    <SalaryOverview />
                </div>

                {/* Payroll History Section */}
                <div className="mb-8">
                    <PayrollHistory />
                </div>

                {/* Benefits Overview Section */}
                <div id="benefits-section" className="mb-8">
                    <BenefitsOverview />
                </div>
            </div>
        </div>
    );
}

/**
 * Integration component that demonstrates SalaryHeader with real data
 */
function SalaryHeaderIntegration() {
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
        console.log('Period changed to:', period, 'Date range:', getDateRange(period));
    };

    return (
        <SalaryHeader
            selectedPeriod={selectedPeriod}
            onPeriodChange={handlePeriodChange}
            currentPayrollRecord={currentPayrollRecord}
            isLoading={isLoadingCurrentPayroll}
        />
    );
}

// Export utility functions for external use
export const salaryNotificationUtils = {
    createNotification: createSalaryNotification,

    // Helper to create notification from payroll event
    createFromPayrollEvent: (event: {
        type: 'calculated' | 'approved' | 'processing' | 'paid';
        payPeriod: string;
        amount?: number;
        paymentDate?: Date;
    }): Omit<SalaryNotification, 'id' | 'timestamp' | 'read'> => {
        switch (event.type) {
            case 'calculated':
                return createSalaryNotification.payrollCalculated(event.payPeriod, event.amount);
            case 'approved':
                return createSalaryNotification.payrollApproved(event.payPeriod, event.amount!, event.paymentDate);
            default:
                return {
                    type: 'info',
                    title: 'Payroll Update',
                    message: `Payroll ${event.type} for ${event.payPeriod}`,
                    metadata: { payPeriod: event.payPeriod, amount: event.amount }
                };
        }
    },

    // Helper to create notification from salary adjustment
    createFromAdjustment: (adjustment: {
        type: 'increase' | 'decrease' | 'bonus' | 'deduction';
        amount: number;
        reason?: string;
    }): Omit<SalaryNotification, 'id' | 'timestamp' | 'read'> => {
        return createSalaryNotification.salaryAdjustment(adjustment.type, adjustment.amount, adjustment.reason);
    }
};