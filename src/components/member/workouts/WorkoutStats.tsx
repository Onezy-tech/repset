'use client';

import { motion } from 'framer-motion';

const stats = [
  {
    id: 1,
    title: 'Total Exercises',
    value: '1,600',
    change: '+12%',
    changeType: 'positive',
    icon: 'ri-dumbbell-line',
    color: 'blue'
  },
  {
    id: 2,
    title: 'Workouts This Week',
    value: '5',
    change: '+25%',
    changeType: 'positive',
    icon: 'ri-calendar-check-line',
    color: 'green'
  },
  {
    id: 3,
    title: 'Calories Burned',
    value: '2,450',
    change: '+8%',
    changeType: 'positive',
    icon: 'ri-fire-line',
    color: 'orange'
  },
  {
    id: 4,
    title: 'Personal Records',
    value: '18',
    change: '+3',
    changeType: 'positive',
    icon: 'ri-trophy-line',
    color: 'yellow'
  }
];

const colorClasses = {
  blue: {
    bg: 'from-blue-600/10 to-blue-800/10',
    border: 'border-blue-600/20',
    icon: 'text-blue-400',
    iconBg: 'bg-blue-600/20'
  },
  green: {
    bg: 'from-green-600/10 to-green-800/10',
    border: 'border-green-600/20',
    icon: 'text-green-400',
    iconBg: 'bg-green-600/20'
  },
  orange: {
    bg: 'from-orange-600/10 to-orange-800/10',
    border: 'border-orange-600/20',
    icon: 'text-orange-400',
    iconBg: 'bg-orange-600/20'
  },
  yellow: {
    bg: 'from-yellow-600/10 to-yellow-800/10',
    border: 'border-yellow-600/20',
    icon: 'text-yellow-400',
    iconBg: 'bg-yellow-600/20'
  }
};

export default function WorkoutStats() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, index) => {
        const colors = colorClasses[stat.color as keyof typeof colorClasses];
        
        return (
          <motion.div
            key={stat.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ 
              scale: 1.02,
              y: -2,
              transition: { duration: 0.2 }
            }}
            className={`bg-gradient-to-br ${colors.bg} backdrop-blur-xl border ${colors.border} rounded-xl p-6 hover:shadow-lg transition-all duration-300 cursor-pointer group`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 ${colors.iconBg} rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                <motion.i
                  className={`${stat.icon} ${colors.icon} text-xl`}
                  whileHover={{ rotate: 360 }}
                  transition={{ duration: 0.6 }}
                ></motion.i>
              </div>
              <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                stat.changeType === 'positive' 
                  ? 'bg-green-500/20 text-green-400' 
                  : 'bg-red-500/20 text-red-400'
              }`}>
                <motion.i
                  className={`${stat.changeType === 'positive' ? 'ri-arrow-up-line' : 'ri-arrow-down-line'} text-xs`}
                  animate={{ y: [0, -2, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                ></motion.i>
                {stat.change}
              </div>
            </div>
            
            <div>
              <div className="text-2xl font-bold text-white mb-1 group-hover:text-opacity-90 transition-all duration-300">
                {stat.value}
              </div>
              <div className="text-gray-400 text-sm font-medium">
                {stat.title}
              </div>
            </div>

            {/* Animated bottom border */}
            <motion.div
              className={`h-0.5 bg-gradient-to-r ${colors.bg} mt-4 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
              initial={{ scaleX: 0 }}
              whileHover={{ scaleX: 1 }}
              transition={{ duration: 0.3 }}
            />
          </motion.div>
        );
      })}
    </div>
  );
}
