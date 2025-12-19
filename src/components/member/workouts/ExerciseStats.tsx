'use client';

import { motion } from 'framer-motion';

interface Exercise {
  calories: number;
  difficulty: string;
  muscleGroup: string;
  equipment: string;
}

interface ExerciseStatsProps {
  exercise: Exercise;
}

const stats = [
  {
    id: 1,
    title: 'Calories Burned',
    value: (exercise: Exercise) => `${exercise.calories}`,
    unit: 'cal',
    icon: 'ri-fire-line',
    color: 'orange'
  },
  {
    id: 2,
    title: 'Times Completed',
    value: () => '23',
    unit: 'times',
    icon: 'ri-repeat-line',
    color: 'green'
  },
  {
    id: 3,
    title: 'Personal Best',
    value: () => '15',
    unit: 'reps',
    icon: 'ri-trophy-line',
    color: 'yellow'
  },
  {
    id: 4,
    title: 'Last Performed',
    value: () => '2',
    unit: 'days ago',
    icon: 'ri-calendar-line',
    color: 'blue'
  }
];

const colorClasses = {
  orange: {
    bg: 'from-orange-600/10 to-orange-800/10',
    border: 'border-orange-600/20',
    icon: 'text-orange-400',
    iconBg: 'bg-orange-600/20'
  },
  green: {
    bg: 'from-green-600/10 to-green-800/10',
    border: 'border-green-600/20',
    icon: 'text-green-400',
    iconBg: 'bg-green-600/20'
  },
  yellow: {
    bg: 'from-yellow-600/10 to-yellow-800/10',
    border: 'border-yellow-600/20',
    icon: 'text-yellow-400',
    iconBg: 'bg-yellow-600/20'
  },
  blue: {
    bg: 'from-blue-600/10 to-blue-800/10',
    border: 'border-blue-600/20',
    icon: 'text-blue-400',
    iconBg: 'bg-blue-600/20'
  }
};

export default function ExerciseStats({ exercise }: ExerciseStatsProps) {
  return (
    <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
      <h3 className="text-white font-bold text-lg mb-6">Exercise Stats</h3>
      
      <div className="space-y-4">
        {stats.map((stat, index) => {
          const colors = colorClasses[stat.color as keyof typeof colorClasses];
          
          return (
            <motion.div
              key={stat.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ 
                scale: 1.02,
                transition: { duration: 0.2 }
              }}
              className={`bg-gradient-to-r ${colors.bg} backdrop-blur-xl border ${colors.border} rounded-lg p-4 hover:shadow-lg transition-all duration-300 cursor-pointer group`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 ${colors.iconBg} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                  <motion.i
                    className={`${stat.icon} ${colors.icon} text-xl`}
                    whileHover={{ rotate: 360 }}
                    transition={{ duration: 0.6 }}
                  ></motion.i>
                </div>
                
                <div className="flex-1">
                  <div className="text-gray-400 text-sm font-medium mb-1">
                    {stat.title}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-white text-xl font-bold">
                      {stat.value(exercise)}
                    </span>
                    <span className={`text-sm font-medium ${colors.icon}`}>
                      {stat.unit}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Progress Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-6 pt-6 border-t border-gray-800/50"
      >
        <h4 className="text-white font-semibold mb-4">Weekly Progress</h4>
        <div className="space-y-3">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => {
            const progress = Math.random() * 100;
            return (
              <div key={day} className="flex items-center gap-3">
                <span className="text-gray-400 text-sm w-8">{day}</span>
                <div className="flex-1 bg-gray-800/50 rounded-full h-2 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ delay: 0.7 + index * 0.1, duration: 0.8 }}
                    className="h-full bg-gradient-to-r from-red-500 to-red-600 rounded-full"
                  />
                </div>
                <span className="text-white text-sm w-12 text-right">
                  {Math.round(progress)}%
                </span>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
