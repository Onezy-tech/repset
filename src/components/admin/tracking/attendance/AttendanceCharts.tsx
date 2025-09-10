'use client';

import { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

export default function AttendanceCharts() {
  const [selectedChart, setSelectedChart] = useState('hourly');

  const hourlyData = [
    { hour: '6 AM', members: 45, staff: 8, total: 53, capacity: 150 },
    { hour: '7 AM', members: 78, staff: 12, total: 90, capacity: 150 },
    { hour: '8 AM', members: 95, staff: 15, total: 110, capacity: 150 },
    { hour: '9 AM', members: 87, staff: 14, total: 101, capacity: 150 },
    { hour: '10 AM', members: 72, staff: 12, total: 84, capacity: 150 },
    { hour: '11 AM', members: 56, staff: 10, total: 66, capacity: 150 },
    { hour: '12 PM', members: 82, staff: 13, total: 95, capacity: 150 },
    { hour: '1 PM', members: 91, staff: 14, total: 105, capacity: 150 },
    { hour: '2 PM', members: 68, staff: 11, total: 79, capacity: 150 },
    { hour: '3 PM', members: 74, staff: 12, total: 86, capacity: 150 },
    { hour: '4 PM', members: 89, staff: 13, total: 102, capacity: 150 },
    { hour: '5 PM', members: 125, staff: 16, total: 141, capacity: 150 },
    { hour: '6 PM', members: 142, staff: 18, total: 160, capacity: 150 },
    { hour: '7 PM', members: 138, staff: 17, total: 155, capacity: 150 },
    { hour: '8 PM', members: 115, staff: 15, total: 130, capacity: 150 },
    { hour: '9 PM', members: 85, staff: 12, total: 97, capacity: 150 }
  ];

  const weeklyData = [
    { day: 'Monday', members: 890, staff: 156, total: 1046, avgDuration: 105 },
    { day: 'Tuesday', members: 945, staff: 168, total: 1113, avgDuration: 98 },
    { day: 'Wednesday', members: 832, staff: 149, total: 981, avgDuration: 112 },
    { day: 'Thursday', members: 978, staff: 172, total: 1150, avgDuration: 108 },
    { day: 'Friday', members: 1024, staff: 180, total: 1204, avgDuration: 95 },
    { day: 'Saturday', members: 1156, staff: 195, total: 1351, avgDuration: 125 },
    { day: 'Sunday', members: 876, staff: 142, total: 1018, avgDuration: 118 }
  ];

  const demographicData = [
    { name: 'Members', value: 6701, color: '#3B82F6' },
    { name: 'Staff', value: 1162, color: '#8B5CF6' }
  ];

  const peakHoursData = [
    { timeSlot: 'Morning\n(6-10 AM)', visits: 334, utilization: 74 },
    { timeSlot: 'Mid-Day\n(10 AM-2 PM)', visits: 325, utilization: 72 },
    { timeSlot: 'Evening\n(2-6 PM)', visits: 379, utilization: 84 },
    { timeSlot: 'Night\n(6-10 PM)', visits: 540, utilization: 120 }
  ];

  const summaryStats = [
    {
      title: 'Peak Hour',
      value: '6:00 PM',
      subtitle: '160 people',
      change: '+12.5%',
      icon: 'ri-time-line',
      color: 'text-yellow-400',
      trend: 'up'
    },
    {
      title: 'Busiest Day',
      value: 'Saturday',
      subtitle: '1,351 total visits',
      change: '+8.2%',
      icon: 'ri-calendar-line',
      color: 'text-blue-400',
      trend: 'up'
    },
    {
      title: 'Average Duration',
      value: '1h 45m',
      subtitle: 'Member sessions',
      change: '+3.1%',
      icon: 'ri-timer-line',
      color: 'text-purple-400',
      trend: 'up'
    },
    {
      title: 'Capacity Usage',
      value: '84.2%',
      subtitle: 'Daily average',
      change: '-2.1%',
      icon: 'ri-dashboard-line',
      color: 'text-emerald-400',
      trend: 'down'
    }
  ];

  const chartTabs = [
    { id: 'hourly', label: 'Hourly Trends', icon: 'ri-time-line' },
    { id: 'weekly', label: 'Weekly Analysis', icon: 'ri-calendar-line' },
    { id: 'demographics', label: 'User Distribution', icon: 'ri-pie-chart-line' },
    { id: 'summary', label: 'Key Metrics', icon: 'ri-bar-chart-line' }
  ];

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
    } else if (selectedChart === 'weekly') {
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="text-white font-semibold text-lg">Weekly Attendance Analysis</h4>
              <p className="text-gray-400 text-sm">Compare daily patterns and session durations</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Attendance Bar Chart */}
            <div className="bg-gray-700/20 rounded-lg p-4">
              <h5 className="text-white font-medium mb-4">Daily Attendance</h5>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis 
                      dataKey="day" 
                      stroke="#9CA3AF"
                      fontSize={12}
                      tickLine={false}
                      interval={0}
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis 
                      stroke="#9CA3AF"
                      fontSize={12}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="members" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="staff" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Average Session Duration */}
            <div className="bg-gray-700/20 rounded-lg p-4">
              <h5 className="text-white font-medium mb-4">Average Session Duration</h5>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis 
                      dataKey="day" 
                      stroke="#9CA3AF"
                      fontSize={12}
                      tickLine={false}
                      interval={0}
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis 
                      stroke="#9CA3AF"
                      fontSize={12}
                      tickLine={false}
                      domain={['dataMin - 10', 'dataMax + 10']}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="avgDuration"
                      stroke="#10B981"
                      strokeWidth={3}
                      dot={{ fill: '#10B981', strokeWidth: 2, r: 6 }}
                      activeDot={{ r: 8, stroke: '#10B981', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Weekly Summary Cards */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-gray-700/30 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-blue-400">7,863</div>
              <div className="text-sm text-gray-400">Total Weekly Visits</div>
              <div className="text-xs text-green-400 mt-1">+5.2% vs last week</div>
            </div>
            <div className="bg-gray-700/30 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-purple-400">108</div>
              <div className="text-sm text-gray-400">Avg. Session (min)</div>
              <div className="text-xs text-green-400 mt-1">+2.8% vs last week</div>
            </div>
            <div className="bg-gray-700/30 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-yellow-400">86%</div>
              <div className="text-sm text-gray-400">Weekly Avg. Capacity</div>
              <div className="text-xs text-red-400 mt-1">-1.5% vs last week</div>
            </div>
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
                  <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
                    stat.trend === 'up' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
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
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all duration-200 whitespace-nowrap ${
              selectedChart === tab.id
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