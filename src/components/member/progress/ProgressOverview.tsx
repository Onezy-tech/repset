'use client';

export default function ProgressOverview() {
  const stats = [
    {
      label: 'Total Workouts',
      value: '127',
      change: '+12%',
      trend: 'up',
      icon: 'ri-fitness-line',
      color: 'red'
    },
    {
      label: 'Active Days',
      value: '89',
      change: '+8%',
      trend: 'up',
      icon: 'ri-calendar-check-line',
      color: 'green'
    },
    {
      label: 'Calories Burned',
      value: '45.2K',
      change: '+15%',
      trend: 'up',
      icon: 'ri-fire-line',
      color: 'orange'
    },
    {
      label: 'Personal Records',
      value: '23',
      change: '+4',
      trend: 'up',
      icon: 'ri-trophy-line',
      color: 'yellow'
    }
  ];

  return (
    <div className="bg-gray-800/40 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Progress Overview</h2>
        <button className="text-gray-400 hover:text-white transition-colors">
          <i className="ri-more-line text-xl"></i>
        </button>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <div key={index} className="bg-gray-900/50 rounded-xl p-4 hover:bg-gray-900/70 transition-all duration-300">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-lg bg-${stat.color}-600/20 flex items-center justify-center`}>
                <i className={`${stat.icon} text-${stat.color}-500 text-lg`}></i>
              </div>
              <div className={`flex items-center gap-1 text-sm ${
                stat.trend === 'up' ? 'text-green-500' : 'text-red-500'
              }`}>
                <i className={`ri-arrow-${stat.trend}-line`}></i>
                {stat.change}
              </div>
            </div>
            
            <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
            <div className="text-gray-400 text-sm">{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
