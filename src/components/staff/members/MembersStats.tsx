'use client';

export default function MembersStats() {
  const stats = [
    {
      title: 'Total Members',
      value: '1,247',
      change: '+12%',
      changeType: 'positive',
      icon: 'ri-user-line'
    },
    {
      title: 'Active Today',
      value: '342',
      change: '+8%',
      changeType: 'positive',
      icon: 'ri-pulse-line'
    },
    {
      title: 'New This Month',
      value: '87',
      change: '+24%',
      changeType: 'positive',
      icon: 'ri-user-add-line'
    },
    {
      title: 'Expiring Soon',
      value: '23',
      change: '-5%',
      changeType: 'negative',
      icon: 'ri-time-line'
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {stats.map((stat, index) => (
        <div
          key={index}
          className="bg-gray-900/50 backdrop-blur-sm border border-gray-800/50 rounded-xl p-6 hover:border-red-500/30 transition-all duration-200"
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`w-12 h-12 rounded-lg bg-red-500/10 flex items-center justify-center`}>
              <i className={`${stat.icon} text-red-400 w-6 h-6 flex items-center justify-center`}></i>
            </div>
            <span className={`text-sm font-medium px-2 py-1 rounded-full ${
              stat.changeType === 'positive' 
                ? 'text-green-400 bg-green-500/10' 
                : 'text-red-400 bg-red-500/10'
            }`}>
              {stat.change}
            </span>
          </div>
          
          <div>
            <p className="text-2xl font-bold text-white mb-1">{stat.value}</p>
            <p className="text-gray-400 text-sm">{stat.title}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
