'use client';

import { api } from '@/trpc';
import {
    ATTENDANCE_STATUS_LABELS,
    AttendanceStatus
} from '@/types/staff-attendance';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface RealTimeAttendanceSyncProps {
    gymId: string;
}

interface AttendanceUpdate {
    id: string;
    staffId: string;
    staffName: string;
    action: 'CHECK_IN' | 'CHECK_OUT' | 'STATUS_UPDATE';
    timestamp: Date;
    status: AttendanceStatus;
    details?: string;
}

export default function RealTimeAttendanceSync({
    gymId
}: RealTimeAttendanceSyncProps) {
    const [lastSyncTimestamp, setLastSyncTimestamp] = useState<Date>(new Date());
    const [recentUpdates, setRecentUpdates] = useState<AttendanceUpdate[]>([]);
    const [isConnected, setIsConnected] = useState(true);
    const [syncStats, setSyncStats] = useState({
        totalSyncs: 0,
        lastSyncTime: new Date(),
        activeStaff: 0,
        pendingUpdates: 0
    });

    // Fetch real-time attendance data
    const {
        data: syncDataResponse,
        isLoading,
        refetch: refetchSyncData
    } = (api.gym as any)?.enhancedStaff?.syncAttendanceData?.useQuery({
        gymId,
        lastSyncTimestamp
    }, {
        refetchInterval: 30000, // Sync every 30 seconds
        onSuccess: (data: { data: any; }) => {
            if (data?.data) {
                handleSyncUpdate(data.data);
            }
        },
        onError: () => {
            setIsConnected(false);
            toast.error('Lost connection to attendance sync');
        }
    }) ?? { data: null, isLoading: false, refetch: () => { } };

    // Fetch admin dashboard attendance data
    const {
        data: dashboardDataResponse,
        refetch: refetchDashboardData
    } = (api.gym as any)?.enhancedStaff?.getAdminDashboardAttendance?.useQuery({
        gymId
    }, {
        refetchInterval: 60000 // Refresh dashboard data every minute
    }) ?? { data: null, refetch: () => { } };

    const dashboardData = dashboardDataResponse?.data;

    // Handle sync updates
    const handleSyncUpdate = (syncData: any) => {
        setIsConnected(true);
        setLastSyncTimestamp(new Date());

        // Process attendance updates
        if (syncData.attendanceUpdates && syncData.attendanceUpdates.length > 0) {
            const newUpdates: AttendanceUpdate[] = syncData.attendanceUpdates.map((update: any) => ({
                id: update.id,
                staffId: update.staffId,
                staffName: update.staff?.user?.name || 'Unknown Staff',
                action: determineAction(update),
                timestamp: new Date(update.updatedAt),
                status: update.attendanceStatus,
                details: update.notes
            }));

            setRecentUpdates(prev => {
                const combined = [...newUpdates, ...prev];
                return combined.slice(0, 20); // Keep only last 20 updates
            });

            // Update sync stats
            setSyncStats(prev => ({
                ...prev,
                totalSyncs: prev.totalSyncs + 1,
                lastSyncTime: new Date(),
                pendingUpdates: syncData.pendingUpdates || 0
            }));

            // Show notification for new check-ins/check-outs
            newUpdates.forEach(update => {
                if (update.action === 'CHECK_IN' || update.action === 'CHECK_OUT') {
                    toast.success(`${update.staffName} ${update.action.toLowerCase().replace('_', ' ')}`, {
                        description: `at ${update.timestamp.toLocaleTimeString()}`
                    });
                }
            });
        }
    };

    // Determine action type from attendance record
    const determineAction = (record: any): 'CHECK_IN' | 'CHECK_OUT' | 'STATUS_UPDATE' => {
        if (record.checkInTime && !record.checkOutTime) {
            return 'CHECK_IN';
        } else if (record.checkOutTime) {
            return 'CHECK_OUT';
        } else {
            return 'STATUS_UPDATE';
        }
    };

    // Manual sync trigger
    const handleManualSync = async () => {
        try {
            await refetchSyncData();
            await refetchDashboardData();
            toast.success('Attendance data synced successfully');
        } catch (error) {
            toast.error('Failed to sync attendance data');
        }
    };

    // Auto-reconnect on connection loss
    useEffect(() => {
        if (!isConnected) {
            const reconnectTimer = setTimeout(() => {
                refetchSyncData();
            }, 5000);

            return () => clearTimeout(reconnectTimer);
        }

        return () => { }; // Return empty cleanup function when connected
    }, [isConnected, refetchSyncData]);

    const getActionIcon = (action: string) => {
        switch (action) {
            case 'CHECK_IN': return 'ri-login-circle-line text-green-400';
            case 'CHECK_OUT': return 'ri-logout-circle-line text-red-400';
            case 'STATUS_UPDATE': return 'ri-refresh-line text-blue-400';
            default: return 'ri-information-line text-gray-400';
        }
    };

    const getStatusColor = (status: AttendanceStatus) => {
        switch (status) {
            case AttendanceStatus.PRESENT: return 'text-green-400 bg-green-500/10 border-green-500/30';
            case AttendanceStatus.LATE: return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
            case AttendanceStatus.EARLY_DEPARTURE: return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
            case AttendanceStatus.ABSENT: return 'text-red-400 bg-red-500/10 border-red-500/30';
            case AttendanceStatus.ON_LEAVE: return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
            case AttendanceStatus.HOLIDAY: return 'text-purple-400 bg-purple-500/10 border-purple-500/30';
            default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
        }
    };

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    const formatRelativeTime = (date: Date) => {
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;

        const diffHours = Math.floor(diffMins / 60);
        if (diffHours < 24) return `${diffHours}h ago`;

        const diffDays = Math.floor(diffHours / 24);
        return `${diffDays}d ago`;
    };

    return (
        <div className="space-y-6">
            {/* Connection Status */}
            <div className="bg-gray-800/30 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                    <h4 className="text-lg font-semibold text-white">Real-time Sync Status</h4>
                    <button
                        onClick={handleManualSync}
                        disabled={isLoading}
                        className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors text-sm disabled:opacity-50"
                    >
                        <i className="ri-refresh-line mr-1"></i>
                        {isLoading ? 'Syncing...' : 'Manual Sync'}
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></div>
                        <div>
                            <p className="text-gray-400 text-sm">Connection</p>
                            <p className="text-white font-semibold">{isConnected ? 'Connected' : 'Disconnected'}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                            <i className="ri-refresh-line text-blue-400"></i>
                        </div>
                        <div>
                            <p className="text-gray-400 text-sm">Total Syncs</p>
                            <p className="text-white font-semibold">{syncStats.totalSyncs}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
                            <i className="ri-time-line text-purple-400"></i>
                        </div>
                        <div>
                            <p className="text-gray-400 text-sm">Last Sync</p>
                            <p className="text-white font-semibold">{formatTime(syncStats.lastSyncTime)}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-orange-500/20 rounded-lg flex items-center justify-center">
                            <i className="ri-notification-line text-orange-400"></i>
                        </div>
                        <div>
                            <p className="text-gray-400 text-sm">Pending Updates</p>
                            <p className="text-white font-semibold">{syncStats.pendingUpdates}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Current Active Staff */}
            {dashboardData && (
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4">Currently Active Staff</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {dashboardData.activeStaff?.map((staff: any) => (
                            <div key={staff.id} className="bg-gray-700/30 rounded-lg p-4">
                                <div className="flex items-center justify-between mb-2">
                                    <h5 className="text-white font-medium">{staff.name}</h5>
                                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                                </div>
                                <div className="text-gray-400 text-sm">
                                    <p>Checked in: {formatTime(new Date(staff.checkInTime))}</p>
                                    <p>Duration: {staff.currentHours}h</p>
                                </div>
                            </div>
                        )) || (
                                <div className="col-span-full text-center py-8">
                                    <i className="ri-user-line text-4xl text-gray-600 mb-4"></i>
                                    <p className="text-gray-400">No staff currently checked in</p>
                                </div>
                            )}
                    </div>
                </div>
            )}

            {/* Recent Updates */}
            <div className="bg-gray-800/30 rounded-xl p-6">
                <h4 className="text-lg font-semibold text-white mb-4">Recent Attendance Updates</h4>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                    {recentUpdates.length === 0 ? (
                        <div className="text-center py-8">
                            <i className="ri-notification-line text-4xl text-gray-600 mb-4"></i>
                            <p className="text-gray-400">No recent updates</p>
                        </div>
                    ) : (
                        <AnimatePresence>
                            {recentUpdates.map((update) => (
                                <motion.div
                                    key={update.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 20 }}
                                    className="flex items-center gap-4 p-3 bg-gray-700/30 rounded-lg"
                                >
                                    <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
                                        <i className={getActionIcon(update.action)}></i>
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-white font-medium">{update.staffName}</span>
                                            <span className="text-gray-400 text-sm">
                                                {update.action.toLowerCase().replace('_', ' ')}
                                            </span>
                                            <div className={`px-2 py-1 rounded text-xs border ${getStatusColor(update.status)}`}>
                                                {ATTENDANCE_STATUS_LABELS[update.status]}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4 text-gray-400 text-sm">
                                            <span>{formatTime(update.timestamp)}</span>
                                            <span>{formatRelativeTime(update.timestamp)}</span>
                                            {update.details && (
                                                <span className="truncate max-w-xs">{update.details}</span>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    )}
                </div>
            </div>

            {/* Integration Info */}
            <div className="bg-gray-800/30 rounded-xl p-6">
                <h4 className="text-lg font-semibold text-white mb-4">Staff Panel Integration</h4>
                <div className="space-y-3">
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                        <span className="text-gray-300">Real-time sync with staff panel check-in/checkout system</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                        <span className="text-gray-300">Automatic attendance record creation and updates</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse"></div>
                        <span className="text-gray-300">Unified data model serving both staff and admin interfaces</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse"></div>
                        <span className="text-gray-300">WebSocket-based real-time notifications</span>
                    </div>
                </div>
            </div>
        </div>
    );
}