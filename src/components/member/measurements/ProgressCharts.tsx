
'use client';

import { useMeasurements } from '@/hooks/useMeasurements';
import { api } from '@/lib/api';
import { measurementsToChartData, safeValueToNumber } from '@/lib/measurement-utils';
import { MEASUREMENT_TYPE_CODES } from '@/types/member/measurements';
import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface ChartDataPoint {
  date: string;
  value: number;
  target?: number | undefined;
}

interface ChartOption {
  id: string;
  label: string;
  color: string;
  icon: string;
  unit: string;
}

export default function ProgressCharts() {
  const { data: profileData, isLoading: profileLoading } = api.memberProfile.getProfile.useQuery();
  const memberProfileId = profileData?.data?.id;
  
  const { measurements, isLoading, error, refetch } = useMeasurements(
    memberProfileId || '',
    {
      limit: 100, // Get more data for charts
      enabled: !profileLoading && !!memberProfileId,
    }
  );
  
  const [activeChart, setActiveChart] = useState<string>('weight');

  const chartData: Record<string, ChartDataPoint[]> = {
    weight: measurementsToChartData(measurements, MEASUREMENT_TYPE_CODES.WEIGHT),
    bodyFat: measurementsToChartData(measurements, MEASUREMENT_TYPE_CODES.BODY_FAT),
    muscle: measurementsToChartData(measurements, MEASUREMENT_TYPE_CODES.MUSCLE_MASS),
  };

  const chartOptions: ChartOption[] = [
    { id: 'weight', label: 'Weight', color: '#3b82f6', icon: 'ri-scales-3-line', unit: 'kg' },
    { id: 'bodyFat', label: 'Body Fat', color: '#ef4444', icon: 'ri-pie-chart-line', unit: '%' },
    { id: 'muscle', label: 'Muscle Mass', color: '#10b981', icon: 'ri-body-scan-line', unit: 'kg' }
  ];

  const currentOption = chartOptions.find(opt => opt.id === activeChart);

  if (error) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-white flex items-center gap-3">
            <i className="ri-line-chart-line text-purple-500 hover:rotate-12 transition-transform duration-300"></i>
            Progress Charts
          </h3>
        </div>
        <div className="h-80 flex items-center justify-center bg-gray-700/30 rounded-lg">
          <div className="text-center text-red-400">
            <i className="ri-error-warning-line text-4xl mb-3 block"></i>
            <p className="font-medium mb-2">Failed to load chart data</p>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading || profileLoading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-white flex items-center gap-3">
            <i className="ri-line-chart-line text-purple-500 hover:rotate-12 transition-transform duration-300"></i>
            Progress Charts
          </h3>
        </div>
        <div className="h-80 bg-gray-700/30 rounded-lg animate-pulse"></div>
      </div>
    );
  }

  if (!currentOption) {
    return null;
  }

  const hasData = chartData[activeChart] && chartData[activeChart].length > 0;

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-4 sm:p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 sm:mb-6 gap-4">
        <h3 className="text-lg sm:text-xl font-semibold text-white flex items-center gap-3">
          <i className="ri-line-chart-line text-purple-500 hover:rotate-12 transition-transform duration-300"></i>
          Progress Charts
        </h3>
        
        <div className="flex bg-gray-900/50 rounded-lg p-1 w-full sm:w-auto overflow-x-auto">
          {chartOptions.map((option) => (
            <button
              key={option.id}
              onClick={() => setActiveChart(option.id)}
              className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 rounded-md text-xs sm:text-sm font-medium transition-all duration-300 hover:scale-105 whitespace-nowrap ${
                activeChart === option.id
                  ? 'bg-purple-500 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              <i className={`${option.icon} hover:rotate-12 transition-transform duration-300`}></i>
              <span className="hidden xs:inline sm:inline">{option.label}</span>
              <span className="xs:hidden sm:hidden">{option.label.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </div>
      
      <div className="h-64 sm:h-80">
        {!hasData ? (
          <div className="h-full flex items-center justify-center bg-gray-800/30 rounded-lg">
            <div className="text-center text-gray-400 p-4">
              <i className={`${currentOption.icon} text-3xl sm:text-4xl mb-3 block`}></i>
              <p className="font-medium mb-1 text-sm sm:text-base">No {currentOption.label} Data</p>
              <p className="text-xs sm:text-sm">Start tracking your {currentOption.label.toLowerCase()} to see progress charts</p>
            </div>
          </div>
        ) : (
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
              fontSize={10}
              tick={{ fontSize: 10 }}
              interval="preserveStartEnd"
            />
            <YAxis 
              stroke="#9CA3AF"
              fontSize={10}
              tick={{ fontSize: 10 }}
              width={40}
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#F3F4F6',
                fontSize: '12px'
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
              strokeWidth={2}
              fill={`url(#gradient-${activeChart})`}
              dot={{ fill: currentOption.color, strokeWidth: 1, r: 3 }}
              activeDot={{ r: 5, stroke: currentOption.color, strokeWidth: 2 }}
            />
          </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
      
      <div className="mt-3 sm:mt-4 grid grid-cols-1 xs:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-gray-900/50 rounded-lg p-2 sm:p-3 text-center hover:bg-gray-900/70 transition-all duration-300">
          <div className="text-xs text-gray-400 mb-1">Latest</div>
          <div className="text-sm sm:text-lg font-bold text-white">
            {hasData && chartData[activeChart]?.[chartData[activeChart]?.length - 1]?.value
              ? `${safeValueToNumber(chartData[activeChart]?.[chartData[activeChart]?.length - 1]?.value).toFixed(1)} ${currentOption.unit}`
              : `—`
            }
          </div>
        </div>
        <div className="bg-gray-900/50 rounded-lg p-2 sm:p-3 text-center hover:bg-gray-900/70 transition-all duration-300">
          <div className="text-xs text-gray-400 mb-1">Earliest</div>
          <div className="text-sm sm:text-lg font-bold text-white">
            {hasData && chartData[activeChart]?.[0]?.value
              ? `${safeValueToNumber(chartData[activeChart][0].value).toFixed(1)} ${currentOption.unit}`
              : `—`
            }
          </div>
        </div>
        <div className="bg-gray-900/50 rounded-lg p-2 sm:p-3 text-center hover:bg-gray-900/70 transition-all duration-300">
          <div className="text-xs text-gray-400 mb-1">Total Change</div>
          <div className="text-sm sm:text-lg font-bold text-green-400">
            {hasData && chartData[activeChart] && chartData[activeChart].length > 1
              ? (() => {
                  const latestData = chartData[activeChart][chartData[activeChart].length - 1];
                  const earliestData = chartData[activeChart][0];
                  if (latestData && earliestData) {
                    const latest = safeValueToNumber(latestData.value);
                    const earliest = safeValueToNumber(earliestData.value);
                    const change = latest - earliest;
                    return `${change > 0 ? '+' : ''}${change.toFixed(1)} ${currentOption.unit}`;
                  }
                  return '—';
                })()
              : `—`
            }
          </div>
        </div>
      </div>
    </div>
  );
}
