'use client';
import { motion } from 'framer-motion';

interface ActivityFeedErrorProps {
    error: Error;
    onRetry: () => void;
}

export default function ActivityFeedError({ error, onRetry }: ActivityFeedErrorProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6 h-full"
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-xl font-bold text-white mb-1">Recent Activity</h3>
                    <p className="text-gray-400 text-sm">Live updates from your gym network</p>
                </div>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onRetry}
                    className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
                >
                    <i className="ri-refresh-line text-sm"></i>
                </motion.button>
            </div>

            {/* Error State */}
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4"
                >
                    <i className="ri-error-warning-line text-2xl text-red-400"></i>
                </motion.div>

                <motion.h4
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="text-lg font-semibold text-white mb-2"
                >
                    Failed to Load Activity Feed
                </motion.h4>

                <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="text-gray-400 text-sm mb-6 max-w-sm"
                >
                    {error.message || 'Unable to fetch recent activities. Please check your connection and try again.'}
                </motion.p>

                <motion.button
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.5 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onRetry}
                    className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 text-red-400 hover:text-red-300 rounded-lg transition-all duration-200 text-sm font-medium"
                >
                    <i className="ri-refresh-line mr-2"></i>
                    Try Again
                </motion.button>
            </div>
        </motion.div>
    );
}