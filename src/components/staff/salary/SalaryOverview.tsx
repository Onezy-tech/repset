
'use client';

export default function SalaryOverview() {
  const salaryStats = [
    {
      title: 'Current Salary',
      value: '$4,500',
      period: '/month',
      icon: 'ri-money-dollar-circle-line',
      change: '+5.2%',
      changeType: 'positive'
    },
    {
      title: 'Total Earned (YTD)',
      value: '$48,600',
      period: 'this year',
      icon: 'ri-line-chart-line',
      change: '+12.8%',
      changeType: 'positive'
    },
    {
      title: 'Bonuses & Incentives',
      value: '$2,300',
      period: 'this year',
      icon: 'ri-gift-line',
      change: '+25.4%',
      changeType: 'positive'
    },
    {
      title: 'Deductions',
      value: '$890',
      period: 'this month',
      icon: 'ri-subtract-line',
      change: '-3.1%',
      changeType: 'negative'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {salaryStats.map((stat, index) => (
        <div key={index} className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg p-6 hover:bg-gray-900/70 transition-all duration-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-red-500/20 rounded-lg flex items-center justify-center">
              <i className={`${stat.icon} text-xl text-red-500`}></i>
            </div>
            <span className={`text-sm px-2 py-1 rounded-full ${
              stat.changeType === 'positive' 
                ? 'bg-green-500/20 text-green-400' 
                : 'bg-red-500/20 text-red-400'
            }`}>
              {stat.change}
            </span>
          </div>
          
          <div className="space-y-1">
            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-bold text-white">{stat.value}</h3>
              <span className="text-gray-400 text-sm">{stat.period}</span>
            </div>
            <p className="text-gray-400 text-sm">{stat.title}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
