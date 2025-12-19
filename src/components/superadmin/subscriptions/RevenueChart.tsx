"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format-utils";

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

interface RevenueChartProps {
    data: RevenueData;
}

export default function RevenueChart({ data }: RevenueChartProps) {
    const { dailyRevenue, totalRevenue, growthRate } = data;

    // Calculate chart dimensions and scaling
    const maxRevenue = Math.max(...dailyRevenue.map(d => d.revenue), 0);
    const chartHeight = 200;
    const chartWidth = 400;

    // Generate SVG path for the revenue line
    const generatePath = () => {
        if (dailyRevenue.length === 0) return "";

        const points = dailyRevenue.map((item, index) => {
            const x = (index / (dailyRevenue.length - 1)) * chartWidth;
            const y = chartHeight - (item.revenue / maxRevenue) * chartHeight;
            return `${x},${y}`;
        });

        return `M ${points.join(" L ")}`;
    };

    // Generate area path for gradient fill
    const generateAreaPath = () => {
        if (dailyRevenue.length === 0) return "";

        const points = dailyRevenue.map((item, index) => {
            const x = (index / (dailyRevenue.length - 1)) * chartWidth;
            const y = chartHeight - (item.revenue / maxRevenue) * chartHeight;
            return `${x},${y}`;
        });

        return `M 0,${chartHeight} L ${points.join(" L ")} L ${chartWidth},${chartHeight} Z`;
    };

    const formatDateLabel = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center justify-between">
                    <span>Revenue Trend</span>
                    <div className="flex items-center text-sm">
                        <span className={`flex items-center ${growthRate >= 0 ? "text-green-600" : "text-red-600"}`}>
                            <i className={`${growthRate >= 0 ? "ri-arrow-up-line" : "ri-arrow-down-line"} mr-1`}></i>
                            {Math.abs(growthRate).toFixed(1)}%
                        </span>
                    </div>
                </CardTitle>
            </CardHeader>
            <CardContent>
                {dailyRevenue.length === 0 ? (
                    <div className="flex items-center justify-center h-48 text-gray-500">
                        <div className="text-center">
                            <i className="ri-line-chart-line text-4xl mb-2"></i>
                            <p>No revenue data available</p>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {/* Chart */}
                        <div className="relative">
                            <svg
                                width="100%"
                                height={chartHeight + 40}
                                viewBox={`0 0 ${chartWidth} ${chartHeight + 40}`}
                                className="overflow-visible"
                            >
                                {/* Grid lines */}
                                <defs>
                                    <linearGradient id="revenueGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                        <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.3" />
                                        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.05" />
                                    </linearGradient>
                                </defs>

                                {/* Horizontal grid lines */}
                                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
                                    <line
                                        key={ratio}
                                        x1="0"
                                        y1={chartHeight * (1 - ratio)}
                                        x2={chartWidth}
                                        y2={chartHeight * (1 - ratio)}
                                        stroke="#e5e7eb"
                                        strokeWidth="1"
                                        strokeDasharray="2,2"
                                    />
                                ))}

                                {/* Area fill */}
                                <path
                                    d={generateAreaPath()}
                                    fill="url(#revenueGradient)"
                                />

                                {/* Revenue line */}
                                <path
                                    d={generatePath()}
                                    fill="none"
                                    stroke="#8b5cf6"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />

                                {/* Data points */}
                                {dailyRevenue.map((item, index) => {
                                    const x = (index / (dailyRevenue.length - 1)) * chartWidth;
                                    const y = chartHeight - (item.revenue / maxRevenue) * chartHeight;

                                    return (
                                        <g key={index}>
                                            <circle
                                                cx={x}
                                                cy={y}
                                                r="3"
                                                fill="#8b5cf6"
                                                stroke="white"
                                                strokeWidth="2"
                                            />
                                            {/* Tooltip on hover */}
                                            <circle
                                                cx={x}
                                                cy={y}
                                                r="8"
                                                fill="transparent"
                                                className="cursor-pointer"
                                            >
                                                <title>
                                                    {formatDateLabel(item.date)}: {formatCurrency(item.revenue)}
                                                </title>
                                            </circle>
                                        </g>
                                    );
                                })}

                                {/* Y-axis labels */}
                                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
                                    <text
                                        key={ratio}
                                        x="-5"
                                        y={chartHeight * (1 - ratio) + 4}
                                        textAnchor="end"
                                        className="text-xs fill-gray-500"
                                    >
                                        {formatCurrency(maxRevenue * ratio)}
                                    </text>
                                ))}

                                {/* X-axis labels */}
                                {dailyRevenue.length > 0 && dailyRevenue[0] && dailyRevenue[dailyRevenue.length - 1] && (
                                    <>
                                        <text
                                            x="0"
                                            y={chartHeight + 20}
                                            textAnchor="start"
                                            className="text-xs fill-gray-500"
                                        >
                                            {formatDateLabel(dailyRevenue[0]!.date)}
                                        </text>
                                        <text
                                            x={chartWidth}
                                            y={chartHeight + 20}
                                            textAnchor="end"
                                            className="text-xs fill-gray-500"
                                        >
                                            {formatDateLabel(dailyRevenue[dailyRevenue.length - 1]!.date)}
                                        </text>
                                    </>
                                )}
                            </svg>
                        </div>

                        {/* Summary Stats */}
                        <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                            <div className="text-center">
                                <div className="text-sm text-muted-foreground">Total Revenue</div>
                                <div className="text-lg font-semibold">{formatCurrency(totalRevenue)}</div>
                            </div>
                            <div className="text-center">
                                <div className="text-sm text-muted-foreground">Average Daily</div>
                                <div className="text-lg font-semibold">
                                    {formatCurrency(dailyRevenue.length > 0 ? totalRevenue / dailyRevenue.length : 0)}
                                </div>
                            </div>
                            <div className="text-center">
                                <div className="text-sm text-muted-foreground">Peak Day</div>
                                <div className="text-lg font-semibold">
                                    {formatCurrency(Math.max(...dailyRevenue.map(d => d.revenue), 0))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
