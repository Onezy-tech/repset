'use client';
import ActivityFilters from '@/components/admin/activity/ActivityFilters';
import ActivityList from '@/components/admin/activity/ActivityList';
import ActivityStats from '@/components/admin/activity/ActivityStats';
import { motion } from 'framer-motion';
import { useState } from 'react';

interface ActivityPageProps {
    gymId: string;
}

export default function ActivityPage({ gymId }: ActivityPageProps) {
    const [filters, setFilters] = useState({
        dateRange: 'last_7_days',
        activityType: 'all',
        search: '',
        status: 'all',
    });

    const [viewMode, setViewMode] = useState<'list' | 'cards'>('cards');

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
            <ActivityStats gymId={gymId} filters={filters} />

            {/* Filters */}
            <ActivityFilters filters={filters} onFiltersChange={setFilters} />

            {/* Activity List */}
            <ActivityList gymId={gymId} filters={filters} viewMode={viewMode} />
        </div>
    );
}