'use client';

import { api } from '@/trpc';
import { motion } from 'framer-motion';
import { useState } from 'react';

interface FeatureUsageStats {
    featureId: string;
    featureCode: string;
    featureName: string;
    category: string;
    totalPlans: number;
    activePlans: number;
    totalSubscriptions: number;
    activeSubscriptions: number;
    usagePercentage: number;
    revenueImpact: number;
    tier1Usage: number;
    tier2Usage: number;
    tier3Usage: number;
}

interface PlanFeatureStats {
    planId: string;
    planName: string;
    tier: number;
    totalFeatures: number;
    coreFeatures: number;
    advancedFeatures: number;
    subscriptions: number;
    revenue: number;
}

export default function FeatureUsageAnalytics() {
    const [selectedTimeRange, setSelectedTimeRange] = useState('30d');
    const [selectedCategory, setSelectedCategory] = useState('all');

    // Fetch feature usage analytics
    const { data: featureUsageResponse, isLoading: loadingFeatureUsage } =
        api.superAdmin.features.getFeatureUsageAnalytics.useQuery({
            timeRange: selectedTimeRange,
            category: selectedCategory === 'all' ? undefined : selectedCategory
        });

    // Fetch plan feature statistics
    const { data: planStatsResponse, isLoading: loadingPlanStats } =
        api.superAdmin.features.getPlanFeatureStatistics.useQuery();

    // Fetch upgrade opportunities
    const { data: upgradeOpportunitiesResponse } =
        api.superAdmin.features.getUpgradeOpportunities.useQuery();

    const featureUsageStats: FeatureUsageStats[] = featureUsageResponse?.data || [];
    const planStats: PlanFeatureStats[] = planStatsResponse?.data || [];
    const upgradeOpportunities = upgradeOpportunitiesResponse?.data || [];

    const categories = [
        { value: 'all', label: 'All Categories' },
        { value: 'core', label: 'Core Features' },
        { value: 'analytics', label: 'Analytics' },
        { value: 'staff', label: 'Staff Management' },
        { value: 'communication', label: 'Communication' },
        { value: 'advanced', label: 'Advanced Features' }
    ];

    const timeRanges = [
        { value: '7d', label: 'Last 7 days' },
        { value: '30d', label: 'Last 30 days' },
        { value: '90d', label: 'Last 90 days' },
        { value: '1y', label: 'Last year' }
    ];

    const getCategoryIcon = (category: string) => {
        const iconMap: Record<string, string> = {
            'core': 'ri-shield-check-line',
            'analytics': 'ri-bar-chart-line',
            'staff': 'ri-team-line',
            'communication': 'ri-message-line',
            'advanced': 'ri-rocket-line',
            'support': 'ri-customer-service-line'
        };
        return iconMap[category] || 'ri-function-line';
    };

    const getCategoryColor = (category: string) => {
        const colorMap: Record<string, string> = {
            'core': 'text-green-400',
            'analytics': 'text-blue-400',
            'staff': 'text-purple-400',
            'communication': 'text-yellow-400',
            'advanced': 'text-red-400',
            'support': 'text-indigo-400'
        };
        return colorMap[category] || 'text-gray-400';
    };

    const getUsageColor = (percentage: number) => {
        if (percentage >= 80) return 'text-green-400';
        if (percentage >= 60) return 'text-yellow-400';
        if (percentage >= 40) return 'text-orange-400';
        return 'text-red-400';
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    };

    return (
        <div className="space-y-6">
            {/* Header and Filters */}
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-white mb-2">Feature Usage Analytics</h2>
                    <p className="text-gray-400">Monitor feature adoption and identify upgrade opportunities</p>
                </div>

                <div className="flex gap-3">
                    <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
                    >
                        {categories.map(cat => (
                            <option key={cat.value} value={cat.value}>{cat.label}</option>
                        ))}
                    </select>

                    <select
                        value={selectedTimeRange}
                        onChange={(e) => setSelectedTimeRange(e.target.value)}
                        className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
                    >
                        {timeRanges.map(range => (
                            <option key={range.value} value={range.value}>{range.label}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                            <i className="ri-function-line text-blue-400"></i>
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm text-gray-400">Total Features</p>
                            <p className="text-xl font-semibold text-white">{featureUsageStats.length}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-green-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                            <i className="ri-checkbox-circle-line text-green-400"></i>
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm text-gray-400">Active Features</p>
                            <p className="text-xl font-semibold text-white">
                                {featureUsageStats.filter(f => f.activeSubscriptions > 0).length}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                            <i className="ri-arrow-up-line text-purple-400"></i>
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm text-gray-400 truncate">Upgrade Opportunities</p>
                            <p className="text-xl font-semibold text-white">{upgradeOpportunities.length}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-yellow-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                            <i className="ri-money-dollar-circle-line text-yellow-400"></i>
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm text-gray-400">Revenue Impact</p>
                            <p className="text-lg sm:text-xl font-semibold text-white break-all">
                                {formatCurrency(featureUsageStats.reduce((sum, f) => sum + f.revenueImpact, 0))}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* Feature Usage Statistics */}
                <div className="xl:col-span-2 bg-gray-800/30 rounded-xl p-4 border border-gray-700">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-white">Feature Usage by Category</h3>
                        {loadingFeatureUsage && (
                            <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                        {featureUsageStats.slice(0, 20).map((feature) => (
                            <motion.div
                                key={feature.featureId}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="flex items-start gap-2 p-3 bg-gray-900/50 rounded-lg"
                            >
                                <i className={`${getCategoryIcon(feature.category)} ${getCategoryColor(feature.category)} flex-shrink-0 mt-0.5 text-sm`}></i>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2 mb-1">
                                        <div className="min-w-0 flex-1">
                                            <p className="text-white font-medium text-xs truncate">{feature.featureName}</p>
                                            <p className="text-[10px] text-gray-400 font-mono break-all">{feature.featureCode}</p>
                                        </div>

                                        <div className="text-right flex-shrink-0">
                                            <p className={`text-xs font-medium ${getUsageColor(feature.usagePercentage)}`}>
                                                {feature.usagePercentage.toFixed(1)}%
                                            </p>
                                            <p className="text-[10px] text-gray-400 whitespace-nowrap">
                                                {feature.activeSubscriptions}/{feature.totalSubscriptions}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>

                {/* Plan Feature Statistics */}
                <div className="bg-gray-800/30 rounded-xl p-4 border border-gray-700">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-white">Plan Distribution</h3>
                        {loadingPlanStats && (
                            <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                        )}
                    </div>

                    <div className="space-y-3 max-h-96 overflow-y-auto">
                        {planStats.map((plan) => (
                            <div key={plan.planId} className="p-3 bg-gray-900/50 rounded-lg">
                                <div className="flex items-start justify-between gap-2 mb-2">
                                    <div className="min-w-0 flex-1">
                                        <h4 className="text-white font-medium truncate text-sm">{plan.planName}</h4>
                                        <p className="text-xs text-gray-400">Tier {plan.tier}</p>
                                    </div>
                                    <div className="text-right flex-shrink-0">
                                        <p className="text-xs text-white whitespace-nowrap">{plan.totalFeatures} features</p>
                                        <p className="text-[10px] text-gray-400 whitespace-nowrap">{plan.subscriptions} subs</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2 text-[10px]">
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Core:</span>
                                        <span className="text-green-400">{plan.coreFeatures}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Adv:</span>
                                        <span className="text-blue-400">{plan.advancedFeatures}</span>
                                    </div>
                                </div>

                                <div className="mt-2 pt-2 border-t border-gray-800">
                                    <div className="flex justify-between text-[10px]">
                                        <span className="text-gray-400">Revenue:</span>
                                        <span className="text-yellow-400 break-all">{formatCurrency(plan.revenue)}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Upgrade Opportunities */}
            {upgradeOpportunities.length > 0 && (
                <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-xl p-4 border border-purple-500/20">
                    <div className="flex items-center gap-2 mb-3">
                        <i className="ri-lightbulb-line text-purple-400"></i>
                        <h3 className="text-lg font-semibold text-purple-300">Upgrade Opportunities</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {upgradeOpportunities.slice(0, 9).map((opportunity: any, index: number) => (
                            <div key={index} className="p-3 bg-gray-900/30 rounded-lg border border-gray-700">
                                <div className="flex items-start justify-between gap-2 mb-2">
                                    <h4 className="text-white font-medium text-xs truncate flex-1">{opportunity.gymName}</h4>
                                    <span className="px-1.5 py-0.5 bg-purple-500/20 text-purple-300 rounded text-[10px] flex-shrink-0 whitespace-nowrap">
                                        T{opportunity.currentTier}→{opportunity.suggestedTier}
                                    </span>
                                </div>
                                <p className="text-[10px] text-gray-400 mb-2 line-clamp-2 leading-relaxed">{opportunity.reason}</p>
                                <div className="flex justify-between text-[10px]">
                                    <span className="text-gray-400">Revenue:</span>
                                    <span className="text-green-400 break-all">{formatCurrency(opportunity.potentialRevenue)}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}