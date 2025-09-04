
'use client';

import { useState } from 'react';

interface Measurement {
  id: number;
  date: string;
  weight: number;
  bodyFat: number;
  muscleMass: number;
  chest: number;
  waist: number;
  hips: number;
  bicep: number;
  thigh: number;
  notes?: string;
}

type SortField = 'date' | 'weight' | 'bodyFat' | 'muscleMass';
type SortDirection = 'asc' | 'desc';

export default function MeasurementHistory() {
  const [sortBy, setSortBy] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const measurements: Measurement[] = [
    {
      id: 1,
      date: '2024-01-15',
      weight: 75.2,
      bodyFat: 15.8,
      muscleMass: 63.4,
      chest: 102,
      waist: 82,
      hips: 98,
      bicep: 36,
      thigh: 58,
      notes: 'Feeling strong after consistent training'
    },
    {
      id: 2,
      date: '2024-01-01',
      weight: 75.8,
      bodyFat: 16.2,
      muscleMass: 62.8,
      chest: 101,
      waist: 83,
      hips: 99,
      bicep: 35,
      thigh: 57,
      notes: 'New year baseline measurements'
    },
    {
      id: 3,
      date: '2023-12-15',
      weight: 76.5,
      bodyFat: 17.2,
      muscleMass: 62.1,
      chest: 100,
      waist: 85,
      hips: 100,
      bicep: 34,
      thigh: 56,
      notes: 'Holiday season measurements'
    },
    {
      id: 4,
      date: '2023-12-01',
      weight: 77.2,
      bodyFat: 17.8,
      muscleMass: 61.5,
      chest: 99,
      waist: 86,
      hips: 101,
      bicep: 34,
      thigh: 55,
      notes: 'Starting winter bulk phase'
    }
  ];

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDirection('desc');
    }
  };

  const getTrendIcon = (current: number, previous?: number) => {
    if (!previous) return null;
    if (current > previous) return 'ri-arrow-up-line text-green-400';
    if (current < previous) return 'ri-arrow-down-line text-red-400';
    return 'ri-subtract-line text-gray-400';
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
      <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
        <i className="ri-history-line text-purple-500 hover:rotate-12 transition-transform duration-300"></i>
        Measurement History
      </h3>
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-700">
              <th 
                className="text-left py-3 px-2 text-sm font-medium text-gray-300 cursor-pointer hover:text-white transition-colors duration-300"
                onClick={() => handleSort('date')}
              >
                <div className="flex items-center gap-2">
                  Date
                  <i className={`ri-arrow-${sortBy === 'date' && sortDirection === 'desc' ? 'down' : 'up'}-line text-xs hover:rotate-180 transition-transform duration-300`}></i>
                </div>
              </th>
              <th 
                className="text-left py-3 px-2 text-sm font-medium text-gray-300 cursor-pointer hover:text-white transition-colors duration-300"
                onClick={() => handleSort('weight')}
              >
                <div className="flex items-center gap-2">
                  Weight
                  <i className="ri-scales-3-line text-xs hover:rotate-12 transition-transform duration-300"></i>
                </div>
              </th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-300">Body Fat</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-300">Muscle</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-300">Chest</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-300">Waist</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-300">Notes</th>
            </tr>
          </thead>
          <tbody>
            {measurements.map((measurement, index) => {
              const previousMeasurement = measurements[index + 1];
              
              return (
                <tr 
                  key={measurement.id}
                  className="border-b border-gray-700/50 hover:bg-gray-900/30 transition-all duration-300"
                >
                  <td className="py-4 px-2">
                    <div className="text-sm text-white font-medium">
                      {new Date(measurement.date).toLocaleDateString()}
                    </div>
                    <div className="text-xs text-gray-400">
                      {index === 0 && (
                        <span className="flex items-center gap-1">
                          <i className="ri-star-line text-yellow-400 animate-pulse"></i>
                          Latest
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-white">{measurement.weight} kg</span>
                      {previousMeasurement && (
                        <i className={`${getTrendIcon(measurement.weight, previousMeasurement.weight)} text-xs animate-pulse`}></i>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-white">{measurement.bodyFat}%</span>
                      {previousMeasurement && (
                        <i className={`${getTrendIcon(measurement.bodyFat, previousMeasurement.bodyFat)} text-xs animate-pulse`}></i>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-white">{measurement.muscleMass} kg</span>
                      {previousMeasurement && (
                        <i className={`${getTrendIcon(measurement.muscleMass, previousMeasurement.muscleMass)} text-xs animate-pulse`}></i>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-2">
                    <span className="text-sm text-white">{measurement.chest} cm</span>
                  </td>
                  <td className="py-4 px-2">
                    <span className="text-sm text-white">{measurement.waist} cm</span>
                  </td>
                  <td className="py-4 px-2">
                    <div className="max-w-40">
                      <span className="text-xs text-gray-400 line-clamp-2">{measurement.notes}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      
      <div className="mt-6 flex items-center justify-between">
        <div className="text-sm text-gray-400">
          Showing {measurements.length} measurements
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 rounded-lg text-white text-sm font-medium hover:scale-105 transition-all duration-300 whitespace-nowrap">
          <i className="ri-download-line hover:rotate-12 transition-transform duration-300"></i>
          Export Data
        </button>
      </div>
    </div>
  );
}
