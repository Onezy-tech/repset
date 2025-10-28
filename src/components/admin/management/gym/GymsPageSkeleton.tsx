"use client";

import { motion } from "framer-motion";

const SkeletonBox = ({ className = "" }: { className?: string }) => (
    <div className={`animate-pulse bg-gray-800/50 rounded-lg ${className}`} />
);

const SkeletonText = ({ className = "" }: { className?: string }) => (
    <div className={`animate-pulse bg-gray-700/50 rounded ${className}`} />
);

export function GymsPageSkeleton() {
    return (
        <div className="space-y-6 sm:space-y-8">
            {/* Header Skeleton */}
            <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl"
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <SkeletonBox className="h-16 w-16 rounded-full" />
                        <div className="space-y-2">
                            <SkeletonText className="h-6 w-48" />
                            <SkeletonText className="h-4 w-32" />
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <SkeletonBox className="h-10 w-24" />
                        <SkeletonBox className="h-10 w-24" />
                    </div>
                </div>
            </motion.div>

            {/* Navigation Skeleton */}
            <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="rounded-xl border border-gray-800/50 bg-gray-900 p-2 backdrop-blur-xl"
            >
                <div className="flex justify-between gap-2">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div
                            key={i}
                            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 ${i === 0 ? "border border-red-500/30 bg-red-500/20" : "bg-gray-800/30"
                                }`}
                        >
                            <SkeletonBox className="h-4 w-4" />
                            <SkeletonText className="h-4 w-16" />
                        </div>
                    ))}
                </div>
            </motion.div>

            {/* Content Skeleton */}
            <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.2 }}
                className="grid grid-cols-1 xl:grid-cols-3 gap-6 sm:gap-8"
            >
                {/* Main Content Column */}
                <div className="xl:col-span-2 space-y-6">
                    {/* Profile Completion Card Skeleton */}
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-4">
                            <SkeletonText className="h-6 w-40" />
                            <SkeletonText className="h-5 w-16" />
                        </div>
                        <div className="space-y-4">
                            <SkeletonBox className="h-2 w-full rounded-full" />
                            <div className="grid grid-cols-2 gap-4">
                                {Array.from({ length: 4 }).map((_, i) => (
                                    <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-gray-800/30">
                                        <SkeletonBox className="h-8 w-8 rounded-full" />
                                        <div className="flex-1 space-y-1">
                                            <SkeletonText className="h-4 w-24" />
                                            <SkeletonText className="h-3 w-16" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Basic Info Card Skeleton */}
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-4">
                            <SkeletonText className="h-6 w-32" />
                            <SkeletonBox className="h-8 w-20" />
                        </div>
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <SkeletonText className="h-4 w-20" />
                                    <SkeletonText className="h-10 w-full" />
                                </div>
                                <div className="space-y-2">
                                    <SkeletonText className="h-4 w-24" />
                                    <SkeletonText className="h-10 w-full" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <SkeletonText className="h-4 w-28" />
                                <SkeletonText className="h-20 w-full" />
                            </div>
                        </div>
                    </div>

                    {/* Working Hours Card Skeleton */}
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-4">
                            <SkeletonText className="h-6 w-36" />
                            <SkeletonBox className="h-8 w-20" />
                        </div>
                        <div className="space-y-3">
                            {Array.from({ length: 7 }).map((_, i) => (
                                <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-gray-800/30">
                                    <SkeletonText className="h-4 w-20" />
                                    <div className="flex items-center gap-4">
                                        <SkeletonText className="h-4 w-16" />
                                        <SkeletonText className="h-4 w-4" />
                                        <SkeletonText className="h-4 w-16" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Amenities Card Skeleton */}
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-4">
                            <SkeletonText className="h-6 w-24" />
                            <SkeletonBox className="h-8 w-20" />
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {Array.from({ length: 9 }).map((_, i) => (
                                <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-gray-800/30">
                                    <SkeletonBox className="h-6 w-6" />
                                    <SkeletonText className="h-4 w-20" />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Sidebar Column */}
                <div className="xl:col-span-1 space-y-6">
                    {/* Location Card Skeleton */}
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-4">
                            <SkeletonText className="h-6 w-20" />
                            <SkeletonBox className="h-8 w-20" />
                        </div>
                        <div className="space-y-4">
                            <SkeletonBox className="h-32 w-full rounded-lg" />
                            <div className="space-y-2">
                                <SkeletonText className="h-4 w-full" />
                                <SkeletonText className="h-4 w-3/4" />
                            </div>
                        </div>
                    </div>

                    {/* Attendance Card Skeleton */}
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-4">
                            <SkeletonText className="h-6 w-28" />
                            <SkeletonBox className="h-8 w-20" />
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center justify-center">
                                <SkeletonBox className="h-24 w-24 rounded-full" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="text-center space-y-1">
                                    <SkeletonText className="h-6 w-12 mx-auto" />
                                    <SkeletonText className="h-4 w-16 mx-auto" />
                                </div>
                                <div className="text-center space-y-1">
                                    <SkeletonText className="h-6 w-12 mx-auto" />
                                    <SkeletonText className="h-4 w-20 mx-auto" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Invites Card Skeleton */}
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-4">
                            <SkeletonText className="h-6 w-24" />
                            <SkeletonBox className="h-8 w-20" />
                        </div>
                        <div className="space-y-3">
                            {Array.from({ length: 3 }).map((_, i) => (
                                <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-gray-800/30">
                                    <div className="flex items-center gap-3">
                                        <SkeletonBox className="h-8 w-8 rounded-full" />
                                        <div className="space-y-1">
                                            <SkeletonText className="h-4 w-24" />
                                            <SkeletonText className="h-3 w-16" />
                                        </div>
                                    </div>
                                    <SkeletonBox className="h-6 w-16" />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}