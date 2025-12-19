'use client';

import { useState } from 'react';

export default function GoalsTracking() {
  const [showAddGoal, setShowAddGoal] = useState(false);

  const goals = [
    {
      id: 1,
      title: 'Lose 5kg',
      category: 'Weight Loss',
      current: 3.3,
      target: 5,
      unit: 'kg',
      deadline: '2024-06-01',
      status: 'on-track',
      icon: 'ri-scales-3-line',
      color: 'green'
    },
    {
      id: 2,
      title: 'Bench Press 100kg',
      category: 'Strength',
      current: 85,
      target: 100,
      unit: 'kg',
      deadline: '2024-05-15',
      status: 'on-track',
      icon: 'ri-fitness-line',
      color: 'red'
    },
    {
      id: 3,
      title: 'Run 5K in 25min',
      category: 'Cardio',
      current: 28,
      target: 25,
      unit: 'min',
      deadline: '2024-04-30',
      status: 'behind',
      icon: 'ri-run-line',
      color: 'blue'
    },
    {
      id: 4,
      title: '15% Body Fat',
      category: 'Body Composition',
      current: 12.8,
      target: 15,
      unit: '%',
      deadline: '2024-03-30',
      status: 'achieved',
      icon: 'ri-body-scan-line',
      color: 'purple'
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'achieved': return 'text-green-500';
      case 'on-track': return 'text-blue-500';
      case 'behind': return 'text-orange-500';
      default: return 'text-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'achieved': return 'ri-check-line';
      case 'on-track': return 'ri-time-line';
      case 'behind': return 'ri-alert-line';
      default: return 'ri-question-line';
    }
  };

  const getProgress = (goal: any) => {
    if (goal.title.includes('5K')) {
      return ((goal.target - goal.current) / (goal.target - 30)) * 100;
    }
    return (goal.current / goal.target) * 100;
  };

  return (
    <div className="bg-gray-800/40 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Goals Tracking</h2>
        <button 
          onClick={() => setShowAddGoal(!showAddGoal)}
          className="flex items-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white text-sm font-medium hover:scale-105 transition-all duration-300 whitespace-nowrap"
        >
          <i className="ri-add-line"></i>
          Add Goal
        </button>
      </div>

      <div className="space-y-4">
        {goals.map((goal) => {
          const progress = getProgress(goal);
          const isAchieved = goal.status === 'achieved';
          
          return (
            <div key={goal.id} className="bg-gray-900/50 rounded-xl p-4 hover:bg-gray-900/70 transition-all duration-300">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg bg-${goal.color}-600/20 flex items-center justify-center`}>
                    <i className={`${goal.icon} text-${goal.color}-500`}></i>
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">{goal.title}</h3>
                    <p className="text-gray-400 text-sm">{goal.category}</p>
                  </div>
                </div>
                
                <div className={`flex items-center gap-1 text-sm ${getStatusColor(goal.status)}`}>
                  <i className={getStatusIcon(goal.status)}></i>
                  <span className="capitalize">{goal.status.replace('-', ' ')}</span>
                </div>
              </div>

              <div className="mb-3">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-gray-400">Progress</span>
                  <span className="text-white font-medium">
                    {isAchieved ? 'Achieved!' : `${goal.current}${goal.unit} / ${goal.target}${goal.unit}`}
                  </span>
                </div>
                
                <div className="w-full bg-gray-700/30 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-700 ${
                      isAchieved 
                        ? 'bg-gradient-to-r from-green-600 to-green-500' 
                        : `bg-gradient-to-r from-${goal.color}-600 to-${goal.color}-500`
                    }`}
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Deadline: {new Date(goal.deadline).toLocaleDateString()}</span>
                <span>{Math.round(progress)}% Complete</span>
              </div>
            </div>
          );
        })}
      </div>

      {showAddGoal && (
        <div className="mt-4 p-4 bg-gray-900/50 rounded-xl border border-gray-700/50">
          <h3 className="text-white font-semibold mb-3">Add New Goal</h3>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Goal title"
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-red-500 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                placeholder="Target value"
                className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-red-500 focus:outline-none"
              />
              <input
                type="date"
                className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setShowAddGoal(false)}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white font-medium transition-colors whitespace-nowrap"
              >
                Add Goal
              </button>
              <button 
                onClick={() => setShowAddGoal(false)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
