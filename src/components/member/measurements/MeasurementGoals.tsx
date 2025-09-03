
'use client';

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
  const goals: MeasurementGoal[] = [
    {
      id: 'target-weight',
      title: 'Target Weight',
      current: 75.2,
      target: 72.0,
      unit: 'kg',
      progress: 47,
      deadline: '2024-03-01',
      icon: 'ri-scales-3-line',
      color: 'from-blue-500 to-blue-600',
      status: 'on-track'
    },
    {
      id: 'body-fat-goal',
      title: 'Body Fat Goal',
      current: 15.8,
      target: 12.0,
      unit: '%',
      progress: 65,
      deadline: '2024-04-15',
      icon: 'ri-pie-chart-line',
      color: 'from-red-500 to-red-600',
      status: 'ahead'
    },
    {
      id: 'muscle-goal',
      title: 'Muscle Gain',
      current: 63.4,
      target: 66.0,
      unit: 'kg',
      progress: 78,
      deadline: '2024-05-01',
      icon: 'ri-body-scan-line',
      color: 'from-green-500 to-green-600',
      status: 'achieved'
    }
  ];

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

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
      <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-3">
        <i className="ri-target-line text-purple-500 hover:rotate-12 transition-transform duration-300"></i>
        Measurement Goals
      </h3>
      
      <div className="space-y-4">
        {goals.map((goal) => {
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
                      <span className="text-gray-400">{goal.current} / {goal.target} {goal.unit}</span>
                      <div className={`flex items-center gap-1 ${getStatusColor(goal.status)}`}>
                        <i className={`${getStatusIcon(goal.status)} hover:rotate-12 transition-transform duration-300`}></i>
                        <span className="capitalize">{goal.status.replace('-', ' ')}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <span className="text-lg font-bold text-white">{goal.progress}%</span>
                  <div className="text-xs text-gray-400">
                    {daysRemaining > 0 ? `${daysRemaining}d left` : 'Overdue'}
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div 
                    className={`h-2 bg-gradient-to-r ${goal.color} rounded-full transition-all duration-500 ease-out`}
                    style={{ width: `${goal.progress}%` }}
                  ></div>
                </div>
                
                <div className="flex justify-between text-xs text-gray-400">
                  <span>Started</span>
                  <span>Deadline: {new Date(goal.deadline).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          );
        })}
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
