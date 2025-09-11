'use client';

import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

interface EquipmentAnalyticsProps {
  dateRange: string;
}

export default function EquipmentAnalytics({ dateRange }: EquipmentAnalyticsProps) {
  const equipmentUsageData = [
    { equipment: 'Treadmills', usage: 87, capacity: 12, hours: 1248, revenue: 0 },
    { equipment: 'Ellipticals', usage: 76, capacity: 8, hours: 912, revenue: 0 },
    { equipment: 'Exercise Bikes', usage: 92, capacity: 15, hours: 1656, revenue: 0 },
    { equipment: 'Weight Machines', usage: 68, capacity: 25, hours: 2040, revenue: 0 },
    { equipment: 'Free Weights', usage: 94, capacity: 0, hours: 0, revenue: 0 },
    { equipment: 'Functional Trainers', usage: 73, capacity: 6, hours: 525, revenue: 0 },
    { equipment: 'Smith Machines', usage: 85, capacity: 4, hours: 408, revenue: 0 },
    { equipment: 'Cable Machines', usage: 79, capacity: 8, hours: 758, revenue: 0 },
  ];

  const maintenanceScheduleData = [
    { month: 'Jan', scheduled: 45, emergency: 12, cost: 8450 },
    { month: 'Feb', scheduled: 38, emergency: 15, cost: 9230 },
    { month: 'Mar', scheduled: 52, emergency: 8, cost: 7890 },
    { month: 'Apr', scheduled: 41, emergency: 11, cost: 8670 },
    { month: 'May', scheduled: 49, emergency: 6, cost: 7250 },
    { month: 'Jun', scheduled: 47, emergency: 9, cost: 8120 },
  ];

  const equipmentAgeData = [
    { name: '0-1 Years', value: 25, color: '#10b981' },
    { name: '1-3 Years', value: 35, color: '#3b82f6' },
    { name: '3-5 Years', value: 28, color: '#f59e0b' },
    { name: '5+ Years', value: 12, color: '#ef4444' },
  ];

  const downtimeData = [
    { week: 'Week 1', planned: 4, unplanned: 2, total: 6 },
    { week: 'Week 2', planned: 6, unplanned: 1, total: 7 },
    { week: 'Week 3', planned: 3, unplanned: 4, total: 7 },
    { week: 'Week 4', planned: 5, unplanned: 3, total: 8 },
  ];

  const replacementScheduleData = [
    { equipment: 'Treadmill #3', age: '6 years', condition: 'Poor', priority: 'High', cost: 4500 },
    { equipment: 'Elliptical #7', age: '4 years', condition: 'Fair', priority: 'Medium', cost: 3200 },
    { equipment: 'Weight Stack #12', age: '5 years', condition: 'Good', priority: 'Low', cost: 2800 },
    { equipment: 'Exercise Bike #15', age: '7 years', condition: 'Poor', priority: 'High', cost: 2400 },
    { equipment: 'Cable Machine #4', age: '3 years', condition: 'Good', priority: 'Low', cost: 5600 },
  ];

  const utilizationMetrics = [
    { metric: 'Peak Usage Hours', value: '6-8 PM', description: 'Highest equipment utilization' },
    { metric: 'Average Session Time', value: '42 mins', description: 'Per equipment usage' },
    { metric: 'Equipment Turnover', value: '3.2x/day', description: 'Average daily usage cycles' },
    { metric: 'Maintenance Efficiency', value: '94%', description: 'Scheduled vs unplanned ratio' },
  ];

  return (
    <div className="space-y-6">
      {/* Equipment Utilization Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Equipment Utilization Dashboard</h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {utilizationMetrics.map((metric, index) => (
            <div key={index} className="bg-gray-800/30 rounded-lg p-4">
              <div className="text-2xl font-bold text-white mb-1">{metric.value}</div>
              <div className="text-gray-300 font-medium mb-1">{metric.metric}</div>
              <div className="text-gray-500 text-xs">{metric.description}</div>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Equipment</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Usage %</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Capacity</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Hours/Month</th>
                <th className="text-center py-3 px-4 text-gray-300 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {equipmentUsageData.map((equipment, index) => (
                <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/30">
                  <td className="py-4 px-4 text-white font-medium">{equipment.equipment}</td>
                  <td className="py-4 px-4 text-right">
                    <span className={`font-medium ${
                      equipment.usage >= 90 ? 'text-red-400' :
                      equipment.usage >= 75 ? 'text-yellow-400' :
                      'text-green-400'
                    }`}>
                      {equipment.usage}%
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right text-gray-300">{equipment.capacity || 'N/A'}</td>
                  <td className="py-4 px-4 text-right text-gray-300">{equipment.hours}</td>
                  <td className="py-4 px-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      equipment.usage >= 90 ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                      equipment.usage >= 75 ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                      'bg-green-500/10 text-green-400 border border-green-500/20'
                    }`}>
                      {equipment.usage >= 90 ? 'High Load' : equipment.usage >= 75 ? 'Moderate' : 'Good'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Maintenance Costs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">Maintenance Costs & Schedule</h3>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={maintenanceScheduleData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="month" stroke="#9ca3af" />
                <YAxis yAxisId="left" stroke="#9ca3af" />
                <YAxis yAxisId="right" orientation="right" stroke="#9ca3af" tickFormatter={(value) => `$${value}`} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                />
                <Bar yAxisId="left" dataKey="scheduled" fill="#3b82f6" name="Scheduled" />
                <Bar yAxisId="left" dataKey="emergency" fill="#ef4444" name="Emergency" />
                <Line yAxisId="right" type="monotone" dataKey="cost" stroke="#10b981" strokeWidth={2} name="Cost" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Equipment Age Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">Equipment Age Distribution</h3>
          
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={equipmentAgeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {equipmentAgeData.map((entry, index) => (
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
            {equipmentAgeData.map((age, index) => (
              <div key={index} className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: age.color }}
                ></div>
                <div className="text-sm">
                  <div className="text-gray-300">{age.name}</div>
                  <div className="text-gray-500">{age.value}%</div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Equipment Downtime */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Equipment Downtime Analysis</h3>
        
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={downtimeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="week" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#fff'
                }}
                formatter={(value: number) => [`${value} hours`, '']}
              />
              <Bar dataKey="planned" fill="#3b82f6" name="Planned Downtime" />
              <Bar dataKey="unplanned" fill="#ef4444" name="Unplanned Downtime" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Equipment Replacement Schedule */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Equipment Replacement Schedule</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Equipment</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Age</th>
                <th className="text-center py-3 px-4 text-gray-300 font-medium">Condition</th>
                <th className="text-center py-3 px-4 text-gray-300 font-medium">Priority</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Est. Cost</th>
              </tr>
            </thead>
            <tbody>
              {replacementScheduleData.map((item, index) => (
                <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/30">
                  <td className="py-4 px-4 text-white font-medium">{item.equipment}</td>
                  <td className="py-4 px-4 text-right text-gray-300">{item.age}</td>
                  <td className="py-4 px-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      item.condition === 'Poor' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                      item.condition === 'Fair' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                      'bg-green-500/10 text-green-400 border border-green-500/20'
                    }`}>
                      {item.condition}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      item.priority === 'High' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                      item.priority === 'Medium' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                      'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                    }`}>
                      {item.priority}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right text-white font-medium">
                    ${item.cost.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}