"use client";

import { useState, useEffect } from "react";
import {
  User,
  Heart,
  DollarSign,
  Wrench,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

type Stat = {
  title: string;
  value: string;
  change: string;
  trend: "up" | "down";
  Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  color: "blue" | "green" | "red" | "orange";
};

const stats: {
  title: string;
  value: string;
  change: string;
  trend: "up" | "down";
  Icon: any;
  color: string;
}[] = [
  {
    title: "Total Members",
    value: "1,234",
    change: "+12%",
    trend: "up",
    Icon: User,
    color: "blue",
  },
  {
    title: "Active Subscriptions",
    value: "987",
    change: "-5%",
    trend: "down",
    Icon: Heart,
    color: "green",
  },
  {
    title: "Monthly Revenue",
    value: "$12,345",
    change: "+8%",
    trend: "up",
    Icon: DollarSign,
    color: "red",
  },
  {
    title: "Maintenance Tasks",
    value: "3 pending",
    change: "+1 task",
    trend: "up",
    Icon: Wrench,
    color: "orange",
  },
];

export default function StatsCards() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat, index) => {
        const TrendIcon = stat.trend === "up" ? ArrowUp : ArrowDown;
        const bgColor =
          stat.color === "blue"
            ? "bg-blue-100"
            : stat.color === "green"
            ? "bg-green-100"
            : stat.color === "red"
            ? "bg-red-100"
            : "bg-orange-100";
        const iconColor =
          stat.color === "blue"
            ? "text-blue-600"
            : stat.color === "green"
            ? "text-green-600"
            : stat.color === "red"
            ? "text-red-600"
            : "text-orange-600";
        const trendColor =
          stat.trend === "up" ? "text-green-500" : "text-red-500";

        return (
          <div
            key={index}
            className={`bg-white rounded-lg shadow-lg p-6 transition-all duration-500 hover:shadow-xl hover:scale-105 cursor-pointer ${
              isVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
            style={{ transitionDelay: `${index * 100}ms` }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">
                  {stat.title}
                </p>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                <div className="flex items-center mt-2 gap-1">
                  <TrendIcon className={`h-4 w-4 ${trendColor}`} />
                  <span className={`text-sm ${trendColor}`}>{stat.change}</span>
                  <span className="text-sm text-gray-500">from last month</span>
                </div>
              </div>
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center ${bgColor}`}
              >
                <stat.Icon className={`h-6 w-6 ${iconColor}`} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
