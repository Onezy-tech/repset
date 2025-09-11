
'use client';

export default function ScheduleStats() {
  const stats = [
    {
      title: 'This Week Hours',
      value: '38.5',
      subtitle: 'of 40 scheduled',
      icon: 'ri-time-line',
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
      trend: '+2.5 hrs',
      trendUp: true
    },
    {
      title: 'Classes Taught',
      value: '12',
      subtitle: 'this week',
      icon: 'ri-group-line',
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
      trend: '+3 classes',
      trendUp: true
    },
    {
      title: 'Overtime Hours',
      value: '4.5',
      subtitle: 'this month',
      icon: 'ri-timer-line',
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
      trend: '+1.5 hrs',
      trendUp: false
    },
    {
      title: 'Schedule Adherence',
      value: '94%',
      subtitle: 'attendance rate',
      icon: 'ri-checkbox-circle-line',
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10',
      trend: '+2%',
      trendUp: true
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      {stats.map((stat, index) => (
        <div key={index} className="bg-gray-800 rounded-xl p-6 hover:bg-gray-750 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <div className={`w-12 h-12 ${stat.bgColor} rounded-lg flex items-center justify-center`}>
              <i className={`${stat.icon} w-6 h-6 flex items-center justify-center ${stat.color}`}></i>
            </div>
            <div className={`flex items-center gap-1 text-sm ${
              stat.trendUp ? 'text-green-500' : 'text-red-500'
            }`}>
              <i className={`${stat.trendUp ? 'ri-arrow-up-line' : 'ri-arrow-down-line'} w-4 h-4 flex items-center justify-center`}></i>
              {stat.trend}
            </div>
          </div>
          
          <div>
            <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
            <div className="text-gray-400 text-sm">{stat.subtitle}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
