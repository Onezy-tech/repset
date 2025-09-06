
'use client';

import { useBodyStats } from '@/hooks/useMeasurements';
import { api } from '@/lib/api';
import { safeValueToNumber } from '@/lib/measurement-utils';
import { MEASUREMENT_TYPE_CODES } from '@/types/member/measurements';

interface CompositionData {
  label: string;
  value: number;
  percentage: number;
  color: string;
  icon: string;
}

export default function BodyComposition() {
  const { data: profileData, isLoading: profileLoading } = api.memberProfile.getProfile.useQuery();
  const memberProfileId = profileData?.data?.id;
  
  const { latest, isLoading } = useBodyStats(memberProfileId || '', {
    enabled: !profileLoading && !!memberProfileId,
  });
  
  const currentWeight = safeValueToNumber(latest[MEASUREMENT_TYPE_CODES.WEIGHT]?.value);
  const muscleMass = safeValueToNumber(latest[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.value);
  const bodyFatPercentage = safeValueToNumber(latest[MEASUREMENT_TYPE_CODES.BODY_FAT]?.value);
  
  // Calculate body fat mass from percentage and weight
  const bodyFatMass = currentWeight > 0 && bodyFatPercentage > 0 
    ? (currentWeight * bodyFatPercentage) / 100 
    : 0;
  
  // Estimate other body composition values
  const estimatedBoneMass = currentWeight * 0.15; // ~15% of body weight
  const estimatedWaterPercentage = 60; // Average for adults
  const estimatedWaterMass = currentWeight * (estimatedWaterPercentage / 100);
  
  const compositionData: CompositionData[] = [
    { 
      label: 'Muscle Mass', 
      value: muscleMass, 
      percentage: currentWeight > 0 ? (muscleMass / currentWeight) * 100 : 0, 
      color: 'from-green-500 to-green-600', 
      icon: 'ri-body-scan-line' 
    },
    { 
      label: 'Body Fat', 
      value: bodyFatMass, 
      percentage: bodyFatPercentage, 
      color: 'from-red-500 to-red-600', 
      icon: 'ri-pie-chart-line' 
    },
    { 
      label: 'Bone Mass', 
      value: estimatedBoneMass, 
      percentage: 15, 
      color: 'from-gray-500 to-gray-600', 
      icon: 'ri-bone-line' 
    },
    { 
      label: 'Water', 
      value: estimatedWaterMass, 
      percentage: estimatedWaterPercentage, 
      color: 'from-blue-500 to-blue-600', 
      icon: 'ri-drop-line' 
    }
  ];

  const totalWeight = currentWeight;

  if (isLoading || profileLoading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
        <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-3">
          <i className="ri-pie-chart-2-line text-purple-500 hover:rotate-180 transition-transform duration-300"></i>
          Body Composition
        </h3>
        <div className="animate-pulse space-y-4">
          <div className="h-16 bg-gray-700/50 rounded-lg"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 bg-gray-700/30 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
      <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-3">
        <i className="ri-pie-chart-2-line text-purple-500 hover:rotate-180 transition-transform duration-300"></i>
        Body Composition
      </h3>
      
      <div className="text-center mb-6">
        <div className="text-3xl font-bold text-white mb-2">
          {totalWeight > 0 ? `${safeValueToNumber(totalWeight).toFixed(1)} kg` : '— kg'}
        </div>
        <div className="text-sm text-gray-400">Total Body Weight</div>
      </div>
      
      <div className="space-y-4">
        {compositionData.map((item, index) => (
          <div 
            key={index}
            className="bg-gray-900/50 rounded-lg p-4 hover:bg-gray-900/70 hover:scale-[1.02] transition-all duration-300"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 flex items-center justify-center bg-gradient-to-r ${item.color} rounded-lg hover:rotate-12 transition-transform duration-300`}>
                  <i className={`${item.icon} text-white text-sm`}></i>
                </div>
                <span className="text-sm font-medium text-white">{item.label}</span>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-white">
                  {item.value > 0 ? `${safeValueToNumber(item.value).toFixed(1)} kg` : '— kg'}
                </div>
                <div className="text-xs text-gray-400">
                  {item.percentage > 0 ? `${safeValueToNumber(item.percentage).toFixed(1)}%` : '—%'}
                </div>
              </div>
            </div>
            
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div 
                className={`h-2 bg-gradient-to-r ${item.color} rounded-full transition-all duration-1000 ease-out`}
                style={{ width: `${item.percentage}%` }}
              ></div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-6 p-4 bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-lg">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 flex items-center justify-center bg-gradient-to-r from-purple-500 to-blue-500 rounded-full">
            <i className="ri-award-line text-white text-sm animate-pulse"></i>
          </div>
          <div>
            <h4 className="text-sm font-medium text-white">
              {totalWeight > 0 ? 'Body Composition Analysis' : 'Add Measurements'}
            </h4>
            <p className="text-xs text-gray-400">
              {totalWeight > 0 
                ? 'Track your muscle, fat, and other body composition metrics'
                : 'Start tracking your body composition by adding weight and body fat measurements'
              }
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
