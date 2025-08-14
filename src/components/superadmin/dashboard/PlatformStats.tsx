"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber, formatCurrency, formatPercentage } from "@/lib/format-utils";

interface PlatformStatsProps {
  stats: {
    totalUsers: number;
    totalGyms: number;
    totalRevenue: number;
    systemHealth: number;
  };
}

export default function PlatformStats({ stats }: PlatformStatsProps) {
  const statCards = [
    {
      title: "Total Users",
      value: formatNumber(stats.totalUsers),
      change: "+12% from last month",
      icon: "ri-user-line",
      color: "text-purple-600",
    },
    {
      title: "Total Gyms",
      value: stats.totalGyms.toString(),
      change: "+5% from last month",
      icon: "ri-building-line",
      color: "text-purple-600",
    },
    {
      title: "Platform Revenue",
      value: formatCurrency(stats.totalRevenue),
      change: "+18% from last month",
      icon: "ri-money-dollar-circle-line",
      color: "text-purple-600",
    },
    {
      title: "System Health",
      value: formatPercentage(stats.systemHealth),
      change: "All systems operational",
      icon: "ri-heart-pulse-line",
      color: "text-green-600",
    },
  ];

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {statCards.map((stat, index) => (
        <Card key={index} className="hover:shadow-lg transition-shadow duration-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
            <i className={`${stat.icon} ${stat.color} text-xl`}></i>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stat.change}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
