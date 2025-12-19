"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatPercentage } from "@/lib/format-utils";

interface RevenueData {
    dailyRevenue: Array<{
        date: string;
        revenue: number;
    }>;
    totalRevenue: number;
    previousRevenue: number;
    growthRate: number;
    period: string;
}

interface SubscriptionAnalyticsProps {
    revenueData: RevenueData;
}

export default function SubscriptionAnalytics({ revenueData }: SubscriptionAnalyticsProps) {
    const { totalRevenue, previousRevenue, growthRate, period } = revenueData;

    const getPeriodLabel = (period: string) => {
        switch (period) {
            case "7d": return "Last 7 Days";
            case "30d": return "Last 30 Days";
            case "90d": return "Last 90 Days";
            case "1y": return "Last Year";
            default: return "Selected Period";
        }
    };

    const getGrowthColor = (rate: number) => {
        if (rate > 0) return "text-green-600";
        if (rate < 0) return "text-red-600";
        return "text-gray-600";
    };

    const getGrowthIcon = (rate: number) => {
        if (rate > 0) return "ri-arrow-up-line";
        if (rate < 0) return "ri-arrow-down-line";
        return "ri-subtract-line";
    };

    return (
        <div className="space-y-6">
            {/* Revenue Summary Cards */}
            <div className="grid gap-6 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                        <i className="ri-money-dollar-circle-line text-purple-600 text-xl"></i>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(totalRevenue)}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            {getPeriodLabel(period)}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Previous Period</CardTitle>
                        <i className="ri-history-line text-gray-600 text-xl"></i>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{formatCurrency(previousRevenue)}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Comparison baseline
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Growth Rate</CardTitle>
                        <i className={`${getGrowthIcon(growthRate)} ${getGrowthColor(growthRate)} text-xl`}></i>
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${getGrowthColor(growthRate)}`}>
                            {growthRate > 0 ? "+" : ""}{formatPercentage(growthRate / 100)}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            vs previous period
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Revenue Insights */}
            <Card>
                <CardHeader>
                    <CardTitle>Revenue Insights</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="p-4 border rounded-lg">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className="font-medium">Average Daily Revenue</h4>
                                        <p className="text-sm text-muted-foreground">
                                            Based on {revenueData.dailyRevenue.length} days of data
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-lg font-bold">
                                            {formatCurrency(
                                                revenueData.dailyRevenue.length > 0
                                                    ? totalRevenue / revenueData.dailyRevenue.length
                                                    : 0
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 border rounded-lg">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className="font-medium">Peak Revenue Day</h4>
                                        <p className="text-sm text-muted-foreground">
                                            Highest single-day revenue
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-lg font-bold">
                                            {formatCurrency(
                                                Math.max(...revenueData.dailyRevenue.map(d => d.revenue), 0)
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Growth Analysis */}
                        <div className="p-4 bg-gray-50 rounded-lg">
                            <h4 className="font-medium mb-2">Growth Analysis</h4>
                            <div className="text-sm text-gray-600">
                                {growthRate > 20 && (
                                    <p className="flex items-center text-green-700">
                                        <i className="ri-arrow-up-circle-line mr-2"></i>
                                        Excellent growth! Revenue increased by {formatPercentage(growthRate / 100)} compared to the previous period.
                                    </p>
                                )}
                                {growthRate > 0 && growthRate <= 20 && (
                                    <p className="flex items-center text-green-600">
                                        <i className="ri-arrow-up-line mr-2"></i>
                                        Positive growth of {formatPercentage(growthRate / 100)}. Consider strategies to accelerate growth.
                                    </p>
                                )}
                                {growthRate === 0 && (
                                    <p className="flex items-center text-gray-600">
                                        <i className="ri-subtract-line mr-2"></i>
                                        Revenue remained stable compared to the previous period.
                                    </p>
                                )}
                                {growthRate < 0 && growthRate >= -10 && (
                                    <p className="flex items-center text-orange-600">
                                        <i className="ri-arrow-down-line mr-2"></i>
                                        Slight decline of {formatPercentage(Math.abs(growthRate) / 100)}. Monitor trends closely.
                                    </p>
                                )}
                                {growthRate < -10 && (
                                    <p className="flex items-center text-red-600">
                                        <i className="ri-arrow-down-circle-line mr-2"></i>
                                        Significant decline of {formatPercentage(Math.abs(growthRate) / 100)}. Immediate attention required.
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
