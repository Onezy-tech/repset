"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Dumbbell, Play, Pause, CheckCircle2, Circle, Clock, Target, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { WorkoutRoutineModalProps, WorkoutRoutineItem } from "@/types/member/progress";

// Mock workout routine data - replace with TRPC query
const mockWorkoutRoutine = {
  id: '1',
  name: 'Push Day - Upper Body',
  status: 'IN_PROGRESS' as const,
  version: '2.1',
  description: 'Upper body push workout focusing on chest, shoulders, and triceps',
  duration: 75,
  category: 'Strength',
  createdBy: 'trainer-1',
  lastModified: '2024-03-01T10:00:00Z',
  completionPercentage: 65,
  items: [
    {
      id: '1',
      exerciseName: 'Bench Press',
      sets: 4,
      reps: '8-10',
      restSeconds: 120,
      weight: 80,
      notes: 'Focus on controlled movement',
      completed: true,
      targetMuscles: ['Chest', 'Triceps'],
      difficulty: 'Intermediate' as const,
    },
    {
      id: '2',
      exerciseName: 'Incline Dumbbell Press',
      sets: 3,
      reps: '10-12',
      restSeconds: 90,
      weight: 25,
      notes: '',
      completed: true,
      targetMuscles: ['Chest', 'Shoulders'],
      difficulty: 'Intermediate' as const,
    },
    {
      id: '3',
      exerciseName: 'Shoulder Press',
      sets: 3,
      reps: '10-12',
      restSeconds: 90,
      weight: 20,
      notes: '',
      completed: false,
      targetMuscles: ['Shoulders'],
      difficulty: 'Intermediate' as const,
    },
    {
      id: '4',
      exerciseName: 'Lateral Raises',
      sets: 3,
      reps: '12-15',
      restSeconds: 60,
      weight: 12,
      notes: '',
      completed: false,
      targetMuscles: ['Shoulders'],
      difficulty: 'Beginner' as const,
    },
    {
      id: '5',
      exerciseName: 'Tricep Dips',
      sets: 3,
      reps: '10-12',
      restSeconds: 60,
      notes: 'Use assisted machine if needed',
      completed: false,
      targetMuscles: ['Triceps'],
      difficulty: 'Intermediate' as const,
    },
  ] as WorkoutRoutineItem[],
};

interface ExerciseTimerState {
  isActive: boolean;
  timeRemaining: number;
  exerciseId: string | null;
}

export const WorkoutRoutineModal: React.FC<WorkoutRoutineModalProps> = ({
  isOpen,
  onClose,
  routineId,
}) => {
  const [routine] = useState(mockWorkoutRoutine); // Replace with TRPC query
  const [exerciseStates, setExerciseStates] = useState<Record<string, { completed: boolean; weight?: number }>>({});
  const [timer, setTimer] = useState<ExerciseTimerState>({
    isActive: false,
    timeRemaining: 0,
    exerciseId: null,
  });

  // Timer effect would go here
  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timer.isActive && timer.timeRemaining > 0) {
      interval = setInterval(() => {
        setTimer(prev => ({
          ...prev,
          timeRemaining: prev.timeRemaining - 1,
        }));
      }, 1000);
    } else if (timer.timeRemaining === 0 && timer.isActive) {
      setTimer(prev => ({ ...prev, isActive: false }));
    }
    return () => clearInterval(interval);
  }, [timer.isActive, timer.timeRemaining]);

  const toggleExerciseCompletion = (exerciseId: string) => {
    setExerciseStates(prev => ({
      ...prev,
      [exerciseId]: {
        ...prev[exerciseId],
        completed: !prev[exerciseId]?.completed,
      },
    }));
  };

  const updateExerciseWeight = (exerciseId: string, weight: number) => {
    setExerciseStates(prev => ({
      ...prev,
      [exerciseId]: {
        ...prev[exerciseId],
        weight,
      },
    }));
  };

  const startRestTimer = (exerciseId: string, restSeconds: number) => {
    setTimer({
      isActive: true,
      timeRemaining: restSeconds,
      exerciseId,
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Beginner':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'Intermediate':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'Advanced':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const completedExercises = routine.items.filter(item => 
    exerciseStates[item.id]?.completed || item.completed
  ).length;
  const progressPercentage = (completedExercises / routine.items.length) * 100;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-800">
                <div className="flex items-center gap-3">
                  <Dumbbell className="h-5 w-5 text-red-400" />
                  <div>
                    <h3 className="text-lg font-semibold text-white">{routine.name}</h3>
                    <p className="text-gray-400 text-sm">{routine.description}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Progress Section */}
              <div className="p-6 border-b border-gray-800">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                      {routine.status.replace('_', ' ')}
                    </Badge>
                    <Badge variant="outline" className="border-gray-600 text-gray-300">
                      v{routine.version}
                    </Badge>
                    <div className="flex items-center gap-1 text-gray-400 text-sm">
                      <Clock className="h-4 w-4" />
                      <span>{routine.duration} min</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-white font-semibold">
                      {completedExercises} / {routine.items.length} exercises
                    </p>
                    <p className="text-gray-400 text-sm">{Math.round(progressPercentage)}% complete</p>
                  </div>
                </div>
                <Progress value={progressPercentage} className="h-2" />
              </div>

              {/* Rest Timer */}
              {timer.isActive && (
                <div className="p-4 bg-blue-900/20 border-b border-gray-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Clock className="h-5 w-5 text-blue-400" />
                      <span className="text-white font-medium">Rest Timer</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-bold text-blue-400">
                        {formatTime(timer.timeRemaining)}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setTimer({ isActive: false, timeRemaining: 0, exerciseId: null })}
                        className="border-gray-600 text-gray-300 hover:bg-gray-800"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Exercises List */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="space-y-4">
                  {routine.items.map((exercise, index) => {
                    const isCompleted = exerciseStates[exercise.id]?.completed || exercise.completed;
                    const currentWeight = exerciseStates[exercise.id]?.weight || exercise.weight;
                    
                    return (
                      <motion.div
                        key={exercise.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.1 }}
                        className={`bg-gray-800/30 rounded-lg p-4 border transition-colors ${
                          isCompleted ? 'border-green-500/50 bg-green-900/10' : 'border-gray-700'
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          {/* Completion Checkbox */}
                          <button
                            onClick={() => toggleExerciseCompletion(exercise.id)}
                            className="mt-1 text-2xl"
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="h-6 w-6 text-green-400" />
                            ) : (
                              <Circle className="h-6 w-6 text-gray-400 hover:text-white" />
                            )}
                          </button>

                          {/* Exercise Details */}
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h4 className={`text-lg font-semibold ${
                                  isCompleted ? 'text-gray-400 line-through' : 'text-white'
                                }`}>
                                  {exercise.exerciseName}
                                </h4>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge className={getDifficultyColor(exercise.difficulty)}>
                                    {exercise.difficulty}
                                  </Badge>
                                  <div className="flex flex-wrap gap-1">
                                    {exercise.targetMuscles.map((muscle) => (
                                      <Badge key={muscle} variant="outline" className="text-xs border-gray-600 text-gray-300">
                                        {muscle}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Sets, Reps, Weight */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                              <div className="bg-gray-800/50 rounded p-3 text-center">
                                <p className="text-gray-400 text-xs">Sets</p>
                                <p className="text-white font-semibold">{exercise.sets}</p>
                              </div>
                              <div className="bg-gray-800/50 rounded p-3 text-center">
                                <p className="text-gray-400 text-xs">Reps</p>
                                <p className="text-white font-semibold">{exercise.reps}</p>
                              </div>
                              <div className="bg-gray-800/50 rounded p-3 text-center">
                                <p className="text-gray-400 text-xs">Weight (kg)</p>
                                <Input
                                  type="number"
                                  value={currentWeight || ''}
                                  onChange={(e) => updateExerciseWeight(exercise.id, Number(e.target.value))}
                                  className="bg-transparent border-none text-white font-semibold text-center p-0 h-auto focus:ring-0"
                                  placeholder="0"
                                />
                              </div>
                              <div className="bg-gray-800/50 rounded p-3 text-center">
                                <p className="text-gray-400 text-xs">Rest</p>
                                <div className="flex items-center justify-center gap-1">
                                  <p className="text-white font-semibold">{exercise.restSeconds}s</p>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => startRestTimer(exercise.id, exercise.restSeconds)}
                                    className="p-1 h-auto text-gray-400 hover:text-white"
                                  >
                                    <Play className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                            </div>

                            {/* Notes */}
                            {exercise.notes && (
                              <div className="bg-gray-800/20 rounded p-2 border border-gray-700">
                                <p className="text-gray-300 text-sm">{exercise.notes}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="p-6 border-t border-gray-800">
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={onClose}
                    className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-800"
                  >
                    Close
                  </Button>
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="flex-1">
                    <Button className="w-full bg-green-600 hover:bg-green-700 text-white">
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Complete Workout
                    </Button>
                  </motion.div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};