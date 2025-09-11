'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import PaymentStatusFilter from './PaymentStatusFilter';
import SubscriptionStatusFilter from './SubscriptionStatusFilter';

interface EnhancedMemberFiltersProps {
    filters: {
        search?: string;
        status?: string;
        plan?: string;
        subscriptionStatus?: string;
        paymentStatus?: string;
        segment?: string;
        hasMeasurements?: string;
        hasDietRoutine?: string;
        joinDateRange?: {
            start?: string;
            end?: string;
        };
        lastCheckIn?: string;
    };
    onFiltersChange: (filters: any) => void;
    onClearFilters: () => void;
    availablePlans?: Array<{ id: string; name: string; }>;
    className?: string;
}

export default function EnhancedMemberFilters({
    filters,
    onFiltersChange,
    onClearFilters,
    availablePlans = [],
    className = ""
}: EnhancedMemberFiltersProps) {
    const [isExpanded, setIsExpanded] = useState(false);

    const updateFilter = (key: string, value: any) => {
        onFiltersChange({
            ...filters,
            [key]: value
        });
    };

    const hasActiveFilters = Object.values(filters).some(value => {
        if (typeof value === 'object' && value !== null) {
            return Object.values(value).some(v => v !== undefined && v !== '');
        }
        return value !== undefined && value !== '' && value !== null;
    });

    const getActiveFilterCount = () => {
        let count = 0;
        Object.entries(filters).forEach(([key, value]) => {
            if (key === 'joinDateRange' && value && typeof value === 'object') {
                if (value.start || value.end) count++;
            } else if (value !== undefined && value !== '' && value !== null) {
                count++;
            }
        });
        return count;
    };

    const segmentOptions = [
        { value: 'new', label: 'New Members', icon: 'ri-user-add-line', color: 'text-blue-400' },
        { value: 'high-engagement', label: 'High Engagement', icon: 'ri-fire-line', color: 'text-red-400' },
        { value: 'at-risk', label: 'At Risk', icon: 'ri-alarm-warning-line', color: 'text-yellow-400' },
        { value: 'vip', label: 'VIP Members', icon: 'ri-vip-crown-line', color: 'text-purple-400' },
    ];

    const lastCheckInOptions = [
        { value: 'today', label: 'Today' },
        { value: 'week', label: 'This Week' },
        { value: 'month', label: 'This Month' },
        { value: 'never', label: 'Never' },
    ];

    return (
        <div className={`bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl ${className}`}>
            {/* Filter Header */}
            <div className="p-4 border-b border-gray-800/50">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <h3 className="text-white font-semibold">Filters</h3>
                        {hasActiveFilters && (
                            <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-full border border-red-500/30">
                                {getActiveFilterCount()} active
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        {hasActiveFilters && (
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={onClearFilters}
                                className="px-3 py-1.5 bg-gray-800/50 hover:bg-gray-800 text-gray-300 hover:text-white rounded-lg text-sm transition-all duration-200"
                            >
                                Clear All
                            </motion.button>
                        )}
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg text-sm transition-all duration-200"
                        >
                            <i className={`ri-${isExpanded ? 'subtract' : 'add'}-line mr-1`}></i>
                            {isExpanded ? 'Less' : 'More'} Filters
                        </motion.button>
                    </div>
                </div>
            </div>

            {/* Basic Filters */}
            <div className="p-4 space-y-4">
                {/* Search */}
                <div>
                    <label className="block text-gray-400 text-sm font-medium mb-2">Search Members</label>
                    <div className="relative">
                        <i className="ri-search-line absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                        <input
                            type="text"
                            placeholder="Search by name or email..."
                            value={filters.search || ''}
                            onChange={(e) => updateFilter('search', e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                        />
                    </div>
                </div>

                {/* Subscription Status Filter */}
                <div>
                    <label className="block text-gray-400 text-sm font-medium mb-2">Subscription Status</label>
                    <SubscriptionStatusFilter
                        selectedStatus={filters.subscriptionStatus || null}
                        onStatusChange={(status) => updateFilter('subscriptionStatus', status)}
                    />
                </div>

                {/* Payment Status Filter */}
                <div>
                    <label className="block text-gray-400 text-sm font-medium mb-2">Payment Status</label>
                    <PaymentStatusFilter
                        selectedStatus={filters.paymentStatus || null}
                        onStatusChange={(status) => updateFilter('paymentStatus', status)}
                    />
                </div>

                {/* Plan Filter */}
                {availablePlans.length > 0 && (
                    <div>
                        <label className="block text-gray-400 text-sm font-medium mb-2">Plan</label>
                        <select
                            value={filters.plan || ''}
                            onChange={(e) => updateFilter('plan', e.target.value || null)}
                            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                        >
                            <option value="">All Plans</option>
                            {availablePlans.map((plan) => (
                                <option key={plan.id} value={plan.id}>
                                    {plan.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {/* Advanced Filters */}
            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="border-t border-gray-800/50 overflow-hidden"
                    >
                        <div className="p-4 space-y-4">
                            {/* Member Segments */}
                            <div>
                                <label className="block text-gray-400 text-sm font-medium mb-2">Member Segments</label>
                                <div className="flex flex-wrap gap-2">
                                    {segmentOptions.map((segment) => (
                                        <motion.button
                                            key={segment.value}
                                            whileHover={{ scale: 1.02 }}
                                            whileTap={{ scale: 0.98 }}
                                            onClick={() => updateFilter('segment',
                                                filters.segment === segment.value ? null : segment.value
                                            )}
                                            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${filters.segment === segment.value
                                                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                                    : 'bg-gray-800/50 text-gray-400 hover:text-white hover:bg-gray-700/50'
                                                }`}
                                        >
                                            <i className={`${segment.icon} ${segment.color}`}></i>
                                            {segment.label}
                                        </motion.button>
                                    ))}
                                </div>
                            </div>

                            {/* Last Check-in */}
                            <div>
                                <label className="block text-gray-400 text-sm font-medium mb-2">Last Check-in</label>
                                <select
                                    value={filters.lastCheckIn || ''}
                                    onChange={(e) => updateFilter('lastCheckIn', e.target.value || null)}
                                    className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                                >
                                    <option value="">Any Time</option>
                                    {lastCheckInOptions.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Features */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-gray-400 text-sm font-medium mb-2">Body Measurements</label>
                                    <select
                                        value={filters.hasMeasurements || ''}
                                        onChange={(e) => updateFilter('hasMeasurements', e.target.value || null)}
                                        className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                                    >
                                        <option value="">Any</option>
                                        <option value="yes">Has Measurements</option>
                                        <option value="no">No Measurements</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-gray-400 text-sm font-medium mb-2">Diet & Routine</label>
                                    <select
                                        value={filters.hasDietRoutine || ''}
                                        onChange={(e) => updateFilter('hasDietRoutine', e.target.value || null)}
                                        className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                                    >
                                        <option value="">Any</option>
                                        <option value="both">Both Diet & Routine</option>
                                        <option value="diet">Diet Plan Only</option>
                                        <option value="routine">Routine Only</option>
                                        <option value="none">Neither</option>
                                    </select>
                                </div>
                            </div>

                            {/* Join Date Range */}
                            <div>
                                <label className="block text-gray-400 text-sm font-medium mb-2">Join Date Range</label>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div>
                                        <input
                                            type="date"
                                            placeholder="Start Date"
                                            value={filters.joinDateRange?.start || ''}
                                            onChange={(e) => updateFilter('joinDateRange', {
                                                ...filters.joinDateRange,
                                                start: e.target.value || undefined
                                            })}
                                            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                                        />
                                    </div>
                                    <div>
                                        <input
                                            type="date"
                                            placeholder="End Date"
                                            value={filters.joinDateRange?.end || ''}
                                            onChange={(e) => updateFilter('joinDateRange', {
                                                ...filters.joinDateRange,
                                                end: e.target.value || undefined
                                            })}
                                            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}