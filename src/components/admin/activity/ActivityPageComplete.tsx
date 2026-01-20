'use client';
import { api } from '@/trpc/provider';
import { formatDistanceToNow } from 'date-fns';
import { motion } from 'framer-motion';
import { useState } from 'react';

interface ActivityPageCompleteProps {
    gymId: string;
}

export default function ActivityPageComplete({ gymId }: ActivityPageCompleteProps) {
    const [filters, setFilters] = useState({
        dateRange: 'last_7_days',
        activityType: 'all',
        search: '',
        status: 'all',
    });

    const [viewMode, setViewMode] = useState<'list' | 'cards'>('cards');
    const [page, setPage] = useState(1);
    const limit = 20;

    // Activity Stats Query
    const { data: stats, isLoading: statsLoading } = api.gym.activity.getActivityStats.useQuery({
        gymId,
        dateRange: filters.dateRange,
        activityType: filters.activityType,
    });

    // Activities Query
    const {
        data: activitiesData,
        isLoading: activitiesLoading,
        error,
        refetch,
    } = api.gym.activity.getActivities.useQuery({
        gymId,
        ...filters,
        page,
        limit,
    });

    const activities = activitiesData?.activities || [];
    const totalPages = Math.ceil((activitiesData?.total || 0) / limit);

    const updateFilter = (key: string, value: string) => {
        setFilters({
            ...filters,
            [key]: value,
        });
        setPage(1); // Reset to first page when filters change
    };

    const getActivityIcon = (type: string) => {
        const icons = {
            member_join: 'ri-user-add-line',
            payment: 'ri-money-dollar-circle-line',
            checkin: 'ri-login-box-line',
            checkout: 'ri-logout-box-line',
            staff_action: 'ri-user-star-line',
            invite: 'ri-mail-send-line',
            biometric: 'ri-fingerprint-line',
            class_booking: 'ri-calendar-event-line',
            maintenance: 'ri-tools-line',
            milestone: 'ri-trophy-line',
        };
        return icons[type as keyof typeof icons] || 'ri-pulse-line';
    };

    const getActivityColor = (type: string) => {
        const colors = {
            member_join: 'from-green-500/20 to-green-600/20 border-green-500/30',
            payment: 'from-yellow-500/20 to-yellow-600/20 border-yellow-500/30',
            checkin: 'from-blue-500/20 to-blue-600/20 border-blue-500/30',
            checkout: 'from-purple-500/20 to-purple-600/20 border-purple-500/30',
            staff_action: 'from-red-500/20 to-red-600/20 border-red-500/30',
            invite: 'from-cyan-500/20 to-cyan-600/20 border-cyan-500/30',
            biometric: 'from-orange-500/20 to-orange-600/20 border-orange-500/30',
            class_booking: 'from-pink-500/20 to-pink-600/20 border-pink-500/30',
            maintenance: 'from-gray-500/20 to-gray-600/20 border-gray-500/30',
            milestone: 'from-amber-500/20 to-amber-600/20 border-amber-500/30',
        };
        return colors[type as keyof typeof colors] || 'from-gray-500/20 to-gray-600/20 border-gray-500/30';
    };

    const getIconColor = (type: string) => {
        const colors = {
            member_join: 'bg-green-500/20 text-green-400',
            payment: 'bg-yellow-500/20 text-yellow-400',
            checkin: 'bg-blue-500/20 text-blue-400',
            checkout: 'bg-purple-500/20 text-purple-400',
            staff_action: 'bg-red-500/20 text-red-400',
            invite: 'bg-cyan-500/20 text-cyan-400',
            biometric: 'bg-orange-500/20 text-orange-400',
            class_booking: 'bg-pink-500/20 text-pink-400',
            maintenance: 'bg-gray-500/20 text-gray-400',
            milestone: 'bg-amber-500/20 text-amber-400',
        };
        return colors[type as keyof typeof colors] || 'bg-gray-500/20 text-gray-400';
    };

    return (
        <div className="space-y-6 sm:space-y-8">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
            >
                <div>
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white mb-2">
                        Activity Center
                    </h1>
                    <p className="text-gray-400">
                        Monitor all gym activities, audit trails, and member interactions
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {/* View Mode Toggle */}
                    <div className="flex bg-gray-800/50 rounded-lg p-1">
                        <button
                            onClick={() => setViewMode('cards')}
                            className={`px-3 py-2 rounded-md text-sm transition-all duration-200 ${viewMode === 'cards'
                                ? 'bg-red-500 text-white'
                                : 'text-gray-400 hover:text-white'
                                }`}
                        >
                            <i className="ri-grid-line mr-1"></i>
                            Cards
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={`px-3 py-2 rounded-md text-sm transition-all duration-200 ${viewMode === 'list'
                                ? 'bg-red-500 text-white'
                                : 'text-gray-400 hover:text-white'
                                }`}
                        >
                            <i className="ri-list-check mr-1"></i>
                            List
                        </button>
                    </div>

                    {/* Export Button */}
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap"
                    >
                        <i className="ri-download-line mr-2"></i>
                        Export
                    </motion.button>
                </div>
            </motion.div>

            {/* Activity Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                {statsLoading ? (
                    [...Array(4)].map((_: any, i: number) => (
                        <div
                            key={i}
                            className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-4 sm:p-6 animate-pulse"
                        >
                            <div className="h-4 bg-gray-700 rounded mb-2"></div>
                            <div className="h-8 bg-gray-700 rounded mb-2"></div>
                            <div className="h-3 bg-gray-700 rounded w-1/2"></div>
                        </div>
                    ))
                ) : (
                    [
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
                    ].map((stat: any, index: number) => (
                        <motion.div
                            key={stat.title}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: index * 0.1 }}
                            className={`bg-gradient-to-br from-${stat.color}-500/20 to-${stat.color}-600/20 border-${stat.color}-500/30 backdrop-blur-xl border rounded-xl p-4 sm:p-6 hover:scale-105 transition-all duration-300`}
                        >
                            <div className="flex items-center justify-between mb-4">
                                <div className={`w-12 h-12 rounded-lg bg-${stat.color}-500/20 text-${stat.color}-400 flex items-center justify-center`}>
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
                    ))
                )}
            </div>

            {/* Filters */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-4 sm:p-6"
            >
                <div className="flex flex-col lg:flex-row gap-4">
                    {/* Search */}
                    <div className="flex-1">
                        <div className="relative">
                            <i className="ri-search-line absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                            <input
                                type="text"
                                placeholder="Search activities, members, or descriptions..."
                                value={filters.search}
                                onChange={(e) => updateFilter('search', e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all duration-200"
                            />
                        </div>
                    </div>

                    {/* Date Range */}
                    <div className="min-w-[180px]">
                        <select
                            value={filters.dateRange}
                            onChange={(e) => updateFilter('dateRange', e.target.value)}
                            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all duration-200"
                        >
                            <option value="today">Today</option>
                            <option value="yesterday">Yesterday</option>
                            <option value="last_7_days">Last 7 Days</option>
                            <option value="last_30_days">Last 30 Days</option>
                            <option value="this_month">This Month</option>
                            <option value="last_month">Last Month</option>
                        </select>
                    </div>

                    {/* Activity Type */}
                    <div className="min-w-[180px]">
                        <select
                            value={filters.activityType}
                            onChange={(e) => updateFilter('activityType', e.target.value)}
                            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all duration-200"
                        >
                            <option value="all">All Activities</option>
                            <option value="member_join">Member Registrations</option>
                            <option value="payment">Payments</option>
                            <option value="checkin">Check-ins</option>
                            <option value="staff_action">Staff Actions</option>
                            <option value="invite">Invitations</option>
                            <option value="biometric">Biometric Events</option>
                        </select>
                    </div>

                    {/* Status */}
                    <div className="min-w-[140px]">
                        <select
                            value={filters.status}
                            onChange={(e) => updateFilter('status', e.target.value)}
                            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all duration-200"
                        >
                            <option value="all">All Status</option>
                            <option value="success">Success</option>
                            <option value="pending">Pending</option>
                            <option value="failed">Failed</option>
                        </select>
                    </div>

                    {/* Clear Filters */}
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setFilters({
                            dateRange: 'last_7_days',
                            activityType: 'all',
                            search: '',
                            status: 'all',
                        })}
                        className="px-4 py-2 bg-gray-700/50 hover:bg-gray-600/50 text-gray-300 hover:text-white rounded-lg transition-all duration-200 whitespace-nowrap"
                    >
                        <i className="ri-refresh-line mr-2"></i>
                        Clear
                    </motion.button>
                </div>
            </motion.div>

            {/* Activities Display */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
                className="space-y-6"
            >
                <div className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden">
                    {activitiesLoading ? (
                        <div className="p-6">
                            <div className="space-y-4">
                                {[...Array(5)].map((_: any, i: number) => (
                                    <div key={i} className="animate-pulse">
                                        <div className="flex items-center space-x-4">
                                            <div className="w-12 h-12 bg-gray-700 rounded-lg"></div>
                                            <div className="flex-1 space-y-2">
                                                <div className="h-4 bg-gray-700 rounded w-1/4"></div>
                                                <div className="h-3 bg-gray-700 rounded w-1/2"></div>
                                            </div>
                                            <div className="h-3 bg-gray-700 rounded w-16"></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : error ? (
                        <div className="p-6 text-center">
                            <div className="text-red-400 mb-4">
                                <i className="ri-error-warning-line text-4xl"></i>
                            </div>
                            <h3 className="text-lg font-semibold text-white mb-2">Failed to load activities</h3>
                            <p className="text-gray-400 mb-4">{error.message}</p>
                            <button
                                onClick={() => refetch()}
                                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors duration-200"
                            >
                                Try Again
                            </button>
                        </div>
                    ) : activities.length === 0 ? (
                        <div className="p-12 text-center">
                            <div className="text-gray-400 mb-4">
                                <i className="ri-inbox-line text-6xl"></i>
                            </div>
                            <h3 className="text-xl font-semibold text-white mb-2">No activities found</h3>
                            <p className="text-gray-400">
                                Try adjusting your filters or check back later for new activities.
                            </p>
                        </div>
                    ) : (
                        <div className="p-6">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                {activities.map((activity: any, index: number) => (
                                    <motion.div
                                        key={activity.id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.4, delay: index * 0.05 }}
                                        className={`bg-gradient-to-br ${getActivityColor(activity.type)} backdrop-blur-xl border rounded-xl p-4 cursor-pointer transition-all duration-300 hover:scale-[1.02]`}
                                    >
                                        <div className="flex items-start space-x-4">
                                            {/* Icon */}
                                            <div className={`w-12 h-12 rounded-lg ${getIconColor(activity.type)} flex items-center justify-center flex-shrink-0`}>
                                                <i className={`${getActivityIcon(activity.type)} text-xl`}></i>
                                            </div>

                                            {/* Content */}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-start justify-between mb-2">
                                                    <h3 className="text-white font-semibold text-sm truncate">
                                                        {activity.title}
                                                    </h3>
                                                    {activity.status && (
                                                        <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${activity.status === 'success' ? 'bg-green-500/20 text-green-400' :
                                                            activity.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                                                                'bg-red-500/20 text-red-400'
                                                            }`}>
                                                            <i className={`${activity.status === 'success' ? 'ri-check-line' :
                                                                activity.status === 'pending' ? 'ri-time-line' :
                                                                    'ri-close-line'
                                                                } mr-1`}></i>
                                                            {activity.status.charAt(0).toUpperCase() + activity.status.slice(1)}
                                                        </div>
                                                    )}
                                                </div>

                                                <p className="text-gray-300 text-sm mb-3 line-clamp-2">
                                                    {activity.description}
                                                </p>

                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="text-gray-400">
                                                        {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                                                    </span>

                                                    {activity.metadata && Object.keys(activity.metadata).length > 0 && (
                                                        <button className="text-gray-400 hover:text-white transition-colors duration-200">
                                                            <i className="ri-information-line"></i>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex justify-center items-center space-x-2">
                        <button
                            onClick={() => setPage(Math.max(1, page - 1))}
                            disabled={page === 1}
                            className="px-3 py-2 bg-gray-800/50 hover:bg-gray-700/50 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-all duration-200"
                        >
                            <i className="ri-arrow-left-line"></i>
                        </button>

                        <div className="flex space-x-1">
                            {[...Array(Math.min(5, totalPages))].map((_: any, i: number) => {
                                const pageNum = Math.max(1, Math.min(totalPages, page - 2 + i));
                                return (
                                    <button
                                        key={pageNum}
                                        onClick={() => setPage(pageNum)}
                                        className={`px-3 py-2 rounded-lg transition-all duration-200 ${page === pageNum
                                            ? 'bg-red-500 text-white'
                                            : 'bg-gray-800/50 hover:bg-gray-700/50 text-gray-300'
                                            }`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            onClick={() => setPage(Math.min(totalPages, page + 1))}
                            disabled={page === totalPages}
                            className="px-3 py-2 bg-gray-800/50 hover:bg-gray-700/50 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-all duration-200"
                        >
                            <i className="ri-arrow-right-line"></i>
                        </button>
                    </div>
                )}

                {/* Results Info */}
                <div className="text-center text-gray-400 text-sm">
                    Showing {activities.length} of {activitiesData?.total || 0} activities
                </div>
            </motion.div>
        </div>
    );
}