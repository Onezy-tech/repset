'use client';

import { api } from '@/trpc';
import {
    EmploymentDetails,
    EnhancedStaffProfile,
    StaffProfileUpdateData
} from '@/types/enhanced-staff';
import {
    SALARY_TYPE_LABELS,
    STAFF_ROLE_LABELS,
    STAFF_STATUS_LABELS,
    SalaryType,
    StaffRoleType,
    StaffStatus
} from '@/types/staff-roles';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import AttendanceTrackingInterface from './AttendanceTrackingInterface';

interface EnhancedStaffProfileDrawerProps {
    staffId: string | null;
    isOpen: boolean;
    onClose: () => void;
    onUpdate?: (staff: EnhancedStaffProfile) => void;
}

export default function EnhancedStaffProfileDrawer({
    staffId,
    isOpen,
    onClose,
    onUpdate
}: EnhancedStaffProfileDrawerProps) {
    const [activeTab, setActiveTab] = useState('overview');
    const [isEditing, setIsEditing] = useState(false);
    const [editedStaff, setEditedStaff] = useState<Partial<StaffProfileUpdateData>>({});

    // Fetch staff profile data
    const {
        data: staffResponse,
        isLoading,
        error,
        refetch
    } = api.gym.enhancedStaff.getStaffProfile.useQuery(
        { staffId: staffId! },
        {
            enabled: !!staffId && isOpen,
            retry: 3, // Allow retries for network issues
            retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
            onError: (error: any) => {
                console.error('Failed to fetch staff profile:', error);
                console.error('Staff ID used:', staffId);
                console.error('Error details:', {
                    message: error.message,
                    code: error.code,
                    data: error.data
                });

                if (error.message?.includes('Staff profile not found') || error.message?.includes('not found')) {
                    toast.error('Staff profile not found', {
                        description: `Could not find staff profile for ID: ${staffId}. The staff member may not have a complete profile yet.`
                    });
                } else if (error.message?.includes('not authenticated')) {
                    toast.error('Authentication required', {
                        description: 'Please log in again to access staff profiles.'
                    });
                } else {
                    toast.error('Failed to load staff profile', {
                        description: `Error: ${error.message || 'An unexpected error occurred while loading the staff profile.'}`
                    });
                }
            }
        }
    );

    // Update staff profile mutation
    const updateStaffMutation = api.gym.enhancedStaff.updateStaffProfile.useMutation({
        onSuccess: (response) => {
            toast.success('Staff profile updated successfully');
            setIsEditing(false);
            setEditedStaff({});
            refetch();
            if (onUpdate && response.data) {
                onUpdate(response.data);
            }
        },
        onError: (error: { message: any; }) => {
            console.error('Failed to update staff profile:', error);
            toast.error('Failed to update staff profile', {
                description: error.message || 'An error occurred while updating the staff profile.'
            });
        }
    });

    const staff = staffResponse?.data;

    // Permission checks
    const hasEditPermission = () => {
        // For now, assume admin users have edit permissions
        // This can be enhanced with proper role-based access control
        return true;
    };

    const hasViewPermission = () => {
        // For now, assume all authenticated users can view staff profiles
        // This can be enhanced with proper role-based access control
        return true;
    };

    useEffect(() => {
        if (staff && isOpen) {
            setActiveTab('overview');
            setIsEditing(false);
            setEditedStaff({});
        }
    }, [staff, isOpen]);

    // Debug logging for ID mapping issues
    useEffect(() => {
        if (staffId && isOpen) {
            console.log('EnhancedStaffProfileDrawer opened with staffId:', staffId);
            console.log('Loading state:', isLoading);
            console.log('Error state:', error);
            console.log('Staff data:', staff);
        }
    }, [staffId, isOpen, isLoading, error, staff]);

    if (!isOpen || !staffId) return null;

    // Check view permission
    if (!hasViewPermission()) {
        return (
            <AnimatePresence>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-50 flex items-center justify-center"
                >
                    <div className="bg-gray-900 rounded-xl p-8 border border-red-500/30 max-w-md">
                        <div className="text-center">
                            <i className="ri-lock-line text-4xl text-red-400 mb-4"></i>
                            <h3 className="text-white font-bold mb-2">Access Denied</h3>
                            <p className="text-gray-400 mb-4">You do not have permission to view this staff profile.</p>
                            <button
                                onClick={onClose}
                                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </motion.div>
            </AnimatePresence>
        );
    }

    const tabs = [
        { id: 'overview', label: 'Overview', icon: 'ri-user-line' },
        { id: 'employment', label: 'Employment Details', icon: 'ri-briefcase-line' },
        { id: 'attendance', label: 'Attendance', icon: 'ri-time-line' },
        { id: 'payroll', label: 'Payroll', icon: 'ri-wallet-line' },
    ];

    const getStatusColor = (status: StaffStatus) => {
        switch (status) {
            case StaffStatus.ACTIVE: return 'bg-green-500/20 text-green-400 border-green-500/30';
            case StaffStatus.PENDING: return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
            case StaffStatus.INACTIVE: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
            case StaffStatus.TERMINATED: return 'bg-red-500/20 text-red-400 border-red-500/30';
            default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
        }
    };

    const getRoleColor = (role: StaffRoleType) => {
        switch (role) {
            case StaffRoleType.GYM_MANAGER: return 'text-purple-400 bg-purple-500/10 border-purple-500/30';
            case StaffRoleType.PERSONAL_TRAINER: return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
            case StaffRoleType.GROUP_FITNESS_INSTRUCTOR: return 'text-green-400 bg-green-500/10 border-green-500/30';
            case StaffRoleType.FRONT_DESK_ASSOCIATE: return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
            case StaffRoleType.NUTRITIONIST: return 'text-pink-400 bg-pink-500/10 border-pink-500/30';
            case StaffRoleType.PHYSIOTHERAPIST: return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30';
            default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
        }
    };

    const formatDate = (date: string | Date | undefined) => {
        if (!date) return 'N/A';
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return dateObj.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const formatCurrency = (amount: number, currency: string = 'INR') => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    };

    const handleSave = () => {
        if (!staff || !staffId || !hasEditPermission()) {
            toast.error('You do not have permission to edit this profile');
            return;
        }

        // Validate required fields
        if (editedStaff.employmentDetails) {
            if (editedStaff.employmentDetails.baseSalary && editedStaff.employmentDetails.baseSalary <= 0) {
                toast.error('Base salary must be greater than 0');
                return;
            }
            if (editedStaff.employmentDetails.workingHours?.regularHoursPerWeek && editedStaff.employmentDetails.workingHours.regularHoursPerWeek <= 0) {
                toast.error('Regular hours per week must be greater than 0');
                return;
            }
            if (editedStaff.employmentDetails.workingHours?.workDays && editedStaff.employmentDetails.workingHours.workDays.length === 0) {
                toast.error('At least one work day must be selected');
                return;
            }
        }

        updateStaffMutation.mutate({
            staffId,
            ...editedStaff,
            employmentDetails: editedStaff.employmentDetails ? {
                ...editedStaff.employmentDetails,
                workingHours: editedStaff.employmentDetails.workingHours ? {
                    ...editedStaff.employmentDetails.workingHours,
                    workDays: editedStaff.employmentDetails.workingHours.workDays as ("Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday")[] | undefined
                } : undefined,
                shiftPattern: editedStaff.employmentDetails.shiftPattern ? {
                    type: editedStaff.employmentDetails.shiftPattern.type,
                    shifts: editedStaff.employmentDetails.shiftPattern.shifts?.map(shift => ({
                        name: shift.name || '',
                        startTime: shift.startTime || '',
                        endTime: shift.endTime || '',
                        days: (shift.days || []) as ("Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday")[]
                    }))
                } : undefined
            } : undefined
        });
    };

    const handleFieldChange = (field: keyof StaffProfileUpdateData, value: any) => {
        setEditedStaff(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleEditToggle = () => {
        if (!hasEditPermission()) {
            toast.error('You do not have permission to edit this profile');
            return;
        }
        setIsEditing(!isEditing);
        if (isEditing) {
            setEditedStaff({});
        }
    };

    const renderOverviewTab = () => {
        if (!staff) return null;

        return (
            <div className="space-y-6">
                {/* Basic Info */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center text-white text-2xl font-bold">
                            {staff.employeeId?.charAt(0) || 'N/A'}
                        </div>
                        <div className="flex-1">
                            <h3 className="text-2xl font-bold text-white">Employee #{staff.employeeId}</h3>
                            <p className="text-gray-400">{staff.department}</p>
                            <div className="flex items-center gap-3 mt-2">
                                <div className={`px-3 py-1 rounded-full text-sm font-medium border ${getRoleColor(staff.roleType as StaffRoleType)}`}>
                                    {STAFF_ROLE_LABELS[staff.roleType as StaffRoleType]}
                                </div>
                                <div className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(staff.status as StaffStatus)}`}>
                                    {STAFF_STATUS_LABELS[staff.status as StaffStatus]}
                                </div>
                            </div>
                        </div>
                    </div>
                    {isEditing && (
                        <div className="text-xs text-gray-400">
                            <i className="ri-edit-line mr-1"></i>
                            Editing Mode
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-gray-400 text-sm">Employee ID</label>
                        {isEditing ? (
                            <input
                                type="text"
                                value={editedStaff.employeeId ?? staff.employeeId}
                                onChange={(e) => handleFieldChange('employeeId', e.target.value)}
                                className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                placeholder="Employee ID"
                            />
                        ) : (
                            <div className="text-white">{staff.employeeId}</div>
                        )}
                    </div>
                    <div>
                        <label className="text-gray-400 text-sm">Start Date</label>
                        <div className="text-white">{formatDate(staff.startDate)}</div>
                    </div>
                    <div>
                        <label className="text-gray-400 text-sm">Department</label>
                        {isEditing ? (
                            <input
                                type="text"
                                value={editedStaff.department ?? staff.department}
                                onChange={(e) => handleFieldChange('department', e.target.value)}
                                className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                placeholder="Department"
                            />
                        ) : (
                            <div className="text-white">{staff.department}</div>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    const renderEmploymentDetailsTab = () => {
        if (!staff?.employmentDetails) return null;

        const employment = staff.employmentDetails as EmploymentDetails;

        return (
            <div className="space-y-6">
                {/* Salary Information */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-semibold text-white">Salary Information</h4>
                        {isEditing && (
                            <div className="text-xs text-gray-400">
                                <i className="ri-edit-line mr-1"></i>
                                Editing Mode
                            </div>
                        )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-gray-400 text-sm">Base Salary</label>
                            {isEditing ? (
                                <input
                                    type="number"
                                    value={editedStaff.employmentDetails?.baseSalary ?? employment.baseSalary}
                                    onChange={(e) => handleFieldChange('employmentDetails', {
                                        ...editedStaff.employmentDetails,
                                        baseSalary: parseFloat(e.target.value) || 0
                                    })}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    placeholder="Enter base salary"
                                />
                            ) : (
                                <div className="text-white text-lg font-semibold">
                                    {formatCurrency(employment.baseSalary, employment.currency)}
                                </div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Salary Type</label>
                            {isEditing ? (
                                <select
                                    value={editedStaff.employmentDetails?.salaryType ?? employment.salaryType}
                                    onChange={(e) => handleFieldChange('employmentDetails', {
                                        ...editedStaff.employmentDetails,
                                        salaryType: e.target.value as SalaryType
                                    })}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                >
                                    {Object.entries(SALARY_TYPE_LABELS).map(([value, label]) => (
                                        <option key={value} value={value}>{label}</option>
                                    ))}
                                </select>
                            ) : (
                                <div className="text-white">{SALARY_TYPE_LABELS[employment.salaryType]}</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    if (isLoading) {
        return (
            <AnimatePresence>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-50 flex items-center justify-center"
                >
                    <div className="bg-gray-900 rounded-xl p-8 border border-gray-800">
                        <div className="flex items-center gap-3">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-500"></div>
                            <span className="text-white">Loading staff profile...</span>
                        </div>
                    </div>
                </motion.div>
            </AnimatePresence>
        );
    }

    if (error) {
        return (
            <AnimatePresence>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-50 flex items-center justify-center"
                >
                    <div className="bg-gray-900 rounded-xl p-8 border border-red-500/30 max-w-md">
                        <div className="text-center">
                            <i className="ri-error-warning-line text-4xl text-red-400 mb-4"></i>
                            <h3 className="text-white font-bold mb-2">Failed to Load Profile</h3>
                            <p className="text-gray-400 mb-4">
                                {error.message || 'An error occurred while loading the staff profile.'}
                            </p>
                            <div className="text-xs text-gray-500 mb-4">
                                Staff ID: {staffId}
                            </div>
                            <div className="flex gap-3 justify-center">
                                <button
                                    onClick={onClose}
                                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
                                >
                                    Close
                                </button>
                                <button
                                    onClick={() => {
                                        console.log('Retrying staff profile fetch for ID:', staffId);
                                        refetch();
                                    }}
                                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                                >
                                    Retry
                                </button>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </AnimatePresence>
        );
    }

    if (!staff) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-50"
                onClick={onClose}
            >
                <motion.div
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                    onClick={e => e.stopPropagation()}
                    className="fixed right-0 top-0 h-full w-full max-w-5xl bg-gray-900 border-l border-gray-800 overflow-hidden flex flex-col"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-gray-800">
                        <div>
                            <h2 className="text-2xl font-bold text-white">Enhanced Staff Profile</h2>
                            <p className="text-gray-400">Employee #{staff.employeeId} • {staff.department}</p>
                        </div>
                        <div className="flex items-center gap-3">
                            {isEditing ? (
                                <>
                                    <button
                                        onClick={handleEditToggle}
                                        className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
                                        disabled={updateStaffMutation.isPending}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleSave}
                                        disabled={updateStaffMutation.isPending}
                                        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors disabled:opacity-50"
                                    >
                                        {updateStaffMutation.isPending ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 inline-block"></div>
                                                Saving...
                                            </>
                                        ) : (
                                            'Save Changes'
                                        )}
                                    </button>
                                </>
                            ) : hasEditPermission() ? (
                                <button
                                    onClick={handleEditToggle}
                                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                                >
                                    <i className="ri-edit-line mr-2"></i>
                                    Edit Profile
                                </button>
                            ) : (
                                <div className="px-4 py-2 bg-gray-700 text-gray-400 rounded-lg">
                                    <i className="ri-lock-line mr-2"></i>
                                    View Only
                                </div>
                            )}
                            <button
                                onClick={onClose}
                                className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                <i className="ri-close-line text-xl"></i>
                            </button>
                        </div>
                    </div>
                    {/* Tabs */}
                    <div className="flex border-b border-gray-800 overflow-x-auto">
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

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-6">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activeTab}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{ duration: 0.2 }}
                            >
                                {activeTab === 'overview' && renderOverviewTab()}
                                {activeTab === 'employment' && renderEmploymentDetailsTab()}
                                {activeTab === 'attendance' && (
                                    <AttendanceTrackingInterface
                                        staffId={staffId}
                                        gymId={staff.gymId}
                                    />
                                )}
                                {activeTab === 'payroll' && (
                                    <div className="text-center py-12">
                                        <i className="ri-wallet-line text-4xl text-gray-600 mb-4"></i>
                                        <h3 className="text-white font-bold mb-2">Payroll Management</h3>
                                        <p className="text-gray-400">Payroll management features will be implemented in the next task</p>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}