'use client';
import { api } from '@/trpc/provider';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface ChartsProps {
  gymId: string;
}

export default function Charts({ gymId }: ChartsProps) {
  const [activeChart, setActiveChart] = useState<'revenue' | 'members' | 'attendance'>('revenue');
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');

  // Fetch chart data using tRPC
  const {
    data: chartData,
    isLoading,
    error,
    refetch,
  } = api.gym.adminDashboard.getChartData.useQuery(
    {
      gymId,
      chartType: activeChart,
      timeRange
    },
    {
      staleTime: 15 * 60 * 1000, // 15 minutes - Charts are fresh for 15 minutes
      cacheTime: 30 * 60 * 1000, // 30 minutes - keep in cache for 30 minutes
      refetchOnWindowFocus: false, // Don't refetch on window focus for charts
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors (client errors)
        const httpStatus = error?.data?.httpStatus;
        if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
          return false;
        }
        // Retry up to 2 times for other errors
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    }
  );

  // Handle chart type change
  const handleChartChange = (chartType: 'revenue' | 'members' | 'attendance') => {
    setActiveChart(chartType);
  };

  // Handle time range change
  const handleTimeRangeChange = (newTimeRange: '7d' | '30d' | '90d' | '1y') => {
    setTimeRange(newTimeRange);
  };

  // Create a safe refetch function
  const handleRefetch = () => {
    if (refetch) {
      refetch();
    }
  };

  // Format currency in INR
  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value); // Values are already in rupees
  };

  // Format period labels based on time range
  const formatPeriodLabel = (period: string): string => {
    if (timeRange === '7d' || timeRange === '30d') {
      // Daily format: 2024-01-15 -> Jan 15
      const date = new Date(period);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else if (timeRange === '90d') {
      // Weekly format: 2024-01-15 -> Week of Jan 15
      const date = new Date(period);
      return `${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    } else {
      // Monthly format: 2024-01-01 -> Jan 2024
      const date = new Date(period);
      return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    }
  };

  // Transform chart data for display
  const getTransformedData = () => {
    if (!chartData?.data || chartData.data.length === 0) return [];

    return chartData.data.map(item => ({
      ...item,
      period: formatPeriodLabel(item.period),
    }));
  };

  const chartTabs = [
    { id: 'revenue' as const, label: 'Revenue Trends', icon: 'ri-line-chart-line' },
    { id: 'members' as const, label: 'Member Growth', icon: 'ri-user-add-line' },
    { id: 'attendance' as const, label: 'Attendance Patterns', icon: 'ri-calendar-check-line' },
  ];

  const timeRangeOptions = [
    { id: '7d' as const, label: '7 Days' },
    { id: '30d' as const, label: '30 Days' },
    { id: '90d' as const, label: '90 Days' },
    { id: '1y' as const, label: '1 Year' },
  ];

  // Loading state component
  const ChartLoadingState = () => (
    <div className="h-80 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-gray-600 border-t-red-500 mx-auto mb-4"></div>
        <p className="text-gray-400 text-sm">Loading chart data...</p>
      </div>
    </div>
  );

  // Error state component
  const ChartErrorState = () => (
    <div className="h-80 flex items-center justify-center">
      <div className="text-center">
        <i className="ri-error-warning-line text-4xl text-red-400 mb-4"></i>
        <p className="text-gray-300 mb-2">Failed to load chart data</p>
        <p className="text-gray-500 text-sm mb-4">{error?.message || 'An error occurred'}</p>
        <button
          onClick={handleRefetch}
          className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors duration-200"
        >
          <i className="ri-refresh-line mr-2"></i>
          Retry
        </button>
      </div>
    </div>
  );

  // Empty state component
  const ChartEmptyState = () => (
    <div className="h-80 flex items-center justify-center">
      <div className="text-center">
        <i className="ri-bar-chart-line text-4xl text-gray-500 mb-4"></i>
        <p className="text-gray-300 mb-2">No data available</p>
        <p className="text-gray-500 text-sm">No data found for the selected time period</p>
      </div>
    </div>
  );

  // Use only real data from the API
  const displayData = getTransformedData();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.4 }}
      className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
    >
      {/* Chart Header */}
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-xl font-bold text-white mb-1">Analytics Overview</h3>
            <p className="text-gray-400 text-sm">Performance metrics and trends</p>
          </div>

          {/* Refresh Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleRefetch}
            disabled={isLoading}
            className="px-3 py-1.5 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 hover:border-gray-600/50 text-gray-300 hover:text-white rounded-lg transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <i className={`ri-refresh-line mr-1 ${isLoading ? 'animate-spin' : ''}`}></i>
            Refresh
          </motion.button>
        </div>

        {/* Controls Row */}
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
          {/* Chart Tabs */}
          <div className="flex bg-gray-800/50 rounded-lg p-1 w-full lg:w-auto">
            {chartTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleChartChange(tab.id)}
                disabled={isLoading}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed flex-1 lg:flex-none justify-center lg:justify-start ${activeChart === tab.id
                  ? 'bg-red-500 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                  }`}
              >
                <i className={`${tab.icon} text-sm`}></i>
                <span className="text-xs sm:text-sm">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Time Range Selector */}
          <div className="flex bg-gray-800/50 rounded-lg p-1 w-full lg:w-auto mt-2 lg:mt-0">
            {timeRangeOptions.map((option) => (
              <button
                key={option.id}
                onClick={() => handleTimeRangeChange(option.id)}
                disabled={isLoading}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed flex-1 lg:flex-none justify-center ${timeRange === option.id
                  ? 'bg-blue-500 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                  }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart Content */}
      <div className="h-80">
        {isLoading ? (
          <ChartLoadingState />
        ) : error ? (
          <ChartErrorState />
        ) : displayData.length === 0 ? (
          <ChartEmptyState />
        ) : (
          <>
            {activeChart === 'revenue' && (
              <motion.div
                key="revenue"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={displayData}>
                    <defs>
                      <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis
                      dataKey="period"
                      stroke="#9ca3af"
                      fontSize={12}
                      tick={{ fill: '#9ca3af' }}
                    />
                    <YAxis
                      stroke="#9ca3af"
                      fontSize={12}
                      tick={{ fill: '#9ca3af' }}
                      tickFormatter={(value) => {
                        if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
                        if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
                        if (value >= 1000) return `₹${(value / 1000).toFixed(0)}k`;
                        return `₹${value}`;
                      }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1f2937',
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                      formatter={(value: number) => [
                        formatCurrency(value),
                        'Revenue'
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#ef4444"
                      strokeWidth={3}
                      fill="url(#revenueGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </motion.div>
            )}

            {activeChart === 'members' && (
              <motion.div
                key="members"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={displayData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis
                      dataKey="period"
                      stroke="#9ca3af"
                      fontSize={12}
                      tick={{ fill: '#9ca3af' }}
                    />
                    <YAxis
                      stroke="#9ca3af"
                      fontSize={12}
                      tick={{ fill: '#9ca3af' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1f2937',
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                    />
                    <Bar dataKey="newMembers" fill="#10b981" name="New Members" />
                    <Bar dataKey="churnedMembers" fill="#ef4444" name="Churned Members" />
                  </BarChart>
                </ResponsiveContainer>
              </motion.div>
            )}

            {activeChart === 'attendance' && (
              <motion.div
                key="attendance"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={displayData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis
                      dataKey="period"
                      stroke="#9ca3af"
                      fontSize={12}
                      tick={{ fill: '#9ca3af' }}
                    />
                    <YAxis
                      stroke="#9ca3af"
                      fontSize={12}
                      tick={{ fill: '#9ca3af' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1f2937',
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                      formatter={(value: number) => [`${value}`, 'Attendance']}
                    />
                    <Line
                      type="monotone"
                      dataKey="attendance"
                      stroke="#3b82f6"
                      strokeWidth={3}
                      dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </motion.div>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}