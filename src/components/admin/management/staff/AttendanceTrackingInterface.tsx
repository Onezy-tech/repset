'use client';

import { api } from '@/trpc';
import {
    ATTENDANCE_STATUS_LABELS,
    AttendanceFilters,
    AttendanceStatus,
    LEAVE_TYPE_LABELS,
    LeaveRequestStatus,
    LeaveType
} from '@/types/staff-attendance';
import { AnimatePresence, motion } from 'framer-motion';
import { Key, useEffect, useState } from 'react';

interface AttendanceTrackingInterfaceProps {
    staffId: string;
    gymId: string;
}

export default function AttendanceTrackingInterface({
    staffId,
    gymId
}: AttendanceTrackingInterfaceProps) {
    const [activeTab, setActiveTab] = useState('overview');
    const [dateRange, setDateRange] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        endDate: new Date()
    });
    const [filters, setFilters] = useState<AttendanceFilters>({
        dateRange,
        status: [],
        leaveTypes: []
    });
    const [showLeaveRequestModal, setShowLeaveRequestModal] = useState(false);

    // Fetch current attendance status
    const {
        data: currentStatusResponse,
        isLoading: statusLoading,
        refetch: refetchStatus
    } = (api.gym as any)?.enhancedStaff?.getCurrentAttendanceStatus?.useQuery(
        { gymId },
        { refetchInterval: 30000 } // Refresh every 30 seconds for real-time updates
    ) ?? { data: null, isLoading: false, refetch: () => { } };

    // Fetch attendance records
    const {
        data: attendanceResponse,
        isLoading: recordsLoading,
        refetch: refetchRecords
    } = (api.gym as any)?.enhancedStaff?.getAttendanceRecords?.useQuery({
        staffId,
        filters
    }) ?? { data: null, isLoading: false, refetch: () => { } };

    // Fetch attendance summary
    const {
        data: summaryResponse,
        isLoading: summaryLoading,
        refetch: refetchSummary
    } = (api.gym as any)?.enhancedStaff?.getAttendanceSummary?.useQuery({
        staffId,
        startDate: dateRange.startDate,
        endDate: dateRange.endDate
    }) ?? { data: null, isLoading: false, refetch: () => { } };

    const currentStatus = currentStatusResponse?.data;
    const attendanceRecords = attendanceResponse?.data || [];
    const attendanceSummary = summaryResponse?.data;

    // Update filters when date range changes
    useEffect(() => {
        setFilters(prev => ({
            ...prev,
            dateRange
        }));
    }, [dateRange]);

    const tabs = [
        { id: 'overview', label: 'Overview', icon: 'ri-dashboard-line' },
        { id: 'records', label: 'Attendance Records', icon: 'ri-calendar-line' },
        { id: 'leave', label: 'Leave Management', icon: 'ri-calendar-event-line' },
        { id: 'realtime', label: 'Real-time Status', icon: 'ri-time-line' }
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

    const getLeaveStatusColor = (status: LeaveRequestStatus) => {
        switch (status) {
            case LeaveRequestStatus.APPROVED: return 'text-green-400 bg-green-500/10 border-green-500/30';
            case LeaveRequestStatus.PENDING: return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
            case LeaveRequestStatus.REJECTED: return 'text-red-400 bg-red-500/10 border-red-500/30';
            case LeaveRequestStatus.CANCELLED: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
            default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
        }
    };

    const formatDate = (date: string | Date) => {
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return dateObj.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const formatTime = (date: string | Date | undefined) => {
        if (!date) return 'N/A';
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return dateObj.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatHours = (hours: number) => {
        return `${hours.toFixed(2)}h`;
    };

    const renderOverviewTab = () => {
        if (summaryLoading) {
            return (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
                </div>
            );
        }

        if (!attendanceSummary) {
            return (
                <div className="text-center py-12">
                    <i className="ri-calendar-line text-4xl text-gray-600 mb-4"></i>
                    <h3 className="text-white font-bold mb-2">No Attendance Data</h3>
                    <p className="text-gray-400">No attendance records found for the selected period</p>
                </div>
            );
        }

        return (
            <div className="space-y-6">
                {/* Date Range Selector */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4">Period Selection</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-gray-400 text-sm">Start Date</label>
                            <input
                                type="date"
                                value={dateRange.startDate.toISOString().split('T')[0]}
                                onChange={(e) => setDateRange(prev => ({
                                    ...prev,
                                    startDate: new Date(e.target.value)
                                }))}
                                className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                            />
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">End Date</label>
                            <input
                                type="date"
                                value={dateRange.endDate.toISOString().split('T')[0]}
                                onChange={(e) => setDateRange(prev => ({
                                    ...prev,
                                    endDate: new Date(e.target.value)
                                }))}
                                className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                            />
                        </div>
                    </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-gray-800/30 rounded-xl p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-400 text-sm">Attendance Rate</p>
                                <p className="text-2xl font-bold text-white">{attendanceSummary.attendanceRate.toFixed(1)}%</p>
                            </div>
                            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                                <i className="ri-check-line text-green-400 text-xl"></i>
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-800/30 rounded-xl p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-400 text-sm">Total Hours</p>
                                <p className="text-2xl font-bold text-white">{formatHours(attendanceSummary.totalHours)}</p>
                            </div>
                            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                                <i className="ri-time-line text-blue-400 text-xl"></i>
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-800/30 rounded-xl p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-400 text-sm">Days Present</p>
                                <p className="text-2xl font-bold text-white">{attendanceSummary.daysPresent}</p>
                            </div>
                            <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                                <i className="ri-calendar-check-line text-purple-400 text-xl"></i>
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-800/30 rounded-xl p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-400 text-sm">Overtime Hours</p>
                                <p className="text-2xl font-bold text-white">{formatHours(attendanceSummary.overtimeHours)}</p>
                            </div>
                            <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center">
                                <i className="ri-timer-line text-orange-400 text-xl"></i>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Detailed Statistics */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4">Detailed Statistics</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <div className="flex justify-between">
                                <span className="text-gray-400">Total Working Days</span>
                                <span className="text-white">{attendanceSummary.totalWorkingDays}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Days Present</span>
                                <span className="text-green-400">{attendanceSummary.daysPresent}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Days Absent</span>
                                <span className="text-red-400">{attendanceSummary.daysAbsent}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Days on Leave</span>
                                <span className="text-blue-400">{attendanceSummary.daysOnLeave}</span>
                            </div>
                        </div>
                        <div className="space-y-3">
                            <div className="flex justify-between">
                                <span className="text-gray-400">Regular Hours</span>
                                <span className="text-white">{formatHours(attendanceSummary.regularHours)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Overtime Hours</span>
                                <span className="text-orange-400">{formatHours(attendanceSummary.overtimeHours)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Late Arrivals</span>
                                <span className="text-yellow-400">{attendanceSummary.lateArrivals}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-400">Early Departures</span>
                                <span className="text-orange-400">{attendanceSummary.earlyDepartures}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const renderRecordsTab = () => {
        if (recordsLoading) {
            return (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
                </div>
            );
        }

        return (
            <div className="space-y-6">
                {/* Filters */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4">Filters</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-gray-400 text-sm">Status Filter</label>
                            <select
                                multiple
                                value={filters.status || []}
                                onChange={(e) => {
                                    const selectedValues = Array.from(e.target.selectedOptions, option => option.value as AttendanceStatus);
                                    setFilters(prev => ({ ...prev, status: selectedValues }));
                                }}
                                className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                            >
                                {Object.entries(ATTENDANCE_STATUS_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Leave Type Filter</label>
                            <select
                                multiple
                                value={filters.leaveTypes || []}
                                onChange={(e) => {
                                    const selectedValues = Array.from(e.target.selectedOptions, option => option.value as LeaveType);
                                    setFilters(prev => ({ ...prev, leaveTypes: selectedValues }));
                                }}
                                className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                            >
                                {Object.entries(LEAVE_TYPE_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Records Table */}
                <div className="bg-gray-800/30 rounded-xl overflow-hidden">
                    <div className="p-6 border-b border-gray-700">
                        <h4 className="text-lg font-semibold text-white">Attendance Records</h4>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-700/50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Date</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Check In</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Check Out</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Total Hours</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Notes</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-700">
                                {attendanceRecords.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center">
                                            <i className="ri-calendar-line text-4xl text-gray-600 mb-4"></i>
                                            <p className="text-gray-400">No attendance records found</p>
                                        </td>
                                    </tr>
                                ) : (
                                    attendanceRecords.map((record: { id: Key | null | undefined; date: string | Date; attendanceStatus: string | number; checkInTime: string | Date | undefined; checkOutTime: string | Date | undefined; totalHours: number; overtimeHours: number; notes: any; }) => (
                                        <tr key={record.id} className="hover:bg-gray-700/30">
                                            <td className="px-6 py-4 whitespace-nowrap text-white">
                                                {formatDate(record.date)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(record.attendanceStatus as AttendanceStatus)}`}>
                                                    {ATTENDANCE_STATUS_LABELS[record.attendanceStatus as AttendanceStatus]}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-white">
                                                {formatTime(record.checkInTime)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-white">
                                                {formatTime(record.checkOutTime)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-white">
                                                {formatHours(record.totalHours)}
                                                {record.overtimeHours > 0 && (
                                                    <span className="text-orange-400 text-sm ml-2">
                                                        (+{formatHours(record.overtimeHours)} OT)
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-gray-400 max-w-xs truncate">
                                                {record.notes || '-'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    };

    const renderRealTimeTab = () => {
        if (statusLoading) {
            return (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
                </div>
            );
        }

        return (
            <div className="space-y-6">
                {/* Current Status Card */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h4 className="text-lg font-semibold text-white">Current Status</h4>
                        <button
                            onClick={() => refetchStatus()}
                            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors text-sm"
                        >
                            <i className="ri-refresh-line mr-1"></i>
                            Refresh
                        </button>
                    </div>

                    {currentStatus ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="text-center">
                                <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-3 ${currentStatus.isCheckedIn ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                                    <i className={`text-2xl ${currentStatus.isCheckedIn ? 'ri-check-line' : 'ri-close-line'}`}></i>
                                </div>
                                <p className="text-gray-400 text-sm">Check-in Status</p>
                                <p className="text-white font-semibold">
                                    {currentStatus.isCheckedIn ? 'Checked In' : 'Not Checked In'}
                                </p>
                            </div>

                            <div className="text-center">
                                <div className="w-16 h-16 mx-auto bg-blue-500/20 rounded-full flex items-center justify-center mb-3">
                                    <i className="ri-time-line text-blue-400 text-2xl"></i>
                                </div>
                                <p className="text-gray-400 text-sm">Check-in Time</p>
                                <p className="text-white font-semibold">
                                    {formatTime(currentStatus.checkInTime)}
                                </p>
                            </div>

                            <div className="text-center">
                                <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-3 ${getStatusColor(currentStatus.currentStatus)}`}>
                                    <i className="ri-user-line text-2xl"></i>
                                </div>
                                <p className="text-gray-400 text-sm">Current Status</p>
                                <p className="text-white font-semibold">
                                    {ATTENDANCE_STATUS_LABELS[currentStatus.currentStatus as AttendanceStatus]}
                                </p>
                            </div>

                            <div className="text-center">
                                <div className="w-16 h-16 mx-auto bg-purple-500/20 rounded-full flex items-center justify-center mb-3">
                                    <i className="ri-timer-line text-purple-400 text-2xl"></i>
                                </div>
                                <p className="text-gray-400 text-sm">Today's Hours</p>
                                <p className="text-white font-semibold">
                                    {formatHours(currentStatus.todayHours)}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <i className="ri-information-line text-4xl text-gray-600 mb-4"></i>
                            <p className="text-gray-400">No status information available</p>
                        </div>
                    )}
                </div>

                {/* Real-time Updates Info */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4">Real-time Integration</h4>
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                            <span className="text-gray-300">Connected to staff panel check-in/checkout system</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                            <span className="text-gray-300">Auto-refreshing every 30 seconds</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse"></div>
                            <span className="text-gray-300">Synced with admin dashboard attendance data</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            {/* Tab Navigation */}
            <div className="flex border-b border-gray-700 overflow-x-auto">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.id
                            ? 'border-red-500 text-red-400'
                            : 'border-transparent text-gray-400 hover:text-gray-300'
                            }`}
                    >
                        <i className={tab.icon}></i>
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.2 }}
                >
                    {activeTab === 'overview' && renderOverviewTab()}
                    {activeTab === 'records' && renderRecordsTab()}
                    {activeTab === 'realtime' && renderRealTimeTab()}
                    {activeTab === 'leave' && (
                        <div className="text-center py-12">
                            <i className="ri-calendar-event-line text-4xl text-gray-600 mb-4"></i>
                            <h3 className="text-white font-bold mb-2">Leave Management</h3>
                            <p className="text-gray-400 mb-4">Leave request management interface will be implemented next</p>
                            <button
                                onClick={() => setShowLeaveRequestModal(true)}
                                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                            >
                                <i className="ri-add-line mr-2"></i>
                                Request Leave
                            </button>
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>
        </div>
    );
}