'use client';
import { motion } from 'framer-motion';

export default function KPICardSkeleton() {
    return (
        <div data-testid="kpi-skeleton" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 4 }).map((_, index) => (
                <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    className="relative bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
                >
                    {/* Background Pattern */}
                    <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent rounded-xl"></div>

                    <div className="relative z-10 animate-pulse">
                        {/* Header */}
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-12 h-12 rounded-xl bg-gray-700/50"></div>
                            <div className="w-16 h-6 rounded-full bg-gray-700/50"></div>
                        </div>

                        {/* Value */}
                        <div className="mb-2">
                            <div className="w-24 h-8 bg-gray-700/50 rounded mb-1"></div>
                            <div className="w-20 h-4 bg-gray-700/50 rounded"></div>
                        </div>

                        {/* Description */}
                        <div className="w-32 h-3 bg-gray-700/50 rounded"></div>
                    </div>
                </motion.div>
            ))}
        </div>
    );
}