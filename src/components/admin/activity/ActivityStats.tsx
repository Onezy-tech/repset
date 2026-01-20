'use client';
import { api } from '@/trpc/provider';
import { motion } from 'framer-motion';

interface ActivityStatsProps {
    gymId: string;
    filters: {
        dateRange: string;
        activityType: string;
        search: string;
        status: string;
    };
}

export default function ActivityStats({ gymId, filters }: ActivityStatsProps) {
    const { data: stats, isLoading } = api.gym.activity.getActivityStats.useQuery({
        gymId,
        dateRange: filters.dateRange,
        activityType: filters.activityType,
    });

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                {[...Array(4)].map((_, i) => (
                    <div
                        key={i}
                        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-4 sm:p-6 animate-pulse"
                    >
                        <div className="h-4 bg-gray-700 rounded mb-2"></div>
                        <div className="h-8 bg-gray-700 rounded mb-2"></div>
                        <div className="h-3 bg-gray-700 rounded w-1/2"></div>
                    </div>
                ))}
            </div>
        );
    }

    const statCards = [
        {
            title: 'Total Activities',
            value: stats?.totalActivities || 0,
            change: stats?.totalActivitiesChange || 0,
            icon: 'ri-pulse-line',
            color: 'blue',
        },
        {
            title: 'Check-ins Today',
            value: stats?.checkinsToday || 0,
            change: stats?.checkinsTodayChange || 0,
            icon: 'ri-login-box-line',
            color: 'green',
        },
        {
            title: 'Revenue Generated',
            value: `₹${stats?.revenueGenerated || 0}`,
            change: stats?.revenueGeneratedChange || 0,
            icon: 'ri-money-dollar-circle-line',
            color: 'yellow',
        },
        {
            title: 'New Members',
            value: stats?.newMembers || 0,
            change: stats?.newMembersChange || 0,
            icon: 'ri-user-add-line',
            color: 'purple',
        },
    ];

    const colorClasses = {
        blue: 'from-blue-500/20 to-blue-600/20 border-blue-500/30',
        green: 'from-green-500/20 to-green-600/20 border-green-500/30',
        yellow: 'from-yellow-500/20 to-yellow-600/20 border-yellow-500/30',
        purple: 'from-purple-500/20 to-purple-600/20 border-purple-500/30',
    };

    const iconColorClasses = {
        blue: 'bg-blue-500/20 text-blue-400',
        green: 'bg-green-500/20 text-green-400',
        yellow: 'bg-yellow-500/20 text-yellow-400',
        purple: 'bg-purple-500/20 text-purple-400',
    };

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {statCards.map((stat, index) => (
                <motion.div
                    key={stat.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    className={`bg-gradient-to-br ${colorClasses[stat.color as keyof typeof colorClasses]} backdrop-blur-xl border rounded-xl p-4 sm:p-6 hover:scale-105 transition-all duration-300`}
                >
                    <div className="flex items-center justify-between mb-4">
                        <div className={`w-12 h-12 rounded-lg ${iconColorClasses[stat.color as keyof typeof iconColorClasses]} flex items-center justify-center`}>
                            <i className={`${stat.icon} text-xl`}></i>
                        </div>
                        <div className={`text-sm ${stat.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            <i className={`${stat.change >= 0 ? 'ri-arrow-up-line' : 'ri-arrow-down-line'} mr-1`}></i>
                            {Math.abs(stat.change)}%
                        </div>
                    </div>

                    <div>
                        <h3 className="text-2xl sm:text-3xl font-bold text-white mb-1">
                            {typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value}
                        </h3>
                        <p className="text-gray-400 text-sm">{stat.title}</p>
                    </div>
                </motion.div>
            ))}
        </div>
    );
}