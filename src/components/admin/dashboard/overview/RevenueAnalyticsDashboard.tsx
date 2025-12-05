'use client';

import { api } from '@/trpc/provider';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface RevenueAnalyticsDashboardProps {
    gymId: string;
}

export default function RevenueAnalyticsDashboard({ gymId }: RevenueAnalyticsDashboardProps) {
    const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d');

    // Get current month date range
    const getCurrentMonthRange = () => {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        return { start, end };
    };

    const { start, end } = getCurrentMonthRange();

    // Fetch revenue analytics
    const {
        data: revenueAnalytics,
        isLoading: analyticsLoading,
        error: analyticsError,
    } = api.gym.financialAnalytics.getRevenueAnalytics.useQuery(
        {
            gymId,
            dateRange: { start, end }
        },
        {
            staleTime: 5 * 60 * 1000,
            cacheTime: 10 * 60 * 1000,
        }
    );

    // Fetch revenue trend
    const {
        data: revenueTrend,
        isLoading: trendLoading,
        error: trendError,
    } = api.gym.financialAnalytics.getRevenueTrend.useQuery(
        {
            gymId,
            months: timeRange === '7d' ? 3 : timeRange === '30d' ? 6 : 12
        },
        {
            staleTime: 5 * 60 * 1000,
            cacheTime: 10 * 60 * 1000,
        }
    );

    // Format currency
    const formatCurrency = (value: number): string => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(value);
    };

    // Format percentage
    const formatPercentage = (value: number): string => {
        return `${value.toFixed(1)}%`;
    };

    const isLoading = analyticsLoading || trendLoading;
    const hasError = analyticsError || trendError;

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="animate-pulse">
                    <div className="h-6 bg-gray-700/50 rounded mb-4 w-1/3"></div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="h-64 bg-gray-800/30 rounded-xl"></div>
                        <div className="h-64 bg-gray-800/30 rounded-xl"></div>
                    </div>
                    <div className="h-80 bg-gray-800/30 rounded-xl mt-6"></div>
                </div>
            </div>
        );
    }

    if (hasError) {
        return (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6">
                <div className="flex items-center gap-3 text-red-400">
                    <i className="ri-error-warning-line text-xl"></i>
                    <div>
                        <h3 className="font-medium">Failed to load revenue analytics</h3>
                        <p className="text-sm text-red-300">
                            {analyticsError?.message || trendError?.message || 'An error occurred'}
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    const analytics = revenueAnalytics?.data;
    const trend = revenueTrend?.data || [];

    if (!analytics) {
        return (
            <div className="bg-gray-800/30 rounded-xl p-6">
                <div className="text-center text-gray-400">
                    <i className="ri-bar-chart-line text-4xl mb-2"></i>
                    <p>No revenue analytics available</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-white">Revenue Analytics</h2>
                    <p className="text-gray-400 text-sm">Actual vs planned revenue analysis</p>
                </div>

                {/* Time Range Selector */}
                <div className="flex bg-gray-800/50 rounded-lg p-1">
                    {(['7d', '30d', '90d'] as const).map((range) => (
                        <button
                            key={range}
                            onClick={() => setTimeRange(range)}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${timeRange === range
                                ? 'bg-red-500 text-white'
                                : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                                }`}
                        >
                            {range === '7d' ? '3M' : range === '30d' ? '6M' : '12M'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Revenue Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-4"
                >
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                            <i className="ri-money-dollar-circle-line text-green-400"></i>
                        </div>
                        <div className="text-gray-400 text-sm">Actual Revenue</div>
                    </div>
                    <div className="text-2xl font-bold text-green-400">
                        {formatCurrency(analytics.actualRevenue)}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                        {analytics.totalTransactions} transactions
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-4"
                >
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                            <i className="ri-file-list-line text-blue-400"></i>
                        </div>
                        <div className="text-gray-400 text-sm">Planned Revenue</div>
                    </div>
                    <div className="text-2xl font-bold text-blue-400">
                        {formatCurrency(analytics.plannedRevenue)}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                        Before discounts
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-4"
                >
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                            <i className="ri-price-tag-line text-orange-400"></i>
                        </div>
                        <div className="text-gray-400 text-sm">Discount Impact</div>
                    </div>
                    <div className="text-2xl font-bold text-orange-400">
                        {formatCurrency(analytics.discountImpact)}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                        {analytics.plannedRevenue > 0
                            ? formatPercentage((analytics.discountImpact / analytics.plannedRevenue) * 100)
                            : '0%'
                        } of planned
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-4"
                >
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                            <i className="ri-calculator-line text-purple-400"></i>
                        </div>
                        <div className="text-gray-400 text-sm">Avg Transaction</div>
                    </div>
                    <div className="text-2xl font-bold text-purple-400">
                        {formatCurrency(analytics.averageTransaction)}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                        Per payment
                    </div>
                </motion.div>
            </div>

            {/* Revenue Trend Chart */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
            >
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h3 className="text-lg font-bold text-white">Revenue Trend</h3>
                        <p className="text-gray-400 text-sm">Actual vs planned revenue over time</p>
                    </div>
                </div>

                <div className="h-80">
                    {trend.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={trend} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                                <defs>
                                    <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
                                        <stop offset="100%" stopColor="#10b981" stopOpacity={0.05} />
                                    </linearGradient>
                                    <linearGradient id="plannedGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.4} />
                                        <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.05} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="1 1" stroke="#374151" strokeOpacity={0.3} />
                                <XAxis
                                    dataKey="month"
                                    stroke="#9ca3af"
                                    fontSize={12}
                                    tick={{ fill: '#9ca3af' }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    stroke="#9ca3af"
                                    fontSize={12}
                                    tick={{ fill: '#9ca3af' }}
                                    width={80}
                                    axisLine={false}
                                    tickLine={false}
                                    tickFormatter={(value) => {
                                        if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
                                        if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
                                        return `₹${value}`;
                                    }}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#1f2937',
                                        border: '1px solid #374151',
                                        borderRadius: '12px',
                                        color: '#fff',
                                        boxShadow: '0 10px 25px rgba(0,0,0,0.3)'
                                    }}
                                    formatter={(value: number, name: string) => [
                                        formatCurrency(value),
                                        name === 'actualRevenue' ? 'Actual Revenue' : 'Planned Revenue'
                                    ]}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="plannedRevenue"
                                    stroke="#3b82f6"
                                    strokeWidth={2}
                                    fill="url(#plannedGradient)"
                                    dot={{ fill: '#3b82f6', strokeWidth: 2, r: 3 }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="actualRevenue"
                                    stroke="#10b981"
                                    strokeWidth={2}
                                    fill="url(#actualGradient)"
                                    dot={{ fill: '#10b981', strokeWidth: 2, r: 3 }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full flex items-center justify-center">
                            <div className="text-center text-gray-400">
                                <i className="ri-line-chart-line text-4xl mb-2"></i>
                                <p>No trend data available</p>
                            </div>
                        </div>
                    )}
                </div>
            </motion.div>

            {/* Payment Type Breakdown */}
            {analytics.revenueByPaymentType && analytics.revenueByPaymentType.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
                >
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h3 className="text-lg font-bold text-white">Payment Method Breakdown</h3>
                            <p className="text-gray-400 text-sm">Revenue distribution by payment type</p>
                        </div>
                    </div>

                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={analytics.revenueByPaymentType} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                                <CartesianGrid strokeDasharray="1 1" stroke="#374151" strokeOpacity={0.3} />
                                <XAxis
                                    dataKey="paymentType"
                                    stroke="#9ca3af"
                                    fontSize={12}
                                    tick={{ fill: '#9ca3af' }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                                <YAxis
                                    stroke="#9ca3af"
                                    fontSize={12}
                                    tick={{ fill: '#9ca3af' }}
                                    width={80}
                                    axisLine={false}
                                    tickLine={false}
                                    tickFormatter={(value) => {
                                        if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
                                        if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
                                        return `₹${value}`;
                                    }}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#1f2937',
                                        border: '1px solid #374151',
                                        borderRadius: '12px',
                                        color: '#fff',
                                        boxShadow: '0 10px 25px rgba(0,0,0,0.3)'
                                    }}
                                    formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                                />
                                <Bar
                                    dataKey="amount"
                                    fill="#ef4444"
                                    radius={[4, 4, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </motion.div>
            )}
        </div>
    );
}