'use client';

import { api } from '@/trpc';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

const inr = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
});

export default function PlansStats() {
    const [isExporting, setIsExporting] = useState(false);
    const [mounted, setMounted] = useState(false);
    const { data, isLoading, error } = api.superAdmin.getPlatformPlans.getAllPlatformPlans.useQuery();

    useEffect(() => {
        setMounted(true);
    }, []);

    const handleExportStats = async () => {
        if (!data?.plans) {
            toast.error('No data to export');
            return;
        }

        setIsExporting(true);

        try {
            const plans = data.plans;
            const totalPlans = plans.length;
            const activePlans = plans.filter(p => p.status === 'ACTIVE').length;
            const inactivePlans = totalPlans - activePlans;
            const totalSubscriptions = plans.reduce((sum, p) => sum + (p.activeSubscriptions || 0), 0);
            const totalRevenue = plans.reduce((sum, p) => sum + (p.totalRevenue || 0), 0);
            const averagePlanPrice = totalPlans > 0 ? plans.reduce((sum, p) => sum + Number(p.price || 0), 0) / totalPlans : 0;
            const revenuePerSub = totalSubscriptions > 0 ? totalRevenue / totalSubscriptions : 0;

            // Prepare detailed statistics
            const statsData = [
                ['Platform Statistics Summary', '', ''],
                ['Generated on', mounted ? new Date().toLocaleString() : 'Loading...', ''],
                ['', '', ''],
                ['Metric', 'Value', 'Details'],
                ['Total Plans', totalPlans.toString(), `${activePlans} active, ${inactivePlans} inactive`],
                ['Active Subscriptions', mounted ? totalSubscriptions.toLocaleString('en-IN') : totalSubscriptions.toString(), `Across ${activePlans} active plans`],
                ['Total Revenue', inr.format(totalRevenue), `${revenuePerSub.toFixed(2)} INR per subscription`],
                ['Average Plan Price', inr.format(averagePlanPrice), `Based on ${totalPlans} plans`],
                ['', '', ''],
                ['Plan Breakdown', '', ''],
                ['Plan Name', 'Price (INR)', 'Subscriptions', 'Revenue (INR)', 'Status', 'Features'],
                ...plans.map(plan => [
                    plan.name,
                    plan.price,
                    (plan.activeSubscriptions || 0).toString(),
                    (plan.totalRevenue || 0).toString(),
                    plan.status,
                    (plan.platformPlanFeatures?.length || 0).toString() + ' features'
                ])
            ];

            const csvContent = statsData
                .map(row => row.map(cell => `"${cell}"`).join(','))
                .join('\n');

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);

            link.setAttribute('href', url);
            const currentDate = new Date().toISOString().split('T')[0];
            link.setAttribute('download', `platform-statistics-${currentDate}.csv`);
            link.style.visibility = 'hidden';

            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            toast.success('Statistics exported successfully!');
        } catch (error) {
            toast.error('Failed to export statistics');
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Export error:', error);
        } finally {
            setIsExporting(false);
        }
    };

    const stats = useMemo(() => {
        if (!data?.plans) {
            return [
                {
                    label: 'Total Plans',
                    value: '0',
                    change: '',
                    changeType: 'neutral',
                    icon: 'ri-file-list-3-line',
                    loading: isLoading
                },
                {
                    label: 'Active Subscriptions',
                    value: '0',
                    change: '',
                    changeType: 'neutral',
                    icon: 'ri-user-line',
                    loading: isLoading
                },
                {
                    label: 'Total Revenue',
                    value: inr.format(0),
                    change: '',
                    changeType: 'neutral',
                    icon: 'ri-money-dollar-circle-line',
                    loading: isLoading
                },
                {
                    label: 'Avg. Plan Price',
                    value: inr.format(0),
                    change: '',
                    changeType: 'neutral',
                    icon: 'ri-pie-chart-line',
                    loading: isLoading
                }
            ];
        }

        const plans = data.plans;
        const totalPlans = plans.length;
        const activePlans = plans.filter(p => p.status === 'ACTIVE').length;
        const totalSubscriptions = plans.reduce((sum, p) => sum + (p.activeSubscriptions || 0), 0);
        const totalRevenue = plans.reduce((sum, p) => sum + (p.totalRevenue || 0), 0);
        const averagePlanPrice = totalPlans > 0 ? plans.reduce((sum, p) => sum + Number(p.price || 0), 0) / totalPlans : 0;

        // Calculate some basic growth indicators (simulated for demo)
        const activePercentage = totalPlans > 0 ? (activePlans / totalPlans) * 100 : 0;
        const revenuePerSub = totalSubscriptions > 0 ? totalRevenue / totalSubscriptions : 0;

        return [
            {
                label: 'Total Plans',
                value: totalPlans.toString(),
                change: `${activePlans} active`,
                changeType: activePercentage > 70 ? 'positive' : activePercentage > 50 ? 'neutral' : 'negative',
                icon: 'ri-file-list-3-line',
                loading: false
            },
            {
                label: 'Active Subscriptions',
                value: mounted ? totalSubscriptions.toLocaleString('en-IN') : totalSubscriptions.toString(),
                change: totalSubscriptions > 0 ? `${inr.format(revenuePerSub)} avg` : 'No data',
                changeType: totalSubscriptions > 1000 ? 'positive' : totalSubscriptions > 100 ? 'neutral' : 'negative',
                icon: 'ri-user-line',
                loading: false
            },
            {
                label: 'Total Revenue',
                value: inr.format(totalRevenue),
                change: totalRevenue > 0 ? `${plans.filter(p => (p.totalRevenue || 0) > 0).length} earning` : 'No revenue',
                changeType: totalRevenue > 100000 ? 'positive' : totalRevenue > 10000 ? 'neutral' : 'negative',
                icon: 'ri-money-dollar-circle-line',
                loading: false
            },
            {
                label: 'Avg. Plan Price',
                value: inr.format(averagePlanPrice),
                change: totalPlans > 0 ? `${totalPlans} plans` : 'No plans',
                changeType: averagePlanPrice > 1000 ? 'positive' : averagePlanPrice > 500 ? 'neutral' : 'negative',
                icon: 'ri-pie-chart-line',
                loading: false
            }
        ];
    }, [data, isLoading]);

    if (error) {
        return (
            <div className="bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-6 text-center">
                <i className="ri-error-warning-line text-2xl mb-2"></i>
                <p>Failed to load statistics</p>
            </div>
        );
    }

    return (
        <>
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">Platform Statistics</h2>
                <button
                    onClick={handleExportStats}
                    disabled={isExporting || !data?.plans?.length}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2 text-sm"
                >
                    {isExporting ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    ) : (
                        <i className="ri-file-excel-line"></i>
                    )}
                    {isExporting ? 'Exporting...' : 'Export Stats'}
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, index) => (
                    <div key={index} className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 relative">
                        {stat.loading && (
                            <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm rounded-xl flex items-center justify-center">
                                <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent"></div>
                            </div>
                        )}

                        <div className="flex items-center justify-between mb-4">
                            <div className={`w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center`}>
                                <i className={`${stat.icon} text-blue-400 text-xl`}></i>
                            </div>
                            {stat.change && (
                                <span className={`text-sm px-2 py-1 rounded-full ${stat.changeType === 'positive'
                                    ? 'bg-green-500/10 text-green-400'
                                    : stat.changeType === 'negative'
                                        ? 'bg-red-500/10 text-red-400'
                                        : 'bg-gray-500/10 text-gray-400'
                                    }`}>
                                    {stat.change}
                                </span>
                            )}
                        </div>

                        <h3 className="text-2xl font-bold text-white mb-1">{stat.value}</h3>
                        <p className="text-gray-400 text-sm">{stat.label}</p>
                    </div>
                ))}
            </div>
        </>
    );
}
