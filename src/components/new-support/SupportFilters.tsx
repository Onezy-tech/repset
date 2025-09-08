
'use client';

import { motion, AnimatePresence } from 'framer-motion';

interface Filters {
  status: string;
  priority: string;
  search: string;
  category: string;
}

interface SupportFiltersProps {
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
}

export default function SupportFilters({ filters, onFiltersChange }: SupportFiltersProps) {
  const statusOptions = [
    { value: 'ALL', label: 'All Statuses', icon: 'ri-list-check', color: 'text-gray-400' },
    { value: 'OPEN', label: 'Open', icon: 'ri-circle-line', color: 'text-green-400' },
    { value: 'PENDING', label: 'Pending', icon: 'ri-time-line', color: 'text-yellow-400' },
    { value: 'RESOLVED', label: 'Resolved', icon: 'ri-check-circle-line', color: 'text-blue-400' },
    { value: 'CLOSED', label: 'Closed', icon: 'ri-close-circle-line', color: 'text-gray-400' }
  ];

  const priorityOptions = [
    { value: 'ALL', label: 'All Priorities', icon: 'ri-list-check', color: 'text-gray-400' },
    { value: 'URGENT', label: 'Urgent', icon: 'ri-alarm-warning-line', color: 'text-red-400' },
    { value: 'HIGH', label: 'High', icon: 'ri-error-warning-line', color: 'text-orange-400' },
    { value: 'MEDIUM', label: 'Medium', icon: 'ri-information-line', color: 'text-blue-400' },
    { value: 'LOW', label: 'Low', icon: 'ri-checkbox-blank-circle-line', color: 'text-gray-400' }
  ];

  const categoryOptions = [
    { value: 'ALL', label: 'All Categories', icon: 'ri-folder-line' },
    { value: 'TECHNICAL', label: 'Technical', icon: 'ri-settings-line' },
    { value: 'BILLING', label: 'Billing', icon: 'ri-money-dollar-circle-line' },
    { value: 'FEATURE_REQUEST', label: 'Feature Request', icon: 'ri-lightbulb-line' },
    { value: 'SUPPORT', label: 'Support', icon: 'ri-customer-service-line' },
    { value: 'INTEGRATION', label: 'Integration', icon: 'ri-links-line' },
    { value: 'OTHER', label: 'Other', icon: 'ri-more-line' }
  ];

  const handleFilterChange = (key: keyof Filters, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value
    });
  };

  const clearFilters = () => {
    onFiltersChange({
      status: 'ALL',
      priority: 'ALL',
      search: '',
      category: 'ALL'
    });
  };

  const hasActiveFilters = filters.status !== 'ALL' || filters.priority !== 'ALL' || filters.search !== '' || filters.category !== 'ALL';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="bg-gray-800/50 backdrop-blur-sm border border-gray-800/50 rounded-xl p-6 relative overflow-hidden"
    >
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-gradient-to-r from-gray-800/20 via-transparent to-gray-700/20 pointer-events-none" />
      
      <div className="relative z-10">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative group">
              <motion.i 
                whileHover={{ scale: 1.1 }}
                className="ri-search-line absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg group-hover:text-red-400 transition-colors"
              ></motion.i>
              <input
                type="text"
                placeholder="Search by ticket title, creator name, or email..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all hover:border-gray-600/50"
              />
              {filters.search && (
                <motion.button
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleFilterChange('search', '')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  <i className="ri-close-line"></i>
                </motion.button>
              )}
            </div>
          </div>

          {/* Status Filter */}
          <div className="min-w-48">
            <div className="relative group">
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="w-full appearance-none px-4 py-3 pr-8 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all hover:border-gray-600/50"
              >
                {statusOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <motion.i 
                animate={{ rotate: filters.status !== 'ALL' ? 180 : 0 }}
                className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none transition-transform"
              ></motion.i>
            </div>
          </div>

          {/* Priority Filter */}
          <div className="min-w-48">
            <div className="relative group">
              <select
                value={filters.priority}
                onChange={(e) => handleFilterChange('priority', e.target.value)}
                className="w-full appearance-none px-4 py-3 pr-8 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all hover:border-gray-600/50"
              >
                {priorityOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <motion.i 
                animate={{ rotate: filters.priority !== 'ALL' ? 180 : 0 }}
                className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none transition-transform"
              ></motion.i>
            </div>
          </div>

          {/* Category Filter */}
          <div className="min-w-48">
            <div className="relative group">
              <select
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                className="w-full appearance-none px-4 py-3 pr-8 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all hover:border-gray-600/50"
              >
                {categoryOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <motion.i 
                animate={{ rotate: filters.category !== 'ALL' ? 180 : 0 }}
                className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none transition-transform"
              ></motion.i>
            </div>
          </div>

          {/* Clear Filters */}
          <AnimatePresence>
            {hasActiveFilters && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={clearFilters}
                className="px-4 py-3 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 rounded-lg transition-all duration-200 whitespace-nowrap flex items-center gap-2 border border-gray-700/50 hover:border-gray-600/50"
              >
                <motion.i 
                  whileHover={{ rotate: 90 }}
                  className="ri-close-line"
                ></motion.i>
                Clear
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Active Filters Summary */}
        <AnimatePresence>
          {hasActiveFilters && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 pt-4 border-t border-gray-800/50"
            >
              <div className="flex flex-wrap gap-2">
                {filters.status !== 'ALL' && (
                  <motion.span 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    whileHover={{ scale: 1.05 }}
                    className="px-3 py-1 bg-red-500/10 text-red-400 text-sm rounded-full border border-red-500/20 flex items-center gap-1"
                  >
                    <i className="ri-circle-line text-xs"></i>
                    Status: {filters.status}
                  </motion.span>
                )}
                {filters.priority !== 'ALL' && (
                  <motion.span 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    whileHover={{ scale: 1.05 }}
                    className="px-3 py-1 bg-orange-500/10 text-orange-400 text-sm rounded-full border border-orange-500/20 flex items-center gap-1"
                  >
                    <i className="ri-flag-line text-xs"></i>
                    Priority: {filters.priority}
                  </motion.span>
                )}
                {filters.category !== 'ALL' && (
                  <motion.span 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    whileHover={{ scale: 1.05 }}
                    className="px-3 py-1 bg-blue-500/10 text-blue-400 text-sm rounded-full border border-blue-500/20 flex items-center gap-1"
                  >
                    <i className="ri-folder-line text-xs"></i>
                    Category: {filters.category}
                  </motion.span>
                )}
                {filters.search && (
                  <motion.span 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    whileHover={{ scale: 1.05 }}
                    className="px-3 py-1 bg-green-500/10 text-green-400 text-sm rounded-full border border-green-500/20 flex items-center gap-1"
                  >
                    <i className="ri-search-line text-xs"></i>
                    Search: "{filters.search}"
                  </motion.span>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
