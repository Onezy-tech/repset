'use client';
import { api } from '@/trpc/provider';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

// TODO: REMOVE IN PRODUCTION
// This component includes dummy data toggle functionality for development/demo purposes
// Search for "TODO: REMOVE IN PRODUCTION" and remove all related code before deploying

interface ChartsProps {
  gymId: string;
}

export default function Charts({ gymId }: ChartsProps) {
  const [activeChart, setActiveChart] = useState<'revenue' | 'members' | 'attendance'>('revenue');
  // Fixed to 30 days only
  const timeRange = '30d';

  // TODO: REMOVE IN PRODUCTION - Development toggle for dummy data visualization
  const [useDummyData, setUseDummyData] = useState(false);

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
      retry: (failureCount: number, error: any) => {
        // Don't retry on 4xx errors (client errors)
        const httpStatus = error?.data?.httpStatus;
        if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
          return false;
        }
        // Retry up to 2 times for other errors
        return failureCount < 2;
      },
      retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
    }
  );

  // Fetch enhanced revenue data for revenue chart
  const {
    data: revenueTrendData,
    isLoading: revenueTrendLoading,
    error: revenueTrendError,
  } = api.gym.financialAnalytics.getRevenueTrend.useQuery(
    {
      gymId,
      months: timeRange === '30d' ? 6 : 12
    },
    {
      enabled: activeChart === 'revenue',
      staleTime: 15 * 60 * 1000,
      cacheTime: 30 * 60 * 1000,
    }
  );

  // Handle chart type change
  const handleChartChange = (chartType: 'revenue' | 'members' | 'attendance') => {
    setActiveChart(chartType);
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
    const date = new Date(period);

    // For attendance chart, show day name + date for better weekly pattern visibility
    if (activeChart === 'attendance') {
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric'
      }); // e.g., "Mon, Jan 15"
    }

    // For other charts, show just month and day
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Transform chart data for display
  const getTransformedData = () => {
    // For revenue chart, use enhanced revenue trend data if available
    if (activeChart === 'revenue' && revenueTrendData?.data && revenueTrendData.data.length > 0) {
      return revenueTrendData.data.map((item: any) => ({
        period: `${item.month} ${item.year}`,
        revenue: item.actualRevenue, // Use actual revenue instead of planned
        plannedRevenue: item.plannedRevenue,
        discountAmount: item.discountAmount,
      }));
    }

    if (!chartData?.data || chartData.data.length === 0) return [];

    return chartData.data.map((item: any) => ({
      ...item,
      period: formatPeriodLabel(item.period),
    }));
  };

  const chartTabs = [
    { id: 'revenue' as const, label: 'Revenue Trends', icon: 'ri-line-chart-line' },
    { id: 'members' as const, label: 'Member Growth', icon: 'ri-user-add-line' },
    { id: 'attendance' as const, label: 'Attendance Heatmap', icon: 'ri-calendar-check-line' },
  ];



  // Loading state component
  const ChartLoadingState = () => (
    <div className="h-full flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 sm:h-12 w-8 sm:w-12 border-2 border-gray-600 border-t-red-500 mx-auto mb-4"></div>
        <p className="text-gray-400 text-xs sm:text-sm">Loading chart data...</p>
      </div>
    </div>
  );

  // Error state component
  const ChartErrorState = () => (
    <div className="h-full flex items-center justify-center">
      <div className="text-center px-4">
        <i className="ri-error-warning-line text-2xl sm:text-4xl text-red-400 mb-4"></i>
        <p className="text-gray-300 mb-2 text-sm sm:text-base">Failed to load chart data</p>
        <p className="text-gray-500 text-xs sm:text-sm mb-4">{chartError?.message || 'An error occurred'}</p>
        <button
          onClick={handleRefetch}
          className="px-3 sm:px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors duration-200 text-sm"
        >
          <i className="ri-refresh-line mr-2"></i>
          Retry
        </button>
      </div>
    </div>
  );

  // Empty state components for each chart type
  const RevenueEmptyState = () => (
    <div className="h-full flex items-center justify-center">
      <div className="text-center px-4">
        <i className="ri-money-dollar-circle-line text-2xl sm:text-4xl text-gray-500 mb-4"></i>
        <p className="text-gray-300 mb-2 text-sm sm:text-base">No revenue yet</p>
        <p className="text-gray-500 text-xs sm:text-sm">Start accepting payments to see revenue trends</p>
      </div>
    </div>
  );

  const MembersEmptyState = () => (
    <div className="h-full flex items-center justify-center">
      <div className="text-center px-4">
        <i className="ri-user-add-line text-2xl sm:text-4xl text-gray-500 mb-4"></i>
        <p className="text-gray-300 mb-2 text-sm sm:text-base">No member activity yet</p>
        <p className="text-gray-500 text-xs sm:text-sm">Add members to see growth patterns</p>
      </div>
    </div>
  );

  const AttendanceEmptyState = () => (
    <div className="h-full flex items-center justify-center">
      <div className="text-center px-4">
        <i className="ri-calendar-check-line text-2xl sm:text-4xl text-gray-500 mb-4"></i>
        <p className="text-gray-300 mb-2 text-sm sm:text-base">No attendance data yet</p>
        <p className="text-gray-500 text-xs sm:text-sm">Members need to check in to see attendance patterns</p>
      </div>
    </div>
  );

  // TODO: REMOVE IN PRODUCTION - Dummy data generator for development/demo purposes
  const generateDummyData = () => {
    const dummyData = [];
    const today = new Date();

    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateString = date.toISOString().split('T')[0]!;

      if (activeChart === 'revenue') {
        // Generate realistic revenue patterns
        const baseRevenue = 15000;
        const weekendMultiplier = [0, 6].includes(date.getDay()) ? 0.7 : 1; // Lower on weekends
        const randomVariation = 0.8 + Math.random() * 0.4; // ±20% variation
        const revenue = Math.floor(baseRevenue * weekendMultiplier * randomVariation);

        dummyData.push({
          period: formatPeriodLabel(dateString),
          revenue: revenue,
        });
      } else if (activeChart === 'members') {
        // Generate realistic member growth patterns
        const newMembers = Math.floor(Math.random() * 5) + (i < 7 ? 2 : 0); // More recent activity
        const membersLost = Math.floor(Math.random() * 2); // Members who left/cancelled

        dummyData.push({
          period: formatPeriodLabel(dateString),
          newMembers: newMembers,
          churnedMembers: membersLost, // Keep API field name for compatibility
        });
      } else {
        // Generate realistic attendance patterns with day-of-week variations
        const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
        const baseAttendance = 45;

        // Different patterns for different days
        let dayMultiplier = 1;
        if (dayOfWeek === 0) dayMultiplier = 0.6; // Sunday - lower
        else if (dayOfWeek === 1) dayMultiplier = 1.2; // Monday - high (new week energy)
        else if (dayOfWeek === 2) dayMultiplier = 1.0; // Tuesday - normal
        else if (dayOfWeek === 3) dayMultiplier = 1.1; // Wednesday - slightly high
        else if (dayOfWeek === 4) dayMultiplier = 1.0; // Thursday - normal
        else if (dayOfWeek === 5) dayMultiplier = 1.3; // Friday - high (end of week)
        else if (dayOfWeek === 6) dayMultiplier = 1.1; // Saturday - moderately high

        const randomVariation = 0.8 + Math.random() * 0.4; // ±20% variation
        const attendance = Math.floor(baseAttendance * dayMultiplier * randomVariation);

        dummyData.push({
          period: formatPeriodLabel(dateString),
          attendance: attendance,
        });
      }
    }

    return dummyData;
  };

  // Use real data or dummy data based on toggle
  const realData = getTransformedData();
  const dummyData = useDummyData ? generateDummyData() : [];
  const displayData = useDummyData ? dummyData : realData;
  const hasData = displayData.length > 0;

  // Determine loading state - include revenue trend loading for revenue chart
  const isChartLoading = activeChart === 'revenue' ? (isLoading || revenueTrendLoading) : isLoading;
  const chartError = activeChart === 'revenue' ? (error || revenueTrendError) : error;



  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.4 }}
      className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-4 sm:p-6"
    >
      {/* Chart Header */}
      <div className="flex flex-col gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-white mb-1">Analytics Overview</h3>
            <p className="text-gray-400 text-xs sm:text-sm">Performance metrics and trends (Last 30 days)</p>
          </div>

          <div className="flex gap-2">
            {/* TODO: REMOVE IN PRODUCTION - Dummy data toggle for development */}
            {/* <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setUseDummyData(!useDummyData)}
              className={`px-3 py-1.5 border rounded-lg transition-all duration-200 text-sm ${useDummyData
                ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/30'
                : 'bg-gray-800/50 hover:bg-gray-700/50 border-gray-700/50 hover:border-gray-600/50 text-gray-300 hover:text-white'
                }`}
            >
              <i className="ri-test-tube-line mr-1"></i>
              {useDummyData ? 'Using Demo Data' : 'Use Demo Data'}
            </motion.button> */}

            {/* Refresh Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleRefetch}
              disabled={isLoading || useDummyData}
              className="px-3 py-1.5 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 hover:border-gray-600/50 text-gray-300 hover:text-white rounded-lg transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <i className={`ri-refresh-line mr-1 ${isLoading ? 'animate-spin' : ''}`}></i>
              Refresh
            </motion.button>
          </div>
        </div>

        {/* Chart Tabs */}
        <div className=" overflow-x-auto">
          <div className="flex bg-gray-800/50 rounded-lg p-1 w-fit">
            {chartTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleChartChange(tab.id)}
                disabled={isLoading}
                className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0 ${activeChart === tab.id
                  ? 'bg-red-500 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                  }`}
              >
                <i className={`${tab.icon} text-sm`}></i>
                <span className="hidden md:inline">{tab.label}</span>
                <span className="md:hidden">{tab.label.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>



      {/* TODO: REMOVE IN PRODUCTION - Demo data indicator */}
      {useDummyData && (
        <div className="mb-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
          <div className="flex items-center gap-2 text-yellow-400">
            <i className="ri-test-tube-line text-sm"></i>
            <span className="text-sm font-medium">
              Demo Mode: Showing realistic sample data for visualization
            </span>
          </div>
        </div>
      )}

      {/* Chart Content */}
      <div className="h-64 sm:h-72 lg:h-80">
        {isChartLoading ? (
          <ChartLoadingState />
        ) : chartError ? (
          <ChartErrorState />
        ) : !hasData ? (
          <>
            {activeChart === 'revenue' && <RevenueEmptyState />}
            {activeChart === 'members' && <MembersEmptyState />}
            {activeChart === 'attendance' && <AttendanceEmptyState />}
          </>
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
                  <AreaChart data={displayData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                    <defs>
                      <linearGradient id="actualRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0.05} />
                      </linearGradient>
                      <linearGradient id="plannedRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.2} />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="1 1" stroke="#374151" strokeOpacity={0.3} />
                    <XAxis
                      dataKey="period"
                      stroke="#9ca3af"
                      fontSize={10}
                      tick={{ fill: '#9ca3af' }}
                      axisLine={false}
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      stroke="#9ca3af"
                      fontSize={10}
                      tick={{ fill: '#9ca3af' }}
                      width={60}
                      axisLine={false}
                      tickLine={false}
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
                        color: '#fff',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
                        fontSize: '12px',
                        padding: '8px 12px'
                      }}
                      formatter={(value: number, name: string) => {
                        const label = name === 'revenue' ? 'Actual Revenue' :
                          name === 'plannedRevenue' ? 'Planned Revenue' :
                            name === 'discountAmount' ? 'Discount Given' : name;
                        return [formatCurrency(value), label];
                      }}
                    />
                    {/* Show planned revenue if available */}
                    {displayData.some((item: any) => item.plannedRevenue !== undefined) && (
                      <Area
                        type="monotone"
                        dataKey="plannedRevenue"
                        stroke="#3b82f6"
                        strokeWidth={1}
                        strokeDasharray="5 5"
                        fill="url(#plannedRevenueGradient)"
                        dot={{ fill: '#3b82f6', strokeWidth: 1, r: 2 }}
                      />
                    )}
                    {/* Actual revenue */}
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#actualRevenueGradient)"
                      dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, stroke: '#10b981', strokeWidth: 2, fill: '#fff' }}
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
                  <BarChart data={displayData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="1 1" stroke="#374151" strokeOpacity={0.3} />
                    <XAxis
                      dataKey="period"
                      stroke="#9ca3af"
                      fontSize={10}
                      tick={{ fill: '#9ca3af' }}
                      axisLine={false}
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      stroke="#9ca3af"
                      fontSize={10}
                      tick={{ fill: '#9ca3af' }}
                      width={50}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1f2937',
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        color: '#fff',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
                        fontSize: '12px',
                        padding: '8px 12px'
                      }}
                    />
                    <Bar
                      dataKey="newMembers"
                      fill="#10b981"
                      name="New Members"
                      radius={[2, 2, 0, 0]}
                    />
                    <Bar
                      dataKey="churnedMembers"
                      fill="#ef4444"
                      name="Members Lost"
                      radius={[2, 2, 0, 0]}
                    />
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
                  <LineChart data={displayData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="1 1" stroke="#374151" strokeOpacity={0.3} />
                    <XAxis
                      dataKey="period"
                      stroke="#9ca3af"
                      fontSize={10}
                      tick={{ fill: '#9ca3af' }}
                      axisLine={false}
                      tickLine={false}
                      interval={Math.max(1, Math.floor(displayData.length / 6))}
                    />
                    <YAxis
                      stroke="#9ca3af"
                      fontSize={10}
                      tick={{ fill: '#9ca3af' }}
                      width={50}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1f2937',
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        color: '#fff',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
                        fontSize: '12px',
                        padding: '8px 12px'
                      }}
                      formatter={(value: number) => [`${value} members`, 'Daily Attendance']}
                      labelFormatter={(label) => {
                        const parts = label.split(', ');
                        return parts.length > 1 ? `${parts[0]}, ${parts[1]}` : label;
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="attendance"
                      stroke="#3b82f6"
                      strokeWidth={3}
                      dot={{ fill: '#3b82f6', strokeWidth: 2, r: 5 }}
                      activeDot={{ r: 7, stroke: '#3b82f6', strokeWidth: 2, fill: '#fff' }}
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