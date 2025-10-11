
'use client';

import { api } from '@/trpc';
import { useEffect, useMemo, useState } from 'react';

const inr = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
});

const colors = ['blue', 'purple', 'green', 'orange', 'red', 'indigo', 'pink', 'yellow'];

export default function PlansOverview() {
    const [activeTab, setActiveTab] = useState('overview');
    const [showAllPlans, setShowAllPlans] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const [mounted, setMounted] = useState(false);

    const { data, isLoading, error, refetch } = api.superAdmin.getPlatformPlans.getAllPlatformPlans.useQuery();

    useEffect(() => {
        setMounted(true);
    }, []);

    const popularPlans = useMemo(() => {
        if (!data?.plans) return [];

        return data.plans
            .filter(plan => plan.status === 'ACTIVE')
            .map((plan, index) => ({
                id: plan.id,
                name: plan.name,
                subscriptions: plan.activeSubscriptions || 0,
                revenue: inr.format(plan.totalRevenue || 0),
                revenueRaw: plan.totalRevenue || 0,
                price: inr.format(Number(plan.price) || 0),
                growth: plan.activeSubscriptions > 0
                    ? `${plan.activeSubscriptions} subs`
                    : 'No subs',
                color: colors[index % colors.length],
                features: (plan.platformPlanFeatures || []).length,
                duration: plan.duration,
                isPopular: plan.isPopular || false
            }))
            .sort((a, b) => b.subscriptions - a.subscriptions)
            .slice(0, showAllPlans ? undefined : 5);
    }, [data, showAllPlans]);

    // Generate some mock recent activity based on plan data
    const recentActivity = useMemo(() => {
        if (!data?.plans) return [];

        const activities: any[] = [];

        // Add activity for new active plans
        data.plans.filter(p => p.status === 'ACTIVE').slice(0, 2).forEach(plan => {
            activities.push({
                action: 'Plan Active',
                plan: plan.name,
                user: 'System',
                time: 'Recently',
                icon: 'ri-check-circle-line',
                color: 'green',
                details: `${plan.activeSubscriptions || 0} subscriptions`
            });
        });

        // Add activity for high-revenue plans
        data.plans
            .filter(p => (p.totalRevenue || 0) > 0)
            .sort((a, b) => (b.totalRevenue || 0) - (a.totalRevenue || 0))
            .slice(0, 2)
            .forEach(plan => {
                activities.push({
                    action: 'Revenue Generated',
                    plan: plan.name,
                    user: 'Platform',
                    time: 'Ongoing',
                    icon: 'ri-money-dollar-circle-line',
                    color: 'blue',
                    details: inr.format(plan.totalRevenue || 0)
                });
            });

        // Add activity for plans with many features
        data.plans
            .filter(p => (p.platformPlanFeatures || []).length > 3)
            .slice(0, 1)
            .forEach(plan => {
                activities.push({
                    action: 'Feature Rich Plan',
                    plan: plan.name,
                    user: 'Admin',
                    time: 'Available',
                    icon: 'ri-star-line',
                    color: 'purple',
                    details: `${(plan.platformPlanFeatures || []).length} features`
                });
            });

        return activities.slice(0, 4);
    }, [data]);

    if (error) {
        return (
            <div className="bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-6 text-center">
                <i className="ri-error-warning-line text-2xl mb-2"></i>
                <p>Failed to load overview data</p>
                <button
                    onClick={() => refetch()}
                    className="mt-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
                >
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Popular Plans */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 relative">
                {isLoading && (
                    <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm rounded-xl flex items-center justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent"></div>
                    </div>
                )}

                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-white">
                        Top Performing Plans
                        {popularPlans.length > 0 && (
                            <span className="text-sm text-gray-400 font-normal ml-2">({popularPlans.length})</span>
                        )}
                    </h3>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => refetch()}
                            className="text-gray-400 hover:text-white text-sm p-1 rounded transition-colors"
                            title="Refresh data"
                        >
                            <i className="ri-refresh-line"></i>
                        </button>
                        {popularPlans.length > 3 && (
                            <button
                                onClick={() => setShowAllPlans(!showAllPlans)}
                                className="text-blue-400 hover:text-blue-300 text-xs px-2 py-1 bg-blue-500/10 rounded transition-colors"
                            >
                                {showAllPlans ? 'Show Less' : 'Show All'}
                            </button>
                        )}
                    </div>
                </div>

                <div className="space-y-4">
                    {popularPlans.length > 0 ? popularPlans.map((plan, index) => (
                        <div key={plan.id} className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg border border-gray-700 hover:border-gray-600 transition-colors">
                            <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full bg-${plan.color}-500 relative`}>
                                    {plan.isPopular && (
                                        <div className="absolute -top-1 -right-1 w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
                                    )}
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h4 className="font-medium text-white">{plan.name}</h4>
                                        {plan.isPopular && (
                                            <span className="px-1.5 py-0.5 text-xs bg-yellow-500/10 text-yellow-400 rounded">Popular</span>
                                        )}
                                    </div>
                                    <p className="text-sm text-gray-400">
                                        {mounted ? plan.subscriptions.toLocaleString('en-IN') : plan.subscriptions} subscriptions • {plan.features} features
                                    </p>
                                </div>
                            </div>

                            <div className="text-right">
                                <p className="font-semibold text-white">{plan.revenue}</p>
                                <p className="text-xs text-gray-400">{plan.price} price</p>
                                <p className="text-sm text-blue-400">{plan.growth}</p>
                            </div>
                        </div>
                    )) : (
                        <div className="text-center py-8 text-gray-400">
                            <i className="ri-inbox-line text-3xl mb-2"></i>
                            <p>No active plans found</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 relative">
                {isLoading && (
                    <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm rounded-xl flex items-center justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent"></div>
                    </div>
                )}

                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-white">
                        Recent Activity
                        {recentActivity.length > 0 && (
                            <span className="text-sm text-gray-400 font-normal ml-2">({recentActivity.length})</span>
                        )}
                    </h3>
                    <button
                        onClick={() => refetch()}
                        className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1"
                    >
                        <i className="ri-refresh-line"></i>
                        Refresh
                    </button>
                </div>

                <div className="space-y-4">
                    {recentActivity.length > 0 ? recentActivity.map((activity, index) => (
                        <div key={index} className="flex items-start gap-3 p-3 bg-gray-800/30 rounded-lg hover:bg-gray-800/50 transition-colors">
                            <div className={`w-8 h-8 rounded-full bg-${activity.color}-500/10 flex items-center justify-center mt-1 flex-shrink-0`}>
                                <i className={`${activity.icon} text-${activity.color}-400 text-sm`}></i>
                            </div>

                            <div className="flex-1 min-w-0">
                                <p className="text-sm text-white">
                                    <span className="font-medium">{activity.action}</span>
                                    <span className="text-gray-400"> - {activity.plan}</span>
                                </p>
                                <p className="text-xs text-gray-500">
                                    by {activity.user} • {activity.time}
                                    {activity.details && (
                                        <span className="text-gray-400"> • {activity.details}</span>
                                    )}
                                </p>
                            </div>
                        </div>
                    )) : (
                        <div className="text-center py-8 text-gray-400">
                            <i className="ri-time-line text-3xl mb-2"></i>
                            <p>No recent activity</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
