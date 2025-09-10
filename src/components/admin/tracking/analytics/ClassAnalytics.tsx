'use client';

import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';

interface ClassAnalyticsProps {
  dateRange: string;
}

export default function ClassAnalytics({ dateRange }: ClassAnalyticsProps) {
  const classPopularityData = [
    { class: 'HIIT', attendance: 89, capacity: 20, revenue: 2670, rating: 4.8 },
    { class: 'Yoga', attendance: 92, capacity: 25, revenue: 2300, rating: 4.9 },
    { class: 'Spin', attendance: 85, capacity: 30, revenue: 2550, rating: 4.7 },
    { class: 'Zumba', attendance: 78, capacity: 35, revenue: 2730, rating: 4.6 },
    { class: 'Pilates', attendance: 87, capacity: 20, revenue: 1740, rating: 4.8 },
    { class: 'Boxing', attendance: 95, capacity: 15, revenue: 1425, rating: 4.9 },
    { class: 'CrossFit', attendance: 82, capacity: 18, revenue: 1476, rating: 4.7 },
    { class: 'Aqua Aerobics', attendance: 65, capacity: 20, revenue: 1300, rating: 4.5 },
  ];

  const hourlyAttendanceData = [
    { time: '6AM', classes: 3, members: 45 },
    { time: '7AM', classes: 4, members: 68 },
    { time: '8AM', classes: 5, members: 89 },
    { time: '9AM', classes: 6, members: 112 },
    { time: '10AM', classes: 4, members: 78 },
    { time: '11AM', classes: 3, members: 56 },
    { time: '12PM', classes: 5, members: 95 },
    { time: '1PM', classes: 4, members: 72 },
    { time: '5PM', classes: 7, members: 134 },
    { time: '6PM', classes: 8, members: 156 },
    { time: '7PM', classes: 6, members: 118 },
    { time: '8PM', classes: 4, members: 82 },
  ];

  const instructorPerformanceData = [
    { name: 'Sarah Miller', classes: 24, avgAttendance: 18.5, revenue: 4440, rating: 4.9 },
    { name: 'James Wilson', classes: 20, avgAttendance: 16.2, revenue: 3240, rating: 4.8 },
    { name: 'Emily Chen', classes: 28, avgAttendance: 22.3, revenue: 6244, rating: 4.9 },
    { name: 'Michael Brown', classes: 16, avgAttendance: 14.8, revenue: 2368, rating: 4.7 },
    { name: 'Lisa Rodriguez', classes: 22, avgAttendance: 19.1, revenue: 4202, rating: 4.8 },
  ];

  const weeklyTrendsData = [
    { day: 'Mon', morning: 145, afternoon: 89, evening: 203 },
    { day: 'Tue', morning: 132, afternoon: 97, evening: 189 },
    { day: 'Wed', morning: 156, afternoon: 112, evening: 234 },
    { day: 'Thu', morning: 149, afternoon: 105, evening: 198 },
    { day: 'Fri', morning: 167, afternoon: 123, evening: 156 },
    { day: 'Sat', morning: 203, afternoon: 178, evening: 134 },
    { day: 'Sun', morning: 89, afternoon: 145, evening: 112 },
  ];

  const classTypeDistribution = [
    { name: 'Cardio Classes', value: 35, color: '#ef4444' },
    { name: 'Strength Training', value: 28, color: '#3b82f6' },
    { name: 'Mind-Body', value: 22, color: '#10b981' },
    { name: 'Dance/Fun', value: 15, color: '#f59e0b' },
  ];

  const monthlyRevenueData = [
    { month: 'Jan', revenue: 18500, classes: 245 },
    { month: 'Feb', revenue: 17800, classes: 234 },
    { month: 'Mar', revenue: 19200, classes: 256 },
    { month: 'Apr', revenue: 20100, classes: 267 },
    { month: 'May', revenue: 21400, classes: 278 },
    { month: 'Jun', revenue: 22650, classes: 289 },
  ];

  return (
    <div className="space-y-6">
      {/* Class Performance Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Class Performance Dashboard</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Class Type</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Attendance %</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Capacity</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Revenue</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Rating</th>
                <th className="text-center py-3 px-4 text-gray-300 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {classPopularityData.map((classItem, index) => (
                <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/30">
                  <td className="py-4 px-4 text-white font-medium">{classItem.class}</td>
                  <td className="py-4 px-4 text-right">
                    <span className={`font-medium ${
                      classItem.attendance >= 90 ? 'text-green-400' :
                      classItem.attendance >= 75 ? 'text-yellow-400' :
                      'text-red-400'
                    }`}>
                      {classItem.attendance}%
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right text-gray-300">{classItem.capacity}</td>
                  <td className="py-4 px-4 text-right text-green-400 font-medium">
                    ${classItem.revenue.toLocaleString()}
                  </td>
                  <td className="py-4 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <i className="ri-star-fill text-yellow-400 text-sm"></i>
                      <span className="text-white font-medium">{classItem.rating}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      classItem.attendance >= 90 ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                      classItem.attendance >= 75 ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                      'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                      {classItem.attendance >= 90 ? 'High Demand' : classItem.attendance >= 75 ? 'Popular' : 'Low Demand'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hourly Class Attendance */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">Hourly Class Attendance</h3>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyAttendanceData}>
                <defs>
                  <linearGradient id="attendanceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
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
                <Area
                  type="monotone"
                  dataKey="members"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fill="url(#attendanceGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Class Type Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">Class Type Distribution</h3>
          
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={classTypeDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {classTypeDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                  formatter={(value: number) => [`${value}%`, '']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4">
            {classTypeDistribution.map((type, index) => (
              <div key={index} className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: type.color }}
                ></div>
                <div className="text-sm">
                  <div className="text-gray-300">{type.name}</div>
                  <div className="text-gray-500">{type.value}%</div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Weekly Attendance Trends */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Weekly Attendance Patterns</h3>
        
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyTrendsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="day" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#fff'
                }}
              />
              <Bar dataKey="morning" fill="#3b82f6" name="Morning" />
              <Bar dataKey="afternoon" fill="#10b981" name="Afternoon" />
              <Bar dataKey="evening" fill="#ef4444" name="Evening" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Instructor Performance */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Instructor Performance</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Instructor</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Classes</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Avg Attendance</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Revenue</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Rating</th>
                <th className="text-center py-3 px-4 text-gray-300 font-medium">Performance</th>
              </tr>
            </thead>
            <tbody>
              {instructorPerformanceData.map((instructor, index) => (
                <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/30">
                  <td className="py-4 px-4 text-white font-medium">{instructor.name}</td>
                  <td className="py-4 px-4 text-right text-gray-300">{instructor.classes}</td>
                  <td className="py-4 px-4 text-right text-white">{instructor.avgAttendance}</td>
                  <td className="py-4 px-4 text-right text-green-400 font-medium">
                    ${instructor.revenue.toLocaleString()}
                  </td>
                  <td className="py-4 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <i className="ri-star-fill text-yellow-400 text-sm"></i>
                      <span className="text-white font-medium">{instructor.rating}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      instructor.rating >= 4.8 ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                      instructor.rating >= 4.5 ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                      'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                      {instructor.rating >= 4.8 ? 'Excellent' : instructor.rating >= 4.5 ? 'Good' : 'Average'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Monthly Revenue Trend */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.6 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Monthly Class Revenue</h3>
        
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyRevenueData}>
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
                formatter={(value: number, name: string) => [
                  name === 'revenue' ? `$${value.toLocaleString()}` : value,
                  name === 'revenue' ? 'Revenue' : 'Classes'
                ]}
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#10b981"
                strokeWidth={3}
                dot={{ fill: '#10b981', strokeWidth: 2, r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    </div>
  );
}