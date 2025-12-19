'use client';

import { useState } from 'react';

export default function StrengthProgress() {
  const [selectedExercise, setSelectedExercise] = useState('bench-press');

  const strengthData = [
    {
      id: 'bench-press',
      name: 'Bench Press',
      current: '85',
      previous: '75',
      unit: 'kg',
      reps: '5',
      icon: 'ri-repeat-line',
      progress: [70, 72, 75, 78, 80, 82, 85]
    },
    {
      id: 'squat',
      name: 'Squat',
      current: '120',
      previous: '110',
      unit: 'kg',
      reps: '5',
      icon: 'ri-arrow-down-line',
      progress: [100, 105, 110, 112, 115, 118, 120]
    },
    {
      id: 'deadlift',
      name: 'Deadlift',
      current: '140',
      previous: '125',
      unit: 'kg',
      reps: '3',
      icon: 'ri-arrow-up-line',
      progress: [115, 120, 125, 130, 135, 138, 140]
    },
    {
      id: 'overhead-press',
      name: 'Overhead Press',
      current: '55',
      previous: '50',
      unit: 'kg',
      reps: '5',
      icon: 'ri-hand-line',
      progress: [45, 47, 50, 52, 53, 54, 55]
    }
  ];

  const currentExercise = strengthData.find(ex => ex.id === selectedExercise) || strengthData[0];
  const maxProgress = currentExercise ? Math.max(...currentExercise.progress) : 0;

  return (
    <div className="bg-gray-800/40 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Strength Progress</h2>
        <button className="text-gray-400 hover:text-white transition-colors">
          <i className="ri-bar-chart-line text-xl"></i>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {strengthData.map((exercise) => (
          <button
            key={exercise.id}
            onClick={() => setSelectedExercise(exercise.id)}
            className={`p-3 rounded-xl text-left transition-all duration-300 ${
              selectedExercise === exercise.id
                ? 'bg-red-600/20 border border-red-600/50'
                : 'bg-gray-900/50 hover:bg-gray-900/70 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-6 h-6 rounded-lg ${
                selectedExercise === exercise.id ? 'bg-red-600/30' : 'bg-gray-700/50'
              } flex items-center justify-center`}>
                <i className={`${exercise.icon} text-xs ${
                  selectedExercise === exercise.id ? 'text-red-400' : 'text-gray-400'
                }`}></i>
              </div>
              <span className={`text-sm font-medium ${
                selectedExercise === exercise.id ? 'text-white' : 'text-gray-300'
              }`}>
                {exercise.name}
              </span>
            </div>
            <div className={`text-lg font-bold ${
              selectedExercise === exercise.id ? 'text-white' : 'text-gray-300'
            }`}>
              {exercise.current}{exercise.unit}
            </div>
            <div className={`text-xs ${
              selectedExercise === exercise.id ? 'text-red-400' : 'text-gray-500'
            }`}>
              +{parseInt(exercise.current) - parseInt(exercise.previous)}{exercise.unit}
            </div>
          </button>
        ))}
      </div>

      <div className="bg-gray-900/50 rounded-xl p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-white">{currentExercise?.name}</h3>
            <p className="text-gray-400 text-sm">1RM Progress - Last 7 Sessions</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-white">
              {currentExercise?.current}{currentExercise?.unit}
            </div>
            <div className="text-green-500 text-sm">
              +{currentExercise ? parseInt(currentExercise.current) - parseInt(currentExercise.previous) : 0}{currentExercise?.unit} ({currentExercise?.reps} reps)
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {currentExercise?.progress.map((weight, index) => (
            <div key={index} className="flex items-center gap-3">
              <div className="w-12 text-gray-400 text-sm">S{index + 1}</div>
              <div className="flex-1 bg-gray-700/30 rounded-full h-6 relative overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-red-500 rounded-full transition-all duration-700"
                  style={{ width: `${(weight / maxProgress) * 100}%` }}
                />
                <div className="absolute inset-0 flex items-center px-3">
                  <span className="text-white text-sm font-medium">
                    {weight}{currentExercise?.unit}
                  </span>
                </div>
              </div>
            </div>
          )) || []}
        </div>
      </div>
    </div>
  );
}
