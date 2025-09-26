'use client';

import { useStaffRealtimeSalary } from '@/hooks/useRealtimeSalary';
import { formatCurrency } from '@/lib/format-utils';
import { api } from '@/trpc';
import { useUser } from '@clerk/nextjs';
import { useParams } from 'next/navigation';
import { useEffect } from 'react';
import { useSalaryNotifications } from '../../../hooks/useSalaryNotifications';
import { SalaryErrorWrapper } from './SalaryErrorWrapper';

interface SalaryStat {
  title: string;
  value: string;
  period: string;
  icon: string;
  change: string;
  changeType: 'positive' | 'negative' | 'neutral';
}

export default function SalaryOverview() {
  const params = useParams();
  const { user } = useUser();
  const gymId = params?.gymId as string;

  // Real-time salary updates
  const realtimeSalary = useStaffRealtimeSalary(gymId);

  // Salary notifications
  const { notify } = useSalaryNotifications({
    onRetrySync: () => {
      refetch();
    },
    onRetryLoad: (component) => {
      if (component === 'Salary Overview') {
        refetch();
      }
    }
  });

  // Fetch salary overview data
  const {
    data: salaryData,
    isLoading,
    error,
    refetch,
    isRefetching
  } = api.gym.staffSalary.getSalaryOverview.useQuery(
    { gymId },
    {
      enabled: !!gymId && !!user,
      retry: (failureCount: number, error: any) => {
        return failureCount < 2 && error.data?.code !== 'FORBIDDEN';
      },
      refetchInterval: realtimeSalary.isConnected ? false : 30000, // Only poll if WebSocket is not connected
      staleTime: 10000, // Consider data stale after 10 seconds
      onError: (error: any) => {
        // Show error notification for non-forbidden errors
        if (error.data?.code !== 'FORBIDDEN') {
          notify.dataLoadError('Salary Overview', error.message || 'Please try again later');
        }
      },
      onSuccess: (data: any) => {
        // Show success notification only on manual refetch, not on initial load or automatic refetch
        if (isRefetching && data?.data) {
          notify.syncSuccess();
        }
      }
    }
  );

  // Show notification when data changes (real-time updates)
  useEffect(() => {
    if (salaryData?.data && !isLoading && !error) {
      // This effect will run when salary data changes due to real-time updates
      // We can add logic here to show notifications about salary changes
      // For now, we'll keep it simple and just ensure the data is fresh
    }
  }, [salaryData?.data, isLoading, error]);

  // Show real-time connection status
  useEffect(() => {
    if (realtimeSalary.connectionError) {
      notify.connectionLost();
    } else if (realtimeSalary.isConnected) {
      notify.connectionEstablished();
    }
  }, [realtimeSalary.connectionError, realtimeSalary.isConnected, notify]);

  // Transform API data to display format
  const getSalaryStats = (): SalaryStat[] => {
    if (!salaryData?.data) {
      return [];
    }

    const overview = salaryData.data;

    return [
      {
        title: 'Current Salary',
        value: formatCurrency(overview.currentSalary.amount, overview.currentSalary.currency || 'INR'),
        period: overview.currentSalary.period,
        icon: 'ri-money-rupee-circle-line',
        change: `${overview.yearToDateEarnings.change >= 0 ? '+' : ''}${overview.yearToDateEarnings.change.toFixed(1)}%`,
        changeType: overview.yearToDateEarnings.changeType
      },
      {
        title: 'Total Earned (YTD)',
        value: formatCurrency(overview.yearToDateEarnings.total, overview.currentSalary.currency || 'INR'),
        period: 'this year',
        icon: 'ri-line-chart-line',
        change: `${overview.yearToDateEarnings.change >= 0 ? '+' : ''}${overview.yearToDateEarnings.change.toFixed(1)}%`,
        changeType: overview.yearToDateEarnings.changeType
      },
      {
        title: 'Bonuses & Incentives',
        value: formatCurrency(overview.bonusesAndIncentives.total, overview.currentSalary.currency || 'INR'),
        period: 'this year',
        icon: 'ri-gift-line',
        change: `${overview.bonusesAndIncentives.change >= 0 ? '+' : ''}${overview.bonusesAndIncentives.change.toFixed(1)}%`,
        changeType: overview.bonusesAndIncentives.changeType
      },
      {
        title: 'Deductions',
        value: formatCurrency(overview.deductions.total, overview.currentSalary.currency || 'INR'),
        period: 'this month',
        icon: 'ri-subtract-line',
        change: `${overview.deductions.change >= 0 ? '+' : ''}${overview.deductions.change.toFixed(1)}%`,
        changeType: overview.deductions.changeType
      }
    ];
  };

  const salaryStats = getSalaryStats();

  // Use error wrapper for comprehensive error handling
  return (
    <SalaryErrorWrapper
      context={{
        operation: 'getSalaryOverview',
        component: 'SalaryOverview',
        gymId
      }}
      isLoading={isLoading}
      error={error}
      isEmpty={!salaryData?.data || salaryStats.length === 0}
      emptyState={{
        title: 'No Salary Data Available',
        description: 'Your salary information will appear here once your employment details are configured.',
        icon: 'ri-information-line'
      }}
      loadingState={{
        message: 'Loading salary overview...',
        rows: 4
      }}
      onRetry={() => refetch()}
      onReset={() => window.location.reload()}
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
    >
      <SalaryOverviewContent
        salaryStats={salaryStats}
        isRefetching={isRefetching}
      />
    </SalaryErrorWrapper>
  );
}

// Separate component for the actual content
function SalaryOverviewContent({
  salaryStats,
  isRefetching
}: {
  salaryStats: SalaryStat[];
  isRefetching: boolean;
}) {

  return (
    <div className="relative">
      {/* Refresh indicator */}
      {isRefetching && (
        <div className="absolute top-0 right-0 z-10">
          <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm flex items-center gap-2">
            <i className="ri-refresh-line animate-spin"></i>
            Updating...
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {salaryStats.map((stat, index) => (
          <div key={index} className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg p-6 hover:bg-gray-900/70 transition-all duration-200">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center">
                <i className={`${stat.icon} text-xl text-orange-500`}></i>
              </div>
              <span className={`text-sm px-2 py-1 rounded-full ${stat.changeType === 'positive'
                ? 'bg-green-500/20 text-green-400'
                : stat.changeType === 'negative'
                  ? 'bg-red-500/20 text-red-400'
                  : 'bg-gray-500/20 text-gray-400'
                }`}>
                {stat.change}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-baseline gap-2">
                <h3 className="text-2xl font-bold text-white">{stat.value}</h3>
                <span className="text-gray-400 text-sm">{stat.period}</span>
              </div>
              <p className="text-gray-400 text-sm">{stat.title}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}