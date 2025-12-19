'use client';

import { useState, useEffect } from 'react';

export default function LiveCapacity() {
  const [currentCapacity, setCurrentCapacity] = useState(87);
  const [maxCapacity] = useState(150);
  const [peakHours, setPeakHours] = useState([
    { time: '6:00 AM', capacity: 89, percentage: 59 },
    { time: '12:00 PM', capacity: 124, percentage: 83 },
    { time: '6:00 PM', capacity: 142, percentage: 95 }
  ]);

  const capacityPercentage = Math.round((currentCapacity / maxCapacity) * 100);
  
  const getCapacityColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-400';
    if (percentage >= 70) return 'text-yellow-400';
    return 'text-green-400';
  };

  const getCapacityBgColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 70) return 'bg-yellow-500';
    return 'bg-blue-500';
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentCapacity(prev => {
        const change = Math.floor(Math.random() * 6) - 3;
        const newValue = prev + change;
        return Math.max(0, Math.min(maxCapacity, newValue));
      });
    }, 10000);

    return () => clearInterval(interval);
  }, [maxCapacity]);

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white">Live Capacity</h3>
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          <span className="text-sm text-gray-400">Live</span>
        </div>
      </div>

      <div className="space-y-6">
        <div className="text-center">
          <div className="relative w-32 h-32 mx-auto mb-4">
            <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                className="text-gray-700"
              />
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                className={getCapacityColor(capacityPercentage)}
                strokeDasharray={`${2 * Math.PI * 54}`}
                strokeDashoffset={`${2 * Math.PI * 54 * (1 - capacityPercentage / 100)}`}
                style={{ transition: 'stroke-dashoffset 0.5s ease-in-out' }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className={`text-2xl font-bold ${getCapacityColor(capacityPercentage)}`}>
                  {capacityPercentage}%
                </div>
                <div className="text-xs text-gray-400">Capacity</div>
              </div>
            </div>
          </div>
          
          <div className="space-y-1">
            <div className="text-xl font-semibold text-white">
              {currentCapacity} / {maxCapacity}
            </div>
            <div className="text-sm text-gray-400">Current Members</div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-medium text-gray-300">Peak Hours Today</h4>
          <div className="space-y-2">
            {peakHours.map((hour, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="text-sm font-medium text-white">{hour.time}</div>
                  <div className="text-sm text-gray-400">{hour.capacity} members</div>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-16 h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${getCapacityBgColor(hour.percentage)} transition-all duration-300`}
                      style={{ width: `${hour.percentage}%` }}
                    ></div>
                  </div>
                  <span className={`text-sm font-medium ${getCapacityColor(hour.percentage)}`}>
                    {hour.percentage}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-3 bg-gray-800/30 rounded-lg">
            <div className="text-lg font-semibold text-green-400">23</div>
            <div className="text-xs text-gray-400">Check-ins (Last Hour)</div>
          </div>
          <div className="text-center p-3 bg-gray-800/30 rounded-lg">
            <div className="text-lg font-semibold text-red-400">8</div>
            <div className="text-xs text-gray-400">Check-outs (Last Hour)</div>
          </div>
        </div>

        <div className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
          <div className="flex items-center space-x-2">
            <i className="ri-time-line text-blue-400"></i>
            <span className="text-sm text-gray-300">Avg. Session Time</span>
          </div>
          <span className="text-sm font-medium text-white">1h 24m</span>
        </div>
      </div>
    </div>
  );
}
