'use client';
import { api } from '@/trpc/provider';
import { motion } from 'framer-motion';
import KPICardSkeleton from './KPICardSkeleton';
import KPICardsError from './KPICardsError';

interface KPICardsProps {
  gymId: string;
}

export default function KPICards({ gymId }: KPICardsProps) {
  const {
    data: kpiData,
    isLoading,
    error,
    refetch,
  } = api.gym.adminDashboard.getKPIs.useQuery(
    { gymId },
    {
      staleTime: 5 * 60 * 1000, // 5 minutes - KPIs are fresh for 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes - keep in cache for 10 minutes
      refetchOnWindowFocus: true,
      retry: (failureCount: number, error: any) => {
        // Don't retry on 4xx errors (client errors)
        const httpStatus = error?.data?.httpStatus;
        if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
          return false;
        }
        // Retry up to 3 times for other errors
        return failureCount < 3;
      },
      retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
    }
  );

  // Create a safe refetch function
  const handleRefetch = () => {
    if (refetch) {
      refetch();
    }
  };

  // Format currency values
  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value); // Values are already in rupees
  };

  // Format number values
  const formatNumber = (value: number): string => {
    return new Intl.NumberFormat('en-US').format(value);
  };

  // Format percentage change
  const formatChange = (change: number): string => {
    const sign = change >= 0 ? '+' : '';
    return `${sign}${change.toFixed(1)}%`;
  };

  // Show loading state
  if (isLoading) {
    return <KPICardSkeleton />;
  }

  // Show error state
  if (error) {
    const errorObj = new Error(error.message || 'Failed to load KPI data');
    return <KPICardsError error={errorObj} onRetry={handleRefetch} />;
  }

  // Show empty state if no data
  if (!kpiData) {
    return <KPICardsError error={new Error('No KPI data available')} onRetry={handleRefetch} />;
  }

  const kpis = [
    {
      title: 'Total Members',
      value: formatNumber(kpiData.totalMembers.value),
      change: formatChange(kpiData.totalMembers.change),
      changeType: kpiData.totalMembers.changeType,
      icon: 'ri-group-line',
      color: 'red',
      description: 'Active members in this gym'
    },
    {
      title: 'Monthly Revenue',
      value: formatCurrency(kpiData.monthlyRevenue.value),
      change: formatChange(kpiData.monthlyRevenue.change),
      changeType: kpiData.monthlyRevenue.changeType,
      icon: 'ri-money-dollar-circle-line',
      color: 'green',
      description: 'Total revenue this month'
    },
    {
      title: 'Active Subscriptions',
      value: formatNumber(kpiData.activeSubscriptions.value),
      change: formatChange(kpiData.activeSubscriptions.change),
      changeType: kpiData.activeSubscriptions.changeType,
      icon: 'ri-vip-crown-line',
      color: 'blue',
      description: 'Currently active subscriptions'
    },
    {
      title: 'Today\'s Attendance',
      value: formatNumber(kpiData.todayAttendance.value),
      change: formatChange(kpiData.todayAttendance.change),
      changeType: kpiData.todayAttendance.changeType,
      icon: 'ri-user-check-line',
      color: 'purple',
      description: 'Unique check-ins today'
    }
  ];

  return (
    <div className="space-y-4">
      {/* Header with refresh button */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Key Performance Indicators</h2>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleRefetch}
          disabled={isLoading}
          className="px-3 py-1.5 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 hover:border-gray-600/50 text-gray-300 hover:text-white rounded-lg transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <i className={`ri-refresh-line mr-1 ${isLoading ? 'animate-spin text-red-500' : ''}`}></i>
          Refresh
        </motion.button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {kpis.map((kpi, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: index * 0.1 }}
            whileHover={{ y: -4, scale: 1.02 }}
            className="group relative bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6 hover:border-red-500/30 transition-all duration-300"
          >
            {/* Background Pattern */}
            <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>

            <div className="relative z-10">
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br ${kpi.color === 'red' ? 'from-red-500 to-red-600' :
                  kpi.color === 'green' ? 'from-green-500 to-green-600' :
                    kpi.color === 'blue' ? 'from-blue-500 to-blue-600' :
                      'from-purple-500 to-purple-600'
                  } group-hover:scale-110 transition-transform duration-300`}>
                  <i className={`${kpi.icon} text-white text-xl`}></i>
                </div>
                <div className={`px-2 py-1 rounded-full text-xs font-medium ${kpi.changeType === 'positive'
                  ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                  : 'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}>
                  <i className={`${kpi.changeType === 'positive' ? 'ri-arrow-up-line' : 'ri-arrow-down-line'} mr-1`}></i>
                  {kpi.change}
                </div>
              </div>

              {/* Value */}
              <div className="mb-2">
                <div className="text-2xl sm:text-3xl font-black text-white mb-1">
                  {kpi.value}
                </div>
                <div className="text-gray-400 text-sm font-medium">
                  {kpi.title}
                </div>
              </div>

              {/* Description */}
              <div className="text-gray-500 text-xs">
                {kpi.description}
              </div>
            </div>

            {/* Hover Effect */}
            <motion.div
              className="absolute inset-0 rounded-xl bg-gradient-to-r from-red-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              initial={false}
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
}