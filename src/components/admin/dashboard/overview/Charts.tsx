'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Area, AreaChart } from 'recharts';

export default function Charts() {
  const [activeChart, setActiveChart] = useState('revenue');

  const revenueData = [
    { month: 'Jan', revenue: 420000, target: 400000 },
    { month: 'Feb', revenue: 380000, target: 420000 },
    { month: 'Mar', revenue: 520000, target: 450000 },
    { month: 'Apr', revenue: 680000, target: 500000 },
    { month: 'May', revenue: 750000, target: 580000 },
    { month: 'Jun', revenue: 847320, target: 620000 },
  ];

  const memberGrowthData = [
    { month: 'Jan', new: 234, churn: 45, net: 189 },
    { month: 'Feb', new: 187, churn: 52, net: 135 },
    { month: 'Mar', new: 289, churn: 38, net: 251 },
    { month: 'Apr', new: 356, churn: 44, net: 312 },
    { month: 'May', new: 412, churn: 39, net: 373 },
    { month: 'Jun', new: 478, churn: 41, net: 437 },
  ];

  const attendanceData = [
    { time: '6AM', Mon: 45, Tue: 52, Wed: 48, Thu: 61, Fri: 55, Sat: 78, Sun: 32 },
    { time: '8AM', Mon: 78, Tue: 85, Wed: 92, Thu: 88, Fri: 95, Sat: 112, Sun: 67 },
    { time: '10AM', Mon: 92, Tue: 88, Wed: 95, Thu: 102, Fri: 98, Sat: 125, Sun: 89 },
    { time: '12PM', Mon: 67, Tue: 72, Wed: 68, Thu: 75, Fri: 82, Sat: 95, Sun: 78 },
    { time: '2PM', Mon: 54, Tue: 58, Wed: 62, Thu: 59, Fri: 65, Sat: 88, Sun: 72 },
    { time: '4PM', Mon: 89, Tue: 95, Wed: 102, Thu: 98, Fri: 108, Sat: 115, Sun: 85 },
    { time: '6PM', Mon: 125, Tue: 132, Wed: 128, Thu: 135, Fri: 142, Sat: 98, Sun: 65 },
    { time: '8PM', Mon: 98, Tue: 105, Wed: 102, Thu: 108, Fri: 95, Sat: 75, Sun: 45 },
  ];

  const chartTabs = [
    { id: 'revenue', label: 'Revenue Trends', icon: 'ri-line-chart-line' },
    { id: 'members', label: 'Member Growth', icon: 'ri-user-add-line' },
    { id: 'attendance', label: 'Attendance Heatmap', icon: 'ri-calendar-check-line' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.4 }}
      className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
    >
      {/* Chart Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h3 className="text-xl font-bold text-white mb-1">Analytics Overview</h3>
          <p className="text-gray-400 text-sm">Performance metrics and trends</p>
        </div>

        {/* Chart Tabs */}
        <div className="flex bg-gray-800/50 rounded-lg p-1">
          {chartTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveChart(tab.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                activeChart === tab.id
                  ? 'bg-red-500 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
              }`}
            >
              <i className={`${tab.icon} text-sm`}></i>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Chart Content */}
      <div className="h-80">
        {activeChart === 'revenue' && (
          <motion.div
            key="revenue"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="h-full"
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="month" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" tickFormatter={(value) => `$${value/1000}k`} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                  formatter={(value: number) => [`$${value.toLocaleString()}`, 'Revenue']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#ef4444"
                  strokeWidth={3}
                  fill="url(#revenueGradient)"
                />
                <Line
                  type="monotone"
                  dataKey="target"
                  stroke="#6b7280"
                  strokeDasharray="5 5"
                  strokeWidth={2}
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
              <BarChart data={memberGrowthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="month" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                />
                <Bar dataKey="new" fill="#10b981" name="New Members" />
                <Bar dataKey="churn" fill="#ef4444" name="Churned" />
                <Bar dataKey="net" fill="#3b82f6" name="Net Growth" />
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
              <LineChart data={attendanceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="time" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                />
                <Line type="monotone" dataKey="Mon" stroke="#ef4444" strokeWidth={2} />
                <Line type="monotone" dataKey="Tue" stroke="#f97316" strokeWidth={2} />
                <Line type="monotone" dataKey="Wed" stroke="#eab308" strokeWidth={2} />
                <Line type="monotone" dataKey="Thu" stroke="#22c55e" strokeWidth={2} />
                <Line type="monotone" dataKey="Fri" stroke="#3b82f6" strokeWidth={2} />
                <Line type="monotone" dataKey="Sat" stroke="#8b5cf6" strokeWidth={2} />
                <Line type="monotone" dataKey="Sun" stroke="#ec4899" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}