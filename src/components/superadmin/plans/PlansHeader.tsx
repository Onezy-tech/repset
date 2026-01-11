'use client';

import { api } from '@/trpc';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface PlansHeaderProps {
    setShowCreateModal: (value: boolean) => void;
    searchQuery?: string;
    onSearchChange?: (query: string) => void;
}

export default function PlansHeader({ setShowCreateModal, searchQuery = '', onSearchChange }: PlansHeaderProps) {
    const [isExporting, setIsExporting] = useState(false);
    const [mounted, setMounted] = useState(false);

    const { data: plansData } = api.superAdmin.getPlatformPlans.getAllPlatformPlans.useQuery();

    useEffect(() => {
        setMounted(true);
    }, []);

    const handleExportPlans = async () => {
        if (!plansData?.plans) {
            toast.error('No plans data to export');
            return;
        }

        setIsExporting(true);

        try {
            // Prepare CSV data
            const csvHeaders = ['Name', 'Description', 'Price', 'Duration (Days)', 'Trial Duration (Days)', 'Gym Limit', 'Features', 'Status', 'Active Subscriptions', 'Total Revenue', 'Razorpay Plan ID'];

            const csvRows = plansData.plans.map(plan => [
                plan.name,
                plan.description,
                plan.price,
                plan.duration,
                plan.trialDuration || 0,
                plan.gymLimit === -1 ? 'Unlimited' : plan.gymLimit,
                plan.platformPlanFeatures?.map((ppf: any) => ppf.feature.name).join('; '),
                plan.status,
                plan.activeSubscriptions || 0,
                plan.totalRevenue || 0,
                plan.razorpayPlanId || 'Not integrated'
            ]);

            const csvContent = [csvHeaders, ...csvRows]
                .map(row => row.map(cell => `"${cell}"`).join(','))
                .join('\n');

            // Create and download file
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);

            link.setAttribute('href', url);
            const currentDate = new Date().toISOString().split('T')[0];
            link.setAttribute('download', `platform-plans-${currentDate}.csv`);
            link.style.visibility = 'hidden';

            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            toast.success(`Exported ${plansData.plans.length} plans to CSV`);
        } catch (error) {
            toast.error('Failed to export plans');
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Export error:', error);
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white">Platform Plans</h1>
                    <p className="text-gray-400 mt-1">
                        Manage subscription plans for gym administrators
                        {mounted && plansData?.plans && (
                            <span className="text-blue-400">({plansData.plans.length} total)</span>
                        )}
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    {/* Search Bar */}
                    {onSearchChange && (
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <i className="ri-search-line text-gray-400"></i>
                            </div>
                            <input
                                type="text"
                                placeholder="Search plans..."
                                value={searchQuery}
                                onChange={(e) => onSearchChange(e.target.value)}
                                className="block w-full pl-10 pr-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>
                    )}

                    <button
                        onClick={handleExportPlans}
                        disabled={isExporting || !plansData?.plans?.length}
                        className="px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg border border-gray-700 transition-all duration-200 hover:border-gray-600 flex items-center gap-2 whitespace-nowrap"
                    >
                        {isExporting ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                        ) : (
                            <i className="ri-download-line"></i>
                        )}
                        {isExporting ? 'Exporting...' : 'Export Plans'}
                    </button>

                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-lg transition-all duration-200 shadow-lg hover:shadow-red-500/20 whitespace-nowrap flex items-center gap-2"
                    >
                        <i className="ri-add-line"></i>
                        Create Plan
                    </button>
                </div>
            </div>
        </>
    );
}
