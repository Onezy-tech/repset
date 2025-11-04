"use client";

import { LucideIcon } from "lucide-react";
import React from "react";

interface StatCardProps {
    title: string;
    value: string | number;
    icon: LucideIcon;
    description?: string;
    trend?: {
        value: number;
        isPositive: boolean;
    };
    isLoading?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
    title,
    value,
    icon: Icon,
    description,
    trend,
    isLoading = false,
}) => {
    if (isLoading) {
        return (
            <div className="bg-gray-800/30 rounded-xl p-3 sm:p-4">
                <div className="flex items-center gap-2 sm:gap-3">
                    <div className="h-6 w-6 sm:h-8 sm:w-8 bg-gray-700 rounded-lg animate-pulse flex-shrink-0"></div>
                    <div className="space-y-1 sm:space-y-2 flex-1 min-w-0">
                        <div className="h-3 sm:h-4 bg-gray-700 rounded animate-pulse w-16 sm:w-20"></div>
                        <div className="h-4 sm:h-6 bg-gray-700 rounded animate-pulse w-12 sm:w-16"></div>
                        <div className="h-2 sm:h-3 bg-gray-700 rounded animate-pulse w-20 sm:w-24"></div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gray-800/30 rounded-xl p-3 sm:p-4 hover:bg-gray-800/50 transition-all duration-200">
            <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-6 h-6 sm:w-8 sm:h-8 bg-blue-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Icon className="w-3 h-3 sm:w-4 sm:h-4 text-blue-400" />
                </div>
                <div className="min-w-0 flex-1">
                    <div className="text-white font-bold text-sm sm:text-lg truncate">{value}</div>
                    <div className="text-gray-400 text-xs">{title}</div>
                    {description && (
                        <div className="text-gray-500 text-xs mt-1 truncate">{description}</div>
                    )}
                    {trend && (
                        <div className="flex items-center space-x-1 mt-1">
                            <span
                                className={`text-xs font-medium ${trend.isPositive ? "text-green-400" : "text-red-400"
                                    }`}
                            >
                                {trend.isPositive ? "+" : ""}{trend.value}%
                            </span>
                            <span className="text-xs text-gray-500 hidden sm:inline">vs last month</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};