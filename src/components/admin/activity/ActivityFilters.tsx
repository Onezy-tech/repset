'use client';
import { motion } from 'framer-motion';

interface ActivityFiltersProps {
    filters: {
        dateRange: string;
        activityType: string;
        search: string;
        status: string;
    };
    onFiltersChange: (filters: any) => void;
}

export default function ActivityFilters({ filters, onFiltersChange }: ActivityFiltersProps) {
    const dateRangeOptions = [
        { value: 'today', label: 'Today' },
        { value: 'yesterday', label: 'Yesterday' },
        { value: 'last_7_days', label: 'Last 7 Days' },
        { value: 'last_30_days', label: 'Last 30 Days' },
        { value: 'this_month', label: 'This Month' },
        { value: 'last_month', label: 'Last Month' },
        { value: 'custom', label: 'Custom Range' },
    ];

    const activityTypeOptions = [
        { value: 'all', label: 'All Activities' },
        { value: 'member_join', label: 'Member Registrations' },
        { value: 'payment', label: 'Payments' },
        { value: 'checkin', label: 'Check-ins' },
        { value: 'staff_action', label: 'Staff Actions' },
        { value: 'invite', label: 'Invitations' },
        { value: 'biometric', label: 'Biometric Events' },
    ];

    const statusOptions = [
        { value: 'all', label: 'All Status' },
        { value: 'success', label: 'Success' },
        { value: 'pending', label: 'Pending' },
        { value: 'failed', label: 'Failed' },
    ];

    const updateFilter = (key: string, value: string) => {
        onFiltersChange({
            ...filters,
            [key]: value,
        });
    };

    return (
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
                        {dateRangeOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Activity Type */}
                <div className="min-w-[180px]">
                    <select
                        value={filters.activityType}
                        onChange={(e) => updateFilter('activityType', e.target.value)}
                        className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all duration-200"
                    >
                        {activityTypeOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Status */}
                <div className="min-w-[140px]">
                    <select
                        value={filters.status}
                        onChange={(e) => updateFilter('status', e.target.value)}
                        className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all duration-200"
                    >
                        {statusOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Clear Filters */}
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onFiltersChange({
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
    );
}