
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
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error refreshing data:', error);
    } finally {
      setTimeout(() => setIsRefreshing(false), 1000); // Keep spinner for visual feedback
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <div className="relative inline-block">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white mb-2 flex items-center gap-2 sm:gap-3">
            <div className="w-8 sm:w-10 h-8 sm:h-10 flex items-center justify-center bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg group-hover:rotate-12 transition-transform duration-300 flex-shrink-0">
              <i className="ri-ruler-line text-white text-lg sm:text-xl hover:rotate-45 transition-transform duration-300"></i>
            </div>
            <span className="truncate">Body Measurements</span>
          </h1>
          <div className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-purple-600 group-hover:w-full transition-all duration-500"></div>
        </div>
        <p className="text-sm sm:text-base text-gray-400">Track your body measurements and progress over time</p>
      </div>
      
      <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
        <button
          onClick={handleRefresh}
          className="flex items-center justify-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-300 hover:text-white hover:border-gray-600 hover:scale-105 hover:shadow-lg hover:shadow-purple-500/20 transition-all duration-300 flex-1 sm:flex-none"
        >
          <i className={`ri-refresh-line ${isRefreshing ? 'animate-spin' : 'hover:rotate-180'} transition-transform duration-300`}></i>
          <span className="hidden sm:inline">Refresh Data</span>
          <span className="sm:hidden">Refresh</span>
        </button>
        
        <button 
          onClick={onAddMeasurement}
          className="flex items-center justify-center gap-1 sm:gap-2 px-4 sm:px-6 py-2 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg text-white font-medium hover:scale-105 hover:shadow-lg hover:shadow-purple-500/30 transition-all duration-300 flex-1 sm:flex-none"
        >
          <i className="ri-add-line hover:rotate-90 transition-transform duration-300"></i>
          <span className="hidden sm:inline">Add Measurement</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>
    </div>
  );
}
