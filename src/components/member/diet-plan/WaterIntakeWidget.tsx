
'use client';

import { useState } from 'react';

export default function WaterIntakeWidget() {
  const [waterIntake, setWaterIntake] = useState(6);
  const targetIntake = 8;
  
  const percentage = (waterIntake / targetIntake) * 100;

  const addWater = () => {
    if (waterIntake < targetIntake) {
      setWaterIntake(prev => prev + 1);
    }
  };

  const removeWater = () => {
    if (waterIntake > 0) {
      setWaterIntake(prev => prev - 1);
    }
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300">
      <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-3">
        <i className="ri-drop-line text-blue-500 hover:rotate-12 transition-transform duration-300"></i>
        Water Intake
      </h3>
      
      <div className="text-center mb-6">
        <div className="relative inline-block">
          <div className="w-20 h-24 bg-gray-700 rounded-lg overflow-hidden relative">
            <div 
              className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-blue-500 to-blue-400 transition-all duration-500 ease-out"
              style={{ height: `${Math.min(percentage, 100)}%` }}
            ></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <i className="ri-drop-fill text-white text-2xl opacity-50"></i>
            </div>
          </div>
        </div>
        
        <div className="mt-4">
          <span className="text-2xl font-bold text-white">{waterIntake}</span>
          <span className="text-gray-400 ml-2">/ {targetIntake} glasses</span>
        </div>
        
        <div className="text-sm text-gray-400 mt-1">
          {Math.round(percentage)}% of daily goal
        </div>
      </div>
      
      <div className="flex items-center justify-center gap-4">
        <button
          onClick={removeWater}
          disabled={waterIntake === 0}
          className="w-10 h-10 flex items-center justify-center bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-all duration-300 hover:scale-110"
        >
          <i className="ri-subtract-line text-white hover:rotate-180 transition-transform duration-300"></i>
        </button>
        
        <div className="flex gap-1">
          {Array.from({ length: targetIntake }, (_, i) => (
            <div
              key={i}
              className={`w-6 h-8 rounded-sm transition-all duration-300 ${
                i < waterIntake 
                  ? 'bg-blue-500 hover:scale-110' 
                  : 'bg-gray-700 hover:bg-gray-600'
              }`}
            ></div>
          ))}
        </div>
        
        <button
          onClick={addWater}
          disabled={waterIntake >= targetIntake}
          className="w-10 h-10 flex items-center justify-center bg-blue-500 hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-all duration-300 hover:scale-110"
        >
          <i className="ri-add-line text-white hover:rotate-90 transition-transform duration-300"></i>
        </button>
      </div>
      
      {waterIntake >= targetIntake && (
        <div className="mt-4 p-3 bg-green-500/20 border border-green-500/30 rounded-lg">
          <div className="flex items-center gap-2 text-green-400 text-sm">
            <i className="ri-check-line animate-pulse"></i>
            Great job! Daily water goal achieved!
          </div>
        </div>
      )}
    </div>
  );
}
