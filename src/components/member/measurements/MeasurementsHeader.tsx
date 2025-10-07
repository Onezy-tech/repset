
'use client';

import { api } from '@/lib/api';
import { useState } from 'react';

interface MeasurementsHeaderProps {
  onAddMeasurement: () => void;
}

export default function MeasurementsHeader({ onAddMeasurement }: MeasurementsHeaderProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const utils = api.useUtils();

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      // Invalidate all measurement-related queries to trigger refetch
      await utils.memberProfile.measurements.invalidate();
      await utils.memberProfile.invalidate();
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setTimeout(() => setIsRefreshing(false), 1000); // Keep spinner for visual feedback
    }
  };

  return (
    <div className="flex items-center justify-between">
      <div>
        <div className="relative inline-block">
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg group-hover:rotate-12 transition-transform duration-300">
              <i className="ri-ruler-line text-white text-xl hover:rotate-45 transition-transform duration-300"></i>
            </div>
            Body Measurements
          </h1>
          <div className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-purple-600 group-hover:w-full transition-all duration-500"></div>
        </div>
        <p className="text-gray-400">Track your body measurements and progress over time</p>
      </div>
      
      <div className="flex items-center gap-4">
        <button
          onClick={handleRefresh}
          className="flex items-center gap-2 px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-300 hover:text-white hover:border-gray-600 hover:scale-105 hover:shadow-lg hover:shadow-purple-500/20 transition-all duration-300"
        >
          <i className={`ri-refresh-line ${isRefreshing ? 'animate-spin' : 'hover:rotate-180'} transition-transform duration-300`}></i>
          Refresh Data
        </button>
        
        <button 
          onClick={onAddMeasurement}
          className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg text-white font-medium hover:scale-105 hover:shadow-lg hover:shadow-purple-500/30 transition-all duration-300 whitespace-nowrap"
        >
          <i className="ri-add-line hover:rotate-90 transition-transform duration-300"></i>
          Add Measurement
        </button>
      </div>
    </div>
  );
}
