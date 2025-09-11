
'use client';

import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

const weeklyData = [
  { day: 'Mon', classes: 4, members: 28, rating: 4.6 },
  { day: 'Tue', classes: 6, members: 35, rating: 4.7 },
  { day: 'Wed', classes: 5, members: 32, rating: 4.8 },
  { day: 'Thu', classes: 7, members: 42, rating: 4.9 },
  { day: 'Fri', classes: 6, members: 38, rating: 4.8 },
  { day: 'Sat', classes: 8, members: 45, rating: 4.9 },
  { day: 'Sun', classes: 5, members: 30, rating: 4.7 }
];

const achievements = [
  {
    title: "Class Master",
    description: "Completed 50+ classes this month",
    icon: "ri-trophy-line",
    color: "yellow",
    progress: 100
  },
  {
    title: "Member Favorite",
    description: "4.8+ average rating",
    icon: "ri-heart-line",
    color: "red",
    progress: 96
  },
  {
    title: "Attendance Pro",
    description: "Perfect attendance streak",
    icon: "ri-calendar-check-line",
    color: "green",
    progress: 100
  }
];

export default function PerformanceMetrics() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6"
    >
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white mb-2">Performance Overview</h2>
        <p className="text-gray-400 text-sm">Your weekly performance metrics</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Performance Chart */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">Weekly Activity</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyData}>
                <XAxis 
                  dataKey="day" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9CA3AF', fontSize: 12 }}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9CA3AF', fontSize: 12 }}
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#F3F4F6'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="classes" 
                  stroke="#3B82F6" 
                  strokeWidth={2}
                  dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                  name="Classes"
                />
                <Line 
                  type="monotone" 
                  dataKey="members" 
                  stroke="#10B981" 
                  strokeWidth={2}
                  dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
                  name="Members"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Achievements */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">Recent Achievements</h3>
          <div className="space-y-4">
            {achievements.map((achievement, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/50"
              >
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    achievement.color === 'yellow' ? 'bg-yellow-500/10 text-yellow-400' :
                    achievement.color === 'red' ? 'bg-red-500/10 text-red-400' :
                    'bg-green-500/10 text-green-400'
                  }`}>
                    <i className={`${achievement.icon} text-xl`}></i>
                  </div>
                  
                  <div className="flex-1">
                    <h4 className="font-semibold text-white mb-1">{achievement.title}</h4>
                    <p className="text-gray-400 text-sm mb-3">{achievement.description}</p>
                    
                    <div className="w-full bg-gray-700/50 rounded-full h-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${achievement.progress}%` }}
                        transition={{ duration: 1, delay: index * 0.2 }}
                        className={`h-2 rounded-full ${
                          achievement.color === 'yellow' ? 'bg-yellow-500' :
                          achievement.color === 'red' ? 'bg-red-500' :
                          'bg-green-500'
                        }`}
                      />
                    </div>
                    <div className="text-xs text-gray-400 mt-1">{achievement.progress}% Complete</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
