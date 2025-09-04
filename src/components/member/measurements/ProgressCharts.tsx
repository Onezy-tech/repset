
'use client';

import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface ChartDataPoint {
  date: string;
  value: number;
  target: number;
}

interface ChartOption {
  id: string;
  label: string;
  color: string;
  icon: string;
  unit: string;
}

export default function ProgressCharts() {
  const [activeChart, setActiveChart] = useState<string>('weight');

  const chartData: Record<string, ChartDataPoint[]> = {
    weight: [
      { date: 'Jan', value: 78.5, target: 75 },
      { date: 'Feb', value: 77.8, target: 75 },
      { date: 'Mar', value: 77.2, target: 75 },
      { date: 'Apr', value: 76.5, target: 75 },
      { date: 'May', value: 75.8, target: 75 },
      { date: 'Jun', value: 75.2, target: 75 }
    ],
    bodyFat: [
      { date: 'Jan', value: 19.2, target: 15 },
      { date: 'Feb', value: 18.5, target: 15 },
      { date: 'Mar', value: 17.8, target: 15 },
      { date: 'Apr', value: 17.2, target: 15 },
      { date: 'May', value: 16.5, target: 15 },
      { date: 'Jun', value: 15.8, target: 15 }
    ],
    muscle: [
      { date: 'Jan', value: 59.8, target: 65 },
      { date: 'Feb', value: 60.5, target: 65 },
      { date: 'Mar', value: 61.2, target: 65 },
      { date: 'Apr', value: 62.1, target: 65 },
      { date: 'May', value: 62.8, target: 65 },
      { date: 'Jun', value: 63.4, target: 65 }
    ]
  };

  const chartOptions: ChartOption[] = [
    { id: 'weight', label: 'Weight', color: '#3b82f6', icon: 'ri-scales-3-line', unit: 'kg' },
    { id: 'bodyFat', label: 'Body Fat', color: '#ef4444', icon: 'ri-pie-chart-line', unit: '%' },
    { id: 'muscle', label: 'Muscle Mass', color: '#10b981', icon: 'ri-body-scan-line', unit: 'kg' }
  ];

  const currentOption = chartOptions.find(opt => opt.id === activeChart);

  if (!currentOption) {
    return null;
  }

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-white flex items-center gap-3">
          <i className="ri-line-chart-line text-purple-500 hover:rotate-12 transition-transform duration-300"></i>
          Progress Charts
        </h3>
        
        <div className="flex bg-gray-900/50 rounded-lg p-1">
          {chartOptions.map((option) => (
            <button
              key={option.id}
              onClick={() => setActiveChart(option.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all duration-300 hover:scale-105 whitespace-nowrap ${
                activeChart === option.id
                  ? 'bg-purple-500 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              <i className={`${option.icon} hover:rotate-12 transition-transform duration-300`}></i>
              {option.label}
            </button>
          ))}
        </div>
      </div>
      
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData[activeChart]}>
            <defs>
              <linearGradient id={`gradient-${activeChart}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={currentOption.color} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={currentOption.color} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="date" 
              stroke="#9CA3AF"
              fontSize={12}
            />
            <YAxis 
              stroke="#9CA3AF"
              fontSize={12}
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#F3F4F6'
              }}
              formatter={(value, name) => [
                `${value} ${currentOption.unit}`,
                name === 'value' ? 'Current' : 'Target'
              ]}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={currentOption.color}
              strokeWidth={3}
              fill={`url(#gradient-${activeChart})`}
              dot={{ fill: currentOption.color, strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, stroke: currentOption.color, strokeWidth: 2 }}
            />
            <Line
              type="monotone"
              dataKey="target"
              stroke="#6B7280"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      
      <div className="mt-4 grid grid-cols-3 gap-4">
        <div className="bg-gray-900/50 rounded-lg p-3 text-center hover:bg-gray-900/70 transition-all duration-300">
          <div className="text-xs text-gray-400 mb-1">Current</div>
          <div className="text-lg font-bold text-white">
            {chartData[activeChart]?.[chartData[activeChart]?.length - 1]?.value} {currentOption?.unit}
          </div>
        </div>
        <div className="bg-gray-900/50 rounded-lg p-3 text-center hover:bg-gray-900/70 transition-all duration-300">
          <div className="text-xs text-gray-400 mb-1">Target</div>
          <div className="text-lg font-bold text-white">
            {chartData[activeChart]?.[0]?.target} {currentOption?.unit}
          </div>
        </div>
        <div className="bg-gray-900/50 rounded-lg p-3 text-center hover:bg-gray-900/70 transition-all duration-300">
          <div className="text-xs text-gray-400 mb-1">Progress</div>
          <div className="text-lg font-bold text-green-400">
            {Math.abs((chartData[activeChart]?.[chartData[activeChart]?.length - 1]?.value || 0) - (chartData[activeChart]?.[0]?.value || 0)).toFixed(1)} {currentOption?.unit}
          </div>
        </div>
      </div>
    </div>
  );
}
