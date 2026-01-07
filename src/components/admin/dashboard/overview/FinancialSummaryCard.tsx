'use client';

import { formatCurrency, formatPercentage } from '@/lib/financial-formatting';
import { api } from '@/trpc/provider';
import { motion } from 'framer-motion';

interface FinancialSummaryCardProps {
    gymId: string;
}

/**
 * Financial Summary Card Component
 * 
 * Displays comprehensive financial metrics using DashboardAnalyticsService
 * Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.8, 16.9
 */
export default function FinancialSummaryCard({ gymId }: FinancialSummaryCardProps) {
    const {
        data: financialsData,
        isLoading,
        error,
        refetch
    } = api.gym.financialAnalytics.getDashboardFinancials.useQuery(
        { gymId },
        {
            staleTime: 5 * 60 * 1000, // 5 minutes
            cacheTime: 10 * 60 * 1000, // 10 minutes
            refetchOnWindowFocus: true,
        }
    );

    if (isLoading) {
        return (
            <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6">
                <div className="animate-pulse space-y-4">
                    <div className="h-6 bg-gray-700/50 rounded w-1/3"></div>
                    <div className="grid grid-cols-2 gap-4">
                        {[...Array(4)].map((_, i) => (
                            <div key={i} className="h-20 bg-gray-800/30 rounded-lg"></div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (error || !financialsData?.success) {
        return (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6">
                <div className="flex items-center gap-3 text-red-400">
                    <i className="ri-error-warning-line text-xl"></i>
                    <div>
                        <h3 className="font-medium">Failed to load financial summary</h3>
                        <p className="text-sm text-red-300">
                            {error?.message || 'An error occurred'}
                        </p>
                    </div>
                    <button
                        onClick={() => refetch()}
                        className="ml-auto px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-sm transition-colors"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    const financials = financialsData.data;

    const metrics = [
        {
            label: 'Total Revenue',
            value: formatCurrency(financials.totalRevenue),
            icon: 'ri-money-dollar-circle-line',
            color: 'green',
            description: 'Total captured payments'
        },
        {
            label: 'Outstanding Amount',
            value: formatCurrency(financials.totalOutstanding),
            icon: 'ri-error-warning-line',
            color: 'red',
            description: 'Pending payments across all members'
        },
        {
            label: 'Total Discounts',
            value: formatCurrency(financials.totalDiscounts),
            icon: 'ri-price-tag-3-line',
            color: 'yellow',
            description: 'Total discounts given'
        },
        {
            label: 'Collection Rate',
            value: formatPercentage(financials.paymentCollectionRate),
            icon: 'ri-percent-line',
            color: 'blue',
            description: 'Payment collection efficiency'
        },
        {
            label: 'Avg Revenue/Member',
            value: formatCurrency(financials.averageRevenuePerMember),
            icon: 'ri-user-star-line',
            color: 'purple',
            description: 'Average revenue per member'
        }
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6"
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-bold text-white">Financial Summary</h3>
                    <p className="text-gray-400 text-sm">Comprehensive financial metrics</p>
                </div>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => refetch()}
                    className="px-3 py-1.5 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 hover:border-gray-600/50 text-gray-300 hover:text-white rounded-lg transition-all duration-200 text-sm"
                >
                    <i className="ri-refresh-line mr-1"></i>
                    Refresh
                </motion.button>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                {metrics.map((metric, index) => (
                    <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="group relative bg-gradient-to-br from-gray-800/50 to-gray-900/50 border border-gray-700/50 rounded-xl p-4 hover:border-gray-600/50 transition-all duration-300"
                    >
                        {/* Icon */}
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 bg-gradient-to-br ${metric.color === 'green' ? 'from-green-500/20 to-green-600/20' :
                                metric.color === 'red' ? 'from-red-500/20 to-red-600/20' :
                                    metric.color === 'yellow' ? 'from-yellow-500/20 to-yellow-600/20' :
                                        metric.color === 'blue' ? 'from-blue-500/20 to-blue-600/20' :
                                            'from-purple-500/20 to-purple-600/20'
                            }`}>
                            <i className={`${metric.icon} ${metric.color === 'green' ? 'text-green-400' :
                                    metric.color === 'red' ? 'text-red-400' :
                                        metric.color === 'yellow' ? 'text-yellow-400' :
                                            metric.color === 'blue' ? 'text-blue-400' :
                                                'text-purple-400'
                                } text-lg`}></i>
                        </div>

                        {/* Value */}
                        <div className="text-xl font-bold text-white mb-1">
                            {metric.value}
                        </div>

                        {/* Label */}
                        <div className="text-gray-400 text-xs font-medium mb-1">
                            {metric.label}
                        </div>

                        {/* Description */}
                        <div className="text-gray-500 text-xs">
                            {metric.description}
                        </div>

                        {/* Hover Effect */}
                        <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                    </motion.div>
                ))}
            </div>

            {/* Additional Info */}
            <div className="mt-6 pt-6 border-t border-gray-800/50">
                <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-gray-400">
                        <i className="ri-information-line"></i>
                        <span>All calculations use FinancialCalculationService</span>
                    </div>
                    <div className="text-gray-500 text-xs">
                        Last updated: {new Date().toLocaleTimeString()}
                    </div>
                </div>
            </div>
        </motion.div>
    );
}
