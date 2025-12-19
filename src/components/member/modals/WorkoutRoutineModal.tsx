'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface WorkoutRoutineItem {
  id: string;
  exerciseName: string;
  sets: number;
  reps: string;
  restSeconds: number;
  weight?: number;
  notes?: string;
  completed: boolean;
  targetMuscles: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

interface WorkoutRoutine {
  id: string;
  name: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'PENDING';
  version: string;
  items: WorkoutRoutineItem[];
  description: string;
  duration: number; // minutes
  category: string;
  createdBy: string;
  lastModified: string;
}

interface WorkoutRoutineModalProps {
  isOpen: boolean;
  onClose: () => void;
  routineId: string;
}

export default function WorkoutRoutineModal({ isOpen, onClose, routineId }: WorkoutRoutineModalProps) {
  const [activeExercise, setActiveExercise] = useState<string | null>(null);

  // Mock data - would come from API based on routineId
  const routine: WorkoutRoutine = {
    id: routineId,
    name: routineId === '1' ? 'Push Day' : routineId === '2' ? 'Pull Day' : 'Leg Day',
    status: routineId === '1' ? 'IN_PROGRESS' : routineId === '2' ? 'COMPLETED' : 'PENDING',
    version: routineId === '1' ? '2.1' : routineId === '2' ? '1.5' : '3.0',
    description: `Complete ${routineId === '1' ? 'push' : routineId === '2' ? 'pull' : 'leg'} workout focusing on strength and muscle development`,
    duration: routineId === '1' ? 75 : routineId === '2' ? 60 : 90,
    category: 'Strength Training',
    createdBy: 'Coach Mike Johnson',
    lastModified: '2024-01-15',
    items: routineId === '1' ? [
      {
        id: '1',
        exerciseName: 'Barbell Bench Press',
        sets: 4,
        reps: '8-10',
        restSeconds: 180,
        weight: 80,
        completed: true,
        targetMuscles: ['Chest', 'Triceps', 'Shoulders'],
        difficulty: 'Intermediate',
        notes: 'Focus on controlled movement'
      },
      {
        id: '2',
        exerciseName: 'Overhead Press',
        sets: 3,
        reps: '10-12',
        restSeconds: 120,
        weight: 45,
        completed: true,
        targetMuscles: ['Shoulders', 'Triceps'],
        difficulty: 'Intermediate'
      },
      {
        id: '3',
        exerciseName: 'Incline Dumbbell Press',
        sets: 3,
        reps: '12-15',
        restSeconds: 90,
        weight: 30,
        completed: true,
        targetMuscles: ['Upper Chest', 'Shoulders'],
        difficulty: 'Beginner'
      },
      {
        id: '4',
        exerciseName: 'Tricep Dips',
        sets: 3,
        reps: '12-15',
        restSeconds: 60,
        completed: false,
        targetMuscles: ['Triceps', 'Chest'],
        difficulty: 'Beginner'
      },
      {
        id: '5',
        exerciseName: 'Diamond Push-ups',
        sets: 3,
        reps: '10-12',
        restSeconds: 60,
        completed: false,
        targetMuscles: ['Triceps', 'Chest'],
        difficulty: 'Intermediate'
      },
      {
        id: '6',
        exerciseName: 'Lateral Raises',
        sets: 3,
        reps: '15-20',
        restSeconds: 45,
        weight: 15,
        completed: false,
        targetMuscles: ['Side Delts'],
        difficulty: 'Beginner'
      },
      {
        id: '7',
        exerciseName: 'Tricep Rope Pushdowns',
        sets: 3,
        reps: '12-15',
        restSeconds: 60,
        weight: 40,
        completed: false,
        targetMuscles: ['Triceps'],
        difficulty: 'Beginner'
      },
      {
        id: '8',
        exerciseName: 'Push-up to T',
        sets: 2,
        reps: '8-10',
        restSeconds: 45,
        completed: false,
        targetMuscles: ['Chest', 'Core', 'Shoulders'],
        difficulty: 'Advanced'
      }
    ] : routineId === '2' ? [
      {
        id: '1',
        exerciseName: 'Pull-ups',
        sets: 4,
        reps: '6-8',
        restSeconds: 180,
        completed: true,
        targetMuscles: ['Lats', 'Biceps', 'Rhomboids'],
        difficulty: 'Intermediate'
      },
      {
        id: '2',
        exerciseName: 'Barbell Rows',
        sets: 4,
        reps: '8-10',
        restSeconds: 120,
        weight: 70,
        completed: true,
        targetMuscles: ['Lats', 'Rhomboids', 'Rear Delts'],
        difficulty: 'Intermediate'
      },
      {
        id: '3',
        exerciseName: 'Lat Pulldown',
        sets: 3,
        reps: '10-12',
        restSeconds: 90,
        weight: 60,
        completed: true,
        targetMuscles: ['Lats', 'Biceps'],
        difficulty: 'Beginner'
      },
      {
        id: '4',
        exerciseName: 'Cable Rows',
        sets: 3,
        reps: '12-15',
        restSeconds: 90,
        weight: 50,
        completed: true,
        targetMuscles: ['Rhomboids', 'Middle Traps'],
        difficulty: 'Beginner'
      },
      {
        id: '5',
        exerciseName: 'Hammer Curls',
        sets: 3,
        reps: '10-12',
        restSeconds: 60,
        weight: 20,
        completed: true,
        targetMuscles: ['Biceps', 'Forearms'],
        difficulty: 'Beginner'
      },
      {
        id: '6',
        exerciseName: 'Face Pulls',
        sets: 3,
        reps: '15-20',
        restSeconds: 45,
        weight: 30,
        completed: true,
        targetMuscles: ['Rear Delts', 'Rhomboids'],
        difficulty: 'Beginner'
      }
    ] : [
      {
        id: '1',
        exerciseName: 'Barbell Squats',
        sets: 4,
        reps: '8-10',
        restSeconds: 180,
        weight: 100,
        completed: false,
        targetMuscles: ['Quadriceps', 'Glutes', 'Core'],
        difficulty: 'Intermediate'
      },
      {
        id: '2',
        exerciseName: 'Romanian Deadlifts',
        sets: 4,
        reps: '8-10',
        restSeconds: 180,
        weight: 90,
        completed: false,
        targetMuscles: ['Hamstrings', 'Glutes', 'Lower Back'],
        difficulty: 'Intermediate'
      },
      {
        id: '3',
        exerciseName: 'Leg Press',
        sets: 3,
        reps: '12-15',
        restSeconds: 120,
        weight: 150,
        completed: false,
        targetMuscles: ['Quadriceps', 'Glutes'],
        difficulty: 'Beginner'
      },
      {
        id: '4',
        exerciseName: 'Walking Lunges',
        sets: 3,
        reps: '10 each leg',
        restSeconds: 90,
        completed: false,
        targetMuscles: ['Quadriceps', 'Glutes', 'Calves'],
        difficulty: 'Beginner'
      },
      {
        id: '5',
        exerciseName: 'Leg Curls',
        sets: 3,
        reps: '12-15',
        restSeconds: 60,
        weight: 40,
        completed: false,
        targetMuscles: ['Hamstrings'],
        difficulty: 'Beginner'
      },
      {
        id: '6',
        exerciseName: 'Calf Raises',
        sets: 4,
        reps: '15-20',
        restSeconds: 45,
        weight: 60,
        completed: false,
        targetMuscles: ['Calves'],
        difficulty: 'Beginner'
      },
      {
        id: '7',
        exerciseName: 'Bulgarian Split Squats',
        sets: 3,
        reps: '8-10 each leg',
        restSeconds: 90,
        weight: 20,
        completed: false,
        targetMuscles: ['Quadriceps', 'Glutes'],
        difficulty: 'Intermediate'
      },
      {
        id: '8',
        exerciseName: 'Leg Extensions',
        sets: 3,
        reps: '12-15',
        restSeconds: 60,
        weight: 50,
        completed: false,
        targetMuscles: ['Quadriceps'],
        difficulty: 'Beginner'
      },
      {
        id: '9',
        exerciseName: 'Glute Bridges',
        sets: 3,
        reps: '15-20',
        restSeconds: 45,
        completed: false,
        targetMuscles: ['Glutes', 'Hamstrings'],
        difficulty: 'Beginner'
      },
      {
        id: '10',
        exerciseName: 'Single Leg Deadlifts',
        sets: 2,
        reps: '6-8 each leg',
        restSeconds: 90,
        weight: 15,
        completed: false,
        targetMuscles: ['Hamstrings', 'Glutes', 'Core'],
        difficulty: 'Advanced'
      }
    ]
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'IN_PROGRESS':
        return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
      case 'COMPLETED':
        return 'text-green-400 bg-green-400/10 border-green-400/20';
      case 'PENDING':
        return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
      default:
        return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Beginner':
        return 'text-green-400 bg-green-400/10';
      case 'Intermediate':
        return 'text-yellow-400 bg-yellow-400/10';
      case 'Advanced':
        return 'text-red-400 bg-red-400/10';
      default:
        return 'text-gray-400 bg-gray-400/10';
    }
  };

  const formatRestTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
  };

  const completedExercises = routine.items.filter(item => item.completed).length;
  const progressPercentage = (completedExercises / routine.items.length) * 100;

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-[9998] flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-6xl max-h-[95vh] bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-800/50">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
                <i className="ri-dumbbell-line text-white text-xl"></i>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white mb-1">{routine.name}</h2>
                <div className="flex items-center gap-3">
                  <div className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(routine.status)}`}>
                    {routine.status.replace('_', ' ')}
                  </div>
                  <span className="text-gray-400 text-sm">v{routine.version}</span>
                  <span className="text-gray-400 text-sm">•</span>
                  <span className="text-gray-400 text-sm">{routine.duration} min</span>
                  <span className="text-gray-400 text-sm">•</span>
                  <span className="text-gray-400 text-sm">{routine.category}</span>
                </div>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.05, rotate: 90 }}
              whileTap={{ scale: 0.95 }}
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
            >
              <i className="ri-close-line text-xl"></i>
            </motion.button>
          </div>

          <div className="flex h-full max-h-[calc(95vh-80px)]">
            {/* Left Panel - Exercise List */}
            <div className="flex-1 flex flex-col">
              {/* Progress Bar */}
              <div className="p-6 border-b border-gray-800/50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-white font-semibold">Progress</span>
                  <span className="text-gray-400 text-sm">{completedExercises}/{routine.items.length} exercises</span>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-3">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPercentage}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="bg-gradient-to-r from-red-500 to-red-600 h-3 rounded-full"
                  />
                </div>
                <div className="flex justify-between text-sm text-gray-400 mt-2">
                  <span>{Math.round(progressPercentage)}% Complete</span>
                  <span>Est. {Math.round(routine.duration * (1 - progressPercentage / 100))} min remaining</span>
                </div>
              </div>

              {/* Exercise List */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="space-y-4">
                  {routine.items.map((exercise, index) => (
                    <motion.div
                      key={exercise.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`border rounded-xl p-4 transition-all duration-200 cursor-pointer ${
                        activeExercise === exercise.id
                          ? 'border-red-500/50 bg-red-500/5'
                          : exercise.completed
                          ? 'border-green-500/30 bg-green-500/5'
                          : 'border-gray-700/50 bg-gray-800/30 hover:border-gray-600/50'
                      }`}
                      onClick={() => setActiveExercise(activeExercise === exercise.id ? null : exercise.id)}
                    >
                      <div className="flex items-start gap-4">
                        {/* Exercise Number & Status */}
                        <div className="flex-shrink-0">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 ${
                            exercise.completed
                              ? 'bg-green-500 border-green-500 text-white'
                              : activeExercise === exercise.id
                              ? 'border-red-500 text-red-400 bg-red-500/10'
                              : 'border-gray-600 text-gray-400'
                          }`}>
                            {exercise.completed ? (
                              <i className="ri-check-line"></i>
                            ) : (
                              index + 1
                            )}
                          </div>
                        </div>

                        {/* Exercise Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className={`font-semibold ${
                              exercise.completed ? 'text-green-400' : 'text-white'
                            }`}>
                              {exercise.exerciseName}
                            </h3>
                            <div className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(exercise.difficulty)}`}>
                              {exercise.difficulty}
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <span className="text-gray-400">Sets: </span>
                              <span className="text-white font-medium">{exercise.sets}</span>
                            </div>
                            <div>
                              <span className="text-gray-400">Reps: </span>
                              <span className="text-white font-medium">{exercise.reps}</span>
                            </div>
                            <div>
                              <span className="text-gray-400">Rest: </span>
                              <span className="text-white font-medium">{formatRestTime(exercise.restSeconds)}</span>
                            </div>
                          </div>

                          {exercise.weight && (
                            <div className="mt-2 text-sm">
                              <span className="text-gray-400">Weight: </span>
                              <span className="text-white font-medium">{exercise.weight}kg</span>
                            </div>
                          )}

                          {/* Target Muscles */}
                          <div className="flex flex-wrap gap-1 mt-3">
                            {exercise.targetMuscles.map((muscle, muscleIndex) => (
                              <span
                                key={muscleIndex}
                                className="px-2 py-1 bg-gray-700/50 text-gray-300 text-xs rounded-full"
                              >
                                {muscle}
                              </span>
                            ))}
                          </div>

                          {/* Notes */}
                          {exercise.notes && (
                            <div className="mt-3 p-2 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                              <p className="text-blue-400 text-sm">
                                <i className="ri-information-line mr-1"></i>
                                {exercise.notes}
                              </p>
                            </div>
                          )}

                          {/* Action Buttons */}
                          <div className="flex gap-2 mt-3">
                            {!exercise.completed && (
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="px-3 py-1 bg-green-500/20 text-green-400 border border-green-500/30 rounded-lg text-sm hover:bg-green-500/30 transition-all duration-200 whitespace-nowrap"
                              >
                                <i className="ri-check-line mr-1"></i>
                                Mark Complete
                              </motion.button>
                            )}
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              className="px-3 py-1 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-lg text-sm hover:bg-blue-500/30 transition-all duration-200 whitespace-nowrap"
                            >
                              <i className="ri-play-circle-line mr-1"></i>
                              Start Timer
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              className="px-3 py-1 bg-gray-600/20 text-gray-400 border border-gray-600/30 rounded-lg text-sm hover:bg-gray-600/30 transition-all duration-200 whitespace-nowrap"
                            >
                              <i className="ri-edit-line mr-1"></i>
                              Edit
                            </motion.button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between p-6 border-t border-gray-800/50 bg-gray-900/50">
                <div className="text-sm text-gray-400">
                  Created by {routine.createdBy} • Modified {routine.lastModified}
                </div>
                <div className="flex gap-3">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onClose}
                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 whitespace-nowrap"
                  >
                    Close
                  </motion.button>
                  {routine.status !== 'COMPLETED' && (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="px-6 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 font-medium whitespace-nowrap"
                    >
                      <i className="ri-play-circle-line mr-2"></i>
                      {routine.status === 'IN_PROGRESS' ? 'Continue Workout' : 'Start Workout'}
                    </motion.button>
                  )}
                </div>
              </div>
            </div>

            {/* Right Panel - Workout Summary */}
            <div className="w-80 bg-gray-800/30 border-l border-gray-800/50 p-6 overflow-y-auto">
              <h3 className="text-white font-bold text-lg mb-4">Workout Summary</h3>

              {/* Routine Info */}
              <div className="space-y-4 mb-6">
                <div className="bg-gray-800/50 rounded-lg p-4">
                  <h4 className="text-white font-medium mb-3">Overview</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Total Exercises:</span>
                      <span className="text-white">{routine.items.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Completed:</span>
                      <span className="text-green-400">{completedExercises}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Remaining:</span>
                      <span className="text-red-400">{routine.items.length - completedExercises}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Est. Duration:</span>
                      <span className="text-white">{routine.duration} min</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-800/50 rounded-lg p-4">
                  <h4 className="text-white font-medium mb-3">Description</h4>
                  <p className="text-gray-300 text-sm">{routine.description}</p>
                </div>
              </div>

              {/* Muscle Groups */}
              <div className="mb-6">
                <h4 className="text-white font-medium mb-3">Target Muscles</h4>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set(routine.items.flatMap(item => item.targetMuscles))).map((muscle, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full text-xs"
                    >
                      {muscle}
                    </span>
                  ))}
                </div>
              </div>

              {/* Quick Stats */}
              <div className="space-y-3">
                <h4 className="text-white font-medium">Quick Stats</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-800/50 rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-white">{routine.items.reduce((sum, item) => sum + item.sets, 0)}</div>
                    <div className="text-xs text-gray-400">Total Sets</div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-white">
                      {Math.round(routine.items.reduce((sum, item) => sum + item.restSeconds, 0) / 60)}
                    </div>
                    <div className="text-xs text-gray-400">Rest Time (min)</div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-white">
                      {routine.items.filter(item => item.difficulty === 'Beginner').length}
                    </div>
                    <div className="text-xs text-gray-400">Beginner</div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-white">
                      {routine.items.filter(item => item.difficulty === 'Advanced').length}
                    </div>
                    <div className="text-xs text-gray-400">Advanced</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
