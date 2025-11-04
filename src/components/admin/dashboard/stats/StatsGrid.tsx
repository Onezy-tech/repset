"use client";

import { PlanStatistics, formatCurrency, formatNumber } from "@/utils/planStatistics";
import {
    AlertCircle,
    Award,
    DollarSign,
    TrendingUp,
    Users
} from "lucide-react";
import React from "react";
import { StatCard } from "./StatCard";

interface StatsGridProps {
    statistics: PlanStatistics | null;
    isLoading?: boolean;
    error?: string | null;
}

export const StatsGrid: React.FC<StatsGridProps> = ({
    statistics,
    isLoading = false,
    error = null,
}) => {
    // Error state
    if (error && !isLoading) {
        return (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                    <div
                        key={i}
                        className="bg-red-900/20 border border-red-500/30 rounded-xl p-4"
                    >
                        <div className="flex items-center justify-center space-x-2 text-red-400">
                            <AlertCircle className="w-4 h-4" />
                            <span className="text-xs font-medium">Error loading stats</span>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    // Loading state
    if (isLoading || !statistics) {
        return (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    title="Total Revenue"
                    value="--"
                    icon={DollarSign}
                    isLoading={true}
                />
                <StatCard
                    title="Active Subscriptions"
                    value="--"
                    icon={Users}
                    isLoading={true}
                />
                <StatCard
                    title="Average Revenue"
                    value="--"
                    icon={TrendingUp}
                    isLoading={true}
                />
                <StatCard
                    title="Top Plan"
                    value="--"
                    icon={Award}
                    isLoading={true}
                />
            </div>
        );
    }

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
                title="Total Revenue"
                value={formatCurrency(statistics.totalRevenue)}
                icon={DollarSign}
                description={`From ${statistics.totalPlans} plan${statistics.totalPlans !== 1 ? 's' : ''}`}
            />

            <StatCard
                title="Active Subscriptions"
                value={formatNumber(statistics.activeSubscriptions)}
                icon={Users}
                description="Current active members"
            />

            <StatCard
                title="Average Revenue"
                value={formatCurrency(statistics.averageRevenue)}
                icon={TrendingUp}
                description="Per plan average"
            />

            <StatCard
                title="Top Plan"
                value={statistics.topPerformingPlan?.name || "No plans"}
                icon={Award}
                description={
                    statistics.topPerformingPlan
                        ? `${formatCurrency(statistics.topPerformingPlan.price)} • ${statistics.topPerformingPlan.durationDays} days`
                        : "Create your first plan"
                }
            />
        </div>
    );
};