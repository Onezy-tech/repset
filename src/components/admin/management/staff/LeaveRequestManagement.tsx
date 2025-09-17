'use client';

import { api } from '@/trpc';
import {
    LEAVE_REQUEST_STATUS_LABELS,
    LEAVE_TYPE_LABELS,
    LeaveRequest,
    LeaveRequestStatus,
    LeaveType
} from '@/types/staff-attendance';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { toast } from 'sonner';

interface LeaveRequestManagementProps {
    staffId: string;
    gymId: string;
}

interface LeaveRequestFormData {
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
}

export default function LeaveRequestManagement({
    staffId,
    gymId
}: LeaveRequestManagementProps) {
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [formData, setFormData] = useState<LeaveRequestFormData>({
        leaveType: LeaveType.ANNUAL_LEAVE,
        startDate: '',
        endDate: '',
        reason: ''
    });
    const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
    const [showProcessModal, setShowProcessModal] = useState(false);

    // Fetch leave requests for staff member
    const {
        data: leaveRequestsResponse,
        isLoading,
        refetch
    } = (api.gym as any)?.enhancedStaff?.getLeaveRequests?.useQuery({
        staffId
    }) ?? { data: null, isLoading: false, refetch: () => { } };

    // Create leave request mutation
    const createLeaveRequestMutation = (api.gym as any)?.enhancedStaff?.createLeaveRequest?.useMutation({
        onSuccess: () => {
            toast.success('Leave request created successfully');
            setShowCreateModal(false);
            setFormData({
                leaveType: LeaveType.ANNUAL_LEAVE,
                startDate: '',
                endDate: '',
                reason: ''
            });
            refetch();
        },
        onError: (error: { message: any; }) => {
            toast.error('Failed to create leave request', {
                description: error.message
            });
        }
    });

    // Process leave request mutation
    const processLeaveRequestMutation = (api.gym as any)?.enhancedStaff?.processLeaveRequest?.useMutation({
        onSuccess: (response: { data: { status: LeaveRequestStatus; }; }) => {
            const action = response.data?.status === LeaveRequestStatus.APPROVED ? 'approved' : 'rejected';
            toast.success(`Leave request ${action} successfully`);
            setShowProcessModal(false);
            setSelectedRequest(null);
            refetch();
        },
        onError: (error: { message: any; }) => {
            toast.error('Failed to process leave request', {
                description: error.message
            });
        }
    });

    const leaveRequests = leaveRequestsResponse?.data || [];

    const handleCreateLeaveRequest = () => {
        if (!formData.startDate || !formData.endDate || !formData.reason.trim()) {
            toast.error('Please fill in all required fields');
            return;
        }

        if (new Date(formData.startDate) >= new Date(formData.endDate)) {
            toast.error('End date must be after start date');
            return;
        }

        createLeaveRequestMutation.mutate({
            leaveType: formData.leaveType,
            startDate: new Date(formData.startDate),
            endDate: new Date(formData.endDate),
            reason: formData.reason
        });
    };

    const handleProcessLeaveRequest = (action: 'APPROVE' | 'REJECT', rejectionReason?: string) => {
        if (!selectedRequest) return;

        processLeaveRequestMutation.mutate({
            leaveRequestId: selectedRequest.id,
            action,
            rejectionReason
        });
    };

    const getStatusColor = (status: LeaveRequestStatus) => {
        switch (status) {
            case LeaveRequestStatus.APPROVED: return 'text-green-400 bg-green-500/10 border-green-500/30';
            case LeaveRequestStatus.PENDING: return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
            case LeaveRequestStatus.REJECTED: return 'text-red-400 bg-red-500/10 border-red-500/30';
            case LeaveRequestStatus.CANCELLED: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
            default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
        }
    };

    const getLeaveTypeColor = (type: LeaveType) => {
        switch (type) {
            case LeaveType.ANNUAL_LEAVE: return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
            case LeaveType.SICK_LEAVE: return 'text-red-400 bg-red-500/10 border-red-500/30';
            case LeaveType.PERSONAL_LEAVE: return 'text-purple-400 bg-purple-500/10 border-purple-500/30';
            case LeaveType.MATERNITY_LEAVE: return 'text-pink-400 bg-pink-500/10 border-pink-500/30';
            case LeaveType.PATERNITY_LEAVE: return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30';
            case LeaveType.EMERGENCY_LEAVE: return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
            case LeaveType.UNPAID_LEAVE: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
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

    const calculateDays = (startDate: Date, endDate: Date) => {
        const timeDiff = endDate.getTime() - startDate.getTime();
        return Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-white">Leave Request Management</h3>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                >
                    <i className="ri-add-line mr-2"></i>
                    Request Leave
                </button>
            </div>

            {/* Leave Requests Table */}
            <div className="bg-gray-800/30 rounded-xl overflow-hidden">
                <div className="p-6 border-b border-gray-700">
                    <h4 className="text-lg font-semibold text-white">Leave Requests</h4>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-700/50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Type</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Dates</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Duration</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Reason</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                            {leaveRequests.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center">
                                        <i className="ri-calendar-event-line text-4xl text-gray-600 mb-4"></i>
                                        <p className="text-gray-400">No leave requests found</p>
                                    </td>
                                </tr>
                            ) : (
                                leaveRequests.map((request: LeaveRequest) => (
                                    <tr key={request.id} className="hover:bg-gray-700/30">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className={`px-3 py-1 rounded-full text-sm font-medium border ${getLeaveTypeColor(request.leaveType)}`}>
                                                {LEAVE_TYPE_LABELS[request.leaveType]}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-white">
                                            <div>
                                                <div>{formatDate(request.startDate)}</div>
                                                <div className="text-gray-400 text-sm">to {formatDate(request.endDate)}</div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-white">
                                            {calculateDays(new Date(request.startDate), new Date(request.endDate))} days
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(request.status)}`}>
                                                {LEAVE_REQUEST_STATUS_LABELS[request.status]}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-gray-400 max-w-xs truncate">
                                            {request.reason}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {request.status === LeaveRequestStatus.PENDING && (
                                                <button
                                                    onClick={() => {
                                                        setSelectedRequest(request);
                                                        setShowProcessModal(true);
                                                    }}
                                                    className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors text-sm"
                                                >
                                                    Process
                                                </button>
                                            )}
                                            {request.status !== LeaveRequestStatus.PENDING && (
                                                <span className="text-gray-500 text-sm">
                                                    {request.approvedAt && formatDate(request.approvedAt)}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Create Leave Request Modal */}
            <AnimatePresence>
                {showCreateModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                        onClick={() => setShowCreateModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            onClick={e => e.stopPropagation()}
                            className="bg-gray-900 rounded-xl p-6 border border-gray-800 w-full max-w-md"
                        >
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-xl font-bold text-white">Request Leave</h3>
                                <button
                                    onClick={() => setShowCreateModal(false)}
                                    className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
                                >
                                    <i className="ri-close-line"></i>
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="text-gray-400 text-sm">Leave Type</label>
                                    <select
                                        value={formData.leaveType}
                                        onChange={(e) => setFormData(prev => ({ ...prev, leaveType: e.target.value as LeaveType }))}
                                        className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    >
                                        {Object.entries(LEAVE_TYPE_LABELS).map(([value, label]) => (
                                            <option key={value} value={value}>{label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-gray-400 text-sm">Start Date</label>
                                        <input
                                            type="date"
                                            value={formData.startDate}
                                            onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                                            className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-gray-400 text-sm">End Date</label>
                                        <input
                                            type="date"
                                            value={formData.endDate}
                                            onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                                            className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="text-gray-400 text-sm">Reason</label>
                                    <textarea
                                        value={formData.reason}
                                        onChange={(e) => setFormData(prev => ({ ...prev, reason: e.target.value }))}
                                        placeholder="Please provide a reason for your leave request..."
                                        rows={3}
                                        className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 resize-none"
                                    />
                                </div>

                                {formData.startDate && formData.endDate && new Date(formData.startDate) < new Date(formData.endDate) && (
                                    <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                                        <p className="text-blue-400 text-sm">
                                            Duration: {calculateDays(new Date(formData.startDate), new Date(formData.endDate))} days
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-3 mt-6">
                                <button
                                    onClick={() => setShowCreateModal(false)}
                                    className="flex-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleCreateLeaveRequest}
                                    disabled={createLeaveRequestMutation.isPending}
                                    className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors disabled:opacity-50"
                                >
                                    {createLeaveRequestMutation.isPending ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 inline-block"></div>
                                            Creating...
                                        </>
                                    ) : (
                                        'Submit Request'
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Process Leave Request Modal */}
            <AnimatePresence>
                {showProcessModal && selectedRequest && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                        onClick={() => setShowProcessModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            onClick={e => e.stopPropagation()}
                            className="bg-gray-900 rounded-xl p-6 border border-gray-800 w-full max-w-md"
                        >
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-xl font-bold text-white">Process Leave Request</h3>
                                <button
                                    onClick={() => setShowProcessModal(false)}
                                    className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
                                >
                                    <i className="ri-close-line"></i>
                                </button>
                            </div>

                            <div className="space-y-4 mb-6">
                                <div>
                                    <label className="text-gray-400 text-sm">Leave Type</label>
                                    <div className={`px-3 py-2 rounded-lg border ${getLeaveTypeColor(selectedRequest.leaveType)}`}>
                                        {LEAVE_TYPE_LABELS[selectedRequest.leaveType]}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-gray-400 text-sm">Duration</label>
                                    <div className="text-white">
                                        {formatDate(selectedRequest.startDate)} to {formatDate(selectedRequest.endDate)}
                                        <span className="text-gray-400 ml-2">
                                            ({calculateDays(new Date(selectedRequest.startDate), new Date(selectedRequest.endDate))} days)
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <label className="text-gray-400 text-sm">Reason</label>
                                    <div className="text-white bg-gray-800 p-3 rounded-lg">
                                        {selectedRequest.reason}
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => handleProcessLeaveRequest('REJECT')}
                                    disabled={processLeaveRequestMutation.isPending}
                                    className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors disabled:opacity-50"
                                >
                                    {processLeaveRequestMutation.isPending ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 inline-block"></div>
                                            Processing...
                                        </>
                                    ) : (
                                        'Reject'
                                    )}
                                </button>
                                <button
                                    onClick={() => handleProcessLeaveRequest('APPROVE')}
                                    disabled={processLeaveRequestMutation.isPending}
                                    className="flex-1 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors disabled:opacity-50"
                                >
                                    {processLeaveRequestMutation.isPending ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 inline-block"></div>
                                            Processing...
                                        </>
                                    ) : (
                                        'Approve'
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}