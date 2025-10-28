"use client";

import { motion } from "framer-motion";

const SkeletonBox = ({ className = "" }: { className?: string }) => (
    <div className={`animate-pulse bg-gray-800/50 rounded-lg ${className}`} />
);

const SkeletonText = ({ className = "" }: { className?: string }) => (
    <div className={`animate-pulse bg-gray-700/50 rounded ${className}`} />
);

interface GymSectionSkeletonProps {
    section: "info" | "amenities" | "gallery" | "schedule" | "staff" | "plans" | "members" | "analytics";
}

export function GymSectionSkeleton({ section }: GymSectionSkeletonProps) {
    const renderSkeleton = () => {
        switch (section) {
            case "info":
                return (
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-6">
                            <SkeletonText className="h-7 w-40" />
                            <SkeletonBox className="h-9 w-24" />
                        </div>
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {Array.from({ length: 6 }).map((_, i) => (
                                    <div key={i} className="space-y-2">
                                        <SkeletonText className="h-4 w-24" />
                                        <SkeletonBox className="h-12 w-full" />
                                    </div>
                                ))}
                            </div>
                            <div className="space-y-2">
                                <SkeletonText className="h-4 w-28" />
                                <SkeletonBox className="h-24 w-full" />
                            </div>
                        </div>
                    </div>
                );

            case "amenities":
                return (
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-6">
                            <SkeletonText className="h-7 w-32" />
                            <SkeletonBox className="h-9 w-24" />
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                            {Array.from({ length: 12 }).map((_, i) => (
                                <div key={i} className="flex items-center gap-3 p-4 rounded-lg bg-gray-800/30">
                                    <SkeletonBox className="h-6 w-6" />
                                    <SkeletonText className="h-4 w-20" />
                                </div>
                            ))}
                        </div>
                    </div>
                );

            case "gallery":
                return (
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-6">
                            <SkeletonText className="h-7 w-28" />
                            <SkeletonBox className="h-9 w-32" />
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {Array.from({ length: 8 }).map((_, i) => (
                                <SkeletonBox key={i} className="aspect-square w-full" />
                            ))}
                        </div>
                    </div>
                );

            case "schedule":
                return (
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-6">
                            <SkeletonText className="h-7 w-36" />
                            <SkeletonBox className="h-9 w-24" />
                        </div>
                        <div className="space-y-4">
                            {Array.from({ length: 7 }).map((_, i) => (
                                <div key={i} className="flex items-center justify-between p-4 rounded-lg bg-gray-800/30">
                                    <SkeletonText className="h-5 w-24" />
                                    <div className="flex items-center gap-6">
                                        <SkeletonText className="h-4 w-20" />
                                        <SkeletonText className="h-4 w-4" />
                                        <SkeletonText className="h-4 w-20" />
                                        <SkeletonBox className="h-6 w-16" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );

            case "staff":
                return (
                    <div className="space-y-6">
                        <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                            <div className="flex items-center justify-between mb-6">
                                <SkeletonText className="h-7 w-24" />
                                <SkeletonBox className="h-9 w-32" />
                            </div>
                            <div className="space-y-4">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <div key={i} className="flex items-center justify-between p-4 rounded-lg bg-gray-800/30">
                                        <div className="flex items-center gap-4">
                                            <SkeletonBox className="h-12 w-12 rounded-full" />
                                            <div className="space-y-2">
                                                <SkeletonText className="h-5 w-32" />
                                                <SkeletonText className="h-4 w-24" />
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <SkeletonBox className="h-6 w-20" />
                                            <SkeletonBox className="h-8 w-8" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                );

            case "plans":
                return (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <SkeletonText className="h-6 w-24" />
                                        <SkeletonBox className="h-6 w-16" />
                                    </div>
                                    <SkeletonText className="h-8 w-20" />
                                    <SkeletonText className="h-4 w-full" />
                                    <div className="space-y-2">
                                        {Array.from({ length: 4 }).map((_, j) => (
                                            <div key={j} className="flex items-center gap-2">
                                                <SkeletonBox className="h-4 w-4" />
                                                <SkeletonText className="h-4 w-32" />
                                            </div>
                                        ))}
                                    </div>
                                    <SkeletonBox className="h-10 w-full" />
                                </div>
                            </div>
                        ))}
                    </div>
                );

            case "members":
                return (
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-6">
                            <SkeletonText className="h-7 w-28" />
                            <div className="flex gap-3">
                                <SkeletonBox className="h-9 w-24" />
                                <SkeletonBox className="h-9 w-32" />
                            </div>
                        </div>
                        <div className="space-y-4">
                            {Array.from({ length: 8 }).map((_, i) => (
                                <div key={i} className="flex items-center justify-between p-4 rounded-lg bg-gray-800/30">
                                    <div className="flex items-center gap-4">
                                        <SkeletonBox className="h-12 w-12 rounded-full" />
                                        <div className="space-y-2">
                                            <SkeletonText className="h-5 w-36" />
                                            <SkeletonText className="h-4 w-28" />
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <SkeletonBox className="h-6 w-20" />
                                        <SkeletonText className="h-4 w-16" />
                                        <SkeletonBox className="h-8 w-8" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );

            case "analytics":
                return (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 sm:gap-8">
                        {/* Attendance Analytics */}
                        <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                            <div className="flex items-center justify-between mb-6">
                                <SkeletonText className="h-6 w-32" />
                                <SkeletonBox className="h-8 w-24" />
                            </div>
                            <div className="space-y-4">
                                <SkeletonBox className="h-48 w-full" />
                                <div className="grid grid-cols-3 gap-4">
                                    {Array.from({ length: 3 }).map((_, i) => (
                                        <div key={i} className="text-center space-y-2">
                                            <SkeletonText className="h-6 w-12 mx-auto" />
                                            <SkeletonText className="h-4 w-16 mx-auto" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Payments Analytics */}
                        <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                            <div className="flex items-center justify-between mb-6">
                                <SkeletonText className="h-6 w-28" />
                                <SkeletonBox className="h-8 w-24" />
                            </div>
                            <div className="space-y-4">
                                <SkeletonBox className="h-48 w-full" />
                                <div className="grid grid-cols-2 gap-4">
                                    {Array.from({ length: 4 }).map((_, i) => (
                                        <div key={i} className="text-center space-y-2">
                                            <SkeletonText className="h-5 w-16 mx-auto" />
                                            <SkeletonText className="h-4 w-12 mx-auto" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Classes Analytics */}
                        <div className="xl:col-span-2 rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                            <div className="flex items-center justify-between mb-6">
                                <SkeletonText className="h-6 w-24" />
                                <SkeletonBox className="h-8 w-32" />
                            </div>
                            <div className="space-y-4">
                                {Array.from({ length: 6 }).map((_, i) => (
                                    <div key={i} className="flex items-center justify-between p-4 rounded-lg bg-gray-800/30">
                                        <div className="flex items-center gap-4">
                                            <SkeletonBox className="h-10 w-10 rounded-full" />
                                            <div className="space-y-2">
                                                <SkeletonText className="h-5 w-32" />
                                                <SkeletonText className="h-4 w-24" />
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <SkeletonText className="h-4 w-16" />
                                            <SkeletonText className="h-4 w-20" />
                                            <SkeletonBox className="h-6 w-12" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                );

            default:
                return (
                    <div className="rounded-xl border border-gray-800/50 bg-gray-900/50 p-6 backdrop-blur-xl">
                        <SkeletonBox className="h-64 w-full" />
                    </div>
                );
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
        >
            {renderSkeleton()}
        </motion.div>
    );
}