"use client";

import { SubscriptionDashboardSkeleton } from "@/components/subscription/SubscriptionLoadingStates";
import { UnifiedSubscriptionDashboard } from "@/components/subscription/UnifiedSubscriptionDashboard";
import { api } from "@/trpc";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

export default function SubscriptionDashboardPage() {
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Check subscription status to determine loading and error states
    const {
        isLoading: subscriptionLoading,
        error: subscriptionError,
        refetch: refetchSubscription
    } = api.platform.subscription.getMy.useQuery();

    const {
        data: multiGymData,
        isLoading: multiGymLoading,
        error: multiGymError,
        refetch: refetchMultiGym
    } = api.platform.subscription.getMultiGymStatus.useQuery();

    // Handle refresh functionality
    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await Promise.all([refetchSubscription(), refetchMultiGym()]);
            toast.success("Dashboard refreshed successfully");
        } catch (error) {
            toast.error("Failed to refresh dashboard");
        } finally {
            setIsRefreshing(false);
        }
    };

    // Loading state
    if (subscriptionLoading || multiGymLoading) {
        return (
            <div className="min-h-screen bg-gray-950">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
                    <SubscriptionDashboardSkeleton />
                </div>
            </div>
        );
    }

    // Error state
    if (subscriptionError || multiGymError) {
        const error = subscriptionError || multiGymError;
        return (
            <div className="min-h-screen bg-gray-950">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
                    <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                                <i className="ri-error-warning-line text-red-400 text-xl"></i>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-white">Error Loading Dashboard</h3>
                                <p className="text-gray-300">We encountered an issue while loading your subscription dashboard.</p>
                            </div>
                        </div>
                        <div className="p-4 bg-red-900/30 border border-red-500/20 rounded-lg mb-4">
                            <p className="text-sm text-red-300">
                                {error?.message || "An unexpected error occurred"}
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={handleRefresh}
                                disabled={isRefreshing}
                                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-all duration-200 flex items-center gap-2"
                            >
                                <i className={`ri-refresh-line ${isRefreshing ? 'animate-spin' : ''}`}></i>
                                Try Again
                            </button>
                            <Link
                                href="/subscription/manage"
                                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-all duration-200 flex items-center gap-2"
                            >
                                <i className="ri-settings-3-line"></i>
                                Manage Subscription
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // No subscription state
    if (!multiGymData?.data?.subscription) {
        return (
            <div className="min-h-screen bg-gray-950">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
                    <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-8 text-center">
                        <div className="w-16 h-16 bg-red-500/20 rounded-xl flex items-center justify-center mx-auto mb-6">
                            <i className="ri-vip-crown-line text-red-400 text-2xl"></i>
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-3">No Active Subscription</h3>
                        <p className="text-gray-400 mb-8 max-w-md mx-auto">
                            You don't have an active subscription. Choose a plan to get started with your gym management platform.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                            <Link
                                href="/#pricing"
                                className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2"
                            >
                                <i className="ri-vip-crown-line"></i>
                                View Plans
                            </Link>
                            <Link
                                href="/subscription/payment"
                                className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2"
                            >
                                <i className="ri-play-circle-line"></i>
                                Start Free Trial
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Success state - render the unified dashboard with platform styling
    return (
        <div className="min-h-screen bg-gray-950">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
                <UnifiedSubscriptionDashboard onRefresh={handleRefresh} isRefreshing={isRefreshing} />
            </div>
        </div>
    );
}