'use client';

export default function ClassesOverview() {
  const stats = [
    {
      title: 'Today\'s Classes',
      value: '8',
      change: '+2 from yesterday',
      trend: 'up',
      icon: 'ri-calendar-line',
      color: 'text-green-400'
    },
    {
      title: 'Active Members',
      value: '156',
      change: '+12 new today',
      trend: 'up',
      icon: 'ri-user-line',
      color: 'text-blue-400'
    },
    {
      title: 'Average Attendance',
      value: '85%',
      change: '+5% from last week',
      trend: 'up',
      icon: 'ri-bar-chart-line',
      color: 'text-purple-400'
    },
    {
      title: 'Equipment Used',
      value: '24',
      change: '3 maintenance needed',
      trend: 'neutral',
      icon: 'ri-tools-line',
      color: 'text-orange-400'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      {stats.map((stat, index) => (
        <div key={index} className="bg-gray-900/50 backdrop-blur-sm border border-gray-800/50 rounded-xl p-6 hover:border-red-500/30 transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className={`w-12 h-12 flex items-center justify-center rounded-lg bg-gray-800/50 ${stat.color}`}>
              <i className={`${stat.icon} w-6 h-6 flex items-center justify-center`}></i>
            </div>
            <div className={`text-sm px-2 py-1 rounded-full ${
              stat.trend === 'up' ? 'bg-green-500/10 text-green-400' :
              stat.trend === 'down' ? 'bg-red-500/10 text-red-400' :
              'bg-gray-500/10 text-gray-400'
            }`}>
              {stat.trend === 'up' ? '↗' : stat.trend === 'down' ? '↘' : '→'}
            </div>
          </div>
          
          <div>
            <h3 className="text-2xl font-bold text-white mb-1">{stat.value}</h3>
            <p className="text-sm text-gray-400 mb-2">{stat.title}</p>
            <p className="text-xs text-gray-500">{stat.change}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
