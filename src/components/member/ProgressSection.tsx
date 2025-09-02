'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';

interface ProgressData {
  measurements: {
    weight: { current: number; previous: number; unit: string };
    bodyFat: { current: number; previous: number; unit: string };
    muscle: { current: number; previous: number; unit: string };
    height: { current: number; previous: number; unit: string };
  };
  workouts: {
    thisWeek: number;
    lastWeek: number;
    total: number;
  };
  goals: Array<{
    id: string;
    name: string;
    target: number;
    current: number;
    unit: string;
    deadline: string;
    type: 'weight' | 'strength' | 'endurance' | 'other';
  }>;
  achievements: Array<{
    id: string;
    title: string;
    description: string;
    date: string;
    icon: string;
  }>;
}

interface ProgressSectionProps {
  data: ProgressData | null;
  isLoading?: boolean;
  onAddMeasurement: () => void;
  onAddWorkout: () => void;
  onAddDiet: () => void;
}

const ProgressCard = ({ 
  title, 
  value, 
  unit, 
  change, 
  icon, 
  color = 'red',
  delay = 0
}: {
  title: string;
  value: number;
  unit: string;
  change: number;
  icon: string;
  color?: 'red' | 'blue' | 'green' | 'yellow';
  delay?: number;
}) => {
  const colorClasses = {
    red: 'text-red-400 bg-red-400/10',
    blue: 'text-blue-400 bg-blue-400/10',
    green: 'text-green-400 bg-green-400/10',
    yellow: 'text-yellow-400 bg-yellow-400/10'
  };

  const isPositive = change > 0;
  const isNegative = change < 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-gray-800/50 p-4 rounded-lg border border-gray-700"
    >
      <div className="flex items-center justify-between mb-3">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          <i className={`${icon} text-lg`}></i>
        </div>
        <div className={`text-xs px-2 py-1 rounded-full ${
          isPositive ? 'bg-green-600/20 text-green-400' : 
          isNegative ? 'bg-red-600/20 text-red-400' : 
          'bg-gray-600/20 text-gray-400'
        }`}>
          {change > 0 ? '+' : ''}{change}{unit}
        </div>
      </div>
      <div>
        <p className="text-gray-400 text-xs mb-1">{title}</p>
        <p className="text-white text-2xl font-bold">
          {value}<span className="text-gray-400 text-sm ml-1">{unit}</span>
        </p>
      </div>
    </motion.div>
  );
};

const GoalCard = ({ goal, delay = 0 }: { goal: any; delay?: number }) => {
  const progress = (goal.current / goal.target) * 100;
  const isComplete = progress >= 100;

  const getGoalColor = (type: string) => {
    switch (type) {
      case 'weight': return 'from-blue-600 to-blue-500';
      case 'strength': return 'from-red-600 to-red-500';
      case 'endurance': return 'from-green-600 to-green-500';
      default: return 'from-purple-600 to-purple-500';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-gray-800/50 p-4 rounded-lg border border-gray-700"
    >
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-white font-semibold">{goal.name}</h4>
        {isComplete && (
          <div className="px-2 py-1 bg-green-600/20 text-green-400 text-xs rounded-full">
            Complete
          </div>
        )}
      </div>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Progress</span>
          <span className="text-white">{goal.current} / {goal.target} {goal.unit}</span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-2">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(progress, 100)}%` }}
            transition={{ duration: 1, delay: delay + 0.2 }}
            className={`h-2 rounded-full bg-gradient-to-r ${getGoalColor(goal.type)}`}
          ></motion.div>
        </div>
        <div className="flex justify-between text-xs text-gray-400">
          <span>{Math.round(progress)}% complete</span>
          <span>Due: {new Date(goal.deadline).toLocaleDateString()}</span>
        </div>
      </div>
    </motion.div>
  );
};

export default function ProgressSection({ 
  data, 
  isLoading = false,
  onAddMeasurement,
  onAddWorkout,
  onAddDiet
}: ProgressSectionProps) {
  const [activeTab, setActiveTab] = useState<'measurements' | 'workouts' | 'diet'>('measurements');

  const workoutData = [
    {
      id: 'push',
      name: 'Push Day',
      status: 'IN PROGRESS',
      progress: 'v2.1',
      exercises: '5/8 exercises',
      lastWorkout: '2 days ago',
      completion: 63,
      exercises_list: ['Bench Press', 'Shoulder Press', 'Tricep Dips', 'Push-ups']
    },
    {
      id: 'pull',
      name: 'Pull Day',
      status: 'COMPLETED',
      progress: 'v1.5',
      exercises: '6/6 exercises',
      lastWorkout: '1 week ago',
      completion: 100,
      exercises_list: ['Pull-ups', 'Rows', 'Lat Pulldown', 'Bicep Curls', 'Deadlifts', 'Calf Raises']
    },
    {
      id: 'leg',
      name: 'Leg Day',
      status: 'PENDING',
      progress: 'v1.0',
      exercises: '0/10 exercises',
      lastWorkout: 'Never',
      completion: 0,
      exercises_list: ['Squats', 'Deadlifts', 'Leg Press', 'Calf Raises']
    }
  ];

  const dietData = {
    planName: 'High Protein',
    goal: 'MUSCLE GAIN',
    totalCalories: 1890,
    completedMeals: 3,
    totalMeals: 4,
    dailyProgress: 76,
    meals: [
      { name: 'Breakfast', calories: 420, completed: true },
      { name: 'Mid-Morning', calories: 200, completed: true },
      { name: 'Lunch', calories: 650, completed: true },
      { name: 'Evening Snack', calories: 300, completed: false },
      { name: 'Dinner', calories: 750, completed: false }
    ]
  };

  // Mock chart data points for weight progress
  const weightChartData = [
    { month: 'Jan 1', value: 78 },
    { month: 'Jan 15', value: 77 },
    { month: 'Feb 1', value: 76 },
    { month: 'Feb 15', value: 75 },
    { month: 'Mar 1', value: 73 }
  ];

  // Mock chart data points for body fat
  const bodyFatChartData = [
    { month: 'Jan 1', value: 20 },
    { month: 'Jan 15', value: 19 },
    { month: 'Feb 1', value: 18 },
    { month: 'Feb 15', value: 17 },
    { month: 'Mar 1', value: 16.2 }
  ];

  const getTabButton = () => {
    switch (activeTab) {
      case 'measurements':
        return (
          <button 
            onClick={onAddMeasurement}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-sm font-medium"
          >
            <i className="ri-add-line mr-1"></i>
            Add Measurement
          </button>
        );
      case 'workouts':
        return (
          <button 
            onClick={onAddWorkout}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-sm font-medium"
          >
            <i className="ri-add-line mr-1"></i>
            Add Workout
          </button>
        );
      case 'diet':
        return (
          <button 
            onClick={onAddDiet}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-sm font-medium"
          >
            <i className="ri-add-line mr-1"></i>
            Add Diet Plan
          </button>
        );
      default:
        return null;
    }
  };

  const getWorkoutStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'IN PROGRESS':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'PENDING':
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-700 rounded w-1/3"></div>
          <div className="flex space-x-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-8 bg-gray-700 rounded w-20"></div>
            ))}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="text-center py-8">
          <i className="ri-line-chart-line text-gray-600 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-gray-400 mb-2">No Progress Data</h3>
          <p className="text-gray-500">Start tracking your progress today</p>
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
            <div>
              <h2 className="text-xl font-bold text-white">My Progress</h2>
            </div>
          </div>
          <div className="flex space-x-2">
            {getTabButton()}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-800">
        <div className="flex space-x-0">
          {[
            { key: 'measurements', label: 'Measurements', icon: 'ri-ruler-line' },
            { key: 'workouts', label: 'Workouts', icon: 'ri-fitness-line' },
            { key: 'diet', label: 'Diet Plans', icon: 'ri-restaurant-line' }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-2 px-6 py-4 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? 'bg-red-600 text-white'
                  : 'text-gray-400 hover:text-gray-300 hover:bg-gray-800/50'
              }`}
            >
              <i className={tab.icon}></i>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {activeTab === 'measurements' && (
          <div className="space-y-6">
            {/* Weight Progress and Body Fat % Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Weight Progress Chart */}
              <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700">
                <h4 className="text-white font-semibold mb-4">Weight Progress</h4>
                <div className="h-32 bg-gray-900/50 rounded-lg flex items-end justify-center space-x-2 p-4">
                  {weightChartData.map((point, index) => (
                    <div key={index} className="flex flex-col items-center">
                      <div 
                        className="w-6 bg-red-500 rounded-t"
                        style={{ height: `${(point.value / 80) * 100}%` }}
                      ></div>
                      <span className="text-xs text-gray-400 mt-1">{point.month.split(' ')[0]}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Body Fat % Chart */}
              <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700">
                <h4 className="text-white font-semibold mb-4">Body Fat %</h4>
                <div className="h-32 bg-gray-900/50 rounded-lg flex items-end justify-center space-x-2 p-4">
                  {bodyFatChartData.map((point, index) => (
                    <div key={index} className="flex flex-col items-center">
                      <div 
                        className="w-6 bg-purple-500 rounded-t"
                        style={{ height: `${(point.value / 25) * 100}%` }}
                      ></div>
                      <span className="text-xs text-gray-400 mt-1">{point.month.split(' ')[0]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Current Measurements */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700 text-center">
                <div className="text-2xl font-bold text-white">73.0</div>
                <div className="text-gray-400 text-sm">Current Weight</div>
              </div>
              <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700 text-center">
                <div className="text-2xl font-bold text-green-400">-2.0</div>
                <div className="text-gray-400 text-sm">Weight Lost (kg)</div>
              </div>
              <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700 text-center">
                <div className="text-2xl font-bold text-white">16.2</div>
                <div className="text-gray-400 text-sm">Body Fat %</div>
              </div>
              <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700 text-center">
                <div className="text-2xl font-bold text-blue-400">1850</div>
                <div className="text-gray-400 text-sm">BMI Score</div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'workouts' && (
          <div className="space-y-4">
            {workoutData.map((workout, index) => (
              <motion.div
                key={workout.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-gray-800/50 p-4 rounded-lg border border-gray-700"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <h4 className="text-white font-bold text-lg">{workout.name}</h4>
                    <span className={`px-2 py-1 rounded text-xs font-medium border ${getWorkoutStatusColor(workout.status)}`}>
                      {workout.status}
                    </span>
                    <span className="text-gray-400 text-sm">{workout.progress}</span>
                  </div>
                  <div className="flex space-x-2">
                    {workout.status === 'COMPLETED' ? (
                      <>
                        <button className="px-3 py-1 bg-blue-600 text-white rounded text-xs font-medium hover:bg-blue-700 transition-colors">
                          Start
                        </button>
                        <button className="px-3 py-1 bg-gray-600 text-white rounded text-xs font-medium hover:bg-gray-700 transition-colors">
                          View
                        </button>
                      </>
                    ) : workout.status === 'PENDING' ? (
                      <>
                        <button className="px-3 py-1 bg-blue-600 text-white rounded text-xs font-medium hover:bg-blue-700 transition-colors">
                          Start
                        </button>
                        <button className="px-3 py-1 bg-gray-600 text-white rounded text-xs font-medium hover:bg-gray-700 transition-colors">
                          View
                        </button>
                      </>
                    ) : (
                      <>
                        <button className="px-3 py-1 bg-green-600 text-white rounded text-xs font-medium hover:bg-green-700 transition-colors">
                          Continue
                        </button>
                        <button className="px-3 py-1 bg-gray-600 text-white rounded text-xs font-medium hover:bg-gray-700 transition-colors">
                          View
                        </button>
                      </>
                    )}
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-4 text-sm text-gray-400 mb-3">
                  <div>
                    <span className="block">Progress:</span>
                    <span className="text-white">{workout.exercises}</span>
                  </div>
                  <div>
                    <span className="block">Last Workout:</span>
                    <span className="text-white">{workout.lastWorkout}</span>
                  </div>
                  <div>
                    <span className="block">Completion:</span>
                    <span className="text-white">{workout.completion}%</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-gray-700 rounded-full h-2 mb-3">
                  <div
                    className={`h-2 rounded-full ${
                      workout.completion === 100 ? 'bg-green-500' :
                      workout.completion > 0 ? 'bg-blue-500' : 'bg-gray-600'
                    }`}
                    style={{ width: `${workout.completion}%` }}
                  ></div>
                </div>

                {/* Exercise List */}
                <div className="flex flex-wrap gap-2">
                  {workout.exercises_list.map((exercise, i) => (
                    <span key={i} className="px-2 py-1 bg-gray-700 text-gray-300 rounded text-xs">
                      {exercise}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {activeTab === 'diet' && (
          <div className="space-y-6">
            {/* Diet Plan Header */}
            <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <h4 className="text-white font-bold text-lg">{dietData.planName}</h4>
                  <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs font-medium">
                    {dietData.goal}
                  </span>
                  <button className="px-3 py-1 bg-green-600 text-white rounded text-xs font-medium hover:bg-green-700 transition-colors">
                    Mark Complete
                  </button>
                </div>
                <button className="px-3 py-1 bg-gray-600 text-white rounded text-xs font-medium hover:bg-gray-700 transition-colors">
                  View
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{dietData.totalCalories}</div>
                  <div className="text-gray-400 text-sm">of 2500 calories</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-400">{dietData.completedMeals}</div>
                  <div className="text-gray-400 text-sm">of {dietData.totalMeals} meals</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-400">{dietData.dailyProgress}%</div>
                  <div className="text-gray-400 text-sm">Daily Progress</div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-gray-700 rounded-full h-2 mb-4">
                <div
                  className="h-2 rounded-full bg-green-500"
                  style={{ width: `${dietData.dailyProgress}%` }}
                ></div>
              </div>
            </div>

            {/* Today's Meals */}
            <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700">
              <h4 className="text-white font-semibold mb-4">Today's Meals</h4>
              <div className="space-y-3">
                {dietData.meals.map((meal, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-900/50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className={`w-4 h-4 rounded-full ${meal.completed ? 'bg-green-500' : 'bg-gray-600'}`}></div>
                      <div>
                        <h5 className="text-white font-medium">{meal.name}</h5>
                        <p className="text-gray-400 text-sm">{meal.calories} cal</p>
                      </div>
                    </div>
                    {!meal.completed && (
                      <button className="px-3 py-1 bg-green-600 text-white rounded text-xs font-medium hover:bg-green-700 transition-colors">
                        Mark Done
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
