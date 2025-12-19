"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface PlanDistribution {
    planId: string;
    planName: string;
    count: number;
}

interface PlanDistributionChartProps {
    data: PlanDistribution[];
}

export default function PlanDistributionChart({ data }: PlanDistributionChartProps) {
    const totalSubscriptions = data.reduce((sum, plan) => sum + plan.count, 0);

    // Colors for the chart segments
    const colors = [
        "#8b5cf6", // Purple
        "#06b6d4", // Cyan
        "#10b981", // Emerald
        "#f59e0b", // Amber
        "#ef4444", // Red
        "#6366f1", // Indigo
        "#ec4899", // Pink
        "#84cc16", // Lime
    ];

    // Calculate angles for pie chart
    const chartData = data.map((plan, index) => {
        const percentage = totalSubscriptions > 0 ? (plan.count / totalSubscriptions) * 100 : 0;
        return {
            ...plan,
            percentage,
            color: colors[index % colors.length],
        };
    });

    // Generate SVG path for pie slice
    const generatePieSlice = (startAngle: number, endAngle: number, radius: number, innerRadius: number = 0) => {
        const start = polarToCartesian(100, 100, radius, endAngle);
        const end = polarToCartesian(100, 100, radius, startAngle);
        const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

        if (innerRadius > 0) {
            const innerStart = polarToCartesian(100, 100, innerRadius, endAngle);
            const innerEnd = polarToCartesian(100, 100, innerRadius, startAngle);

            return [
                "M", start.x, start.y,
                "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y,
                "L", innerEnd.x, innerEnd.y,
                "A", innerRadius, innerRadius, 0, largeArcFlag, 1, innerStart.x, innerStart.y,
                "Z"
            ].join(" ");
        } else {
            return [
                "M", 100, 100,
                "L", start.x, start.y,
                "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y,
                "Z"
            ].join(" ");
        }
    };

    const polarToCartesian = (centerX: number, centerY: number, radius: number, angleInDegrees: number) => {
        const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
        return {
            x: centerX + (radius * Math.cos(angleInRadians)),
            y: centerY + (radius * Math.sin(angleInRadians))
        };
    };

    if (data.length === 0 || totalSubscriptions === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Plan Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center h-48 text-gray-500">
                        <div className="text-center">
                            <i className="ri-pie-chart-line text-4xl mb-2"></i>
                            <p>No subscription data available</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    let currentAngle = 0;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Plan Distribution</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col lg:flex-row items-center gap-6">
                    {/* Pie Chart */}
                    <div className="flex-shrink-0">
                        <svg width="200" height="200" viewBox="0 0 200 200">
                            {chartData.map((plan, index) => {
                                const sliceAngle = (plan.percentage / 100) * 360;
                                const endAngle = currentAngle + sliceAngle;

                                const path = generatePieSlice(currentAngle, endAngle, 80, 30);
                                currentAngle = endAngle;

                                return (
                                    <g key={plan.planId}>
                                        <path
                                            d={path}
                                            fill={plan.color}
                                            stroke="white"
                                            strokeWidth="2"
                                            className="hover:opacity-80 transition-opacity cursor-pointer"
                                        >
                                            <title>{plan.planName}: {plan.count} subscriptions ({plan.percentage.toFixed(1)}%)</title>
                                        </path>
                                    </g>
                                );
                            })}

                            {/* Center text */}
                            <text x="100" y="95" textAnchor="middle" className="text-sm font-medium fill-gray-700">
                                Total
                            </text>
                            <text x="100" y="110" textAnchor="middle" className="text-lg font-bold fill-gray-900">
                                {totalSubscriptions}
                            </text>
                        </svg>
                    </div>

                    {/* Legend */}
                    <div className="flex-1 space-y-3">
                        {chartData.map((plan) => (
                            <div key={plan.planId} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                                <div className="flex items-center space-x-3">
                                    <div
                                        className="w-4 h-4 rounded-full flex-shrink-0"
                                        style={{ backgroundColor: plan.color }}
                                    ></div>
                                    <div>
                                        <div className="font-medium">{plan.planName}</div>
                                        <div className="text-sm text-muted-foreground">
                                            {plan.count} subscription{plan.count !== 1 ? 's' : ''}
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="font-semibold">{plan.percentage.toFixed(1)}%</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Summary */}
                <div className="mt-6 pt-4 border-t">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                        <div>
                            <div className="text-sm text-muted-foreground">Total Plans</div>
                            <div className="text-lg font-semibold">{data.length}</div>
                        </div>
                        <div>
                            <div className="text-sm text-muted-foreground">Most Popular</div>
                            <div className="text-lg font-semibold">
                                {data.length > 0 ? data.reduce((prev, current) =>
                                    prev.count > current.count ? prev : current
                                ).planName : "N/A"}
                            </div>
                        </div>
                        <div>
                            <div className="text-sm text-muted-foreground">Least Popular</div>
                            <div className="text-lg font-semibold">
                                {data.length > 0 ? data.reduce((prev, current) =>
                                    prev.count < current.count ? prev : current
                                ).planName : "N/A"}
                            </div>
                        </div>
                        <div>
                            <div className="text-sm text-muted-foreground">Average per Plan</div>
                            <div className="text-lg font-semibold">
                                {data.length > 0 ? Math.round(totalSubscriptions / data.length) : 0}
                            </div>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
