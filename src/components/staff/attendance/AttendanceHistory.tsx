
'use client';

import { api } from '@/trpc';
import { ATTENDANCE_STATUS_LABELS, AttendanceStatus } from '@/types/staff-attendance';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useStaffRealtimeAttendance } from '../../../hooks/useRealtimeAttendance';
import { attendanceNotifications } from '../../../lib/attendance-notifications';
import AttendanceHistoryEmpty from './AttendanceHistoryEmpty';
import AttendanceHistoryError from './AttendanceHistoryError';
import AttendanceHistorySkeleton from './AttendanceHistorySkeleton';

export default function AttendanceHistory() {
  const params = useParams();
  const gymId = params?.gymId as string;
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'quarter'>('week');

  // Initialize real-time attendance updates (for future WebSocket integration)
  const realtimeState = useStaffRealtimeAttendance(gymId);

  // Fetch attendance history from API
  const {
    data: attendanceHistory,
    isLoading,
    error,
    refetch
  } = api.gym.staffAttendance.getAttendanceHistory.useQuery(
    { gymId, period: selectedPeriod },
    {
      enabled: !!gymId,
      retry: (failureCount, error) => {
        return failureCount < 2 && error.data?.code !== 'FORBIDDEN';
      },
      onError: (error) => {
        attendanceNotifications.dataLoadError('attendance history', error.message);
      }
    }
  );

  const getStatusColor = (status: AttendanceStatus) => {
    switch (status) {
      case AttendanceStatus.PRESENT:
        return 'bg-green-500/10 text-green-400 border-green-500/20';
      case AttendanceStatus.LATE:
        return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
      case AttendanceStatus.ABSENT:
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      case AttendanceStatus.ON_LEAVE:
        return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case AttendanceStatus.EARLY_DEPARTURE:
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case AttendanceStatus.HOLIDAY:
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      default:
        return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  const formatTime = (date: Date | null | undefined) => {
    if (!date) return '-';
    return new Date(date).toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  // Handle loading state
  if (isLoading) {
    return <AttendanceHistorySkeleton />;
  }

  // Handle error state
  if (error) {
    return <AttendanceHistoryError error={error} onRetry={() => refetch()} />;
  }

  // Handle empty state
  if (!attendanceHistory?.data || attendanceHistory.data.length === 0) {
    return <AttendanceHistoryEmpty period={selectedPeriod} />;
  }

  const attendanceData = attendanceHistory.data;

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-500/10 rounded-lg flex items-center justify-center">
            <i className="ri-history-line text-xl text-indigo-400"></i>
          </div>
          <h3 className="text-lg font-semibold text-white">Attendance History</h3>
        </div>

        <div className="flex gap-2">
          {(['week', 'month', 'quarter'] as const).map((period) => (
            <button
              key={period}
              onClick={() => setSelectedPeriod(period)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${selectedPeriod === period
                ? 'bg-blue-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                }`}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Date</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Day</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Check In</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Check Out</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Break</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Total Hours</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Status</th>
            </tr>
          </thead>
          <tbody>
            {attendanceData.map((record) => (
              <tr key={record.id} className="border-b border-gray-800/50 hover:bg-gray-800/20">
                <td className="py-4 px-2 text-sm text-white font-medium">
                  {formatDate(record.date)}
                </td>
                <td className="py-4 px-2 text-sm text-gray-300">{record.day}</td>
                <td className="py-4 px-2 text-sm text-gray-300">{formatTime(record.checkInTime)}</td>
                <td className="py-4 px-2 text-sm text-gray-300">{formatTime(record.checkOutTime)}</td>
                <td className="py-4 px-2 text-sm text-gray-300">{record.breakTime.toFixed(1)}h</td>
                <td className="py-4 px-2 text-sm text-white font-medium">{record.totalHours.toFixed(1)}h</td>
                <td className="py-4 px-2">
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(record.status)}`}>
                    {ATTENDANCE_STATUS_LABELS[record.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="lg:hidden space-y-4">
        {attendanceData.map((record) => (
          <div key={record.id} className="bg-gray-800/30 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white font-medium">
                  {formatDate(record.date)} - {record.day}
                </p>
              </div>
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(record.status)}`}>
                {ATTENDANCE_STATUS_LABELS[record.status]}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-400">Check In</p>
                <p className="text-white">{formatTime(record.checkInTime)}</p>
              </div>
              <div>
                <p className="text-gray-400">Check Out</p>
                <p className="text-white">{formatTime(record.checkOutTime)}</p>
              </div>
              <div>
                <p className="text-gray-400">Total Hours</p>
                <p className="text-white font-medium">{record.totalHours.toFixed(1)}h</p>
              </div>
              <div>
                <p className="text-gray-400">Break Time</p>
                <p className="text-white">{record.breakTime.toFixed(1)}h</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
