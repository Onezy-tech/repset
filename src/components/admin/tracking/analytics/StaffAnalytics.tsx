'use client';

import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

interface StaffAnalyticsProps {
  dateRange: string;
}

export default function StaffAnalytics({ dateRange }: StaffAnalyticsProps) {
  const staffPerformanceData = [
    { name: 'Sarah Johnson', role: 'Personal Trainer', sessions: 156, revenue: 23400, rating: 4.9 },
    { name: 'Mike Chen', role: 'Personal Trainer', sessions: 142, revenue: 21300, rating: 4.8 },
    { name: 'Emily Davis', role: 'Yoga Instructor', sessions: 89, revenue: 8900, rating: 4.7 },
    { name: 'Alex Rodriguez', role: 'Front Desk', sessions: 0, revenue: 0, rating: 4.6 },
    { name: 'Lisa Thompson', role: 'Group Fitness', sessions: 112, revenue: 11200, rating: 4.8 },
    { name: 'David Park', role: 'Personal Trainer', sessions: 134, revenue: 20100, rating: 4.9 },
  ];

  const staffScheduleData = [
    { day: 'Mon', morning: 8, afternoon: 12, evening: 15 },
    { day: 'Tue', morning: 9, afternoon: 13, evening: 16 },
    { day: 'Wed', morning: 8, afternoon: 11, evening: 14 },
    { day: 'Thu', morning: 10, afternoon: 14, evening: 17 },
    { day: 'Fri', morning: 9, afternoon: 13, evening: 18 },
    { day: 'Sat', morning: 12, afternoon: 16, evening: 14 },
    { day: 'Sun', morning: 6, afternoon: 10, evening: 8 },
  ];

  const salaryBreakdownData = [
    { category: 'Personal Trainers', amount: 178500, count: 12, avgSalary: 14875 },
    { category: 'Group Instructors', amount: 89200, count: 8, avgSalary: 11150 },
    { category: 'Front Desk', amount: 56800, count: 6, avgSalary: 9467 },
    { category: 'Management', amount: 124500, count: 3, avgSalary: 41500 },
    { category: 'Maintenance', amount: 42300, count: 4, avgSalary: 10575 },
  ];

  const staffUtilizationData = [
    { name: 'Peak Utilization', value: 85, color: '#ef4444' },
    { name: 'Available Hours', value: 15, color: '#6b7280' },
  ];

  const trainingProgressData = [
    { month: 'Jan', completed: 45, pending: 12 },
    { month: 'Feb', completed: 52, pending: 8 },
    { month: 'Mar', completed: 38, pending: 15 },
    { month: 'Apr', completed: 61, pending: 9 },
    { month: 'May', completed: 47, pending: 11 },
    { month: 'Jun', completed: 58, pending: 7 },
  ];

  return (
    <div className="space-y-6">
      {/* Staff Performance Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Staff Performance Dashboard</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Staff Member</th>
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Role</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Sessions</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Revenue</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Rating</th>
                <th className="text-center py-3 px-4 text-gray-300 font-medium">Performance</th>
              </tr>
            </thead>
            <tbody>
              {staffPerformanceData.map((staff, index) => (
                <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/30">
                  <td className="py-4 px-4 text-white font-medium">{staff.name}</td>
                  <td className="py-4 px-4 text-gray-300">{staff.role}</td>
                  <td className="py-4 px-4 text-right text-white">{staff.sessions}</td>
                  <td className="py-4 px-4 text-right text-green-400 font-medium">
                    ${staff.revenue.toLocaleString()}
                  </td>
                  <td className="py-4 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <i className="ri-star-fill text-yellow-400 text-sm"></i>
                      <span className="text-white font-medium">{staff.rating}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      staff.rating >= 4.8 ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                      staff.rating >= 4.5 ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                      'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                      {staff.rating >= 4.8 ? 'Excellent' : staff.rating >= 4.5 ? 'Good' : 'Average'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Staff Schedule Coverage */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">Weekly Schedule Coverage</h3>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={staffScheduleData}>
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

        {/* Staff Utilization */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">Staff Utilization Rate</h3>
          
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={staffUtilizationData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  startAngle={90}
                  endAngle={450}
                >
                  {staffUtilizationData.map((entry, index) => (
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

          <div className="text-center mt-4">
            <div className="text-3xl font-black text-white">85%</div>
            <div className="text-gray-400 text-sm">Average utilization</div>
          </div>
        </motion.div>
      </div>

      {/* Salary Breakdown */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Salary & Compensation Breakdown</h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            {salaryBreakdownData.map((category, index) => (
              <div key={index} className="bg-gray-800/30 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white font-medium">{category.category}</span>
                  <span className="text-green-400 font-bold">${category.amount.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between text-sm text-gray-400">
                  <span>{category.count} staff members</span>
                  <span>Avg: ${category.avgSalary.toLocaleString()}</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2 mt-3">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${(category.amount / 491300) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salaryBreakdownData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis type="number" stroke="#9ca3af" tickFormatter={(value) => `$${value/1000}k`} />
                <YAxis dataKey="category" type="category" stroke="#9ca3af" width={120} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                  formatter={(value: number) => [`$${value.toLocaleString()}`, 'Total']}
                />
                <Bar dataKey="amount" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.div>

      {/* Training Progress */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Staff Training Progress</h3>
        
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trainingProgressData}>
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
              <Line
                type="monotone"
                dataKey="completed"
                stroke="#10b981"
                strokeWidth={3}
                name="Completed"
                dot={{ fill: '#10b981', strokeWidth: 2, r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="pending"
                stroke="#f59e0b"
                strokeWidth={3}
                name="Pending"
                dot={{ fill: '#f59e0b', strokeWidth: 2, r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    </div>
  );
}