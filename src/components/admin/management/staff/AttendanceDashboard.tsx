'use client';

import { api } from '@/trpc';
import {
    ATTENDANCE_STATUS_LABELS,
    AttendanceStatus
} from '@/types/staff-attendance';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import AttendanceTrackingInterface from './AttendanceTrackingInterface';
import LeaveRequestManagement from './LeaveRequestManagement';
import RealTimeAttendanceSync from './RealTimeAttendanceSync';

interface AttendanceDashboardProps {
    gymId: string;
}

interface LiveStaffStatus {
    staffId: string;
    name: string;
    roleType: string;
    isPresent: boolean;
    checkInTime?: Date;
    checkOutTime?: Date;
    status: AttendanceStatus;
    totalHours: number;
}

export default function AttendanceDashboard({
    gymId
}: AttendanceDashboardProps) {
    const [activeView, setActiveView] = useState('overview');
    const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
    const [refreshInterval, setRefreshInterval] = useState(30000); // 30 seconds

    // Fetch live attendance status
    const {
        data: liveStatusResponse,
        isLoading: liveStatusLoading,
        refetch: refetchLiveStatus
    } = api.gym.enhancedStaff.getLiveAttendanceStatus.useQuery(
        { gymId },
        {
            refetchInterval: refreshInterval,
            refetchOnWindowFocus: true
        }
    );

    // Fetch admin dashboard attendance data
    const {
        data: dashboardDataResponse,
        refetch: refetchDashboardData
    } = api.gym.enhancedStaff.getAdminDashboardAttendance.useQuery(
        { gymId },
        { refetchInterval: 60000 }
    );

    const liveStatus = liveStatusResponse?.data;
    const dashboardData = dashboardDataResponse?.data;

    // Auto-refresh controls
    useEffect(() => {
        const interval = setInterval(() => {
            refetchLiveStatus();
        }, refreshInterval);

        return () => clearInterval(interval);
    }, [refreshInterval, refetchLiveStatus]);

    const views = [
        { id: 'overview', label: 'Live Overview', icon: 'ri-dashboard-line' },
        { id: 'tracking', label: 'Staff Tracking', icon: 'ri-user-line' },
        { id: 'leave', label: 'Leave Management', icon: 'ri-calendar-event-line' },
        { id: 'sync', label: 'Real-time Sync', icon: 'ri-refresh-line' },
        { id: 'reports', label: 'Reports', icon: 'ri-file-chart-line' }
    ];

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

    const formatTime = (date: Date | string | undefined) => {
        if (!date) return 'N/A';
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return dateObj.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatHours = (hours: number) => {
        return `${hours.toFixed(1)}h`;
    };

    const handleStaffSelect = (staffId: string) => {
        setSelectedStaffId(staffId);
        setActiveView('tracking');
    };

    const handleRefreshIntervalChange = (interval: number) => {
        setRefreshInterval(interval);
        toast.success(`Refresh interval set to ${interval / 1000} seconds`);
    };

    const renderOverviewView = () => {
        if (liveStatusLoading) {
            return (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
                </div>
            );
        }

        if (!liveStatus) {
            return (
                <div className="text-center py-12">
                    <i className="ri-dashboard-line text-4xl text-gray-600 mb-4"></i>
                    <h3 className="text-white font-bold mb-2">No Data Available</h3>
                    <p className="text-gray-400">Unable to load attendance data</p>
                </div>
            );
        }

        return (
            <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-gray-800/30 rounded-xl p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-400 text-sm">Total Staff</p>
                                <p className="text-2xl font-bold text-white">{liveStatus.summary.totalStaff}</p>
                            </div>
                            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                                <i className="ri-team-line text-blue-400 text-xl"></i>
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-800/30 rounded-xl p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-400 text-sm">Present Today</p>
                                <p className="text-2xl font-bold text-green-400">{liveStatus.summary.presentStaff}</p>
                            </div>
                            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                                <i className="ri-check-line text-green-400 text-xl"></i>
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-800/30 rounded-xl p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-400 text-sm">Absent Today</p>
                                <p className="text-2xl font-bold text-red-400">{liveStatus.summary.absentStaff}</p>
                            </div>
                            <div className="w-12 h-12 bg-red-500/20 rounded-lg flex items-center justify-center">
                                <i className="ri-close-line text-red-400 text-xl"></i>
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-800/30 rounded-xl p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-400 text-sm">Late Arrivals</p>
                                <p className="text-2xl font-bold text-yellow-400">{liveStatus.summary.lateStaff}</p>
                            </div>
                            <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                                <i className="ri-time-line text-yellow-400 text-xl"></i>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Refresh Controls */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-semibold text-white">Live Updates</h4>
                        <div className="flex items-center gap-3">
                            <select
                                value={refreshInterval}
                                onChange={(e) => handleRefreshIntervalChange(Number(e.target.value))}
                                className="px-3 py-1 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-red-500"
                            >
                                <option value={10000}>10 seconds</option>
                                <option value={30000}>30 seconds</option>
                                <option value={60000}>1 minute</option>
                                <option value={300000}>5 minutes</option>
                            </select>
                            <button
                                onClick={() => refetchLiveStatus()}
                                className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors text-sm"
                            >
                                <i className="ri-refresh-line mr-1"></i>
                                Refresh Now
                            </button>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                        <span className="text-gray-300 text-sm">
                            Last updated: {formatTime(liveStatus.lastUpdated)}
                        </span>
                    </div>
                </div>

                {/* Staff Status Grid */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h4 className="text-lg font-semibold text-white">Staff Status</h4>
                        <div className="text-gray-400 text-sm">
                            Click on a staff member to view detailed attendance
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {liveStatus.staffStatus.map((staff) => (
                            <motion.div
                                key={staff.staffId}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleStaffSelect(staff.staffId)}
                                className="bg-gray-700/30 rounded-lg p-4 cursor-pointer hover:bg-gray-700/50 transition-colors"
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <h5 className="text-white font-medium truncate">{staff.name}</h5>
                                    <div className={`w-3 h-3 rounded-full ${staff.isPresent ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`}></div>
                                </div>

                                <div className="space-y-2">
                                    <div className={`px-2 py-1 rounded text-xs border ${getStatusColor(staff.status as AttendanceStatus)}`}>
                                        {ATTENDANCE_STATUS_LABELS[staff.status as AttendanceStatus]}
                                    </div>

                                    {staff.checkInTime && (
                                        <div className="text-gray-400 text-sm">
                                            <i className="ri-login-circle-line mr-1"></i>
                                            In: {formatTime(staff.checkInTime)}
                                        </div>
                                    )}

                                    {staff.checkOutTime && (
                                        <div className="text-gray-400 text-sm">
                                            <i className="ri-logout-circle-line mr-1"></i>
                                            Out: {formatTime(staff.checkOutTime)}
                                        </div>
                                    )}

                                    {Number(staff.totalHours) > 0 && (
                                        <div className="text-gray-400 text-sm">
                                            <i className="ri-time-line mr-1"></i>
                                            Hours: {formatHours(Number(staff.totalHours))}
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>
        );
    };

    const renderTrackingView = () => {
        if (!selectedStaffId) {
            return (
                <div className="text-center py-12">
                    <i className="ri-user-line text-4xl text-gray-600 mb-4"></i>
                    <h3 className="text-white font-bold mb-2">Select a Staff Member</h3>
                    <p className="text-gray-400 mb-4">Choose a staff member from the overview to view their attendance details</p>
                    <button
                        onClick={() => setActiveView('overview')}
                        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                    >
                        Go to Overview
                    </button>
                </div>
            );
        }

        return (
            <AttendanceTrackingInterface
                staffId={selectedStaffId}
                gymId={gymId}
            />
        );
    };

    const renderLeaveView = () => {
        if (!selectedStaffId) {
            return (
                <div className="text-center py-12">
                    <i className="ri-calendar-event-line text-4xl text-gray-600 mb-4"></i>
                    <h3 className="text-white font-bold mb-2">Select a Staff Member</h3>
                    <p className="text-gray-400 mb-4">Choose a staff member to manage their leave requests</p>
                    <button
                        onClick={() => setActiveView('overview')}
                        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                    >
                        Go to Overview
                    </button>
                </div>
            );
        }

        return (
            <LeaveRequestManagement
                staffId={selectedStaffId}
                gymId={gymId}
            />
        );
    };

    const renderSyncView = () => {
        return (
            <RealTimeAttendanceSync gymId={gymId} />
        );
    };

    const renderReportsView = () => {
        return (
            <div className="text-center py-12">
                <i className="ri-file-chart-line text-4xl text-gray-600 mb-4"></i>
                <h3 className="text-white font-bold mb-2">Attendance Reports</h3>
                <p className="text-gray-400 mb-4">Advanced reporting features will be implemented in future tasks</p>
                <button
                    onClick={() => setActiveView('overview')}
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                >
                    Back to Overview
                </button>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-white">Attendance Dashboard</h2>
                    <p className="text-gray-400">Real-time staff attendance tracking and management</p>
                </div>
                {selectedStaffId && (
                    <button
                        onClick={() => {
                            setSelectedStaffId(null);
                            setActiveView('overview');
                        }}
                        className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
                    >
                        <i className="ri-arrow-left-line mr-2"></i>
                        Back to Overview
                    </button>
                )}
            </div>

            {/* View Navigation */}
            <div className="flex border-b border-gray-700 overflow-x-auto">
                {views.map(view => (
                    <button
                        key={view.id}
                        onClick={() => setActiveView(view.id)}
                        className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${activeView === view.id
                            ? 'border-red-500 text-red-400'
                            : 'border-transparent text-gray-400 hover:text-gray-300'
                            }`}
                    >
                        <i className={view.icon}></i>
                        {view.label}
                    </button>
                ))}
            </div>

            {/* View Content */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={activeView}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.2 }}
                >
                    {activeView === 'overview' && renderOverviewView()}
                    {activeView === 'tracking' && renderTrackingView()}
                    {activeView === 'leave' && renderLeaveView()}
                    {activeView === 'sync' && renderSyncView()}
                    {activeView === 'reports' && renderReportsView()}
                </motion.div>
            </AnimatePresence>
        </div>
    );
}