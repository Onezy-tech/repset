'use client';

import { api } from '@/trpc';
import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';

interface AttendanceOverviewProps {
  gymId: string;
}

export default function AttendanceOverview({ gymId }: AttendanceOverviewProps) {
  const [selectedTimeframe, setSelectedTimeframe] = useState<'today' | 'week' | 'month'>('today');
  const [userTypeFilter, setUserTypeFilter] = useState<'all' | 'member' | 'staff'>('all');
  // Get date range based on selected timeframe
  const dateRange = useMemo(() => {
    const end = new Date();
    const start = new Date();

    switch (selectedTimeframe) {
      case 'today':
        start.setHours(0, 0, 0, 0);
        break;
      case 'week':
        start.setDate(start.getDate() - 7);
        break;
      case 'month':
        start.setMonth(start.getMonth() - 1);
        break;
      default:
        start.setHours(0, 0, 0, 0);
    }

    return { start, end };
  }, [selectedTimeframe]);

  // Fetch attendance report
  const { data: reportData, isLoading } = api.admin.qrAttendance.getAttendanceReport.useQuery({
    gymId,
    dateRange,
    filters: {
      userType: userTypeFilter,
    },
  });

  const stats = reportData?.stats;

  // Calculate derived metrics
  const totalCheckIns = stats?.totalCheckIns || 0;
  const memberCheckIns = stats?.memberStats?.totalCheckIns || 0;
  const staffCheckIns = stats?.staffStats?.totalCheckIns || 0;
  const uniqueUsers = stats?.uniqueUsers || 0;

  // Get top visiting members
  const topMembers = useMemo(() => {
    if (!stats?.topUsers) return [];
    return stats.topUsers.slice(0, 5);
  }, [stats]);

  // Get peak hours
  const peakHours = useMemo(() => {
    if (!stats?.peakHours) return [];
    return stats.peakHours.slice(0, 3);
  }, [stats]);

  // Staff attendance summary (mock data for now - would need additional query)
  const staffSummary = useMemo(() => {
    // This would ideally come from a separate query or be included in stats
    return {
      present: staffCheckIns > 0 ? Math.floor(staffCheckIns * 0.85) : 0,
      late: staffCheckIns > 0 ? Math.floor(staffCheckIns * 0.10) : 0,
      absent: staffCheckIns > 0 ? Math.floor(staffCheckIns * 0.05) : 0
    };
  }, [staffCheckIns]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Timeframe and User Type Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* User Type Filter Tabs */}
        <div className="flex items-center gap-2 bg-gray-800/50 backdrop-blur-xl border border-gray-700/50 rounded-lg p-1">
          {[
            { id: 'all', label: 'All', icon: 'ri-group-line' },
            { id: 'member', label: 'Members', icon: 'ri-user-line' },
            { id: 'staff', label: 'Staff', icon: 'ri-shield-user-line' }
          ].map((tab) => (
            <motion.button
              key={tab.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setUserTypeFilter(tab.id as 'all' | 'member' | 'staff')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 whitespace-nowrap flex items-center gap-2 ${userTypeFilter === tab.id
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
            >
              <i className={tab.icon}></i>
              <span>{tab.label}</span>
            </motion.button>
          ))}
        </div>

        {/* Timeframe Selector */}
        <div className="flex items-center gap-2 bg-gray-800/50 backdrop-blur-xl border border-gray-700/50 rounded-lg p-1">
          {[
            { id: 'today', label: 'Today', icon: 'ri-calendar-today-line' },
            { id: 'week', label: 'Week', icon: 'ri-calendar-week-line' },
            { id: 'month', label: 'Month', icon: 'ri-calendar-line' }
          ].map((tab) => (
            <motion.button
              key={tab.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelectedTimeframe(tab.id as 'today' | 'week' | 'month')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 whitespace-nowrap flex items-center gap-2 ${selectedTimeframe === tab.id
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
            >
              <i className={tab.icon}></i>
              <span>{tab.label}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-slate-800 rounded-xl p-6 border border-slate-700"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 bg-emerald-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-group-line text-emerald-400 text-xl"></i>
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">{totalCheckIns}</h3>
            <p className="text-slate-400 text-sm">Total Check-ins</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="bg-slate-800 rounded-xl p-6 border border-slate-700"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-user-line text-blue-400 text-xl"></i>
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">{memberCheckIns}</h3>
            <p className="text-slate-400 text-sm">Member Check-ins</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="bg-slate-800 rounded-xl p-6 border border-slate-700"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-shield-user-line text-purple-400 text-xl"></i>
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">{staffCheckIns}</h3>
            <p className="text-slate-400 text-sm">Staff Check-ins</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.3 }}
          className="bg-slate-800 rounded-xl p-6 border border-slate-700"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-users-line text-orange-400 text-xl"></i>
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">{uniqueUsers}</h3>
            <p className="text-slate-400 text-sm">Unique Users</p>
          </div>
        </motion.div>
      </div>

      {/* Enhanced Gym Status and Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Staff Attendance Summary */}
        {(userTypeFilter === 'all' || userTypeFilter === 'staff') && (
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Staff Attendance</h3>
              <div className="flex items-center text-purple-400 text-sm">
                <i className="ri-shield-user-line mr-2"></i>
                Summary
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-emerald-500/20 rounded-lg flex items-center justify-center mr-3">
                    <i className="ri-checkbox-circle-line text-emerald-400 text-sm"></i>
                  </div>
                  <span className="text-slate-300">Present</span>
                </div>
                <span className="text-white font-bold text-lg">{staffSummary.present}</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-yellow-500/20 rounded-lg flex items-center justify-center mr-3">
                    <i className="ri-time-line text-yellow-400 text-sm"></i>
                  </div>
                  <span className="text-slate-300">Late</span>
                </div>
                <span className="text-white font-bold text-lg">{staffSummary.late}</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-red-500/20 rounded-lg flex items-center justify-center mr-3">
                    <i className="ri-close-circle-line text-red-400 text-sm"></i>
                  </div>
                  <span className="text-slate-300">Absent</span>
                </div>
                <span className="text-white font-bold text-lg">{staffSummary.absent}</span>
              </div>

              {stats?.staffStats && (
                <div className="pt-4 border-t border-slate-700">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Total Hours</span>
                    <span className="text-white font-medium">{stats.staffStats.totalHours.toFixed(1)}h</span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-2">
                    <span className="text-slate-400">Overtime</span>
                    <span className="text-orange-400 font-medium">{stats.staffStats.totalOvertimeHours.toFixed(1)}h</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Top Visiting Members */}
        {(userTypeFilter === 'all' || userTypeFilter === 'member') && (
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Top Members</h3>
              <div className="flex items-center text-blue-400 text-sm">
                <i className="ri-trophy-line mr-2"></i>
                Most Visits
              </div>
            </div>

            <div className="space-y-3">
              {topMembers.length > 0 ? (
                topMembers.map((member: { userId: string; userName: string; checkInCount: number }, index: number) => (
                  <div key={member.userId} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center mr-3 ${index === 0 ? 'bg-yellow-500/20' :
                          index === 1 ? 'bg-gray-400/20' :
                            index === 2 ? 'bg-orange-500/20' :
                              'bg-blue-500/20'
                        }`}>
                        <span className={`text-sm font-bold ${index === 0 ? 'text-yellow-400' :
                            index === 1 ? 'text-gray-400' :
                              index === 2 ? 'text-orange-400' :
                                'text-blue-400'
                          }`}>
                          {index + 1}
                        </span>
                      </div>
                      <span className="text-slate-300 text-sm truncate max-w-[150px]">{member.userName}</span>
                    </div>
                    <span className="text-white font-bold">{member.checkInCount}</span>
                  </div>
                ))
              ) : (
                <div className="text-center text-slate-400 text-sm py-4">
                  No data available
                </div>
              )}
            </div>
          </div>
        )}

        {/* Peak Hours Visualization */}
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Peak Hours</h3>
            <div className="flex items-center text-orange-400 text-sm">
              <i className="ri-time-line mr-2"></i>
              Busiest Times
            </div>
          </div>

          <div className="space-y-3">
            {peakHours.length > 0 ? (
              peakHours.map((peak: { hour: number; count: number }, index: number) => {
                const hour = peak.hour;
                const period = hour >= 12 ? 'PM' : 'AM';
                const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
                const maxCount = peakHours[0]?.count || 1;
                const percentage = (peak.count / maxCount) * 100;

                return (
                  <div key={hour}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-slate-300 text-sm">{displayHour}:00 {period}</span>
                      <span className="text-white font-medium">{peak.count}</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${index === 0 ? 'bg-orange-500' :
                            index === 1 ? 'bg-yellow-500' :
                              'bg-blue-500'
                          }`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center text-slate-400 text-sm py-4">
                No data available
              </div>
            )}
          </div>

          {stats && (
            <div className="mt-4 pt-4 border-t border-slate-700">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Avg Check-ins/Day</span>
                <span className="text-white font-medium">{stats.averageCheckInsPerDay.toFixed(0)}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
