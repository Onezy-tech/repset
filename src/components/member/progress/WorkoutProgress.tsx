'use client';

import { useState } from 'react';

export default function WorkoutProgress() {
  const [selectedMetric, setSelectedMetric] = useState('frequency');

  const workoutData = [
    { day: 'Mon', frequency: 2, duration: 85, calories: 420 },
    { day: 'Tue', frequency: 1, duration: 65, calories: 310 },
    { day: 'Wed', frequency: 3, duration: 120, calories: 580 },
    { day: 'Thu', frequency: 1, duration: 45, calories: 220 },
    { day: 'Fri', frequency: 2, duration: 90, calories: 450 },
    { day: 'Sat', frequency: 1, duration: 75, calories: 380 },
    { day: 'Sun', frequency: 0, duration: 0, calories: 0 }
  ];

  const metrics = [
    { key: 'frequency', label: 'Frequency', unit: 'workouts', color: 'red' },
    { key: 'duration', label: 'Duration', unit: 'min', color: 'blue' },
    { key: 'calories', label: 'Calories', unit: 'kcal', color: 'orange' }
  ];

  const maxValue = Math.max(...workoutData.map(d => d[selectedMetric as keyof typeof d] as number));

  return (
    <div className="bg-gray-800/40 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Workout Progress</h2>
        <div className="flex bg-gray-700/50 rounded-full p-1">
          {metrics.map((metric) => (
            <button
              key={metric.key}
              onClick={() => setSelectedMetric(metric.key)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-all duration-300 whitespace-nowrap ${
                selectedMetric === metric.key
                  ? 'bg-red-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {metric.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {workoutData.map((data, index) => {
          const value = data[selectedMetric as keyof typeof data] as number;
          const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
          const currentMetric = metrics.find(m => m.key === selectedMetric);

          return (
            <div key={index} className="flex items-center gap-4">
              <div className="w-8 text-gray-400 text-sm font-medium">{data.day}</div>
              
              <div className="flex-1 bg-gray-700/30 rounded-full h-8 relative overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r from-${currentMetric?.color}-600 to-${currentMetric?.color}-500 rounded-full transition-all duration-700 ease-out`}
                  style={{ width: `${percentage}%` }}
                />
                <div className="absolute inset-0 flex items-center px-3">
                  <span className="text-white text-sm font-medium">
                    {value > 0 ? `${value} ${currentMetric?.unit}` : 'Rest day'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-700/50">
        <div className="text-gray-400 text-sm">Weekly Average</div>
        <div className="text-white font-semibold">
          {Math.round(workoutData.reduce((sum, d) => sum + (d[selectedMetric as keyof typeof d] as number), 0) / 7)} {metrics.find(m => m.key === selectedMetric)?.unit}
        </div>
      </div>
    </div>
  );
}
