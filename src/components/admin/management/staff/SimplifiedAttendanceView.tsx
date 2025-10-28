'use client';

import { api } from '@/trpc';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { toast } from 'sonner';

interface SimplifiedAttendanceViewProps {
    staffId: string;
    gymId: string;
}

export default function SimplifiedAttendanceView({
    staffId,
    gymId
}: SimplifiedAttendanceViewProps) {
    const [dateRange, setDateRange] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        endDate: new Date()
    });
    const [isCheckingIn, setIsCheckingIn] = useState(false);
    const [isCheckingOut, setIsCheckingOut] = useState(false);
    const [activeTab, setActiveTab] = useState<'overview' | 'records'>('overview');

    // Get staff profile to ensure we have the correct StaffProfile ID
    const {
        data: staffResponse,
        isLoading: staffLoading
    } = api.gym.staff.getStaffById.useQuery(
        { staffId: staffId! },
        {
            enabled: !!staffId,
            retry: 1
        }
    );

    // Use the actual StaffProfile ID from the response, not the passed staffId
    const actualStaffProfileId = staffResponse?.data?.id;

    // Get current attendance status
    const {
        data: currentStatusResponse,
        isLoading: statusLoading,
        refetch: refetchStatus
    } = api.gym.simplifiedAttendance.getCurrentStatus.useQuery(
        { gymId, staffId: actualStaffProfileId! },
        {
            refetchInterval: 30000, // Refresh every 30 seconds
            enabled: !!actualStaffProfileId && !!gymId
        }
    );

    // Get attendance summary
    const {
        data: summaryResponse,
        isLoading: summaryLoading,
        refetch: refetchSummary
    } = api.gym.simplifiedAttendance.getAttendanceSummary.useQuery(
        {
            staffId: actualStaffProfileId!,
            gymId,
            startDate: dateRange.startDate,
            endDate: dateRange.endDate
        },
        { enabled: !!actualStaffProfileId && !!gymId }
    );

    // Get attendance records
    const {
        data: recordsResponse,
        isLoading: recordsLoading,
        refetch: refetchRecords
    } = api.gym.simplifiedAttendance.getAttendanceRecords.useQuery(
        {
            staffId: actualStaffProfileId!,
            gymId,
            startDate: dateRange.startDate,
            endDate: dateRange.endDate
        },
        { enabled: !!actualStaffProfileId && !!gymId }
    );

    // Check in mutation
    const checkInMutation = api.gym.simplifiedAttendance.checkIn.useMutation({
        onSuccess: () => {
            toast.success('Checked in successfully');
            refetchStatus();
            refetchSummary();
            refetchRecords();
        },
        onError: (error) => {
            toast.error(error.message || 'Failed to check in');
        },
        onSettled: () => {
            setIsCheckingIn(false);
        }
    });

    // Check out mutation
    const checkOutMutation = api.gym.simplifiedAttendance.checkOut.useMutation({
        onSuccess: () => {
            toast.success('Checked out successfully');
            refetchStatus();
            refetchSummary();
            refetchRecords();
        },
        onError: (error) => {
            toast.error(error.message || 'Failed to check out');
        },
        onSettled: () => {
            setIsCheckingOut(false);
        }
    });

    const currentStatus = currentStatusResponse?.data;
    const summary = summaryResponse?.data;
    const records = recordsResponse?.data || [];

    const handleCheckIn = () => {
        if (!actualStaffProfileId) {
            toast.error('Staff profile not found');
            return;
        }
        setIsCheckingIn(true);
        checkInMutation.mutate({ gymId, staffId: actualStaffProfileId });
    };

    const handleCheckOut = () => {
        if (!actualStaffProfileId) {
            toast.error('Staff profile not found');
            return;
        }
        setIsCheckingOut(true);
        checkOutMutation.mutate({ gymId, staffId: actualStaffProfileId });
    };

    const formatTime = (date: string | Date | null | undefined) => {
        if (!date) return 'N/A';
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return dateObj.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatDate = (date: string | Date) => {
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return dateObj.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const renderOverviewTab = () => {
        if (summaryLoading || statusLoading || staffLoading) {
            return (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
                </div>
            );
        }

        if (!actualStaffProfileId) {
            return (
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <i className="ri-error-warning-line text-4xl text-red-500 mb-4"></i>
                        <p className="text-gray-400">Staff profile not found</p>
                    </div>
                </div>
            );
        }

        return (
            <div className="space-y-6">
                {/* Current Status Card */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-semibold text-white">Today's Status</h4>
                        <div className="flex gap-3">
                            {currentStatus?.isCheckedIn ? (
                                <button
                                    onClick={handleCheckOut}
                                    disabled={isCheckingOut}
                                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-lg transition-colors"
                                >
                                    {isCheckingOut ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 inline-block"></div>
                                            Checking Out...
                                        </>
                                    ) : (
                                        <>
                                            <i className="ri-logout-circle-line mr-2"></i>
                                            Check Out
                                        </>
                                    )}
                                </button>
                            ) : (
                                <button
                                    onClick={handleCheckIn}
                                    disabled={isCheckingIn}
                                    className="px-4 py-2 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white rounded-lg transition-colors"
                                >
                                    {isCheckingIn ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 inline-block"></div>
                                            Checking In...
                                        </>
                                    ) : (
                                        <>
                                            <i className="ri-login-circle-line mr-2"></i>
                                            Check In
                                        </>
                                    )}
                                </button>
                            )}
                            <button
                                onClick={() => refetchStatus()}
                                className="px-3 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
                            >
                                <i className="ri-refresh-line"></i>
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="text-center">
                            <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-3 ${currentStatus?.isCheckedIn
                                ? 'bg-green-500/20 text-green-400'
                                : 'bg-gray-500/20 text-gray-400'
                                }`}>
                                <i className={`text-2xl ${currentStatus?.isCheckedIn ? 'ri-check-line' : 'ri-close-line'
                                    }`}></i>
                            </div>
                            <p className="text-gray-400 text-sm">Status</p>
                            <p className="text-white font-semibold">
                                {currentStatus?.isCheckedIn ? 'Checked In' : 'Not Checked In'}
                            </p>
                        </div>

                        <div className="text-center">
                            <div className="w-16 h-16 mx-auto bg-blue-500/20 rounded-full flex items-center justify-center mb-3">
                                <i className="ri-time-line text-blue-400 text-2xl"></i>
                            </div>
                            <p className="text-gray-400 text-sm">Check In Time</p>
                            <p className="text-white font-semibold">
                                {formatTime(currentStatus?.checkInTime)}
                            </p>
                        </div>

                        <div className="text-center">
                            <div className="w-16 h-16 mx-auto bg-orange-500/20 rounded-full flex items-center justify-center mb-3">
                                <i className="ri-time-line text-orange-400 text-2xl"></i>
                            </div>
                            <p className="text-gray-400 text-sm">Check Out Time</p>
                            <p className="text-white font-semibold">
                                {formatTime(currentStatus?.checkOutTime)}
                            </p>
                        </div>

                        <div className="text-center">
                            <div className="w-16 h-16 mx-auto bg-purple-500/20 rounded-full flex items-center justify-center mb-3">
                                <i className="ri-timer-line text-purple-400 text-2xl"></i>
                            </div>
                            <p className="text-gray-400 text-sm">Hours Today</p>
                            <p className="text-white font-semibold">
                                {currentStatus?.totalHours ? `${currentStatus.totalHours.toFixed(2)}h` : '0h'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Summary Statistics */}
                {summary && (
                    <div className="bg-gray-800/30 rounded-xl p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h4 className="text-lg font-semibold text-white">Period Summary</h4>
                            <div className="flex gap-3">
                                <input
                                    type="date"
                                    value={dateRange.startDate.toISOString().split('T')[0]}
                                    onChange={(e) => setDateRange(prev => ({
                                        ...prev,
                                        startDate: new Date(e.target.value)
                                    }))}
                                    className="px-3 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                                />
                                <input
                                    type="date"
                                    value={dateRange.endDate.toISOString().split('T')[0]}
                                    onChange={(e) => setDateRange(prev => ({
                                        ...prev,
                                        endDate: new Date(e.target.value)
                                    }))}
                                    className="px-3 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="text-center">
                                <p className="text-2xl font-bold text-green-400">{summary.attendanceRate}%</p>
                                <p className="text-gray-400 text-sm">Attendance Rate</p>
                            </div>
                            <div className="text-center">
                                <p className="text-2xl font-bold text-blue-400">{summary.totalHours}h</p>
                                <p className="text-gray-400 text-sm">Total Hours</p>
                            </div>
                            <div className="text-center">
                                <p className="text-2xl font-bold text-purple-400">{summary.daysPresent}</p>
                                <p className="text-gray-400 text-sm">Days Present</p>
                            </div>
                            <div className="text-center">
                                <p className="text-2xl font-bold text-yellow-400">{summary.averageHoursPerDay}h</p>
                                <p className="text-gray-400 text-sm">Avg Hours/Day</p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    const renderRecordsTab = () => {
        if (recordsLoading || staffLoading) {
            return (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
                </div>
            );
        }

        if (!actualStaffProfileId) {
            return (
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <i className="ri-error-warning-line text-4xl text-red-500 mb-4"></i>
                        <p className="text-gray-400">Staff profile not found</p>
                    </div>
                </div>
            );
        }

        return (
            <div className="bg-gray-800/30 rounded-xl overflow-hidden">
                <div className="p-6 border-b border-gray-700">
                    <h4 className="text-lg font-semibold text-white">Attendance Records</h4>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-700/50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Check In</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Check Out</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Hours</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                            {records.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center">
                                        <i className="ri-calendar-line text-4xl text-gray-600 mb-4"></i>
                                        <p className="text-gray-400">No attendance records found</p>
                                    </td>
                                </tr>
                            ) : (
                                records.map((record: any) => (
                                    <tr key={record.id} className="hover:bg-gray-700/30">
                                        <td className="px-6 py-4 whitespace-nowrap text-white">
                                            {formatDate(record.date)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-white">
                                            {formatTime(record.checkInTime)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-white">
                                            {formatTime(record.checkOutTime)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-white">
                                            {record.totalHours ? `${record.totalHours.toFixed(2)}h` : '-'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${record.attendanceStatus === 'PRESENT'
                                                ? 'bg-green-500/20 text-green-400'
                                                : 'bg-red-500/20 text-red-400'
                                                }`}>
                                                {record.attendanceStatus}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            {/* Tab Navigation */}
            <div className="flex border-b border-gray-700">
                <button
                    onClick={() => setActiveTab('overview')}
                    className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'overview'
                        ? 'border-red-500 text-red-400'
                        : 'border-transparent text-gray-400 hover:text-gray-300'
                        }`}
                >
                    <i className="ri-dashboard-line mr-2"></i>
                    Overview
                </button>
                <button
                    onClick={() => setActiveTab('records')}
                    className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'records'
                        ? 'border-red-500 text-red-400'
                        : 'border-transparent text-gray-400 hover:text-gray-300'
                        }`}
                >
                    <i className="ri-calendar-line mr-2"></i>
                    Records
                </button>
            </div>

            {/* Tab Content */}
            <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
            >
                {activeTab === 'overview' ? renderOverviewTab() : renderRecordsTab()}
            </motion.div>
        </div>
    );
}