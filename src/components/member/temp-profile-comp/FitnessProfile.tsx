'use client';

import { useState } from 'react';

export default function FitnessProfile() {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    height: '5\'10"',
    weight: '175 lbs',
    fitnessLevel: 'Intermediate',
    goals: ['Weight Loss', 'Muscle Gain'],
    injuries: 'Previous knee injury',
    preferredWorkoutTime: 'Morning',
    workoutFrequency: '4-5 times per week'
  });

  const fitnessLevels = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
  const goalOptions = ['Weight Loss', 'Muscle Gain', 'Strength Building', 'Endurance', 'General Fitness', 'Flexibility'];
  const workoutTimes = ['Early Morning', 'Morning', 'Afternoon', 'Evening', 'Night'];

  const handleGoalToggle = (goal: string) => {
    setFormData(prev => ({
      ...prev,
      goals: prev.goals.includes(goal) 
        ? prev.goals.filter(g => g !== goal)
        : [...prev.goals, goal]
    }));
  };

  return (
    <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg rounded-xl p-6 border border-gray-700/50">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <i className="ri-heart-pulse-line text-red-500"></i>
          Fitness Profile
        </h2>
        <button 
          onClick={() => setIsEditing(!isEditing)}
          className="flex items-center gap-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-white text-sm hover:scale-105 transition-all duration-300"
        >
          <i className={`${isEditing ? 'ri-save-line' : 'ri-edit-line'} hover:rotate-12 transition-transform duration-300`}></i>
          {isEditing ? 'Save' : 'Edit'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Height</label>
            {isEditing ? (
              <input
                type="text"
                value={formData.height}
                onChange={(e) => setFormData(prev => ({ ...prev, height: e.target.value }))}
                className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
              />
            ) : (
              <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{formData.height}</div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Weight</label>
            {isEditing ? (
              <input
                type="text"
                value={formData.weight}
                onChange={(e) => setFormData(prev => ({ ...prev, weight: e.target.value }))}
                className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
              />
            ) : (
              <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{formData.weight}</div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Fitness Level</label>
            {isEditing ? (
              <select
                value={formData.fitnessLevel}
                onChange={(e) => setFormData(prev => ({ ...prev, fitnessLevel: e.target.value }))}
                className="w-full px-3 py-2 pr-8 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
              >
                {fitnessLevels.map(level => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            ) : (
              <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{formData.fitnessLevel}</div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Fitness Goals</label>
            {isEditing ? (
              <div className="space-y-2">
                {goalOptions.map(goal => (
                  <label key={goal} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.goals.includes(goal)}
                      onChange={() => handleGoalToggle(goal)}
                      className="w-4 h-4 text-red-500 bg-gray-700 border-gray-600 rounded focus:ring-red-500"
                    />
                    <span className="text-white text-sm">{goal}</span>
                  </label>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {formData.goals.map(goal => (
                  <span key={goal} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-sm border border-red-500/30">
                    {goal}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Preferred Workout Time</label>
            {isEditing ? (
              <select
                value={formData.preferredWorkoutTime}
                onChange={(e) => setFormData(prev => ({ ...prev, preferredWorkoutTime: e.target.value }))}
                className="w-full px-3 py-2 pr-8 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
              >
                {workoutTimes.map(time => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </select>
            ) : (
              <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{formData.preferredWorkoutTime}</div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Workout Frequency</label>
            {isEditing ? (
              <input
                type="text"
                value={formData.workoutFrequency}
                onChange={(e) => setFormData(prev => ({ ...prev, workoutFrequency: e.target.value }))}
                className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
              />
            ) : (
              <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{formData.workoutFrequency}</div>
            )}
          </div>
        </div>
      </div>

      {formData.injuries && (
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-300 mb-2">Medical Conditions / Injuries</label>
          {isEditing ? (
            <textarea
              value={formData.injuries}
              onChange={(e) => setFormData(prev => ({ ...prev, injuries: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300 resize-none"
            />
          ) : (
            <div className="px-3 py-2 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-yellow-400">
              <i className="ri-alert-line mr-2"></i>
              {formData.injuries}
            </div>
          )}
        </div>
      )}
    </div>
  );
}