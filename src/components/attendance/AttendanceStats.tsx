"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { api } from "@/trpc";
import { Activity, Award, Calendar, Clock, Flame, Loader2, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

interface AttendanceStatsProps {
    gymId?: string;
}

export default function AttendanceStats({ gymId }: AttendanceStatsProps) {
    const [period, setPeriod] = useState<"week" | "month" | "year">("month");

    // Fetch attendance statistics
    const { data: statsData, isLoading } = api.qrAttendance.getMyStats.useQuery({
        gymId: gymId ?? undefined,
        period,
    });

    // Generate trend data for chart
    const trendData = useMemo(() => {
        if (!statsData?.stats) return [];

        const { totalCheckIns } = statsData.stats;
        const dataPoints = period === "week" ? 7 : period === "month" ? 30 : 12;

        // Generate mock trend data based on total check-ins
        // In a real implementation, this would come from the backend
        const data = [];
        const avgPerPoint = totalCheckIns / dataPoints;

        for (let i = 0; i < dataPoints; i++) {
            const variance = Math.random() * 0.4 - 0.2; // ±20% variance
            const value = Math.max(0, Math.round(avgPerPoint * (1 + variance)));

            let label = "";
            if (period === "week") {
                const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
                const dayIndex = (new Date().getDay() - (dataPoints - 1 - i) + 7) % 7;
                label = days[dayIndex]!;
            } else if (period === "month") {
                label = `Day ${i + 1}`;
            } else {
                const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
                const monthIndex = (new Date().getMonth() - (dataPoints - 1 - i) + 12) % 12;
                label = months[monthIndex]!;
            }

            data.push({
                label,
                visits: value,
            });
        }

        return data;
    }, [statsData, period]);

    const userType = statsData?.userType || "member";
    const isMember = userType === "member";
    const stats = statsData?.stats;

    // Custom tooltip for chart
    const CustomTooltip = ({ active, payload }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-gray-900/95 border border-gray-700 rounded-lg p-3 shadow-lg">
                    <p className="text-white font-medium">{payload[0].payload.label}</p>
                    <p className="text-red-400 text-sm">
                        {isMember ? "Visits" : "Hours"}: {payload[0].value}
                    </p>
                </div>
            );
        }
        return null;
    };

    return (
        <Card className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border-gray-800/50">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-white flex items-center gap-2">
                            <TrendingUp className="h-5 w-5" />
                            Attendance Statistics
                        </CardTitle>
                        <CardDescription className="text-gray-400">
                            {isMember
                                ? "Track your gym visits and progress"
                                : "Monitor your work hours and attendance"}
                        </CardDescription>
                    </div>
                    <Select value={period} onValueChange={(value: any) => setPeriod(value)}>
                        <SelectTrigger className="w-[140px] bg-gray-900/50 border-gray-700 text-white">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-900 border-gray-700">
                            <SelectItem value="week" className="text-white hover:bg-gray-800">
                                Last Week
                            </SelectItem>
                            <SelectItem value="month" className="text-white hover:bg-gray-800">
                                Last Month
                            </SelectItem>
                            <SelectItem value="year" className="text-white hover:bg-gray-800">
                                Last Year
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-red-500" />
                    </div>
                ) : stats ? (
                    <>
                        {/* Stats Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            {/* Total Check-ins / Total Hours */}
                            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-red-500/20 rounded-lg">
                                        <Calendar className="h-5 w-5 text-red-400" />
                                    </div>
                                    <div>
                                        <p className="text-gray-400 text-sm">
                                            {isMember ? "Total Visits" : "Total Hours"}
                                        </p>
                                        <p className="text-white text-2xl font-bold">
                                            {isMember
                                                ? stats.totalCheckIns
                                                : `${stats.totalHours}h`}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Current Streak (Members) / Overtime Hours (Staff) */}
                            {isMember ? (
                                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-orange-500/20 rounded-lg">
                                            <Flame className="h-5 w-5 text-orange-400" />
                                        </div>
                                        <div>
                                            <p className="text-gray-400 text-sm">Current Streak</p>
                                            <p className="text-white text-2xl font-bold">
                                                {stats.currentStreak} days
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-orange-500/20 rounded-lg">
                                            <Clock className="h-5 w-5 text-orange-400" />
                                        </div>
                                        <div>
                                            <p className="text-gray-400 text-sm">Overtime Hours</p>
                                            <p className="text-white text-2xl font-bold">
                                                {stats.totalOvertimeHours}h
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Period Label / Present Days (Staff) */}
                            {isMember ? (
                                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-blue-500/20 rounded-lg">
                                            <Activity className="h-5 w-5 text-blue-400" />
                                        </div>
                                        <div>
                                            <p className="text-gray-400 text-sm">Period</p>
                                            <p className="text-white text-xl font-bold capitalize">
                                                {period}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-green-500/20 rounded-lg">
                                            <Award className="h-5 w-5 text-green-400" />
                                        </div>
                                        <div>
                                            <p className="text-gray-400 text-sm">Present Days</p>
                                            <p className="text-white text-2xl font-bold">
                                                {stats.presentDays}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Unique Gyms (Members) / Attendance Rate (Staff) */}
                            {isMember ? (
                                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-purple-500/20 rounded-lg">
                                            <Award className="h-5 w-5 text-purple-400" />
                                        </div>
                                        <div>
                                            <p className="text-gray-400 text-sm">Unique Gyms</p>
                                            <p className="text-white text-2xl font-bold">
                                                {stats.uniqueGyms}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-blue-500/20 rounded-lg">
                                            <TrendingUp className="h-5 w-5 text-blue-400" />
                                        </div>
                                        <div>
                                            <p className="text-gray-400 text-sm">Attendance Rate</p>
                                            <p className="text-white text-2xl font-bold">
                                                {stats.attendanceRate}%
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Trend Chart */}
                        <div className="bg-gray-800/50 rounded-lg p-6 border border-gray-700/50">
                            <div className="mb-4">
                                <h3 className="text-white font-semibold text-lg mb-1">
                                    {isMember ? "Visit Trends" : "Hours Worked Trends"}
                                </h3>
                                <p className="text-gray-400 text-sm">
                                    {period === "week"
                                        ? "Last 7 days"
                                        : period === "month"
                                            ? "Last 30 days"
                                            : "Last 12 months"}
                                </p>
                            </div>
                            <ResponsiveContainer width="100%" height={250}>
                                <AreaChart data={trendData}>
                                    <defs>
                                        <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                    <XAxis
                                        dataKey="label"
                                        stroke="#9ca3af"
                                        tick={{ fill: "#9ca3af", fontSize: 12 }}
                                    />
                                    <YAxis
                                        stroke="#9ca3af"
                                        tick={{ fill: "#9ca3af", fontSize: 12 }}
                                    />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Area
                                        type="monotone"
                                        dataKey="visits"
                                        stroke="#ef4444"
                                        strokeWidth={2}
                                        fillOpacity={1}
                                        fill="url(#colorVisits)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Goal Progress (Members only) */}
                        {isMember && (
                            <div className="bg-gray-800/50 rounded-lg p-6 border border-gray-700/50">
                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <h3 className="text-white font-semibold text-lg mb-1">
                                            Monthly Goal Progress
                                        </h3>
                                        <p className="text-gray-400 text-sm">
                                            Keep up the great work!
                                        </p>
                                    </div>
                                    <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
                                        {period === "month" ? "This Month" : "Current Period"}
                                    </Badge>
                                </div>
                                <div className="space-y-3">
                                    {/* Goal: 12 visits per month */}
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-gray-300 text-sm">
                                                Monthly Target (12 visits)
                                            </span>
                                            <span className="text-white font-semibold">
                                                {Math.min(
                                                    100,
                                                    Math.round(
                                                        (stats.totalCheckIns / 12) * 100
                                                    )
                                                )}
                                                %
                                            </span>
                                        </div>
                                        <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                                            <div
                                                className="bg-gradient-to-r from-red-500 to-orange-500 h-full rounded-full transition-all duration-500"
                                                style={{
                                                    width: `${Math.min(
                                                        100,
                                                        (stats.totalCheckIns / 12) * 100
                                                    )}%`,
                                                }}
                                            />
                                        </div>
                                    </div>

                                    {/* Streak Goal */}
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-gray-300 text-sm">
                                                Streak Goal (7 days)
                                            </span>
                                            <span className="text-white font-semibold">
                                                {Math.min(
                                                    100,
                                                    Math.round(
                                                        (stats.currentStreak / 7) * 100
                                                    )
                                                )}
                                                %
                                            </span>
                                        </div>
                                        <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                                            <div
                                                className="bg-gradient-to-r from-orange-500 to-yellow-500 h-full rounded-full transition-all duration-500"
                                                style={{
                                                    width: `${Math.min(
                                                        100,
                                                        (stats.currentStreak / 7) * 100
                                                    )}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="text-center py-12">
                        <Activity className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                        <div className="text-gray-400 mb-2">No statistics available</div>
                        <div className="text-sm text-gray-500">
                            Start checking in to see your attendance statistics
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
