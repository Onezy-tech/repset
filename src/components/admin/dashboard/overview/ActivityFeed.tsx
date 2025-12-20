'use client';
import { api } from '@/trpc/provider';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import ActivityFeedError from './ActivityFeedError';
import ActivityFeedSkeleton from './ActivityFeedSkeleton';

interface ActivityItem {
  id: string;
  type: 'member_join' | 'payment' | 'class_booking' | 'staff_action' | 'maintenance' | 'milestone' | 'bridge_unlock' | 'bridge_enrollment' | 'bridge_scan';
  title: string;
  description: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

interface ActivityFeedProps {
  gymId: string;
}

export default function ActivityFeed({ gymId }: ActivityFeedProps) {
  const [refreshInterval, setRefreshInterval] = useState<number | null>(null);

  const {
    data: activities,
    isLoading,
    error,
    refetch,
  } = api.gym.adminDashboard.getActivityFeed.useQuery(
    { gymId, limit: 20 },
    {
      staleTime: 1 * 60 * 1000, // 1 minute - Activity feed is fresh for 1 minute
      cacheTime: 5 * 60 * 1000, // 5 minutes - keep in cache for 5 minutes
      refetchOnWindowFocus: true,
      refetchInterval: refreshInterval || false, // Use configurable interval
      retry: (failureCount: number, error: any) => {
        // Don't retry on 4xx errors (client errors)
        const httpStatus = error?.data?.httpStatus;
        if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
          return false;
        }
        // Retry up to 3 times for other errors
        return failureCount < 3;
      },
      retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
    }
  );

  // Set up real-time refresh (every 30 seconds)
  useEffect(() => {
    setRefreshInterval(30 * 1000); // 30 seconds
    return () => setRefreshInterval(null);
  }, []);

  // Create a safe refetch function
  const handleRefetch = () => {
    if (refetch) {
      refetch();
    }
  };

  // Format relative time
  const formatRelativeTime = (timestamp: Date): string => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - timestamp.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return `${diffInSeconds} seconds ago`;
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days} day${days > 1 ? 's' : ''} ago`;
    }
  };

  // Get activity type configuration
  const getActivityConfig = (type: string) => {
    const configs = {
      member_join: {
        icon: 'ri-user-add-line',
        color: 'green'
      },
      payment: {
        icon: 'ri-money-dollar-circle-line',
        color: 'blue'
      },
      class_booking: {
        icon: 'ri-calendar-event-line',
        color: 'purple'
      },
      staff_action: {
        icon: 'ri-user-star-line',
        color: 'yellow'
      },
      maintenance: {
        icon: 'ri-tools-line',
        color: 'red'
      },
      milestone: {
        icon: 'ri-trophy-line',
        color: 'gold'
      },
      bridge_unlock: {
        icon: 'ri-lock-unlock-line',
        color: 'red'
      },
      bridge_enrollment: {
        icon: 'ri-fingerprint-line',
        color: 'indigo'
      },
      bridge_scan: {
        icon: 'ri-scan-line',
        color: 'pink'
      }
    };
    return configs[type as keyof typeof configs] || { icon: 'ri-information-line', color: 'blue' };
  };

  const getColorClasses = (color: string) => {
    const colors = {
      green: 'bg-green-500/10 text-green-400 border-green-500/20',
      blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
      yellow: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
      red: 'bg-red-500/10 text-red-400 border-red-500/20',
      gold: 'bg-yellow-600/10 text-yellow-500 border-yellow-600/20',
      indigo: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
      pink: 'bg-pink-500/10 text-pink-400 border-pink-500/20'
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  // Show loading state
  if (isLoading) {
    return <ActivityFeedSkeleton />;
  }

  // Show error state
  if (error) {
    const errorObj = new Error(error.message || 'Failed to load activity feed');
    return <ActivityFeedError error={errorObj} onRetry={handleRefetch} />;
  }

  // Show empty state if no activities
  if (!activities || activities.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.6 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-4 sm:p-6 h-full"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-white mb-1">Recent Activity</h3>
            <p className="text-gray-400 text-xs sm:text-sm">Live updates from your gym network</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleRefetch}
            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
          >
            <i className="ri-refresh-line text-sm"></i>
          </motion.button>
        </div>

        {/* Empty State */}
        <div className="flex flex-col items-center justify-center py-8 sm:py-12 text-center px-4">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gray-700/30 border border-gray-600/30 flex items-center justify-center mb-4"
          >
            <i className="ri-history-line text-xl sm:text-2xl text-gray-400"></i>
          </motion.div>

          <motion.h4
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-base sm:text-lg font-semibold text-white mb-2"
          >
            No Recent Activity
          </motion.h4>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="text-gray-400 text-xs sm:text-sm max-w-sm"
          >
            There are no recent activities to display. Activity will appear here as members join, make payments, and check in.
          </motion.p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.6 }}
      className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-4 sm:p-6 h-full"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-white mb-1">Recent Activity</h3>
          <p className="text-gray-400 text-xs sm:text-sm">Live updates from your gym network</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleRefetch}
          disabled={isLoading}
          className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <i className={`ri-refresh-line text-sm ${isLoading ? 'animate-spin' : ''}`}></i>
        </motion.button>
      </div>

      {/* Activity List */}
      <div className="space-y-3 sm:space-y-4 max-h-80 sm:max-h-96 overflow-y-auto scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
        {activities.map((activity: ActivityItem, index: number) => {
          const config = getActivityConfig(activity.type);
          return (
            <motion.div
              key={activity.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              whileHover={{ x: 4 }}
              className="group flex items-start gap-2 sm:gap-3 p-2 sm:p-3 bg-gray-800/30 hover:bg-gray-800/50 rounded-lg transition-all duration-200 cursor-pointer"
            >
              {/* Icon */}
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center border ${getColorClasses(config.color)} group-hover:scale-110 transition-transform duration-200 flex-shrink-0`}>
                <i className={`${config.icon} text-xs sm:text-sm`}></i>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-white font-medium text-xs sm:text-sm group-hover:text-red-400 transition-colors duration-200">
                      {activity.title}
                    </h4>
                    <p className="text-gray-400 text-xs mt-1 line-clamp-2">
                      {activity.description}
                    </p>
                  </div>
                  <span className="text-gray-500 text-xs whitespace-nowrap">
                    {formatRelativeTime(new Date(activity.timestamp))}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* View All Button */}
      {/* <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full mt-4 py-3 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all duration-200 text-sm font-medium border border-gray-800 hover:border-red-500/30"
      >
        View All Activity
        <i className="ri-arrow-right-line ml-2"></i>
      </motion.button> */}
    </motion.div>
  );
}