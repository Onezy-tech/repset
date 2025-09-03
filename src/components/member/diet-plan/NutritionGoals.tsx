
'use client';

interface NutritionGoal {
  id: string;
  title: string;
  current: number;
  target: number;
  unit: string;
  progress: number;
  icon: string;
  color: string;
  status: 'on-track' | 'excellent' | 'warning' | 'behind';
}

export default function NutritionGoals() {
  const goals: NutritionGoal[] = [
    {
      id: 'weight-loss',
      title: 'Weight Loss',
      current: 75,
      target: 70,
      unit: 'kg',
      progress: 65,
      icon: 'ri-scales-3-line',
      color: 'from-red-500 to-red-600',
      status: 'on-track'
    },
    {
      id: 'muscle-gain',
      title: 'Muscle Gain',
      current: 22,
      target: 25,
      unit: '%',
      progress: 88,
      icon: 'ri-body-scan-line',
      color: 'from-blue-500 to-blue-600',
      status: 'excellent'
    },
    {
      id: 'daily-protein',
      title: 'Daily Protein',
      current: 120,
      target: 140,
      unit: 'g',
      progress: 85,
      icon: 'ri-restaurant-2-line',
      color: 'from-green-500 to-green-600',
      status: 'excellent'
    }
  ];

  const getStatusColor = (status: NutritionGoal['status']) => {
    switch (status) {
      case 'excellent': return 'text-green-400';
      case 'warning': return 'text-blue-400';
      case 'on-track': return 'text-yellow-400';
      case 'behind': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusIcon = (status: NutritionGoal['status']) => {
    switch (status) {
      case 'excellent': return 'ri-star-line';
      case 'warning': return 'ri-thumb-up-line';
      case 'on-track': return 'ri-time-line';
      case 'behind': return 'ri-alert-line';
      default: return 'ri-question-line';
    }
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-green-500/10 transition-all duration-300">
      <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-3">
        <i className="ri-target-line text-green-500 hover:rotate-12 transition-transform duration-300"></i>
        Nutrition Goals
      </h3>
      
      <div className="space-y-4">
        {goals.map((goal) => (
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
              </div>
            </div>
            
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div 
                className={`h-2 bg-gradient-to-r ${goal.color} rounded-full transition-all duration-500 ease-out`}
                style={{ width: `${goal.progress}%` }}
              ></div>
            </div>
          </div>
        ))}
      </div>
      
      <button className="w-full mt-6 py-3 bg-gradient-to-r from-green-500 to-green-600 rounded-lg text-white font-medium hover:scale-[1.02] hover:shadow-lg hover:shadow-green-500/30 transition-all duration-300 whitespace-nowrap">
        <i className="ri-settings-line mr-2 hover:rotate-180 transition-transform duration-300"></i>
        Adjust Goals
      </button>
    </div>
  );
}
