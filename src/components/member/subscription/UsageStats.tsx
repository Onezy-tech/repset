'use client';

export default function UsageStats() {
  const stats = [
    {
      label: 'Gym Visits',
      current: 18,
      limit: 'Unlimited',
      percentage: 100,
      icon: 'ri-building-line',
      color: 'text-green-500'
    },
    {
      label: 'Personal Training',
      current: 2,
      limit: 4,
      percentage: 50,
      icon: 'ri-user-heart-line',
      color: 'text-blue-500'
    },
    {
      label: 'Group Classes',
      current: 8,
      limit: 'Unlimited',
      percentage: 100,
      icon: 'ri-team-line',
      color: 'text-purple-500'
    },
    {
      label: 'Guest Passes',
      current: 1,
      limit: 2,
      percentage: 50,
      icon: 'ri-user-add-line',
      color: 'text-yellow-500'
    }
  ];

  const getProgressColor = (percentage: number) => {
    if (percentage >= 80) return 'bg-red-500';
    if (percentage >= 60) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Usage This Month</h2>
          <p className="text-gray-400">Track your plan usage</p>
        </div>
        
        <div className="text-right">
          <p className="text-sm text-gray-400">Billing Period</p>
          <p className="text-sm font-medium text-white">Jan 15 - Feb 15</p>
        </div>
      </div>

      <div className="space-y-4">
        {stats.map((stat, index) => (
          <div key={index} className="bg-gray-700/30 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-600/50 rounded-lg flex items-center justify-center">
                  <i className={`${stat.icon} ${stat.color} text-lg`}></i>
                </div>
                <div>
                  <p className="font-medium text-white">{stat.label}</p>
                  <p className="text-sm text-gray-400">
                    {stat.current} of {stat.limit} used
                  </p>
                </div>
              </div>
              
              <div className="text-right">
                <p className="text-lg font-bold text-white">{stat.current}</p>
                {stat.limit !== 'Unlimited' && (
                  <p className="text-xs text-gray-400">/{stat.limit}</p>
                )}
              </div>
            </div>
            
            {stat.limit !== 'Unlimited' && (
              <div className="w-full bg-gray-600 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(stat.percentage)}`}
                  style={{ width: `${stat.percentage}%` }}
                ></div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-6 p-4 bg-gradient-to-r from-red-600/10 to-red-700/10 border border-red-500/20 rounded-xl">
        <div className="flex items-center gap-3 mb-2">
          <i className="ri-vip-crown-line text-red-500"></i>
          <p className="font-medium text-white">Premium Benefits</p>
        </div>
        <p className="text-sm text-gray-400">
          You're getting the most out of your Premium Plus plan! Consider upgrading to Elite for even more benefits.
        </p>
      </div>
    </div>
  );
}