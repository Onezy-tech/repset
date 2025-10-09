
'use client';

import { useDeleteMeasurement, useMeasurements } from '@/hooks/useMeasurements';
import { api } from '@/lib/api';
import {
  downloadCSV,
  exportMeasurementsToCSV,
  formatMeasurementDate,
  groupMeasurementsByDate,
  safeValueToNumber
} from '@/lib/measurement-utils';
import { MEASUREMENT_TYPE_CODES } from '@/types/member/measurements';
import { useState } from 'react';

type SortField = 'date' | 'weight' | 'bodyFat' | 'muscleMass';
type SortDirection = 'asc' | 'desc';

export default function MeasurementHistory() {
  const { data: profileData, isLoading: profileLoading } = api.memberProfile.getProfile.useQuery();
  const memberProfileId = profileData?.data?.id;
  
  const { measurements, isLoading, loadMore, hasMore, error, refetch } = useMeasurements(
    memberProfileId || '',
    {
      limit: 50,
      enabled: !profileLoading && !!memberProfileId,
    }
  );
  
  const { deleteMeasurement, isLoading: isDeleting } = useDeleteMeasurement();
  const [sortBy, setSortBy] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  
  // Group measurements by date
  const groupedMeasurements = groupMeasurementsByDate(measurements);
  
  // Sort grouped measurements
  const sortedGroupedMeasurements = [...groupedMeasurements].sort((a, b) => {
    if (sortBy === 'date') {
      const aDate = new Date(a.date).getTime();
      const bDate = new Date(b.date).getTime();
      return sortDirection === 'desc' ? bDate - aDate : aDate - bDate;
    }
    return 0;
  });

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDirection('desc');
    }
  };

  const handleExport = () => {
    if (measurements.length === 0) return;
    
    const csvContent = exportMeasurementsToCSV(measurements);
    downloadCSV(csvContent, `measurements_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const handleDelete = async (measurementId: string) => {
    try {
      await deleteMeasurement({ measurementId });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to delete measurement:', error);
      throw error; // Re-throw to handle in bulk delete
    }
  };

  const handleBulkDelete = async (date: string) => {
    try {
      // Find all measurements for this date and delete them
      const measurementsToDelete = measurements.filter(m => 
        m.recordedAt.toISOString().split('T')[0] === date
      );
      
      // Delete all measurements for this date
      await Promise.all(
        measurementsToDelete.map(m => handleDelete(m.id))
      );
      
      // Close modal after successful deletion
      setShowDeleteConfirm(null);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to delete measurements for date:', date, error);
      // Keep modal open on error so user can retry
    }
  };

  const getTrendIcon = (current: number, previous?: number) => {
    if (!previous) return null;
    if (current > previous) return 'ri-arrow-up-line text-green-400';
    if (current < previous) return 'ri-arrow-down-line text-red-400';
    return 'ri-subtract-line text-gray-400';
  };

  if (error) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
        <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
          <i className="ri-history-line text-purple-500 hover:rotate-12 transition-transform duration-300"></i>
          Measurement History
        </h3>
        <div className="text-center py-8">
          <i className="ri-error-warning-line text-red-400 text-4xl mb-4"></i>
          <p className="text-red-400 mb-4">Failed to load measurement history</p>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || profileLoading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
        <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-3">
          <i className="ri-history-line text-purple-500 hover:rotate-12 transition-transform duration-300"></i>
          Measurement History
        </h3>
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-gray-700/50 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-4 sm:p-6 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300">
      <h3 className="text-lg sm:text-xl font-semibold text-white mb-4 sm:mb-6 flex items-center gap-3">
        <i className="ri-history-line text-purple-500 hover:rotate-12 transition-transform duration-300"></i>
        Measurement History
      </h3>
      
      {/* Mobile Card Layout */}
      <div className="block sm:hidden space-y-3">
        {sortedGroupedMeasurements.length === 0 ? (
          <div className="py-8 text-center text-gray-400">
            <div className="flex flex-col items-center gap-3">
              <i className="ri-database-line text-3xl"></i>
              <div>
                <p className="font-medium text-sm">No measurements found</p>
                <p className="text-xs">Start tracking your progress by adding your first measurement</p>
              </div>
            </div>
          </div>
        ) : (
          sortedGroupedMeasurements.map((entry, index) => {
            // Get available measurements for this entry
            const availableMeasurements = Object.entries(entry.measurements).filter(([_, measurement]) => measurement);
            
            return (
              <div 
                key={entry.date}
                className="bg-gray-900/40 rounded-xl p-4 border border-gray-700/30 hover:bg-gray-900/60 hover:border-gray-600/50 transition-all duration-300"
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold text-white">
                        {formatMeasurementDate(entry.date)}
                      </span>
                      {index === 0 && (
                        <span className="px-2 py-0.5 bg-yellow-400/20 text-yellow-400 text-xs font-medium rounded-full flex items-center gap-1">
                          <i className="ri-star-fill text-xs"></i>
                          Latest
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{availableMeasurements.length} measurements</p>
                  </div>
                  <button
                    onClick={() => setShowDeleteConfirm(entry.date)}
                    className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all duration-200"
                    title="Delete measurements for this date"
                  >
                    <i className="ri-delete-bin-line text-base"></i>
                  </button>
                </div>
                
                {/* Measurements Grid */}
                <div className="space-y-3">
                  {/* Primary measurements (Weight, Body Fat) */}
                  <div className="grid grid-cols-2 gap-3">
                    {entry.measurements[MEASUREMENT_TYPE_CODES.WEIGHT] && (
                      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                        <div className="flex items-center gap-2 mb-1">
                          <i className="ri-scales-3-line text-blue-400"></i>
                          <span className="text-xs font-medium text-blue-300">Weight</span>
                        </div>
                        <div className="text-lg font-bold text-white">
                          {safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.WEIGHT]?.value).toFixed(1)}
                          <span className="text-sm font-normal text-gray-400 ml-1">
                            {entry.measurements[MEASUREMENT_TYPE_CODES.WEIGHT]?.unit}
                          </span>
                        </div>
                      </div>
                    )}
                    
                    {entry.measurements[MEASUREMENT_TYPE_CODES.BODY_FAT] && (
                      <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                        <div className="flex items-center gap-2 mb-1">
                          <i className="ri-pie-chart-line text-red-400"></i>
                          <span className="text-xs font-medium text-red-300">Body Fat</span>
                        </div>
                        <div className="text-lg font-bold text-white">
                          {safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.BODY_FAT]?.value).toFixed(1)}
                          <span className="text-sm font-normal text-gray-400 ml-1">
                            {entry.measurements[MEASUREMENT_TYPE_CODES.BODY_FAT]?.unit}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Secondary measurements */}
                  {(entry.measurements[MEASUREMENT_TYPE_CODES.MUSCLE_MASS] || 
                    entry.measurements[MEASUREMENT_TYPE_CODES.CHEST] || 
                    entry.measurements[MEASUREMENT_TYPE_CODES.WAIST] ||
                    entry.measurements[MEASUREMENT_TYPE_CODES.HIPS] ||
                    entry.measurements[MEASUREMENT_TYPE_CODES.BICEP] ||
                    entry.measurements[MEASUREMENT_TYPE_CODES.THIGH]) && (
                    <div className="grid grid-cols-2 gap-2">
                      {entry.measurements[MEASUREMENT_TYPE_CODES.MUSCLE_MASS] && (
                        <div className="bg-gray-800/50 rounded-lg p-2">
                          <div className="flex items-center gap-2">
                            <i className="ri-body-scan-line text-green-400 text-sm"></i>
                            <div className="min-w-0">
                              <p className="text-xs text-gray-400 truncate">Muscle</p>
                              <p className="text-sm font-semibold text-white">
                                {safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.value).toFixed(1)} 
                                <span className="text-xs text-gray-400 ml-0.5">{entry.measurements[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.unit}</span>
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {entry.measurements[MEASUREMENT_TYPE_CODES.CHEST] && (
                        <div className="bg-gray-800/50 rounded-lg p-2">
                          <div className="flex items-center gap-2">
                            <i className="ri-shirt-line text-purple-400 text-sm"></i>
                            <div className="min-w-0">
                              <p className="text-xs text-gray-400 truncate">Chest</p>
                              <p className="text-sm font-semibold text-white">
                                {safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.CHEST]?.value).toFixed(1)}
                                <span className="text-xs text-gray-400 ml-0.5">{entry.measurements[MEASUREMENT_TYPE_CODES.CHEST]?.unit}</span>
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {entry.measurements[MEASUREMENT_TYPE_CODES.WAIST] && (
                        <div className="bg-gray-800/50 rounded-lg p-2">
                          <div className="flex items-center gap-2">
                            <i className="ri-shirt-line text-orange-400 text-sm"></i>
                            <div className="min-w-0">
                              <p className="text-xs text-gray-400 truncate">Waist</p>
                              <p className="text-sm font-semibold text-white">
                                {safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.WAIST]?.value).toFixed(1)}
                                <span className="text-xs text-gray-400 ml-0.5">{entry.measurements[MEASUREMENT_TYPE_CODES.WAIST]?.unit}</span>
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {entry.measurements[MEASUREMENT_TYPE_CODES.HIPS] && (
                        <div className="bg-gray-800/50 rounded-lg p-2">
                          <div className="flex items-center gap-2">
                            <i className="ri-shirt-line text-pink-400 text-sm"></i>
                            <div className="min-w-0">
                              <p className="text-xs text-gray-400 truncate">Hips</p>
                              <p className="text-sm font-semibold text-white">
                                {safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.HIPS]?.value).toFixed(1)}
                                <span className="text-xs text-gray-400 ml-0.5">{entry.measurements[MEASUREMENT_TYPE_CODES.HIPS]?.unit}</span>
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {entry.measurements[MEASUREMENT_TYPE_CODES.BICEP] && (
                        <div className="bg-gray-800/50 rounded-lg p-2">
                          <div className="flex items-center gap-2">
                            <i className="ri-hand-heart-line text-cyan-400 text-sm"></i>
                            <div className="min-w-0">
                              <p className="text-xs text-gray-400 truncate">Bicep</p>
                              <p className="text-sm font-semibold text-white">
                                {safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.BICEP]?.value).toFixed(1)}
                                <span className="text-xs text-gray-400 ml-0.5">{entry.measurements[MEASUREMENT_TYPE_CODES.BICEP]?.unit}</span>
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {entry.measurements[MEASUREMENT_TYPE_CODES.THIGH] && (
                        <div className="bg-gray-800/50 rounded-lg p-2">
                          <div className="flex items-center gap-2">
                            <i className="ri-walk-line text-indigo-400 text-sm"></i>
                            <div className="min-w-0">
                              <p className="text-xs text-gray-400 truncate">Thigh</p>
                              <p className="text-sm font-semibold text-white">
                                {safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.THIGH]?.value).toFixed(1)}
                                <span className="text-xs text-gray-400 ml-0.5">{entry.measurements[MEASUREMENT_TYPE_CODES.THIGH]?.unit}</span>
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                
                {/* Notes */}
                {entry.notes && (
                  <div className="mt-4 pt-3 border-t border-gray-700/30">
                    <div className="flex items-start gap-2">
                      <i className="ri-sticky-note-line text-gray-500 text-sm mt-0.5"></i>
                      <p className="text-xs text-gray-400 leading-relaxed">{entry.notes}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      
      {/* Desktop Table Layout */}
      <div className="hidden sm:block overflow-x-auto">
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
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-300 hidden lg:table-cell">Muscle</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-300 hidden xl:table-cell">Chest</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-300 hidden xl:table-cell">Waist</th>
              <th className="text-left py-3 px-2 text-sm font-medium text-gray-300">Notes</th>
            </tr>
          </thead>
          <tbody>
            {sortedGroupedMeasurements.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-gray-400">
                  <div className="flex flex-col items-center gap-3">
                    <i className="ri-database-line text-4xl"></i>
                    <div>
                      <p className="font-medium">No measurements found</p>
                      <p className="text-sm">Start tracking your progress by adding your first measurement</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              sortedGroupedMeasurements.map((entry, index) => {
                const previousEntry = sortedGroupedMeasurements[index + 1];
                
                return (
                  <tr 
                    key={entry.date}
                    className="border-b border-gray-700/50 hover:bg-gray-900/30 transition-all duration-300 group"
                  >
                    <td className="py-3 px-2">
                      <div className="text-sm text-white font-medium">
                        {formatMeasurementDate(entry.date)}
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
                    <td className="py-3 px-2">
                      <span className="text-sm text-white">
                        {entry.measurements[MEASUREMENT_TYPE_CODES.WEIGHT] ? 
                          `${safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.WEIGHT]?.value).toFixed(1)} ${entry.measurements[MEASUREMENT_TYPE_CODES.WEIGHT]?.unit}` : 
                          '—'
                        }
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <span className="text-sm text-white">
                        {entry.measurements[MEASUREMENT_TYPE_CODES.BODY_FAT] ? 
                          `${safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.BODY_FAT]?.value).toFixed(1)} ${entry.measurements[MEASUREMENT_TYPE_CODES.BODY_FAT]?.unit}` : 
                          '—'
                        }
                      </span>
                    </td>
                    <td className="py-3 px-2 hidden lg:table-cell">
                      <span className="text-sm text-white">
                        {entry.measurements[MEASUREMENT_TYPE_CODES.MUSCLE_MASS] ? 
                          `${safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.value).toFixed(1)} ${entry.measurements[MEASUREMENT_TYPE_CODES.MUSCLE_MASS]?.unit}` : 
                          '—'
                        }
                      </span>
                    </td>
                    <td className="py-3 px-2 hidden xl:table-cell">
                      <span className="text-sm text-white">
                        {entry.measurements[MEASUREMENT_TYPE_CODES.CHEST] ? 
                          `${safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.CHEST]?.value).toFixed(1)} ${entry.measurements[MEASUREMENT_TYPE_CODES.CHEST]?.unit}` : 
                          '—'
                        }
                      </span>
                    </td>
                    <td className="py-3 px-2 hidden xl:table-cell">
                      <span className="text-sm text-white">
                        {entry.measurements[MEASUREMENT_TYPE_CODES.WAIST] ? 
                          `${safeValueToNumber(entry.measurements[MEASUREMENT_TYPE_CODES.WAIST]?.value).toFixed(1)} ${entry.measurements[MEASUREMENT_TYPE_CODES.WAIST]?.unit}` : 
                          '—'
                        }
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2">
                        <div className="max-w-24 flex-1">
                          <span className="text-xs text-gray-400 line-clamp-2">{entry.notes || '—'}</span>
                        </div>
                        <button
                          onClick={() => setShowDeleteConfirm(entry.date)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-300 transition-all duration-200"
                          title="Delete measurements for this date"
                        >
                          <i className="ri-delete-bin-line text-sm"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      
      <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
        <div className="text-sm text-gray-400">
          Showing {sortedGroupedMeasurements.length} entries ({measurements.length} total measurements)
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {hasMore && (
            <button 
              onClick={loadMore}
              className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white text-sm font-medium hover:scale-105 transition-all duration-300 flex-1 sm:flex-none"
            >
              <i className="ri-arrow-down-line"></i>
              <span className="hidden sm:inline">Load More</span>
              <span className="sm:hidden">More</span>
            </button>
          )}
          <button 
            onClick={handleExport}
            disabled={measurements.length === 0}
            className="flex items-center justify-center gap-2 px-3 sm:px-4 py-2 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg text-white text-sm font-medium hover:scale-105 transition-all duration-300 flex-1 sm:flex-none"
          >
            <i className="ri-download-line hover:rotate-12 transition-transform duration-300"></i>
            <span className="hidden sm:inline">Export Data</span>
            <span className="sm:hidden">Export</span>
          </button>
        </div>
      </div>
      
      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-700 rounded-xl p-6 w-full max-w-md">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 flex items-center justify-center bg-red-500/20 rounded-lg">
                <i className="ri-alert-line text-red-400 text-xl"></i>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Delete Measurements</h3>
                <p className="text-sm text-gray-400">{formatMeasurementDate(showDeleteConfirm)}</p>
              </div>
            </div>
            
            <p className="text-gray-300 mb-6">
              Are you sure you want to delete all measurements for this date? This action cannot be undone.
            </p>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                disabled={isDeleting}
                className="flex-1 py-2 px-4 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:cursor-not-allowed rounded-lg text-white font-medium transition-all duration-300"
              >
                Cancel
              </button>
              <button
                onClick={() => handleBulkDelete(showDeleteConfirm)}
                disabled={isDeleting}
                className="flex-1 py-2 px-4 bg-red-600 hover:bg-red-700 disabled:bg-red-800 disabled:cursor-not-allowed rounded-lg text-white font-medium transition-all duration-300 flex items-center justify-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <i className="ri-loader-line animate-spin"></i>
                    Deleting...
                  </>
                ) : (
                  'Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
