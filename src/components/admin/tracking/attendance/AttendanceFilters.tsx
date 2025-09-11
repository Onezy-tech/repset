
'use client';

import { useState } from 'react';

export default function AttendanceFilters() {
  const [selectedDate, setSelectedDate] = useState('today');
  const [selectedType, setSelectedType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const dateOptions = [
    { value: 'today', label: 'Today' },
    { value: 'yesterday', label: 'Yesterday' },
    { value: '1week', label: '1 Week Ago' },
    { value: 'custom', label: 'Custom Range' }
  ];

  const typeOptions = [
    { value: 'all', label: 'All Users' },
    { value: 'members', label: 'Members Only' },
    { value: 'staff', label: 'Staff Only' }
  ];

  const clearFilters = () => {
    setSelectedDate('today');
    setSelectedType('all');
    setSearchQuery('');
  };

  const hasActiveFilters = selectedDate !== 'today' || selectedType !== 'all' || searchQuery;

  return (
    <div className="bg-gray-800/60 backdrop-blur-xl border border-gray-700/50 rounded-xl p-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-4 flex-1">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
              <i className="ri-search-line text-gray-400"></i>
            </div>
            <input
              type="text"
              placeholder="Search members, staff..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all duration-200"
            />
          </div>

          {/* Date Filter */}
          <div className="relative">
            <select
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="appearance-none bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 pr-10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all duration-200"
            >
              {dateOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
              <i className="ri-arrow-down-s-line text-gray-400"></i>
            </div>
          </div>

          {/* Type Filter */}
          <div className="relative">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="appearance-none bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-2.5 pr-10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500/50 transition-all duration-200"
            >
              {typeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
              <i className="ri-arrow-down-s-line text-gray-400"></i>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="px-4 py-2.5 text-gray-400 hover:text-white text-sm font-medium transition-colors duration-200"
            >
              Clear All
            </button>
          )}
          
          <button className="px-4 py-2.5 bg-gray-700/50 hover:bg-gray-600/50 text-white rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2">
            <i className="ri-download-line"></i>
            Export
          </button>
          
          <button className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2">
            <i className="ri-refresh-line"></i>
            Refresh
          </button>
        </div>
      </div>

      {/* Active Filters */}
      {hasActiveFilters && (
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-700/50">
          <span className="text-gray-400 text-sm">Active filters:</span>
          <div className="flex items-center gap-2">
            {selectedDate !== 'today' && (
              <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-full">
                {dateOptions.find(opt => opt.value === selectedDate)?.label}
              </span>
            )}
            {selectedType !== 'all' && (
              <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-full">
                {typeOptions.find(opt => opt.value === selectedType)?.label}
              </span>
            )}
            {searchQuery && (
              <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-full">
                Search: "{searchQuery}"
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
