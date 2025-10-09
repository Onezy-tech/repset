
'use client';

import { useBodyStats, useMeasurementStats } from '@/hooks/useMeasurements';
import { api } from '@/lib/api';
import { safeValueToNumber } from '@/lib/measurement-utils';
import { MEASUREMENT_TYPE_CODES } from '@/types/member/measurements';

interface BodyStat {
  id: string;
  label: string;
  current?: number;
  previous?: number;
  unit: string;
  icon: string;
  color: string;
  trend: 'up' | 'down' | 'stable';
  change?: number;
}

export default function BodyStatsOverview() {
  const { data: profileData, isLoading: profileLoading } = api.memberProfile.getProfile.useQuery();
  const memberProfileId = profileData?.data?.id;
  
  // Don't try to fetch measurements if profile is still loading
  const shouldFetchMeasurements = !profileLoading && !!memberProfileId;
  
  const { latest, isLoading, error: bodyStatsError, refetch: refetchBodyStats } = useBodyStats(memberProfileId || '', {
    enabled: shouldFetchMeasurements,
  });
  
  const { stats, error: statsError, refetch: refetchStats } = useMeasurementStats(memberProfileId || '', {
    typeCodes: [MEASUREMENT_TYPE_CODES.WEIGHT, MEASUREMENT_TYPE_CODES.BODY_FAT, MEASUREMENT_TYPE_CODES.MUSCLE_MASS, MEASUREMENT_TYPE_CODES.BMI],
    days: 90,
    enabled: shouldFetchMeasurements,
  });
  
  // Combine error states
  const hasError = bodyStatsError || statsError;
  const refetchAll = async () => {
    await Promise.all([refetchBodyStats(), refetchStats()]);
  };

  const bodyStats: BodyStat[] = [
    {
      id: 'weight',
      label: 'Weight',
      current: stats[MEASUREMENT_TYPE_CODES.WEIGHT]?.latest?.value,
      previous: stats[MEASUREMENT_TYPE_CODES.WEIGHT]?.previous?.value,
      unit: stats[MEASUREMENT_TYPE_CODES.WEIGHT]?.unit || 'kg',
      icon: 'ri-scales-3-line',
      color: 'from-blue-500 to-blue-600',
      trend: stats[MEASUREMENT_TYPE_CODES.WEIGHT]?.trend || 'stable',
      change: stats[MEASUREMENT_TYPE_CODES.WEIGHT]?.change
    },
    {
      id: 'body-fat',
      label: 'Body Fat',
      current: stats[MEASUREMENT_TYPE_CODES.BODY_FAT]?.latest?.value,
      previous: stats[MEASUREMENT_TYPE_CODES.BODY_FAT]?.previous?.value,
      unit: stats[MEASUREMENT_TYPE_CODES.BODY_FAT]?.unit || '%',
      icon: 'ri-pie-chart-line',
      color: 'from-red-500 to-red-600',
      trend: stats[MEASUREMENT_TYPE_CODES.BODY_FAT]?.trend || 'stable',
      change: stats[MEASUREMENT_TYPE_CODES.BODY_FAT]?.change
    },
    {
      id: 'muscle-mass',
      label: 'Muscle Mass',
      current: stats[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.latest?.value,
      previous: stats[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.previous?.value,
      unit: stats[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.unit || 'kg',
      icon: 'ri-body-scan-line',
      color: 'from-green-500 to-green-600',
      trend: stats[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.trend || 'stable',
      change: stats[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.change
    },
    {
      id: 'bmi',
      label: 'BMI',
      current: stats[MEASUREMENT_TYPE_CODES.BMI]?.latest?.value,
      previous: stats[MEASUREMENT_TYPE_CODES.BMI]?.previous?.value,
      unit: stats[MEASUREMENT_TYPE_CODES.BMI]?.unit || '',
      icon: 'ri-heart-pulse-line',
      color: 'from-purple-500 to-purple-600',
      trend: stats[MEASUREMENT_TYPE_CODES.BMI]?.trend || 'stable',
      change: stats[MEASUREMENT_TYPE_CODES.BMI]?.change
    }
  ];

  const getTrendIcon = (trend: BodyStat['trend']) => {
    return trend === 'up' ? 'ri-arrow-up-line' : 'ri-arrow-down-line';
  };

  const getTrendColor = (trend: BodyStat['trend']) => {
    return trend === 'up' ? 'text-green-400' : 'text-red-400';
  };

  const calculateChange = (current: number, previous: number) => {
    if (!current || !previous) return '0.0';
    const change = Math.abs(safeValueToNumber(current) - safeValueToNumber(previous));
    return change.toFixed(1);
  };

  // Safely get stat value with fallback
  const getStatValue = (stat: BodyStat, type: 'current' | 'previous') => {
    const value = stat[type];
    if (value === undefined || value === null || isNaN(value)) return null;
    return safeValueToNumber(value);
  };

  if (hasError) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
        <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
          <i className="ri-dashboard-line text-purple-500 hover:rotate-180 transition-transform duration-300"></i>
          Body Stats Overview
        </h3>
        <div className="text-center py-8">
          <i className="ri-error-warning-line text-red-400 text-4xl mb-4"></i>
          <p className="text-red-400 mb-4">Failed to load body statistics</p>
          <button
            onClick={refetchAll}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || profileLoading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
        <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
          <i className="ri-dashboard-line text-purple-500 hover:rotate-180 transition-transform duration-300"></i>
          Body Stats Overview
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-gray-900/50 rounded-lg p-3 sm:p-4 animate-pulse">
              <div className="w-10 h-10 bg-gray-700 rounded-lg mb-3"></div>
              <div className="space-y-2">
                <div className="h-8 bg-gray-700 rounded w-16"></div>
                <div className="h-4 bg-gray-700 rounded w-20"></div>
                <div className="h-4 bg-gray-700 rounded w-14"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
      <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
        <i className="ri-dashboard-line text-purple-500 hover:rotate-180 transition-transform duration-300"></i>
        Body Stats Overview
      </h3>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {bodyStats.map((stat) => (
          <div 
            key={stat.id}
            className="bg-gray-900/50 rounded-lg p-3 sm:p-4 hover:scale-105 hover:bg-gray-900/70 transition-all duration-300 group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 flex items-center justify-center bg-gradient-to-r ${stat.color} rounded-lg group-hover:rotate-12 transition-transform duration-300`}>
                <i className={`${stat.icon} text-white text-lg`}></i>
              </div>
              <div className={`flex items-center gap-1 ${getTrendColor(stat.trend)}`}>
                <i className={`${getTrendIcon(stat.trend)} text-sm animate-pulse`}></i>
                <span className="text-xs font-medium">
                  {stat.change ? Math.abs(safeValueToNumber(stat.change)).toFixed(1) : '0.0'}{stat.unit}
                </span>
              </div>
            </div>
            
            <div className="space-y-1">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-white">
                  {getStatValue(stat, 'current') !== null ? getStatValue(stat, 'current')!.toFixed(1) : '—'}
                </span>
                <span className="text-sm text-gray-400">{stat.unit}</span>
              </div>
              <div className="text-xs text-gray-400">
                Previous: {getStatValue(stat, 'previous') !== null ? getStatValue(stat, 'previous')!.toFixed(1) : '—'}{stat.unit}
              </div>
              <div className="text-xs font-medium text-gray-300">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-6 p-4 bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-lg">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 flex items-center justify-center bg-gradient-to-r from-purple-500 to-blue-500 rounded-full">
            <i className="ri-information-line text-white text-sm"></i>
          </div>
          <div>
            <h4 className="text-sm font-medium text-white">
              {bodyStats.some(stat => stat.current) ? 'Progress Tracking' : 'Start Your Journey!'}
            </h4>
            <p className="text-xs text-gray-400">
              {bodyStats.some(stat => stat.current)
                ? `Tracking your measurements over the last 90 days`
                : 'Add your first measurements to start tracking your progress'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
