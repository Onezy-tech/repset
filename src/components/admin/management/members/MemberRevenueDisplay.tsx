'use client';

import { api } from '@/trpc/provider';
import { motion } from 'framer-motion';

interface MemberRevenueDisplayProps {
    memberId: string;
    gymId: string;
    planPrice?: number;
    className?: string;
}

export default function MemberRevenueDisplay({
    memberId,
    gymId,
    planPrice = 0,
    className = ""
}: MemberRevenueDisplayProps) {
    const {
        data: revenueData,
        isLoading,
        error,
    } = api.gym.financialAnalytics.getMemberActualRevenue.useQuery(
        {
            gymId,
            memberProfileId: memberId
        },
        {
            staleTime: 5 * 60 * 1000, // 5 minutes
            cacheTime: 10 * 60 * 1000, // 10 minutes
            retry: (failureCount, error: any) => {
                const httpStatus = error?.data?.httpStatus;
                if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
                    return false;
                }
                return failureCount < 2;
            },
        }
    );

    // Format currency values
    const formatCurrency = (value: number): string => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(value);
    };

    // Calculate revenue comparison
    const actualRevenue = revenueData?.data?.actualRevenue || 0;
    const plannedRevenue = planPrice; // This would be the subscription plan amount
    const discountImpact = plannedRevenue - actualRevenue;
    const discountPercentage = plannedRevenue > 0 ? (discountImpact / plannedRevenue) * 100 : 0;

    if (isLoading) {
        return (
            <div className={`animate-pulse ${className}`}>
                <div className="bg-gray-800/30 rounded-xl p-4">
                    <div className="h-4 bg-gray-700/50 rounded mb-2"></div>
                    <div className="h-6 bg-gray-700/50 rounded mb-2"></div>
                    <div className="h-3 bg-gray-700/50 rounded w-3/4"></div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={`bg-red-500/10 border border-red-500/20 rounded-xl p-4 ${className}`}>
                <div className="flex items-center gap-2 text-red-400">
                    <i className="ri-error-warning-line"></i>
                    <span className="text-sm">Failed to load revenue data</span>
                </div>
            </div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`bg-gray-800/30 rounded-xl p-4 ${className}`}
        >
            <div className="space-y-3">
                {/* Actual Revenue */}
                <div>
                    <div className="text-gray-400 text-xs mb-1">Actual Revenue Generated</div>
                    <div className="text-green-400 font-bold text-lg">
                        {formatCurrency(actualRevenue)}
                    </div>
                </div>

                {/* Revenue Comparison (only show if there's a plan price to compare) */}
                {plannedRevenue > 0 && (
                    <>
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-gray-500">Plan Amount:</span>
                            <span className="text-gray-300">{formatCurrency(plannedRevenue)}</span>
                        </div>

                        {discountImpact > 0 && (
                            <div className="flex justify-between items-center text-sm pt-2 border-t border-gray-700/50">
                                <span className="text-gray-500">Discount Given:</span>
                                <div className="text-right">
                                    <div className="text-orange-400 font-medium">
                                        {formatCurrency(discountImpact)}
                                    </div>
                                    <div className="text-orange-300 text-xs">
                                        {discountPercentage.toFixed(1)}% off
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Revenue Status Indicator */}
                        <div className="flex items-center gap-2 pt-2">
                            {actualRevenue >= plannedRevenue ? (
                                <>
                                    <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                                    <span className="text-green-400 text-xs">Full payment received</span>
                                </>
                            ) : actualRevenue > 0 ? (
                                <>
                                    <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                                    <span className="text-yellow-400 text-xs">Partial payment received</span>
                                </>
                            ) : (
                                <>
                                    <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                                    <span className="text-red-400 text-xs">No payments recorded</span>
                                </>
                            )}
                        </div>
                    </>
                )}

                {/* No plan case */}
                {plannedRevenue === 0 && actualRevenue === 0 && (
                    <div className="flex items-center gap-2 text-gray-500 text-sm">
                        <i className="ri-information-line"></i>
                        <span>No subscription or payments</span>
                    </div>
                )}
            </div>
        </motion.div>
    );
}