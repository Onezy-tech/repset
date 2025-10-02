
'use client';

import { api } from '@/trpc';
import { AnimatePresence, motion } from 'framer-motion';
import { useParams } from 'next/navigation';
import { useState } from 'react';

interface FiltersType {
  search: string;
  plan: string;
  status: string;
  joinDateRange: { start: string; end: string };
  lastCheckIn: string;
  hasMeasurements: string;
  hasDietRoutine: string;
  segment: string;
  outstandingAmount: string;
  inviteStatus: string;
}

interface MembersFiltersProps {
  filters: FiltersType;
  onFiltersChange: (filters: FiltersType) => void;
}

export default function MembersFilters({ filters, onFiltersChange }: MembersFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const params = useParams();
  const gymId = params?.gymId as string;

  // Add safety check for filters
  if (!filters) {
    return null;
  }

  // Fetch gym plans
  const { data: plansData, isLoading: plansLoading } = api.gym.plans.getAll.useQuery(gymId, {
    enabled: !!gymId,
  });

  // Fetch member stats for segments
  const { data: memberStats, isLoading: statsLoading } = api.gym.members.getMemberStats.useQuery(
    { gymId },
    { enabled: !!gymId }
  );

  const gymPlans = plansData?.plans || [];

  // Calculate segments based on real data
  const segments = [
    {
      id: 'new',
      name: 'New Members',
      description: 'Joined ≤30 days',
    },
    {
      id: 'at-risk',
      name: 'At-Risk',
      description: 'Expires ≤14 days',
    },
    {
      id: 'high-engagement',
      name: 'High Engagement',
      description: '≥3 check-ins/week',
    }
  ];

  const updateFilter = (key: keyof FiltersType, value: any) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const clearAllFilters = () => {
    onFiltersChange({
      search: '',
      plan: '',
      status: '',
      joinDateRange: { start: '', end: '' },
      lastCheckIn: '',
      hasMeasurements: '',
      hasDietRoutine: '',
      segment: '',
      outstandingAmount: '',
      inviteStatus: ''
    });
  };

  const activeFiltersCount = Object.values(filters || {}).filter(value => {
    if (typeof value === 'string') return value !== '';
    if (typeof value === 'object' && value !== null) {
      return Object.values(value).some(v => v !== '');
    }
    return false;
  }).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900/30 backdrop-blur-xl border-b border-gray-800/50"
    >
      {/* Top Bar */}
      <div className="p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Global Search */}
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              placeholder="Search by name, email, or phone..."
              value={filters.search || ''}
              onChange={(e) => updateFilter('search', e.target.value)}
              className="w-full px-4 py-2.5 pl-11 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
            />
            <i className="ri-search-line absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500"></i>
            {filters.search && (
              <button
                onClick={() => updateFilter('search', '')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-white transition-colors duration-200"
              >
                <i className="ri-close-line"></i>
              </button>
            )}
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap gap-2">
            <select
              value={filters.status || ''}
              onChange={(e) => updateFilter('status', e.target.value)}
              className="px-3 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <select
              value={filters.plan || ''}
              onChange={(e) => updateFilter('plan', e.target.value)}
              className="px-3 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
              disabled={plansLoading}
            >
              <option value="">{plansLoading ? 'Loading plans...' : 'All Plans'}</option>
              {gymPlans.map((plan: any) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name} - ₹{plan.price?.toLocaleString()}/{plan.durationDays}d
                </option>
              ))}
            </select>

            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className={`px-3 py-2 rounded-lg text-sm transition-all duration-200 whitespace-nowrap ${showAdvanced
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : 'bg-gray-800/50 text-gray-300 border border-gray-700 hover:bg-gray-800'
                }`}
            >
              <i className="ri-filter-3-line mr-2"></i>
              Advanced
              {activeFiltersCount > 0 && (
                <span className="ml-2 px-1.5 py-0.5 bg-red-500 text-white text-xs rounded-full">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {activeFiltersCount > 0 && (
              <button
                onClick={clearAllFilters}
                className="px-3 py-2 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition-all duration-200 whitespace-nowrap"
              >
                <i className="ri-close-line mr-2"></i>
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Member Segments */}
        <div className="flex flex-wrap gap-3 mt-4">
          {statsLoading ? (
            <div className="flex items-center gap-2 text-gray-400 text-sm">
              <div className="animate-spin w-4 h-4 border-2 border-gray-600 border-t-red-400 rounded-full"></div>
              Loading member segments...
            </div>
          ) : (
            segments.map(segment => (
              <motion.button
                key={segment.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => updateFilter('segment', filters.segment === segment.id ? '' : segment.id)}
                className={`p-3 rounded-xl border transition-all duration-200 ${filters.segment === segment.id
                  ? 'bg-red-500/10 border-red-500/30 text-red-400'
                  : 'bg-gray-800/30 border-gray-700/50 text-gray-300 hover:border-gray-600'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <div className="text-center">
                    <div className="text-xs text-gray-400">{segment.name}</div>
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-medium">{segment.description}</div>
                  </div>
                </div>
              </motion.button>
            ))
          )}
        </div>
      </div>

      {/* Advanced Filters */}
      <AnimatePresence>
        {showAdvanced && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="px-4 sm:px-6 pb-6 border-t border-gray-800/50"
          >
            <div className="pt-4">
              <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                <i className="ri-filter-2-line text-red-400"></i>
                Advanced Filters
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {/* Join Date Range */}
                <div>
                  <label className="block text-gray-400 text-sm mb-2">Join Date Range</label>
                  <div className="space-y-2">
                    <input
                      type="date"
                      value={filters.joinDateRange?.start || ''}
                      onChange={(e) => updateFilter('joinDateRange', { ...filters.joinDateRange, start: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                      placeholder="From"
                    />
                    <input
                      type="date"
                      value={filters.joinDateRange?.end || ''}
                      onChange={(e) => updateFilter('joinDateRange', { ...filters.joinDateRange, end: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                      placeholder="To"
                    />
                  </div>
                </div>

                {/* Last Check-in */}
                <div>
                  <label className="block text-gray-400 text-sm mb-2">Last Check-in</label>
                  <select
                    value={filters.lastCheckIn || ''}
                    onChange={(e) => updateFilter('lastCheckIn', e.target.value)}
                    className="w-full px-3 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                  >
                    <option value="">Any time</option>
                    <option value="today">Today</option>
                    <option value="week">This week</option>
                    <option value="month">This month</option>
                    <option value="never">Never</option>
                  </select>
                </div>

                {/* Has Measurements */}
                <div>
                  <label className="block text-gray-400 text-sm mb-2">Body Measurements</label>
                  <select
                    value={filters.hasMeasurements || ''}
                    onChange={(e) => updateFilter('hasMeasurements', e.target.value)}
                    className="w-full px-3 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                  >
                    <option value="">All members</option>
                    <option value="yes">Has measurements</option>
                    <option value="no">No measurements</option>
                    <option value="recent">Updated recently</option>
                  </select>
                </div>

                {/* Has Diet/Routine */}
                <div>
                  <label className="block text-gray-400 text-sm mb-2">Diet & Routine</label>
                  <select
                    value={filters.hasDietRoutine || ''}
                    onChange={(e) => updateFilter('hasDietRoutine', e.target.value)}
                    className="w-full px-3 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                  >
                    <option value="">All members</option>
                    <option value="both">Has both</option>
                    <option value="diet">Has diet plan</option>
                    <option value="routine">Has routine</option>
                    <option value="none">No assignments</option>
                  </select>
                </div>

                {/* Outstanding Amount */}
                <div>
                  <label className="block text-gray-400 text-sm mb-2">Outstanding Amount</label>
                  <select
                    value={filters.outstandingAmount || ''}
                    onChange={(e) => updateFilter('outstandingAmount', e.target.value)}
                    className="w-full px-3 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                  >
                    <option value="">All Members</option>
                    <option value="has_outstanding">Has Outstanding</option>
                    <option value="no_outstanding">No Outstanding</option>
                    <option value="high_amount">High Amount (&gt;₹5000)</option>
                  </select>
                </div>

                {/* Invite Status */}
                <div>
                  <label className="block text-gray-400 text-sm mb-2">Invite Status</label>
                  <select
                    value={filters.inviteStatus || ''}
                    onChange={(e) => updateFilter('inviteStatus', e.target.value)}
                    className="w-full px-3 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200"
                  >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="accepted">Accepted</option>
                    <option value="expired">Expired</option>
                    <option value="direct">Direct</option>
                  </select>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
