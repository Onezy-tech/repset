'use client';
import { motion } from 'framer-motion';

export default function KPICards() {
  const kpis = [
    {
      title: 'Total Members',
      value: '12,847',
      change: '+12.5%',
      changeType: 'positive',
      icon: 'ri-group-line',
      color: 'red',
      description: 'Active members across all gyms'
    },
    {
      title: 'Monthly Revenue',
      value: '$847,320',
      change: '+8.2%',
      changeType: 'positive',
      icon: 'ri-money-dollar-circle-line',
      color: 'green',
      description: 'Total revenue this month'
    },
    {
      title: 'Active Subscriptions',
      value: '10,234',
      change: '+5.7%',
      changeType: 'positive',
      icon: 'ri-vip-crown-line',
      color: 'blue',
      description: 'Currently active subscriptions'
    },
    {
      title: 'Today\'s Attendance',
      value: '2,841',
      change: '-2.1%',
      changeType: 'negative',
      icon: 'ri-user-check-line',
      color: 'purple',
      description: 'Check-ins across all locations'
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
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
                'from-purple-500 to-purple-600'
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
            <div className="mb-2">
              <div className="text-2xl sm:text-3xl font-black text-white mb-1">
                {kpi.value}
              </div>
              <div className="text-gray-400 text-sm font-medium">
                {kpi.title}
              </div>
            </div>

            {/* Description */}
            <div className="text-gray-500 text-xs">
              {kpi.description}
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