'use client';

import { formatCurrency } from '@/lib/format-utils';
import { api } from '@/trpc';
import { useUser } from '@clerk/nextjs';
import { useParams } from 'next/navigation';

interface SalaryStat {
  title: string;
  value: string;
  period: string;
  icon: string;
  change: string;
  changeType: 'positive' | 'negative' | 'neutral';
}

function LoadingState() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg p-6">
          <div className="animate-pulse">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gray-700 rounded-lg"></div>
              <div className="w-12 h-4 bg-gray-700 rounded-full"></div>
            </div>
            <div className="space-y-2">
              <div className="h-6 bg-gray-700 rounded"></div>
              <div className="h-4 bg-gray-700 rounded w-3/4"></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ErrorState({ error, onRetry }: { error: any; onRetry: () => void }) {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-red-800 rounded-lg p-8 text-center">
      <div className="w-16 h-16 bg-red-500/20 rounded-lg flex items-center justify-center mx-auto mb-4">
        <i className="ri-error-warning-line text-2xl text-red-500"></i>
      </div>
      <h3 className="text-lg font-semibold text-white mb-2">Unable to load salary data</h3>
      <p className="text-gray-400 mb-6">
        {error?.data?.code === 'FORBIDDEN' 
          ? 'You do not have permission to view salary information.'
          : 'Something went wrong while loading your salary overview. Please try again.'}
      </p>
      {error?.data?.code !== 'FORBIDDEN' && (
        <button
          onClick={onRetry}
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg p-8 text-center">
      <div className="w-16 h-16 bg-gray-500/20 rounded-lg flex items-center justify-center mx-auto mb-4">
        <i className="ri-information-line text-2xl text-gray-500"></i>
      </div>
      <h3 className="text-lg font-semibold text-white mb-2">No Salary Data Available</h3>
      <p className="text-gray-400">
        Your salary information will appear here once your employment details are configured.
      </p>
    </div>
  );
}

export default function SalaryOverview() {
  const params = useParams();
  const { user } = useUser();
  const gymId = params?.gymId as string;

  // Fetch salary overview data
  const {
    data: salaryData,
    isLoading,
    error,
    refetch
  } = api.gym.staffSalary.getSalaryOverview.useQuery(
    { gymId },
    {
      enabled: !!gymId && !!user,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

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

  if (isLoading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={() => refetch()} />;
  }

  const salaryStats = getSalaryStats();

  if (salaryStats.length === 0) {
    return <EmptyState />;
  }

  return (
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
  );
}
