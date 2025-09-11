
'use client';

import { motion } from 'framer-motion';

const kpiData = [
  {
    title: "Today's Classes",
    value: "6",
    change: "+2 from yesterday",
    changeType: "positive",
    icon: "ri-play-circle-line",
    color: "blue"
  },
  {
    title: "Active Members",
    value: "34",
    change: "+5 this week",
    changeType: "positive",
    icon: "ri-group-line",
    color: "green"
  },
  {
    title: "Hours Worked",
    value: "42.5",
    change: "This week",
    changeType: "neutral",
    icon: "ri-time-line",
    color: "purple"
  },
  {
    title: "Member Rating",
    value: "4.8",
    change: "+0.2 this month",
    changeType: "positive",
    icon: "ri-star-line",
    color: "yellow"
  }
];

export default function StaffDashboardOverview() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {kpiData.map((kpi, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6 hover:border-gray-700/50 transition-all duration-300"
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              kpi.color === 'blue' ? 'bg-blue-500/10 text-blue-400' :
              kpi.color === 'green' ? 'bg-green-500/10 text-green-400' :
              kpi.color === 'purple' ? 'bg-purple-500/10 text-purple-400' :
              'bg-yellow-500/10 text-yellow-400'
            }`}>
              <i className={`${kpi.icon} text-xl`}></i>
            </div>
          </div>
          
          <div className="space-y-2">
            <h3 className="text-gray-400 text-sm font-medium">{kpi.title}</h3>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white">{kpi.value}</span>
            </div>
            <div className={`text-xs flex items-center gap-1 ${
              kpi.changeType === 'positive' ? 'text-green-400' :
              kpi.changeType === 'negative' ? 'text-red-400' :
              'text-gray-400'
            }`}>
              {kpi.changeType === 'positive' && <i className="ri-arrow-up-line"></i>}
              {kpi.changeType === 'negative' && <i className="ri-arrow-down-line"></i>}
              <span>{kpi.change}</span>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
