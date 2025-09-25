
'use client';

import { api } from '@/trpc';
import { useUser } from '@clerk/nextjs';
import { useParams } from 'next/navigation';
import { useStaffRealtimeAttendance } from '../../../hooks/useRealtimeAttendance';
import { attendanceNotifications } from '../../../lib/attendance-notifications';
import AttendanceOverviewError from './AttendanceOverviewError';
import AttendanceOverviewSkeleton from './AttendanceOverviewSkeleton';

interface StatData {
  label: string;
  value: string;
  unit: string;
  icon: string;
  color: string;
  bgColor: string;
  change: string;
  changeType: 'positive' | 'negative';
}

export default function AttendanceOverview() {
  const params = useParams();
  const { user } = useUser();
  const gymId = params?.gymId as string;

  // Initialize real-time attendance updates (for future WebSocket integration)
  const realtimeState = useStaffRealtimeAttendance(gymId);

  // Get attendance statistics
  const {
    data: attendanceStats,
    error,
    isLoading,
    refetch
  } = api.gym.staffAttendance.getAttendanceStats.useQuery(
    { gymId, period: 'today' },
    {
      enabled: !!gymId && !!user,
      retry: (failureCount, error) => {
        return failureCount < 2 && error.data?.code !== 'FORBIDDEN';
      },
      onError: (error) => {
        attendanceNotifications.dataLoadError('attendance statistics', error.message);
      }
    }
  );

  // Format statistics data for display
  const formatStatsData = (stats: any): StatData[] => {
    if (!stats?.data) {
      return [];
    }

    const data = stats.data;

    return [
      {
        label: "Today's Hours",
        value: data.todayHours?.toFixed(1) || '0.0',
        unit: 'hrs',
        icon: 'ri-time-line',
        color: 'text-blue-400',
        bgColor: 'bg-blue-500/10',
        change: data.trends?.todayTrend || '+0',
        changeType: data.trends?.todayTrend?.startsWith('+') ? 'positive' : 'negative'
      },
      {
        label: 'This Week',
        value: data.weekHours?.toFixed(0) || '0',
        unit: 'hrs',
        icon: 'ri-calendar-week-line',
        color: 'text-green-400',
        bgColor: 'bg-green-500/10',
        change: data.trends?.weekTrend || '+0',
        changeType: data.trends?.weekTrend?.startsWith('+') ? 'positive' : 'negative'
      },
      {
        label: 'This Month',
        value: data.monthHours?.toFixed(0) || '0',
        unit: 'hrs',
        icon: 'ri-calendar-line',
        color: 'text-purple-400',
        bgColor: 'bg-purple-500/10',
        change: data.trends?.monthTrend || '+0',
        changeType: data.trends?.monthTrend?.startsWith('+') ? 'positive' : 'negative'
      },
      {
        label: 'Attendance Rate',
        value: data.attendanceRate?.toFixed(0) || '0',
        unit: '%',
        icon: 'ri-calendar-check-line',
        color: 'text-emerald-400',
        bgColor: 'bg-emerald-500/10',
        change: data.trends?.rateTrend || '+0%',
        changeType: data.trends?.rateTrend?.startsWith('+') ? 'positive' : 'negative'
      }
    ];
  };

  // Handle loading state
  if (isLoading) {
    return <AttendanceOverviewSkeleton />;
  }

  // Handle error state
  if (error) {
    return <AttendanceOverviewError error={error} onRetry={() => refetch()} />;
  }

  const stats = formatStatsData(attendanceStats);

  // Handle empty stats
  if (stats.length === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="col-span-full bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gray-500/10 rounded-lg flex items-center justify-center">
              <i className="ri-information-line text-xl text-gray-400"></i>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">No Data Available</h3>
              <p className="text-sm text-gray-400">
                Attendance statistics will appear once you start tracking time
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {stats.map((stat, index) => (
        <div
          key={index}
          className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 hover:bg-gray-900/70 transition-all duration-300"
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`w-12 h-12 ${stat.bgColor} rounded-lg flex items-center justify-center`}>
              <i className={`${stat.icon} text-xl ${stat.color}`}></i>
            </div>
            <div className={`text-sm font-medium ${stat.changeType === 'positive' ? 'text-green-400' : 'text-red-400'
              }`}>
              {stat.change}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">{stat.value}</span>
              <span className="text-sm text-gray-400">{stat.unit}</span>
            </div>
            <p className="text-sm text-gray-400">{stat.label}</p>
          </div>

          {/* Break time indicator for today's hours */}
          {stat.label === "Today's Hours" && attendanceStats?.data?.breakTime && (
            <div className="mt-3 pt-3 border-t border-gray-700">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400">Break Time:</span>
                <span className="text-yellow-400">
                  {Math.floor(attendanceStats.data.breakTime.todayTotal / 60)}h {attendanceStats.data.breakTime.todayTotal % 60}m
                </span>
              </div>
              {attendanceStats.data.breakTime.currentBreak && (
                <div className="flex items-center justify-between text-xs mt-1">
                  <span className="text-gray-400">Current Break:</span>
                  <span className="text-yellow-400 animate-pulse">
                    {Math.floor(attendanceStats.data.breakTime.currentBreak.duration / 60)}m
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
