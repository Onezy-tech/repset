'use client';

import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, AreaChart, Area } from 'recharts';

interface OperationalAnalyticsProps {
  dateRange: string;
  compact?: boolean;
}

export default function OperationalAnalytics({ dateRange, compact = false }: OperationalAnalyticsProps) {
  const capacityData = [
    { time: '6AM', capacity: 78, peak: 150, utilization: 52 },
    { time: '7AM', capacity: 92, peak: 150, utilization: 61 },
    { time: '8AM', capacity: 124, peak: 150, utilization: 83 },
    { time: '9AM', capacity: 108, peak: 150, utilization: 72 },
    { time: '10AM', capacity: 89, peak: 150, utilization: 59 },
    { time: '11AM', capacity: 67, peak: 150, utilization: 45 },
    { time: '12PM', capacity: 145, peak: 150, utilization: 97 },
    { time: '1PM', capacity: 134, peak: 150, utilization: 89 },
    { time: '2PM', capacity: 98, peak: 150, utilization: 65 },
    { time: '3PM', capacity: 76, peak: 150, utilization: 51 },
    { time: '4PM', capacity: 112, peak: 150, utilization: 75 },
    { time: '5PM', capacity: 138, peak: 150, utilization: 92 },
    { time: '6PM', capacity: 150, peak: 150, utilization: 100 },
    { time: '7PM', capacity: 147, peak: 150, utilization: 98 },
    { time: '8PM', capacity: 129, peak: 150, utilization: 86 },
    { time: '9PM', capacity: 95, peak: 150, utilization: 63 },
  ];

  const equipmentUsageData = [
    { equipment: 'Treadmills', usage: 87, available: 12, maintenance: 1 },
    { equipment: 'Ellipticals', usage: 76, available: 8, maintenance: 0 },
    { equipment: 'Bikes', usage: 92, available: 15, maintenance: 2 },
    { equipment: 'Weight Machines', usage: 68, available: 25, maintenance: 3 },
    { equipment: 'Free Weights', usage: 94, available: 0, maintenance: 1 },
    { equipment: 'Functional Trainers', usage: 73, available: 6, maintenance: 1 },
  ];

  const maintenanceData = [
    { month: 'Jan', scheduled: 45, emergency: 12, cost: 8450 },
    { month: 'Feb', scheduled: 38, emergency: 15, cost: 9230 },
    { month: 'Mar', scheduled: 52, emergency: 8, cost: 7890 },
    { month: 'Apr', scheduled: 41, emergency: 11, cost: 8670 },
    { month: 'May', scheduled: 49, emergency: 6, cost: 7250 },
    { month: 'Jun', scheduled: 47, emergency: 9, cost: 8120 },
  ];

  const energyConsumptionData = [
    { day: 'Mon', electricity: 2340, water: 1250, gas: 890 },
    { day: 'Tue', electricity: 2420, water: 1340, gas: 920 },
    { day: 'Wed', electricity: 2380, water: 1290, gas: 910 },
    { day: 'Thu', electricity: 2450, water: 1380, gas: 940 },
    { day: 'Fri', electricity: 2520, water: 1420, gas: 980 },
    { day: 'Sat', electricity: 2780, water: 1680, gas: 1120 },
    { day: 'Sun', electricity: 2190, water: 1180, gas: 850 },
  ];

  const classAttendanceData = [
    { class: 'Yoga', capacity: 25, attended: 23, waitlist: 8 },
    { class: 'HIIT', capacity: 20, attended: 20, waitlist: 12 },
    { class: 'Spin', capacity: 30, attended: 28, waitlist: 15 },
    { class: 'Zumba', capacity: 35, attended: 31, waitlist: 6 },
    { class: 'Pilates', capacity: 20, attended: 18, waitlist: 4 },
    { class: 'Boxing', capacity: 15, attended: 15, waitlist: 18 },
  ];

  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-white mb-1">Capacity Utilization</h3>
            <p className="text-gray-400 text-sm">Peak hours analysis</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-white">84%</div>
            <div className="text-yellow-400 text-sm">Average utilization</div>
          </div>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={capacityData}>
              <defs>
                <linearGradient id="capacityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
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
                formatter={(value: number) => [value, 'People']}
              />
              <Area
                type="monotone"
                dataKey="capacity"
                stroke="#f59e0b"
                strokeWidth={3}
                fill="url(#capacityGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Capacity Utilization */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-bold text-white mb-1">Hourly Capacity Utilization</h3>
            <p className="text-gray-400 text-sm">Peak hours and capacity management</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-black text-white">84%</div>
            <div className="text-yellow-400 text-sm">Average utilization</div>
          </div>
        </div>

        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={capacityData}>
              <defs>
                <linearGradient id="capacityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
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
                formatter={(value: number, name: string) => [
                  name === 'utilization' ? `${value}%` : value,
                  name === 'capacity' ? 'Current' : name === 'peak' ? 'Max Capacity' : 'Utilization'
                ]}
              />
              <Area
                type="monotone"
                dataKey="capacity"
                stroke="#f59e0b"
                strokeWidth={3}
                fill="url(#capacityGradient)"
              />
              <Line
                type="monotone"
                dataKey="peak"
                stroke="#ef4444"
                strokeDasharray="5 5"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Equipment Usage */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Equipment Usage & Availability</h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            {equipmentUsageData.map((equipment, index) => (
              <div key={index} className="bg-gray-800/30 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white font-medium">{equipment.equipment}</span>
                  <span className="text-green-400 text-sm">{equipment.usage}% usage</span>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-gray-300">Available: {equipment.available}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                    <span className="text-gray-300">Maintenance: {equipment.maintenance}</span>
                  </div>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2 mt-3">
                  <div 
                    className="bg-gradient-to-r from-green-500 to-yellow-500 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${equipment.usage}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={equipmentUsageData} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis type="number" stroke="#9ca3af" />
                <YAxis dataKey="equipment" type="category" stroke="#9ca3af" width={100} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                  formatter={(value: number) => [`${value}%`, 'Usage']}
                />
                <Bar dataKey="usage" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Maintenance Tracking */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">Maintenance Overview</h3>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={maintenanceData}>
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
                <Bar dataKey="scheduled" fill="#3b82f6" name="Scheduled" />
                <Bar dataKey="emergency" fill="#ef4444" name="Emergency" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Energy Consumption */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
        >
          <h3 className="text-xl font-bold text-white mb-6">Energy Consumption</h3>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={energyConsumptionData}>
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
                <Line type="monotone" dataKey="electricity" stroke="#f59e0b" strokeWidth={2} name="Electricity (kWh)" />
                <Line type="monotone" dataKey="water" stroke="#3b82f6" strokeWidth={2} name="Water (gal)" />
                <Line type="monotone" dataKey="gas" stroke="#10b981" strokeWidth={2} name="Gas (therms)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Class Attendance */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
        className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
      >
        <h3 className="text-xl font-bold text-white mb-6">Class Attendance & Capacity</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-300 font-medium">Class Type</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Capacity</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Attended</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Utilization</th>
                <th className="text-right py-3 px-4 text-gray-300 font-medium">Waitlist</th>
                <th className="text-center py-3 px-4 text-gray-300 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {classAttendanceData.map((classItem, index) => {
                const utilization = (classItem.attended / classItem.capacity) * 100;
                return (
                  <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/30">
                    <td className="py-4 px-4 text-white font-medium">{classItem.class}</td>
                    <td className="py-4 px-4 text-right text-gray-300">{classItem.capacity}</td>
                    <td className="py-4 px-4 text-right text-white font-medium">{classItem.attended}</td>
                    <td className="py-4 px-4 text-right">
                      <span className={`font-medium ${
                        utilization >= 90 ? 'text-red-400' :
                        utilization >= 75 ? 'text-yellow-400' :
                        'text-green-400'
                      }`}>
                        {utilization.toFixed(0)}%
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right text-gray-300">{classItem.waitlist}</td>
                    <td className="py-4 px-4 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        utilization >= 95 ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                        utilization >= 85 ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                        'bg-green-500/10 text-green-400 border border-green-500/20'
                      }`}>
                        {utilization >= 95 ? 'Full' : utilization >= 85 ? 'High' : 'Good'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}