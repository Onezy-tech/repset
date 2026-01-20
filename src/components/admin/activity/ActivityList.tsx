'use client';
import { api } from '@/trpc/provider';
import { motion } from 'framer-motion';
import { useState } from 'react';
import ActivityCard from './ActivityCard';
import ActivityTable from './ActivityTable';

interface ActivityListProps {
    gymId: string;
    filters: {
        dateRange: string;
        activityType: string;
        search: string;
        status: string;
    };
    viewMode: 'list' | 'cards';
}

export default function ActivityList({ gymId, filters, viewMode }: ActivityListProps) {
    const [page, setPage] = useState(1);
    const [selectedActivity, setSelectedActivity] = useState<string | null>(null);
    const limit = 20;

    const {
        data: activitiesData,
        isLoading,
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

    if (isLoading) {
        return (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
            >
                <div className="space-y-4">
                    {[...Array(5)].map((_, i) => (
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
            </motion.div>
        );
    }

    if (error) {
        return (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6 text-center"
            >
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
            </motion.div>
        );
    }

    if (activities.length === 0) {
        return (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-12 text-center"
            >
                <div className="text-gray-400 mb-4">
                    <i className="ri-inbox-line text-6xl"></i>
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">No activities found</h3>
                <p className="text-gray-400">
                    Try adjusting your filters or check back later for new activities.
                </p>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="space-y-6"
        >
            {/* Activities Display */}
            <div className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden">
                {viewMode === 'cards' ? (
                    <div className="p-6">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {activities.map((activity: any, index: number) => (
                                <ActivityCard
                                    key={activity.id}
                                    activity={activity}
                                    index={index}
                                    isSelected={selectedActivity === activity.id}
                                    onSelect={() => setSelectedActivity(
                                        selectedActivity === activity.id ? null : activity.id
                                    )}
                                />
                            ))}
                        </div>
                    </div>
                ) : (
                    <ActivityTable
                        activities={activities}
                        selectedActivity={selectedActivity}
                        onSelectActivity={setSelectedActivity}
                    />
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
                        {[...Array(Math.min(5, totalPages))].map((_, i) => {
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
    );
}