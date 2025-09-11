
'use client';

export default function BenefitsOverview() {
  const benefits = [
    {
      category: 'Health Insurance',
      items: [
        { name: 'Medical Coverage', value: '$450/month', status: 'Active', coverage: '80% covered by employer' },
        { name: 'Dental Coverage', value: '$65/month', status: 'Active', coverage: '100% covered by employer' },
        { name: 'Vision Coverage', value: '$25/month', status: 'Active', coverage: '100% covered by employer' }
      ],
      icon: 'ri-heart-pulse-line',
      color: 'green'
    },
    {
      category: 'Retirement',
      items: [
        { name: '401(k) Plan', value: '6% match', status: 'Active', coverage: 'Up to 6% company match' },
        { name: 'Roth IRA', value: '$500/month', status: 'Active', coverage: 'Employee contribution' }
      ],
      icon: 'ri-funds-line',
      color: 'blue'
    },
    {
      category: 'Time Off',
      items: [
        { name: 'Vacation Days', value: '15 days', status: 'Available', coverage: '8 days remaining' },
        { name: 'Sick Leave', value: '10 days', status: 'Available', coverage: '10 days remaining' },
        { name: 'Personal Days', value: '3 days', status: 'Available', coverage: '2 days remaining' }
      ],
      icon: 'ri-calendar-check-line',
      color: 'purple'
    },
    {
      category: 'Additional Benefits',
      items: [
        { name: 'Gym Membership', value: 'Free', status: 'Active', coverage: 'Full access to all facilities' },
        { name: 'Professional Development', value: '$1,500/year', status: 'Available', coverage: '$800 remaining' },
        { name: 'Life Insurance', value: '2x salary', status: 'Active', coverage: 'Employer provided' }
      ],
      icon: 'ri-gift-line',
      color: 'orange'
    }
  ];

  const getColorClasses = (color: string) => {
    const colors = {
      green: 'bg-green-500/20 text-green-400',
      blue: 'bg-blue-500/20 text-blue-400',
      purple: 'bg-purple-500/20 text-purple-400',
      orange: 'bg-orange-500/20 text-orange-400'
    };
    return colors[color as keyof typeof colors];
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white flex items-center gap-3">
            <div className="w-6 h-6 flex items-center justify-center">
              <i className="ri-shield-star-line text-red-500"></i>
            </div>
            Benefits Overview
          </h2>
          <button className="text-red-400 hover:text-red-300 text-sm flex items-center gap-2">
            <div className="w-4 h-4 flex items-center justify-center">
              <i className="ri-settings-line"></i>
            </div>
            Manage Benefits
          </button>
        </div>
      </div>
      
      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {benefits.map((benefit, index) => (
            <div key={index} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getColorClasses(benefit.color)}`}>
                  <i className={`${benefit.icon} text-lg`}></i>
                </div>
                <h3 className="font-medium text-white">{benefit.category}</h3>
              </div>
              
              <div className="space-y-3">
                {benefit.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="bg-gray-900/30 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-white text-sm font-medium">{item.name}</h4>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        item.status === 'Active' 
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-blue-500/20 text-blue-400'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-300">{item.value}</span>
                      <span className="text-gray-400">{item.coverage}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 text-center">
            <div className="w-12 h-12 bg-red-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <i className="ri-money-dollar-circle-line text-red-500 text-xl"></i>
            </div>
            <h4 className="text-white font-medium">Total Benefits Value</h4>
            <p className="text-2xl font-bold text-red-400 mt-1">$18,500</p>
            <p className="text-gray-400 text-sm">Annual value</p>
          </div>
          
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 text-center">
            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <i className="ri-shield-check-line text-green-400 text-xl"></i>
            </div>
            <h4 className="text-white font-medium">Coverage Status</h4>
            <p className="text-2xl font-bold text-green-400 mt-1">100%</p>
            <p className="text-gray-400 text-sm">All benefits active</p>
          </div>
          
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 text-center">
            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <i className="ri-calendar-line text-blue-400 text-xl"></i>
            </div>
            <h4 className="text-white font-medium">Next Enrollment</h4>
            <p className="text-2xl font-bold text-blue-400 mt-1">Nov 1</p>
            <p className="text-gray-400 text-sm">Open enrollment</p>
          </div>
        </div>
      </div>
    </div>
  );
}
