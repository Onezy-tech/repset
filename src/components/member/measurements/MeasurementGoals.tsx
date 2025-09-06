
'use client';

import { useBodyStats } from '@/hooks/useMeasurements';
import { api } from '@/lib/api';
import { calculateProgress, safeValueToNumber } from '@/lib/measurement-utils';
import { MEASUREMENT_TYPE_CODES } from '@/types/member/measurements';
import { useState } from 'react';

interface MeasurementGoal {
  id: string;
  title: string;
  current: number;
  target: number;
  unit: string;
  progress: number;
  deadline: string;
  icon: string;
  color: string;
  status: 'on-track' | 'ahead' | 'behind' | 'achieved';
}

export default function MeasurementGoals() {
  const { data: profileData, isLoading: profileLoading } = api.memberProfile.getProfile.useQuery();
  const memberProfileId = profileData?.data?.id;
  
  const { latest, isLoading } = useBodyStats(memberProfileId || '', {
    enabled: !profileLoading && !!memberProfileId,
  });
  
  const [showAddGoal, setShowAddGoal] = useState(false);
  
  const currentWeight = safeValueToNumber(latest[MEASUREMENT_TYPE_CODES.WEIGHT]?.value);
  const currentBodyFat = safeValueToNumber(latest[MEASUREMENT_TYPE_CODES.BODY_FAT]?.value);
  const currentMuscleMass = safeValueToNumber(latest[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.value);
  
  // Sample goals - in a real app, these would be stored in the database
  const goals: MeasurementGoal[] = [
    {
      id: 'target-weight',
      title: 'Target Weight',
      current: currentWeight,
      target: Math.max(currentWeight * 0.95, 50), // 5% weight loss goal
      unit: 'kg',
      progress: currentWeight > 0 ? calculateProgress(currentWeight, currentWeight * 1.05, currentWeight * 0.95) : 0,
      deadline: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] || '', // 90 days from now
      icon: 'ri-scales-3-line',
      color: 'from-blue-500 to-blue-600',
      status: 'on-track' as const
    },
    {
      id: 'body-fat-goal',
      title: 'Body Fat Goal',
      current: currentBodyFat,
      target: Math.max(currentBodyFat * 0.85, 8), // 15% body fat reduction
      unit: '%',
      progress: currentBodyFat > 0 ? calculateProgress(currentBodyFat, currentBodyFat * 1.15, currentBodyFat * 0.85) : 0,
      deadline: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] || '', // 120 days from now
      icon: 'ri-pie-chart-line',
      color: 'from-red-500 to-red-600',
      status: 'on-track' as const
    },
    {
      id: 'muscle-goal',
      title: 'Muscle Gain',
      current: currentMuscleMass,
      target: currentMuscleMass * 1.1, // 10% muscle gain
      unit: 'kg',
      progress: currentMuscleMass > 0 ? calculateProgress(currentMuscleMass, currentMuscleMass * 0.95, currentMuscleMass * 1.1) : 0,
      deadline: new Date(Date.now() + 150 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] || '', // 150 days from now
      icon: 'ri-body-scan-line',
      color: 'from-green-500 to-green-600',
      status: 'on-track' as const
    }
  ].filter(goal => goal.current > 0); // Only show goals for measurements we have

  const getStatusColor = (status: MeasurementGoal['status']) => {
    switch (status) {
      case 'achieved': return 'text-green-400';
      case 'ahead': return 'text-blue-400';
      case 'on-track': return 'text-yellow-400';
      case 'behind': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusIcon = (status: MeasurementGoal['status']) => {
    switch (status) {
      case 'achieved': return 'ri-star-line';
      case 'ahead': return 'ri-rocket-line';
      case 'on-track': return 'ri-time-line';
      case 'behind': return 'ri-alarm-warning-line';
      default: return 'ri-question-line';
    }
  };

  const getDaysRemaining = (deadline: string) => {
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const diffTime = deadlineDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  if (isLoading || profileLoading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
        <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-3">
          <i className="ri-target-line text-purple-500 hover:rotate-12 transition-transform duration-300"></i>
          Measurement Goals
        </h3>
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-gray-700/30 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
      <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-3">
        <i className="ri-target-line text-purple-500 hover:rotate-12 transition-transform duration-300"></i>
        Measurement Goals
      </h3>
      
      <div className="space-y-4">
        {goals.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <i className="ri-target-line text-4xl mb-3 block"></i>
            <p className="font-medium mb-1">No Goals Set</p>
            <p className="text-sm">Add some measurements first to set personalized goals</p>
          </div>
        ) : (
          goals.map((goal) => {
          const daysRemaining = getDaysRemaining(goal.deadline);
          
          return (
            <div 
              key={goal.id}
              className="bg-gray-900/50 rounded-lg p-4 hover:bg-gray-900/70 hover:scale-[1.02] transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 flex items-center justify-center bg-gradient-to-r ${goal.color} rounded-lg hover:rotate-12 transition-transform duration-300`}>
                    <i className={`${goal.icon} text-white text-sm`}></i>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-white">{goal.title}</h4>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-gray-400">
                        {safeValueToNumber(goal.current).toFixed(1)} / {safeValueToNumber(goal.target).toFixed(1)} {goal.unit}
                      </span>
                      <div className={`flex items-center gap-1 ${getStatusColor(goal.status)}`}>
                        <i className={`${getStatusIcon(goal.status)} hover:rotate-12 transition-transform duration-300`}></i>
                        <span className="capitalize">{goal.status.replace('-', ' ')}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <span className="text-lg font-bold text-white">{Math.round(goal.progress)}%</span>
                  <div className="text-xs text-gray-400">
                    {daysRemaining > 0 ? `${daysRemaining}d left` : 'Overdue'}
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div 
                    className={`h-2 bg-gradient-to-r ${goal.color} rounded-full transition-all duration-500 ease-out`}
                    style={{ width: `${Math.min(Math.max(goal.progress, 0), 100)}%` }}
                  ></div>
                </div>
                
                <div className="flex justify-between text-xs text-gray-400">
                  <span>Started</span>
                  <span>Deadline: {new Date(goal.deadline).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
            );
          })
        )}
      </div>
      <div className="mt-6 space-y-3">
        <button className="w-full py-3 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg text-white font-medium hover:scale-[1.02] hover:shadow-lg hover:shadow-purple-500/30 transition-all duration-300 whitespace-nowrap">
          <i className="ri-add-line mr-2 hover:rotate-90 transition-transform duration-300"></i>
          Set New Goal
        </button>
        
        <button className="w-full py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-300 text-sm hover:scale-[1.02] transition-all duration-300 whitespace-nowrap">
          <i className="ri-settings-line mr-2 hover:rotate-180 transition-transform duration-300"></i>
          Adjust Current Goals
        </button>
      </div>
    </div>
  );
}
