
'use client';

interface BodyStat {
  id: string;
  label: string;
  current: number;
  previous: number;
  unit: string;
  icon: string;
  color: string;
  trend: 'up' | 'down' | 'stable';
}

export default function BodyStatsOverview() {
  const bodyStats: BodyStat[] = [
    {
      id: 'weight',
      label: 'Weight',
      current: 75.2,
      previous: 76.5,
      unit: 'kg',
      icon: 'ri-scales-3-line',
      color: 'from-blue-500 to-blue-600',
      trend: 'down'
    },
    {
      id: 'body-fat',
      label: 'Body Fat',
      current: 15.8,
      previous: 17.2,
      unit: '%',
      icon: 'ri-pie-chart-line',
      color: 'from-red-500 to-red-600',
      trend: 'down'
    },
    {
      id: 'muscle-mass',
      label: 'Muscle Mass',
      current: 63.4,
      previous: 62.1,
      unit: 'kg',
      icon: 'ri-body-scan-line',
      color: 'from-green-500 to-green-600',
      trend: 'up'
    },
    {
      id: 'bmi',
      label: 'BMI',
      current: 23.4,
      previous: 23.8,
      unit: '',
      icon: 'ri-heart-pulse-line',
      color: 'from-purple-500 to-purple-600',
      trend: 'down'
    }
  ];

  const getTrendIcon = (trend: BodyStat['trend']) => {
    return trend === 'up' ? 'ri-arrow-up-line' : 'ri-arrow-down-line';
  };

  const getTrendColor = (trend: BodyStat['trend']) => {
    return trend === 'up' ? 'text-green-400' : 'text-red-400';
  };

  const calculateChange = (current: number, previous: number) => {
    const change = Math.abs(current - previous);
    return change.toFixed(1);
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
      <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
        <i className="ri-dashboard-line text-purple-500 hover:rotate-180 transition-transform duration-300"></i>
        Body Stats Overview
      </h3>
      
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {bodyStats.map((stat) => (
          <div 
            key={stat.id}
            className="bg-gray-900/50 rounded-lg p-4 hover:scale-105 hover:bg-gray-900/70 transition-all duration-300 group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 flex items-center justify-center bg-gradient-to-r ${stat.color} rounded-lg group-hover:rotate-12 transition-transform duration-300`}>
                <i className={`${stat.icon} text-white text-lg`}></i>
              </div>
              <div className={`flex items-center gap-1 ${getTrendColor(stat.trend)}`}>
                <i className={`${getTrendIcon(stat.trend)} text-sm animate-pulse`}></i>
                <span className="text-xs font-medium">
                  {calculateChange(stat.current, stat.previous)}{stat.unit}
                </span>
              </div>
            </div>
            
            <div className="space-y-1">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-white">{stat.current}</span>
                <span className="text-sm text-gray-400">{stat.unit}</span>
              </div>
              <div className="text-xs text-gray-400">
                Previous: {stat.previous}{stat.unit}
              </div>
              <div className="text-xs font-medium text-gray-300">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-6 p-4 bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-lg">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 flex items-center justify-center bg-gradient-to-r from-purple-500 to-blue-500 rounded-full">
            <i className="ri-information-line text-white text-sm"></i>
          </div>
          <div>
            <h4 className="text-sm font-medium text-white">Great Progress!</h4>
            <p className="text-xs text-gray-400">You've lost 1.3kg and gained 1.3kg muscle mass this month</p>
          </div>
        </div>
      </div>
    </div>
  );
}
