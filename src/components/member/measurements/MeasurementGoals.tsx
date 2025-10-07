
'use client';

import { useBodyStats } from '@/hooks/useMeasurements';
import { api } from '@/lib/api';
import { calculateProgress, MEASUREMENT_FIELDS, safeValueToNumber } from '@/lib/measurement-utils';
import { MEASUREMENT_TYPE_CODES } from '@/types/member/measurements';
import { format } from 'date-fns';
import { useState } from 'react';
import AdjustGoalsModal from './modals/AdjustGoalsModal';
import SetGoalModal from './modals/SetGoalModal';

interface MeasurementGoal {
  id: string;
  title: string;
  current: number;
  target: number;
  unit: string;
  progress: number;
  deadline: Date;
  icon: string;
  color: string;
  status: 'on-track' | 'ahead' | 'behind' | 'achieved';
  type: string;
  description: string;
}

export default function MeasurementGoals() {
  const { data: profileData, isLoading: profileLoading } = api.memberProfile.getProfile.useQuery();
  const memberProfileId = profileData?.data?.id;
  
  const { latest, isLoading } = useBodyStats(memberProfileId || '', {
    enabled: !profileLoading && !!memberProfileId,
  });
  
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [showSetGoalModal, setShowSetGoalModal] = useState(false);
  const [showAdjustGoalsModal, setShowAdjustGoalsModal] = useState(false);
  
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
      deadline: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days from now
      icon: 'ri-scales-3-line',
      color: 'from-blue-500 to-blue-600',
      status: 'on-track' as const,
      type: MEASUREMENT_TYPE_CODES.WEIGHT,
      description: 'Reach target weight goal'
    },
    {
      id: 'body-fat-goal',
      title: 'Body Fat Goal',
      current: currentBodyFat,
      target: Math.max(currentBodyFat * 0.85, 8), // 15% body fat reduction
      unit: '%',
      progress: currentBodyFat > 0 ? calculateProgress(currentBodyFat, currentBodyFat * 1.15, currentBodyFat * 0.85) : 0,
      deadline: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000), // 120 days from now
      icon: 'ri-pie-chart-line',
      color: 'from-red-500 to-red-600',
      status: 'on-track' as const,
      type: MEASUREMENT_TYPE_CODES.BODY_FAT,
      description: 'Reduce body fat percentage'
    },
    {
      id: 'muscle-goal',
      title: 'Muscle Gain',
      current: currentMuscleMass,
      target: currentMuscleMass * 1.1, // 10% muscle gain
      unit: 'kg',
      progress: currentMuscleMass > 0 ? calculateProgress(currentMuscleMass, currentMuscleMass * 0.95, currentMuscleMass * 1.1) : 0,
      deadline: new Date(Date.now() + 150 * 24 * 60 * 60 * 1000), // 150 days from now
      icon: 'ri-body-scan-line',
      color: 'from-green-500 to-green-600',
      status: 'on-track' as const,
      type: MEASUREMENT_TYPE_CODES.MUSCLE_MASS,
      description: 'Increase muscle mass'
    }
  ].filter(goal => goal.current > 0); // Only show goals for measurements we have

  // Goal management handlers
  const handleSetNewGoal = (goalData: any) => {
    const field = MEASUREMENT_FIELDS.find(f => f.typeCode === goalData.measurementType);
    if (!field) return;

    const newGoal = {
      id: `goal-${Date.now()}`,
      type: goalData.measurementType,
      target: parseFloat(goalData.targetValue),
      current: 0, // Will be updated from real measurements
      deadline: goalData.deadline,
      status: 'on-track' as const,
      description: goalData.description || `Reach ${field.label.toLowerCase()} target`,
      unit: field.unit,
      title: field.label,
      progress: 0,
      color: field.typeCode === 'WEIGHT' ? 'from-blue-500 to-blue-600' :
             field.typeCode === 'BODY_FAT' ? 'from-red-500 to-red-600' :
             field.typeCode === 'MUSCLE_MASS' ? 'from-green-500 to-green-600' :
             'from-purple-500 to-purple-600',
      icon: field.icon
    };

    // In a real app, this would save to the database
    
    // Show success feedback
    alert(`🎯 New goal created: ${newGoal.title}!\nTarget: ${newGoal.target} ${newGoal.unit}\nDeadline: ${format(newGoal.deadline, 'MMM dd, yyyy')}`);
    
    // TODO: Implement actual goal persistence
  };

  const handleUpdateGoal = (goalId: string, updates: any) => {
    // In a real app, this would update the goal in the database
    
    // Show success feedback
    alert('📝 Goal updated successfully!');
    
    // TODO: Implement actual goal update
  };

  const handleDeleteGoal = (goalId: string) => {
    // In a real app, this would delete the goal from the database
    
    // Show success feedback
    alert('🗑️ Goal deleted successfully!');
    
    // TODO: Implement actual goal deletion
  };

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

  const getDaysRemaining = (deadline: Date) => {
    const today = new Date();
    const diffTime = deadline.getTime() - today.getTime();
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
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-4 sm:p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
      <h3 className="text-lg font-semibold text-white mb-4 sm:mb-6 flex items-center gap-3">
        <i className="ri-target-line text-purple-500 hover:rotate-12 transition-transform duration-300"></i>
        Measurement Goals
      </h3>
      
      <div className="space-y-3 sm:space-y-4">
        {goals.length === 0 ? (
          <div className="text-center py-6 sm:py-8 text-gray-400">
            <i className="ri-target-line text-3xl sm:text-4xl mb-3 block"></i>
            <p className="font-medium mb-1 text-sm sm:text-base">No Goals Set</p>
            <p className="text-xs sm:text-sm">Add some measurements first to set personalized goals</p>
          </div>
        ) : (
          goals.map((goal) => {
          const daysRemaining = getDaysRemaining(goal.deadline);
          
          return (
            <div 
              key={goal.id}
              className="bg-gray-900/50 rounded-lg p-3 sm:p-4 hover:bg-gray-900/70 hover:scale-[1.02] transition-all duration-300"
            >
              <div className="flex items-start sm:items-center justify-between mb-3 gap-3">
                <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                  <div className={`w-8 h-8 flex items-center justify-center bg-gradient-to-r ${goal.color} rounded-lg hover:rotate-12 transition-transform duration-300 flex-shrink-0`}>
                    <i className={`${goal.icon} text-white text-sm`}></i>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-white truncate">{goal.title}</h4>
                    <div className="flex flex-col xs:flex-row xs:items-center gap-1 xs:gap-2 text-xs">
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
                
                <div className="text-right flex-shrink-0">
                  <span className="text-base sm:text-lg font-bold text-white">{Math.round(goal.progress)}%</span>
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
                  <span className="truncate ml-2">Deadline: {goal.deadline.toLocaleDateString()}</span>
                </div>
              </div>
            </div>
            );
          })
        )}
      </div>
      <div className="mt-4 sm:mt-6 space-y-2 sm:space-y-3">
        <button 
          onClick={() => setShowSetGoalModal(true)}
          className="w-full py-2 sm:py-3 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg text-white font-medium hover:scale-[1.02] hover:shadow-lg hover:shadow-purple-500/30 transition-all duration-300 text-sm sm:text-base"
        >
          <i className="ri-add-line mr-2 hover:rotate-90 transition-transform duration-300"></i>
          Set New Goal
        </button>
        
        <button 
          onClick={() => setShowAdjustGoalsModal(true)}
          disabled={goals.length === 0}
          className="w-full py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed rounded-lg text-gray-300 text-xs sm:text-sm hover:scale-[1.02] transition-all duration-300"
        >
          <i className="ri-settings-line mr-2 hover:rotate-180 transition-transform duration-300"></i>
          Adjust Current Goals
        </button>
      </div>
      
      {/* Modals */}
      <SetGoalModal
        isOpen={showSetGoalModal}
        onClose={() => setShowSetGoalModal(false)}
        onSave={handleSetNewGoal}
      />
      
      <AdjustGoalsModal
        isOpen={showAdjustGoalsModal}
        onClose={() => setShowAdjustGoalsModal(false)}
        goals={goals}
        onUpdateGoal={handleUpdateGoal}
        onDeleteGoal={handleDeleteGoal}
      />
    </div>
  );
}
