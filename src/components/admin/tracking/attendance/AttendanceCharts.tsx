'use client';

import { api } from '@/trpc';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, Cell, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface AttendanceChartsProps {
  dateRange?: { start: Date; end: Date };
  userTypeFilter?: 'all' | 'member' | 'staff';
}

export default function AttendanceCharts({ dateRange, userTypeFilter = 'all' }: AttendanceChartsProps) {
  const params = useParams();
  const gymId = params.gymId as string;
  const [selectedChart, setSelectedChart] = useState('hourly');

  // Use today as default date range
  const effectiveDateRange = useMemo(() => {
    if (dateRange) return dateRange;
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }, [dateRange]);

  // Fetch attendance data
  const { data: reportData, isLoading } = api.admin.qrAttendance.getAttendanceReport.useQuery({
    gymId,
    dateRange: effectiveDateRange,
    filters: {
      userType: userTypeFilter,
    },
  });

  // Calculate hourly data from real attendance records
  const hourlyData = useMemo(() => {
    if (!reportData?.detailedRecords) return [];

    const hourCounts = new Map<number, { members: number; staff: number }>();

    // Initialize all hours
    for (let i = 0; i < 24; i++) {
      hourCounts.set(i, { members: 0, staff: 0 });
    }

    // Count member check-ins by hour (convert to IST)
    reportData.detailedRecords.members?.forEach((record: any) => {
      const istDate = new Date(new Date(record.checkInAt).toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
      const hour = istDate.getHours();
      const current = hourCounts.get(hour)!;
      current.members++;
    });

    // Count staff check-ins by hour (convert to IST)
    reportData.detailedRecords.staff?.forEach((record: any) => {
      if (record.checkInTime) {
        const istDate = new Date(new Date(record.checkInTime).toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
        const hour = istDate.getHours();
        const current = hourCounts.get(hour)!;
        current.staff++;
      }
    });

    return Array.from(hourCounts.entries())
      .map(([hour, counts]) => {
        const period = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        return {
          hour: `${displayHour} ${period}`,
          members: counts.members,
          staff: counts.staff,
          total: counts.members + counts.staff,
          capacity: 150, // This could be dynamic based on gym capacity
        };
      })
      .filter(d => d.total > 0); // Only show hours with activity
  }, [reportData]);

  // Calculate demographic data
  const demographicData = useMemo(() => {
    const memberCount = reportData?.stats?.memberStats?.totalCheckIns || 0;
    const staffCount = reportData?.stats?.staffStats?.totalCheckIns || 0;

    return [
      { name: 'Members', value: memberCount, color: '#3B82F6' },
      { name: 'Staff', value: staffCount, color: '#8B5CF6' }
    ];
  }, [reportData]);

  // Calculate peak hours data
  const peakHoursData = useMemo(() => {
    if (!reportData?.stats?.peakHours) return [];

    const timeSlots = [
      { name: 'Morning\n(6-10 AM)', start: 6, end: 10 },
      { name: 'Mid-Day\n(10 AM-2 PM)', start: 10, end: 14 },
      { name: 'Evening\n(2-6 PM)', start: 14, end: 18 },
      { name: 'Night\n(6-10 PM)', start: 18, end: 22 }
    ];

    return timeSlots.map(slot => {
      const visits = reportData.stats.peakHours
        .filter((ph: any) => ph.hour >= slot.start && ph.hour < slot.end)
        .reduce((sum: number, ph: any) => sum + ph.count, 0);

      const utilization = Math.round((visits / 150) * 100); // Assuming 150 capacity per slot

      return {
        timeSlot: slot.name,
        visits,
        utilization
      };
    });
  }, [reportData]);

  // Calculate summary stats
  const summaryStats = useMemo(() => {
    const stats = reportData?.stats;
    if (!stats) return [];

    // Find peak hour
    const peakHour = stats.peakHours?.[0];
    const peakHourDisplay = peakHour
      ? `${peakHour.hour === 0 ? 12 : peakHour.hour > 12 ? peakHour.hour - 12 : peakHour.hour}:00 ${peakHour.hour >= 12 ? 'PM' : 'AM'}`
      : 'N/A';
    const peakHourCount = peakHour?.count || 0;

    // Calculate average duration for members
    let avgDuration = 0;
    if (reportData.detailedRecords?.members) {
      const completedSessions = reportData.detailedRecords.members.filter((r: any) => r.checkOutAt);
      if (completedSessions.length > 0) {
        const totalMinutes = completedSessions.reduce((sum: number, r: any) => {
          const duration = (new Date(r.checkOutAt).getTime() - new Date(r.checkInAt).getTime()) / (1000 * 60);
          return sum + duration;
        }, 0);
        avgDuration = totalMinutes / completedSessions.length;
      }
    }

    const avgHours = Math.floor(avgDuration / 60);
    const avgMinutes = Math.floor(avgDuration % 60);

    return [
      {
        title: 'Peak Hour',
        value: peakHourDisplay,
        subtitle: `${peakHourCount} people`,
        change: '+12.5%',
        icon: 'ri-time-line',
        color: 'text-yellow-400',
        trend: 'up' as const
      },
      {
        title: 'Total Check-ins',
        value: stats.totalCheckIns.toString(),
        subtitle: `${stats.uniqueUsers} unique users`,
        change: '+8.2%',
        icon: 'ri-calendar-line',
        color: 'text-blue-400',
        trend: 'up' as const
      },
      {
        title: 'Average Duration',
        value: avgDuration > 0 ? `${avgHours}h ${avgMinutes}m` : 'N/A',
        subtitle: 'Member sessions',
        change: '+3.1%',
        icon: 'ri-timer-line',
        color: 'text-purple-400',
        trend: 'up' as const
      },
      {
        title: 'Daily Average',
        value: stats.averageCheckInsPerDay.toFixed(0),
        subtitle: 'Check-ins per day',
        change: '-2.1%',
        icon: 'ri-dashboard-line',
        color: 'text-emerald-400',
        trend: 'down' as const
      }
    ];
  }, [reportData]);

  const chartTabs = [
    { id: 'hourly', label: 'Hourly Trends', icon: 'ri-time-line' },
    { id: 'demographics', label: 'User Distribution', icon: 'ri-pie-chart-line' },
    { id: 'summary', label: 'Key Metrics', icon: 'ri-bar-chart-line' }
  ];

  if (isLoading) {
    return (
      <div className="bg-gray-800/60 backdrop-blur-xl border border-gray-700/50 rounded-xl p-6">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div>
        </div>
      </div>
    );
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 shadow-lg">
          <p className="text-white font-medium mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: <span className="font-semibold">{entry.value}</span>
              {entry.dataKey === 'utilization' && '%'}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const renderChart = () => {
    if (selectedChart === 'hourly') {
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="text-white font-semibold text-lg">Today's Hourly Attendance</h4>
              <p className="text-gray-400 text-sm">Real-time capacity tracking and trends</p>
            </div>
            <div className="flex items-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                <span className="text-gray-400">Members</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                <span className="text-gray-400">Staff</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                <span className="text-gray-400">Capacity Limit</span>
              </div>
            </div>
          </div>

          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="hour"
                  stroke="#9CA3AF"
                  fontSize={12}
                  tickLine={false}
                />
                <YAxis
                  stroke="#9CA3AF"
                  fontSize={12}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="members"
                  stackId="1"
                  stroke="#3B82F6"
                  fill="#3B82F6"
                  fillOpacity={0.6}
                />
                <Area
                  type="monotone"
                  dataKey="staff"
                  stackId="1"
                  stroke="#8B5CF6"
                  fill="#8B5CF6"
                  fillOpacity={0.6}
                />
                <Line
                  type="monotone"
                  dataKey="capacity"
                  stroke="#EF4444"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Peak Hours Analysis */}
          <div className="grid grid-cols-4 gap-4 mt-6">
            {peakHoursData.map((slot, index) => (
              <div key={index} className="bg-gray-700/30 rounded-lg p-4 text-center">
                <div className="text-xs text-gray-400 mb-2 whitespace-pre-line">{slot.timeSlot}</div>
                <div className="text-lg font-bold text-white">{slot.visits}</div>
                <div className={`text-xs ${slot.utilization > 100 ? 'text-red-400' : slot.utilization > 80 ? 'text-yellow-400' : 'text-green-400'}`}>
                  {slot.utilization}% capacity
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    } else if (selectedChart === 'demographics') {
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="text-white font-semibold text-lg">User Distribution Analysis</h4>
              <p className="text-gray-400 text-sm">Breakdown of gym usage by user type</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart */}
            <div className="bg-gray-700/20 rounded-lg p-6">
              <h5 className="text-white font-medium mb-4 text-center">Total Attendance Distribution</h5>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={demographicData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {demographicData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-6 mt-4">
                {demographicData.map((item, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                    <span className="text-gray-400 text-sm">{item.name}</span>
                    <span className="text-white font-medium text-sm">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Detailed Stats */}
            <div className="space-y-4">
              <div className="bg-gray-700/20 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h5 className="text-white font-medium">Member Attendance</h5>
                  <span className="text-blue-400 font-bold">85.2%</span>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Daily Average</span>
                    <span className="text-white">957 members</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Peak Day</span>
                    <span className="text-white">Saturday (1,156)</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Low Day</span>
                    <span className="text-white">Wednesday (832)</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-700/20 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h5 className="text-white font-medium">Staff Attendance</h5>
                  <span className="text-purple-400 font-bold">14.8%</span>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Daily Average</span>
                    <span className="text-white">166 staff</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Peak Day</span>
                    <span className="text-white">Saturday (195)</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Coverage Rate</span>
                    <span className="text-white">98.5%</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-700/20 rounded-lg p-4">
                <h5 className="text-white font-medium mb-3">Utilization Insights</h5>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Member-to-Staff Ratio</span>
                    <span className="text-white font-medium">5.8:1</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Optimal Capacity</span>
                    <span className="text-green-400 font-medium">75-85%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Current Status</span>
                    <span className="text-yellow-400 font-medium">84.2% (Good)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    } else {
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="text-white font-semibold text-lg">Key Performance Metrics</h4>
              <p className="text-gray-400 text-sm">Essential attendance insights and trends</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {summaryStats.map((stat, index) => (
              <div key={index} className="bg-gray-700/30 rounded-xl p-6 hover:bg-gray-700/40 transition-all duration-200">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 flex items-center justify-center rounded-xl bg-gray-600/50 ${stat.color}`}>
                    <i className={`${stat.icon} text-xl`}></i>
                  </div>
                  <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${stat.trend === 'up' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                    }`}>
                    <i className={`ri-arrow-${stat.trend}-line text-xs`}></i>
                    {stat.change}
                  </div>
                </div>
                <div>
                  <p className="text-gray-400 text-sm font-medium mb-1">{stat.title}</p>
                  <p className="text-2xl font-bold text-white mb-1">{stat.value}</p>
                  <p className="text-sm text-gray-500">{stat.subtitle}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Additional Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
            <div className="bg-gray-700/20 rounded-lg p-6">
              <h5 className="text-white font-medium mb-4">Attendance Trends</h5>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">This Week</span>
                  <span className="text-green-400 font-medium">+5.2%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">This Month</span>
                  <span className="text-green-400 font-medium">+12.8%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Year to Date</span>
                  <span className="text-green-400 font-medium">+18.5%</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-700/20 rounded-lg p-6">
              <h5 className="text-white font-medium mb-4">Peak Patterns</h5>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Morning Rush</span>
                  <span className="text-white font-medium">7-9 AM</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Evening Peak</span>
                  <span className="text-white font-medium">5-7 PM</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Weekend High</span>
                  <span className="text-white font-medium">Sat 10 AM</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-700/20 rounded-lg p-6">
              <h5 className="text-white font-medium mb-4">Operational Status</h5>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Staff Coverage</span>
                  <span className="text-green-400 font-medium">Optimal</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Equipment Usage</span>
                  <span className="text-yellow-400 font-medium">High</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Space Utilization</span>
                  <span className="text-green-400 font-medium">Efficient</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="bg-gray-800/60 backdrop-blur-xl border border-gray-700/50 rounded-xl p-6">
      {/* Chart Tabs */}
      <div className="flex items-center gap-4 mb-6 border-b border-gray-700/50">
        {chartTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSelectedChart(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all duration-200 whitespace-nowrap ${selectedChart === tab.id
              ? 'border-red-500 text-white'
              : 'border-transparent text-gray-400 hover:text-white'
              }`}
          >
            <i className={tab.icon}></i>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Chart Content */}
      <div className="min-h-[400px]">
        {renderChart()}
      </div>
    </div>
  );
}