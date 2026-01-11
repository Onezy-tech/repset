"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatNumber, formatPercentage } from "@/lib/format-utils";
import { motion } from "framer-motion";
import { Building2, DollarSign, HeartPulse, TrendingUp, Users } from "lucide-react";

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
      icon: Users,
      color: "text-red-500",
      bgGradient: "from-red-500/10 to-red-600/5",
    },
    {
      title: "Total Gyms",
      value: stats.totalGyms.toString(),
      change: "+5% from last month",
      icon: Building2,
      color: "text-blue-500",
      bgGradient: "from-blue-500/10 to-blue-600/5",
    },
    {
      title: "Platform Revenue",
      value: formatCurrency(stats.totalRevenue),
      change: "+18% from last month",
      icon: DollarSign,
      color: "text-green-500",
      bgGradient: "from-green-500/10 to-green-600/5",
    },
    {
      title: "System Health",
      value: formatPercentage(stats.systemHealth),
      change: "All systems operational",
      icon: HeartPulse,
      color: "text-emerald-500",
      bgGradient: "from-emerald-500/10 to-emerald-600/5",
    },
  ];

  return (
    <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      {statCards.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
          >
            <Card className="hover:shadow-xl hover:shadow-red-500/10 transition-all duration-300 hover:border-red-500/30 group">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">{stat.title}</CardTitle>
                <div className={`p-2 rounded-lg bg-gradient-to-br ${stat.bgGradient} group-hover:scale-110 transition-transform duration-200`}>
                  <Icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl sm:text-3xl font-bold text-white">{stat.value}</div>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="h-3 w-3 text-green-500" />
                  <p className="text-xs text-gray-400">
                    {stat.change}
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}
