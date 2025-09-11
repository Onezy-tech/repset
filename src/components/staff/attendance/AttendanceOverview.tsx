
'use client';

import React from 'react';

export default function AttendanceOverview() {
  const stats = [
    {
      label: 'Today\'s Hours',
      value: '8.5',
      unit: 'hrs',
      icon: 'ri-time-line',
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      change: '+0.5',
      changeType: 'positive'
    },
    {
      label: 'This Week',
      value: '42',
      unit: 'hrs',
      icon: 'ri-calendar-week-line',
      color: 'text-green-400',
      bgColor: 'bg-green-500/10',
      change: '+2',
      changeType: 'positive'
    },
    {
      label: 'This Month',
      value: '168',
      unit: 'hrs',
      icon: 'ri-calendar-line',
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
      change: '-4',
      changeType: 'negative'
    },
    {
      label: 'Attendance Rate',
      value: '96',
      unit: '%',
      icon: 'ri-calendar-check-line',
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      change: '+2%',
      changeType: 'positive'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {stats.map((stat, index) => (
        <div
          key={index}
          className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 hover:bg-gray-900/70 transition-all duration-300"
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`w-12 h-12 ${stat.bgColor} rounded-lg flex items-center justify-center`}>
              <i className={`${stat.icon} text-xl ${stat.color}`}></i>
            </div>
            <div className={`text-sm font-medium ${
              stat.changeType === 'positive' ? 'text-green-400' : 'text-red-400'
            }`}>
              {stat.change}
            </div>
          </div>
          
          <div className="space-y-1">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">{stat.value}</span>
              <span className="text-sm text-gray-400">{stat.unit}</span>
            </div>
            <p className="text-sm text-gray-400">{stat.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
