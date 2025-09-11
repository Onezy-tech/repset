'use client';

import { motion } from 'framer-motion';

interface AnalyticsKPICardsProps {
  dateRange: string;
}

export default function AnalyticsKPICards({ dateRange }: AnalyticsKPICardsProps) {
  const kpis = [
    {
      title: 'Total Revenue',
      value: '$2,847,320',
      change: '+15.8%',
      changeType: 'positive',
      icon: 'ri-money-dollar-circle-line',
      color: 'green',
      description: 'All revenue streams combined',
      breakdown: [
        { label: 'Memberships', value: '$2,156,890', percentage: 75.7 },
        { label: 'Personal Training', value: '$423,180', percentage: 14.9 },
        { label: 'Classes', value: '$267,250', percentage: 9.4 }
      ]
    },
    {
      title: 'Net Profit',
      value: '$847,620',
      change: '+12.3%',
      changeType: 'positive',
      icon: 'ri-line-chart-line',
      color: 'blue',
      description: 'After all expenses',
      breakdown: [
        { label: 'Gross Revenue', value: '$2,847,320', percentage: 100 },
        { label: 'Total Expenses', value: '$1,999,700', percentage: 70.2 },
        { label: 'Net Profit', value: '$847,620', percentage: 29.8 }
      ]
    },
    {
      title: 'Active Members',
      value: '12,847',
      change: '+8.7%',
      changeType: 'positive',
      icon: 'ri-group-line',
      color: 'red',
      description: 'Currently paying members',
      breakdown: [
        { label: 'Premium', value: '4,523', percentage: 35.2 },
        { label: 'Standard', value: '6,789', percentage: 52.8 },
        { label: 'Basic', value: '1,535', percentage: 12.0 }
      ]
    },
    {
      title: 'Member Lifetime Value',
      value: '$2,890',
      change: '+6.4%',
      changeType: 'positive',
      icon: 'ri-user-star-line',
      color: 'purple',
      description: 'Average member LTV',
      breakdown: [
        { label: 'Avg Monthly Fee', value: '$89', percentage: 0 },
        { label: 'Avg Retention', value: '32.5 months', percentage: 0 },
        { label: 'Additional Services', value: '$234', percentage: 0 }
      ]
    },
    {
      title: 'Monthly Expenses',
      value: '$666,567',
      change: '+3.2%',
      changeType: 'negative',
      icon: 'ri-bank-card-line',
      color: 'orange',
      description: 'Total operational costs',
      breakdown: [
        { label: 'Staff Salaries', value: '$345,230', percentage: 51.8 },
        { label: 'Rent & Utilities', value: '$156,890', percentage: 23.5 },
        { label: 'Equipment & Maintenance', value: '$89,447', percentage: 13.4 }
      ]
    },
    {
      title: 'Daily Check-ins',
      value: '2,841',
      change: '+4.1%',
      changeType: 'positive',
      icon: 'ri-user-check-line',
      color: 'teal',
      description: 'Average daily attendance',
      breakdown: [
        { label: 'Peak Hours (6-8 PM)', value: '892', percentage: 31.4 },
        { label: 'Morning (6-10 AM)', value: '674', percentage: 23.7 },
        { label: 'Afternoon (2-6 PM)', value: '567', percentage: 20.0 }
      ]
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
      {kpis.map((kpi, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: index * 0.1 }}
          whileHover={{ y: -4, scale: 1.02 }}
          className="group relative bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6 hover:border-red-500/30 transition-all duration-300"
        >
          {/* Background Pattern */}
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
          
          <div className="relative z-10">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br ${
                kpi.color === 'red' ? 'from-red-500 to-red-600' :
                kpi.color === 'green' ? 'from-green-500 to-green-600' :
                kpi.color === 'blue' ? 'from-blue-500 to-blue-600' :
                kpi.color === 'purple' ? 'from-purple-500 to-purple-600' :
                kpi.color === 'orange' ? 'from-orange-500 to-orange-600' :
                'from-teal-500 to-teal-600'
              } group-hover:scale-110 transition-transform duration-300`}>
                <i className={`${kpi.icon} text-white text-xl`}></i>
              </div>
              <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                kpi.changeType === 'positive' 
                  ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                  : 'bg-red-500/10 text-red-400 border border-red-500/20'
              }`}>
                <i className={`${kpi.changeType === 'positive' ? 'ri-arrow-up-line' : 'ri-arrow-down-line'} mr-1`}></i>
                {kpi.change}
              </div>
            </div>

            {/* Value */}
            <div className="mb-3">
              <div className="text-2xl sm:text-3xl font-black text-white mb-1">
                {kpi.value}
              </div>
              <div className="text-gray-400 text-sm font-medium">
                {kpi.title}
              </div>
              <div className="text-gray-500 text-xs mt-1">
                {kpi.description}
              </div>
            </div>

            {/* Breakdown */}
            <div className="space-y-2">
              {kpi.breakdown.map((item, itemIndex) => (
                <div key={itemIndex} className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">{item.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-300 font-medium">{item.value}</span>
                    {item.percentage > 0 && (
                      <span className="text-gray-500">({item.percentage}%)</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hover Effect */}
          <motion.div
            className="absolute inset-0 rounded-xl bg-gradient-to-r from-red-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            initial={false}
          />
        </motion.div>
      ))}
    </div>
  );
}