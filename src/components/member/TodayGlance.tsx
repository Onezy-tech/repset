'use client';

import { motion } from 'framer-motion';

interface TodayData {
  workoutDone: boolean;
  planProgress: number;
  calories: number;
  water: number;
  nextClass?: {
    name: string;
    time: string;
    trainer: string;
  };
  streak: number;
}

interface TodayGlanceProps {
  data: TodayData | null;
  isLoading?: boolean;
}

const StatsCard = ({ 
  icon, 
  label, 
  value, 
  unit, 
  color = 'red',
  delay = 0
}: {
  icon: string;
  label: string;
  value: string | number;
  unit?: string;
  color?: 'red' | 'blue' | 'green' | 'yellow';
  delay?: number;
}) => {
  const colorClasses = {
    red: 'text-red-400 bg-red-400/10',
    blue: 'text-blue-400 bg-blue-400/10',
    green: 'text-green-400 bg-green-400/10',
    yellow: 'text-yellow-400 bg-yellow-400/10'
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-gray-800/50 p-4 rounded-lg border border-gray-700"
    >
      <div className="flex items-center space-x-3">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          <i className={`${icon} text-lg`}></i>
        </div>
        <div>
          <p className="text-gray-400 text-xs">{label}</p>
          <p className="text-white font-semibold">
            {value} {unit && <span className="text-gray-400 text-sm">{unit}</span>}
          </p>
        </div>
      </div>
    </motion.div>
  );
};

export default function TodayGlance({ data, isLoading = false }: TodayGlanceProps) {
  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-700 rounded w-1/3"></div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 bg-gray-700 rounded"></div>
            ))}
          </div>
          <div className="h-24 bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="text-center py-8">
          <i className="ri-calendar-todo-line text-gray-600 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-gray-400 mb-2">No Data Available</h3>
          <p className="text-gray-500">Start tracking your daily activities</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800">
      {/* Header */}
      <div className="border-b border-gray-800 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <i className="ri-calendar-todo-line text-red-400 text-2xl"></i>
            <div>
              <h2 className="text-xl font-bold text-white">Today at a Glance</h2>
              <p className="text-sm text-gray-400">Your daily fitness summary</p>
            </div>
          </div>
          {data.streak > 0 && (
            <div className="flex items-center space-x-2 px-3 py-1 bg-red-600/10 rounded-lg">
              <i className="ri-fire-line text-red-400"></i>
              <span className="text-red-400 font-semibold">{data.streak} day streak</span>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6">
        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            icon="ri-checkbox-circle-line"
            label="Workout Status"
            value={data.workoutDone ? "Completed" : "Pending"}
            color={data.workoutDone ? "green" : "yellow"}
            delay={0.1}
          />
          <StatsCard
            icon="ri-progress-4-line"
            label="Plan Progress"
            value={data.planProgress}
            unit="%"
            color="blue"
            delay={0.2}
          />
          <StatsCard
            icon="ri-fire-line"
            label="Calories Burned"
            value={data.calories}
            unit="kcal"
            color="red"
            delay={0.3}
          />
          <StatsCard
            icon="ri-drop-line"
            label="Water Intake"
            value={data.water}
            unit="L"
            color="blue"
            delay={0.4}
          />
        </div>

        {/* Next Class Section */}
        {data.nextClass && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-gradient-to-r from-red-600/10 to-red-800/10 p-4 rounded-lg border border-red-800/20"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-red-600/20 rounded-lg">
                  <i className="ri-time-line text-red-400 text-xl"></i>
                </div>
                <div>
                  <h4 className="text-white font-semibold">Next Class</h4>
                  <p className="text-red-400 font-semibold">{data.nextClass.name}</p>
                  <p className="text-gray-400 text-sm">
                    {data.nextClass.time} • {data.nextClass.trainer}
                  </p>
                </div>
              </div>
              <button className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-sm font-medium">
                Join Now
              </button>
            </div>
          </motion.div>
        )}

        {/* Workout Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-gray-800/50 p-4 rounded-lg border border-gray-700"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`p-3 rounded-lg ${data.workoutDone ? 'bg-green-600/20' : 'bg-yellow-600/20'}`}>
                <i className={`${data.workoutDone ? 'ri-medal-line' : 'ri-alarm-line'} text-xl ${data.workoutDone ? 'text-green-400' : 'text-yellow-400'}`}></i>
              </div>
              <div>
                <h4 className="text-white font-semibold">
                  {data.workoutDone ? 'Great job! Workout completed' : 'Time to work out!'}
                </h4>
                <p className="text-gray-400 text-sm">
                  {data.workoutDone 
                    ? 'You\'ve completed your daily workout routine' 
                    : 'Don\'t forget to complete your workout today'
                  }
                </p>
              </div>
            </div>
            {!data.workoutDone && (
              <button className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors text-sm font-medium">
                Start Workout
              </button>
            )}
          </div>
        </motion.div>

        {/* Plan Progress Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="space-y-3"
        >
          <div className="flex justify-between items-center">
            <h4 className="text-white font-semibold">Today's Plan Progress</h4>
            <span className="text-red-400 font-semibold">{data.planProgress}%</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-3">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${data.planProgress}%` }}
              transition={{ duration: 1, delay: 0.8 }}
              className="bg-gradient-to-r from-red-600 to-red-500 h-3 rounded-full"
            ></motion.div>
          </div>
          <p className="text-gray-400 text-sm">
            Keep going! You're doing great today.
          </p>
        </motion.div>
      </div>
    </div>
  );
}