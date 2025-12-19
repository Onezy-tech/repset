'use client';

export default function ClassesStats() {
  const weeklyStats = [
    { day: 'Mon', classes: 8, attendance: 85 },
    { day: 'Tue', classes: 6, attendance: 92 },
    { day: 'Wed', classes: 10, attendance: 78 },
    { day: 'Thu', classes: 7, attendance: 88 },
    { day: 'Fri', classes: 9, attendance: 95 },
    { day: 'Sat', classes: 12, attendance: 82 },
    { day: 'Sun', classes: 5, attendance: 90 }
  ];

  const popularClasses = [
    { name: 'HIIT Training', participants: 145, growth: '+12%', trend: 'up' },
    { name: 'Yoga Flow', participants: 132, growth: '+8%', trend: 'up' },
    { name: 'Spin Class', participants: 98, growth: '-3%', trend: 'down' },
    { name: 'Pilates Core', participants: 87, growth: '+15%', trend: 'up' },
    { name: 'CrossFit', participants: 76, growth: '+22%', trend: 'up' }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Weekly Stats Chart */}
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800/50 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-6">Weekly Class Statistics</h3>
        
        <div className="space-y-4">
          {weeklyStats.map((stat, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center gap-4 min-w-[100px]">
                <span className="text-sm font-medium text-gray-300 w-8">{stat.day}</span>
                <span className="text-sm text-gray-400">{stat.classes} classes</span>
              </div>
              
              <div className="flex-1 mx-4">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs text-gray-500">Attendance</span>
                  <span className="text-xs font-medium text-white">{stat.attendance}%</span>
                </div>
                <div className="w-full bg-gray-700/50 rounded-full h-2">
                  <div 
                    className="bg-red-500 rounded-full h-2 transition-all"
                    style={{ width: `${stat.attendance}%` }}
                  ></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Popular Classes */}
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800/50 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-6">Most Popular Classes</h3>
        
        <div className="space-y-4">
          {popularClasses.map((classItem, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 flex items-center justify-center bg-red-500/10 text-red-400 rounded-lg text-sm font-bold">
                  {index + 1}
                </div>
                <div>
                  <h4 className="font-medium text-white">{classItem.name}</h4>
                  <p className="text-sm text-gray-400">{classItem.participants} participants</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${
                  classItem.trend === 'up' ? 'text-green-400' : 'text-red-400'
                }`}>
                  {classItem.growth}
                </span>
                <div className={`w-6 h-6 flex items-center justify-center rounded-full ${
                  classItem.trend === 'up' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  <i className={`ri-arrow-${classItem.trend === 'up' ? 'up' : 'down'}-line w-3 h-3 flex items-center justify-center`}></i>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
