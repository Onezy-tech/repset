'use client';
import { motion } from 'framer-motion';

export default function ActivityFeedSkeleton() {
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
                    <div className="h-6 w-32 bg-gray-700/50 rounded animate-pulse mb-2"></div>
                    <div className="h-4 w-48 bg-gray-700/30 rounded animate-pulse"></div>
                </div>
                <div className="w-8 h-8 bg-gray-700/50 rounded-lg animate-pulse"></div>
            </div>

            {/* Activity List Skeleton */}
            <div className="space-y-4 max-h-96 overflow-y-auto">
                {Array.from({ length: 6 }).map((_, index) => (
                    <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: index * 0.05 }}
                        className="flex items-start gap-3 p-3 bg-gray-800/30 rounded-lg"
                    >
                        {/* Icon Skeleton */}
                        <div className="w-10 h-10 rounded-lg bg-gray-700/50 animate-pulse flex-shrink-0"></div>

                        {/* Content Skeleton */}
                        <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                    <div className="h-4 w-32 bg-gray-700/50 rounded animate-pulse mb-2"></div>
                                    <div className="h-3 w-48 bg-gray-700/30 rounded animate-pulse"></div>
                                </div>
                                <div className="h-3 w-16 bg-gray-700/30 rounded animate-pulse"></div>
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* View All Button Skeleton */}
            <div className="w-full mt-4 py-3 bg-gray-800/30 rounded-lg animate-pulse"></div>
        </motion.div>
    );
}