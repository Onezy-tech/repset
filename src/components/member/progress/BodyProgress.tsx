'use client';

import { useState } from 'react';

export default function BodyProgress() {
  const [selectedPeriod, setSelectedPeriod] = useState('3m');

  const bodyMetrics = [
    {
      label: 'Weight',
      current: '75.2',
      previous: '78.5',
      unit: 'kg',
      change: -3.3,
      icon: 'ri-scales-3-line',
      color: 'green'
    },
    {
      label: 'Body Fat',
      current: '12.8',
      previous: '15.2',
      unit: '%',
      change: -2.4,
      icon: 'ri-body-scan-line',
      color: 'blue'
    },
    {
      label: 'Muscle Mass',
      current: '64.1',
      previous: '61.8',
      unit: 'kg',
      change: 2.3,
      icon: 'ri-arm-line',
      color: 'red'
    },
    {
      label: 'Water %',
      current: '62.5',
      previous: '60.1',
      unit: '%',
      change: 2.4,
      icon: 'ri-drop-line',
      color: 'cyan'
    }
  ];

  const measurements = [
    { label: 'Chest', current: '98', previous: '95', unit: 'cm' },
    { label: 'Waist', current: '81', previous: '85', unit: 'cm' },
    { label: 'Arms', current: '35', previous: '33', unit: 'cm' },
    { label: 'Thighs', current: '58', previous: '56', unit: 'cm' }
  ];

  return (
    <div className="bg-gray-800/40 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Body Composition</h2>
        <div className="flex bg-gray-700/50 rounded-full p-1">
          {['1m', '3m', '6m', '1y'].map((period) => (
            <button
              key={period}
              onClick={() => setSelectedPeriod(period)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-all duration-300 whitespace-nowrap ${
                selectedPeriod === period
                  ? 'bg-red-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {period}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        {bodyMetrics.map((metric, index) => (
          <div key={index} className="bg-gray-900/50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-8 h-8 rounded-lg bg-${metric.color}-600/20 flex items-center justify-center`}>
                <i className={`${metric.icon} text-${metric.color}-500 text-sm`}></i>
              </div>
              <div className={`flex items-center gap-1 text-sm ${
                metric.change > 0 ? 'text-green-500' : 'text-red-500'
              }`}>
                <i className={`ri-arrow-${metric.change > 0 ? 'up' : 'down'}-line`}></i>
                {Math.abs(metric.change)}
              </div>
            </div>
            
            <div className="text-xl font-bold text-white mb-1">
              {metric.current} {metric.unit}
            </div>
            <div className="text-gray-400 text-sm">{metric.label}</div>
            <div className="text-gray-500 text-xs mt-1">
              Previous: {metric.previous} {metric.unit}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-gray-700/50 pt-4">
        <h3 className="text-lg font-semibold text-white mb-4">Body Measurements</h3>
        <div className="grid grid-cols-2 gap-3">
          {measurements.map((measurement, index) => (
            <div key={index} className="flex items-center justify-between py-2">
              <span className="text-gray-400 text-sm">{measurement.label}</span>
              <div className="text-right">
                <div className="text-white font-medium">
                  {measurement.current} {measurement.unit}
                </div>
                <div className={`text-xs ${
                  parseInt(measurement.current) > parseInt(measurement.previous) 
                    ? 'text-green-500' 
                    : 'text-red-500'
                }`}>
                  {parseInt(measurement.current) > parseInt(measurement.previous) ? '+' : ''}
                  {parseInt(measurement.current) - parseInt(measurement.previous)} {measurement.unit}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
