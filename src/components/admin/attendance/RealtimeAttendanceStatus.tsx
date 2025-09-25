/**
 * Real-time Attendance Status Component for Admin Dashboard
 * Displays live attendance data with WebSocket updates
 */

'use client';

import { useAdminRealtimeAttendance } from '@/hooks/useRealtimeAttendance';
import { api } from '@/trpc';
import { useParams } from 'next/navigation';
import { useState } from 'react';

interface AttendanceStatusProps {
    className?: string;
}

export default function RealtimeAttendanceStatus({ className = '' }: AttendanceStatusProps) {
    const params = useParams();
    const gymId = params?.gymId as string;
    const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

    // Initialize real-time attendance updates for admin
    const realtimeState = useAdminRealtimeAttendance(gymId);

    // Get live attendance status
    const {
        data: liveStatus,
        isLoading,
        error,
        refetch
    } = api.gym.staffAttendance.getLiveStatus.useQuery(
        { gymId },
        {
            enabled: !!gymId,
            refetchInterval: realtimeState.isConnected ? false : 30000, // Disable polling if WebSocket is connected
            onSuccess: () => {
                setLastUpdated(new Date());
            }
        }
    );

    // Manual refresh function
    const handleRefresh = async () => {
        await refetch();
        setLastUpdated(new Date());
    };

    if (isLoading) {
        return (
            <div className={`bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 ${className}`}>
                <div className="animate-pulse">
                    <div className="h-6 bg-gray-700 rounded mb-4"></div>
                    <div className="space-y-3">
                        <div className="h-4 bg-gray-700 rounded w-3/4"></div>
                        <div className="h-4 bg-gray-700 rounded w-1/2"></div>
                        <div className="h-4 bg-gray-700 rounded w-2/3"></div>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={`bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 ${className}`}>
                <div className="text-center">
                    <div className="w-12 h-12 bg-red-500/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                        <i className="ri-error-warning-line text-xl text-red-400"></i>
                    </div>
                    <h3 className="text-lg font-semibold text-white mb-2">Failed to Load</h3>
                    <p className="text-sm text-gray-400 mb-4">Unable to load attendance status</p>
                    <button
                        onClick={handleRefresh}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    const summary = liveStatus?.data?.summary;
    const staffStatus = liveStatus?.data?.staffStatus || [];

    return (
        <div className={`bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 ${className}`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center">
                        <i className="ri-team-line text-xl text-blue-400"></i>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-white">Live Attendance</h3>
                        <p className="text-sm text-gray-400">
                            Last updated: {lastUpdated.toLocaleTimeString()}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* Connection status */}
                    {realtimeState.isConnected ? (
                        <div className="flex items-center gap-2 text-xs text-green-400">
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                            Live
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 text-xs text-yellow-400">
                            <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                            Polling
                        </div>
                    )}

                    <button
                        onClick={handleRefresh}
                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                        title="Refresh"
                    >
                        <i className="ri-refresh-line text-sm"></i>
                    </button>
                </div>
            </div>

            {/* Summary Stats */}
            {summary && (
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
                    <div className="bg-gray-800/30 rounded-lg p-4">
                        <div className="text-2xl font-bold text-white">{summary.totalStaff}</div>
                        <div className="text-sm text-gray-400">Total Staff</div>
                    </div>
                    <div className="bg-gray-800/30 rounded-lg p-4">
                        <div className="text-2xl font-bold text-green-400">{summary.presentStaff}</div>
                        <div className="text-sm text-gray-400">Present</div>
                    </div>
                    <div className="bg-gray-800/30 rounded-lg p-4">
                        <div className="text-2xl font-bold text-red-400">{summary.absentStaff}</div>
                        <div className="text-sm text-gray-400">Absent</div>
                    </div>
                    <div className="bg-gray-800/30 rounded-lg p-4">
                        <div className="text-2xl font-bold text-orange-400">{summary.lateStaff}</div>
                        <div className="text-sm text-gray-400">Late</div>
                    </div>
                    <div className="bg-gray-800/30 rounded-lg p-4">
                        <div className="text-2xl font-bold text-yellow-400">{summary.onBreakStaff}</div>
                        <div className="text-sm text-gray-400">On Break</div>
                    </div>
                </div>
            )}

            {/* Staff List */}
            <div className="space-y-3">
                <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wide">Staff Status</h4>

                {staffStatus.length === 0 ? (
                    <div className="text-center py-8">
                        <div className="w-12 h-12 bg-gray-500/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                            <i className="ri-team-line text-xl text-gray-400"></i>
                        </div>
                        <p className="text-gray-400">No staff data available</p>
                    </div>
                ) : (
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                        {staffStatus.map((staff: any) => (
                            <div
                                key={staff.staffId}
                                className="flex items-center justify-between p-3 bg-gray-800/20 rounded-lg hover:bg-gray-800/40 transition-colors"
                            >
                                <div className="flex items-center gap-3">
                                    <div className={`w-3 h-3 rounded-full ${staff.isOnBreak
                                        ? 'bg-yellow-400'
                                        : staff.isPresent
                                            ? 'bg-green-400'
                                            : 'bg-red-400'
                                        }`}></div>
                                    <div>
                                        <div className="text-white font-medium">{staff.name}</div>
                                        <div className="text-sm text-gray-400">{staff.roleType}</div>
                                    </div>
                                </div>

                                <div className="text-right">
                                    <div className={`text-sm font-medium ${staff.isOnBreak
                                        ? 'text-yellow-400'
                                        : staff.isPresent
                                            ? 'text-green-400'
                                            : 'text-red-400'
                                        }`}>
                                        {staff.isOnBreak ? 'On Break' : staff.status}
                                    </div>
                                    {staff.checkInTime && (
                                        <div className="text-xs text-gray-400">
                                            In: {new Date(staff.checkInTime).toLocaleTimeString('en-US', {
                                                hour12: false,
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            })}
                                        </div>
                                    )}
                                    {staff.totalHours > 0 && (
                                        <div className="text-xs text-gray-400">
                                            {staff.totalHours.toFixed(1)}h worked
                                        </div>
                                    )}
                                    {staff.breakDuration > 0 && (
                                        <div className="text-xs text-yellow-400">
                                            {Math.floor(staff.breakDuration / 60)}m break
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}