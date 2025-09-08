'use client';

import { useBodyStats, useMeasurements } from '@/hooks/useMeasurements';
import { api } from '@/lib/api';
import { measurementsToChartData, safeValueToNumber } from '@/lib/measurement-utils';
import { MEASUREMENT_TYPE_CODES } from '@/types/member/measurements';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import AddMeasurementModal from './measurements/AddMeasurementModal';
import AddDietModal from './modals/AddDietModal';
import AddWorkoutModal from './modals/AddWorkoutModal';
import WorkoutRoutineModal from './modals/WorkoutRoutineModal';

export default function ProgressSection() {
  const { data: profileData, isLoading: profileLoading } = api.memberProfile.getProfile.useQuery();
  const memberProfileId = profileData?.data?.id;

  const { measurements } = useMeasurements(memberProfileId || '', {
    limit: 50,
    enabled: !profileLoading && !!memberProfileId,
  });

  const { latest } = useBodyStats(memberProfileId || '', {
    enabled: !profileLoading && !!memberProfileId,
  });

  const [activeTab, setActiveTab] = useState('measurements');
  const [showWorkoutModal, setShowWorkoutModal] = useState(false);
  const [showAddMeasurementModal, setShowAddMeasurementModal] = useState(false);
  const [showAddWorkoutModal, setShowAddWorkoutModal] = useState(false);
  const [showAddDietModal, setShowAddDietModal] = useState(false);
  const [selectedRoutineId, setSelectedRoutineId] = useState<string>('');

  // Convert real measurement data to chart format
  const weightChartData = measurementsToChartData(measurements, MEASUREMENT_TYPE_CODES.WEIGHT);
  const bodyFatChartData = measurementsToChartData(measurements, MEASUREMENT_TYPE_CODES.BODY_FAT);

  // Create a combined dataset by merging data points by date
  const dateMap = new Map<string, { weight?: number; bodyFat?: number; }>();

  // Add weight data
  weightChartData.forEach(point => {
    dateMap.set(point.date, { ...dateMap.get(point.date), weight: point.value });
  });

  // Add body fat data
  bodyFatChartData.forEach(point => {
    dateMap.set(point.date, { ...dateMap.get(point.date), bodyFat: point.value });
  });

  // Convert to array and sort by date
  const measurementData = Array.from(dateMap.entries())
    .map(([date, data]) => ({
      date,
      weight: data.weight || 0,
      bodyFat: data.bodyFat || 0,
    }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const workoutRoutines = [
    {
      id: '1',
      name: 'Push Day',
      status: 'IN_PROGRESS',
      version: '2.1',
      items: 8,
      completedItems: 5,
      lastWorkout: '2 days ago',
      exercises: ['Bench Press', 'Shoulder Press', 'Tricep Dips', 'Push-ups']
    },
    {
      id: '2',
      name: 'Pull Day',
      status: 'COMPLETED',
      version: '1.5',
      items: 6,
      completedItems: 6,
      lastWorkout: '1 week ago',
      exercises: ['Pull-ups', 'Rows', 'Lat Pulldown', 'Bicep Curls']
    },
    {
      id: '3',
      name: 'Leg Day',
      status: 'PENDING',
      version: '3.0',
      items: 10,
      completedItems: 0,
      lastWorkout: 'Never',
      exercises: ['Squats', 'Deadlifts', 'Leg Press', 'Calf Raises']
    }
  ];

  const dietPlans = [
    {
      id: '1',
      name: 'High Protein',
      category: 'MUSCLE_GAIN',
      targetCalories: 2500,
      consumedCalories: 1890,
      mealsToday: 3,
      totalMeals: 5,
      meals: [
        { name: 'Breakfast', completed: true, calories: 450 },
        { name: 'Mid-Morning', completed: true, calories: 200 },
        { name: 'Lunch', completed: true, calories: 650 },
        { name: 'Evening Snack', completed: false, calories: 300 },
        { name: 'Dinner', completed: false, calories: 750 }
      ]
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'IN_PROGRESS':
        return 'text-blue-400 bg-blue-400/10';
      case 'COMPLETED':
        return 'text-green-400 bg-green-400/10';
      case 'PENDING':
        return 'text-gray-400 bg-gray-400/10';
      default:
        return 'text-gray-400 bg-gray-400/10';
    }
  };

  const tabs = [
    { id: 'measurements', name: 'Measurements', icon: 'ri-ruler-line' },
    { id: 'workouts', name: 'Workouts', icon: 'ri-dumbbell-line' },
    { id: 'diet', name: 'Diet Plans', icon: 'ri-restaurant-line' }
  ];

  const getAddButtonConfig = () => {
    switch (activeTab) {
      case 'measurements':
        return {
          text: 'Add Measurement',
          icon: 'ri-add-line',
          onClick: () => setShowAddMeasurementModal(true)
        };
      case 'workouts':
        return {
          text: 'Add Workout',
          icon: 'ri-add-line',
          onClick: () => setShowAddWorkoutModal(true)
        };
      case 'diet':
        return {
          text: 'Add Diet Plan',
          icon: 'ri-add-line',
          onClick: () => setShowAddDietModal(true)
        };
      default:
        return {
          text: 'Add',
          icon: 'ri-add-line',
          onClick: () => { }
        };
    }
  };

  const handleViewRoutine = (routineId: string) => {
    setSelectedRoutineId(routineId);
    setShowWorkoutModal(true);
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-white">My Progress</h2>
        <button
          onClick={getAddButtonConfig().onClick}
          className="px-3 sm:px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors whitespace-nowrap flex items-center justify-center"
        >
          <i className={`${getAddButtonConfig().icon} mr-2`}></i>
          <span className="hidden sm:inline">{getAddButtonConfig().text}</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-800/50 rounded-lg p-1 mb-6 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 min-w-fit flex items-center justify-center space-x-1 sm:space-x-2 px-2 sm:px-4 py-2 rounded-lg transition-colors ${activeTab === tab.id
              ? 'bg-red-600 text-white'
              : 'text-gray-400 hover:text-white hover:bg-gray-700'
              }`}
          >
            <i className={`${tab.icon} text-sm`}></i>
            <span className="text-xs sm:text-sm font-medium whitespace-nowrap">{tab.name}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {activeTab === 'measurements' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              {/* Weight Chart */}
              <div className="bg-gray-800/30 rounded-lg p-3 sm:p-4">
                <h3 className="text-base sm:text-lg font-semibold text-white mb-3 sm:mb-4">Weight Progress</h3>
                <div className="h-40 sm:h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={measurementData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#6B7280" fontSize={10} />
                      <YAxis stroke="#6B7280" fontSize={10} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1F2937',
                          border: '1px solid #374151',
                          borderRadius: '8px',
                          color: '#fff'
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="weight"
                        stroke="#EF4444"
                        strokeWidth={2}
                        dot={{ fill: '#EF4444', strokeWidth: 2, r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Body Fat Chart */}
              <div className="bg-gray-800/30 rounded-lg p-3 sm:p-4">
                <h3 className="text-base sm:text-lg font-semibold text-white mb-3 sm:mb-4">Body Fat %</h3>
                <div className="h-40 sm:h-48">
                  {bodyFatChartData.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-gray-400">
                      <div className="text-center">
                        <i className="ri-pie-chart-line text-2xl sm:text-4xl mb-2 block"></i>
                        <p className="text-xs sm:text-sm">No body fat data yet</p>
                        <p className="text-xs hidden sm:block">Add body fat measurements to see progress</p>
                      </div>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={measurementData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="date" stroke="#6B7280" fontSize={10} />
                        <YAxis stroke="#6B7280" fontSize={10} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1F2937',
                            border: '1px solid #374151',
                            borderRadius: '8px',
                            color: '#fff'
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="bodyFat"
                          stroke="#8B5CF6"
                          fill="#8B5CF6"
                          fillOpacity={0.2}
                          connectNulls={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-gray-800/30 rounded-lg p-2 sm:p-3 text-center">
                <div className="text-lg sm:text-2xl font-bold text-white">
                  {latest[MEASUREMENT_TYPE_CODES.WEIGHT]?.value
                    ? safeValueToNumber(latest[MEASUREMENT_TYPE_CODES.WEIGHT]?.value).toFixed(1)
                    : '—'
                  }
                </div>
                <div className="text-xs sm:text-sm text-gray-400">Current Weight (kg)</div>
              </div>
              <div className="bg-gray-800/30 rounded-lg p-2 sm:p-3 text-center">
                <div className="text-lg sm:text-2xl font-bold text-green-400">
                  {measurementData.length > 1
                    ? ((measurementData[measurementData.length - 1]?.weight || 0) - (measurementData[0]?.weight || 0)).toFixed(1)
                    : '—'
                  }
                </div>
                <div className="text-xs sm:text-sm text-gray-400">Weight Change (kg)</div>
              </div>
              <div className="bg-gray-800/30 rounded-lg p-2 sm:p-3 text-center">
                <div className="text-lg sm:text-2xl font-bold text-white">
                  {latest[MEASUREMENT_TYPE_CODES.BODY_FAT]?.value
                    ? safeValueToNumber(latest[MEASUREMENT_TYPE_CODES.BODY_FAT]?.value).toFixed(1)
                    : '—'
                  }
                </div>
                <div className="text-xs sm:text-sm text-gray-400">Body Fat %</div>
              </div>
              <div className="bg-gray-800/30 rounded-lg p-2 sm:p-3 text-center">
                <div className="text-lg sm:text-2xl font-bold text-blue-400">
                  {latest[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.value
                    ? safeValueToNumber(latest[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.value).toFixed(1)
                    : '—'
                  }
                </div>
                <div className="text-xs sm:text-sm text-gray-400">Muscle Mass (kg)</div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'workouts' && (
          <div className="space-y-4">
            {workoutRoutines.map((routine) => (
              <div key={routine.id} className="bg-gray-800/30 rounded-lg p-3 sm:p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                    <h3 className="text-base sm:text-lg font-semibold text-white">{routine.name}</h3>
                    <div className="flex items-center gap-2">
                      <div className={`px-2 py-1 rounded-full text-xs sm:text-sm font-medium ${getStatusColor(routine.status)}`}>
                        {routine.status.replace('_', ' ')}
                      </div>
                      <span className="text-gray-400 text-sm">v{routine.version}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="flex-1 sm:flex-none px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors">
                      {routine.status === 'IN_PROGRESS' ? 'Continue' : 'Start'}
                    </button>
                    <button
                      onClick={() => handleViewRoutine(routine.id)}
                      className="flex-1 sm:flex-none px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm rounded transition-colors"
                    >
                      View
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 mb-4">
                  <div className="flex justify-between">
                    <span className="text-gray-400 text-sm">Progress:</span>
                    <span className="text-white text-sm font-medium">{routine.completedItems}/{routine.items} exercises</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 text-sm">Last Workout:</span>
                    <span className="text-white text-sm font-medium">{routine.lastWorkout}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 text-sm">Completion:</span>
                    <span className="text-white text-sm font-medium">{Math.round((routine.completedItems / routine.items) * 100)}%</span>
                  </div>
                </div>

                <div className="w-full bg-gray-700 rounded-full h-2 mb-3">
                  <div
                    className="bg-gradient-to-r from-red-600 to-red-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${(routine.completedItems / routine.items) * 100}%` }}
                  ></div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {routine.exercises.map((exercise, index) => (
                    <span key={index} className="px-2 py-1 bg-gray-700/50 text-gray-300 text-sm rounded">
                      {exercise}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'diet' && (
          <div className="space-y-6">
            {dietPlans.map((plan) => (
              <div key={plan.id} className="bg-gray-800/30 rounded-lg p-3 sm:p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                    <h3 className="text-base sm:text-lg font-semibold text-white">{plan.name}</h3>
                    <div className="px-2 py-1 bg-green-400/10 text-green-400 rounded-full text-xs sm:text-sm font-medium w-fit">
                      {plan.category.replace('_', ' ')}
                    </div>
                  </div>
                  <button className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded transition-colors w-full sm:w-auto">
                    Mark Complete
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4">
                  <div className="text-center p-3 bg-gray-700/30 rounded-lg">
                    <div className="text-xl sm:text-2xl font-bold text-white">{plan.consumedCalories}</div>
                    <div className="text-xs sm:text-sm text-gray-400">of {plan.targetCalories} calories</div>
                  </div>
                  <div className="text-center p-3 bg-gray-700/30 rounded-lg">
                    <div className="text-xl sm:text-2xl font-bold text-white">{plan.mealsToday}</div>
                    <div className="text-xs sm:text-sm text-gray-400">of {plan.totalMeals} meals</div>
                  </div>
                  <div className="text-center p-3 bg-gray-700/30 rounded-lg">
                    <div className="text-xl sm:text-2xl font-bold text-green-400">{Math.round((plan.consumedCalories / plan.targetCalories) * 100)}%</div>
                    <div className="text-xs sm:text-sm text-gray-400">Daily progress</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm sm:text-base font-medium text-white">Today's Meals:</h4>
                  {plan.meals.map((meal, index) => (
                    <div key={index} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2 rounded ${meal.completed ? 'bg-green-600/10 border border-green-600/20' : 'bg-gray-700/30'
                      }`}>
                      <div className="flex items-center space-x-3">
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${meal.completed ? 'bg-green-600 border-green-600' : 'border-gray-500'
                          }`}>
                          {meal.completed && <i className="ri-check-line text-white text-xs"></i>}
                        </div>
                        <span className={`text-sm sm:text-base ${meal.completed ? 'text-green-400' : 'text-white'}`}>
                          {meal.name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end space-x-2 ml-7 sm:ml-0">
                        <span className="text-gray-400 text-sm">{meal.calories} cal</span>
                        {!meal.completed && (
                          <button className="px-2 py-1 bg-green-600/20 text-green-400 text-xs rounded hover:bg-green-600/30 transition-colors">
                            Mark Done
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Modals */}
      <WorkoutRoutineModal
        isOpen={showWorkoutModal}
        onClose={() => setShowWorkoutModal(false)}
        routineId={selectedRoutineId}
      />

      {showAddMeasurementModal && (
        <AddMeasurementModal
          onClose={() => setShowAddMeasurementModal(false)}
          onSuccess={() => {
            // Optionally trigger a refetch or show success message
            setShowAddMeasurementModal(false);
          }}
        />
      )}

      <AddWorkoutModal
        isOpen={showAddWorkoutModal}
        onClose={() => setShowAddWorkoutModal(false)}
      />

      <AddDietModal
        isOpen={showAddDietModal}
        onClose={() => setShowAddDietModal(false)}
      />
    </div>
  );
}