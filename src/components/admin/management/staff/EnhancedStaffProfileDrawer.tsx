'use client';

import BiometricEnrollmentModal from '@/components/admin/dashboard/modals/BiometricEnrollmentModal';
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
import PaymentTrackingView from './PaymentTrackingView';
import SimplifiedAttendanceView from './SimplifiedAttendanceView';

// Extended update data interface to include additional editable fields
interface ExtendedStaffProfileUpdateData extends StaffProfileUpdateData {
    phoneNumber?: string;
    startDate?: Date;
}

interface EnhancedStaffProfileDrawerProps {
    staffId: string | null;
    isOpen: boolean;
    onClose: () => void;
    onUpdate?: (staff: EnhancedStaffProfile) => void;
    gymCreatorId?: string; // ID of the gym creator to distinguish owners from regular staff
}

export default function EnhancedStaffProfileDrawer({
    staffId,
    isOpen,
    onClose,
    onUpdate,
    gymCreatorId
}: EnhancedStaffProfileDrawerProps) {
    const [activeTab, setActiveTab] = useState('overview');
    const [isEditing, setIsEditing] = useState(false);
    const [editedStaff, setEditedStaff] = useState<Partial<ExtendedStaffProfileUpdateData>>({});
    const [showBiometricModal, setShowBiometricModal] = useState(false);

    // Check if a staff member is the gym creator/owner
    const isGymCreator = (staff: any) => {
        return gymCreatorId && (staff.userId === gymCreatorId || staff.clerkId === gymCreatorId);
    };

    // Fetch staff profile data using the improved staff API
    const {
        data: staffResponse,
        isLoading,
        error,
        refetch
    } = api.gym.staff.getStaffById.useQuery(
        { staffId: staffId! },
        {
            enabled: !!staffId && isOpen,
            retry: 3, // Allow retries for network issues
            retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
            onError: (error: any) => {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to fetch staff profile:', error);
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Staff ID used:', staffId);
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error details:', {
                    message: error.message,
                    code: error.code,
                    data: error.data
                });

                if (error.message?.includes('Staff member not found') || error.message?.includes('not found')) {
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
            refetch(); // Refetch current profile data
            if (onUpdate && response.data) {
                onUpdate(response.data); // Trigger parent component refetch
            }
        },
        onError: (error: { message: any; }) => {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to update staff profile:', error);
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

    const isPendingInvite = staff?.status === 'pending' && staff?.isPending;

    const tabs = [
        { id: 'overview', label: 'Overview', icon: 'ri-user-line' },
        // Only show attendance and payments for accepted users, not pending invites
        ...(!isPendingInvite ? [
            { id: 'attendance', label: 'Attendance', icon: 'ri-time-line' },
            { id: 'payments', label: 'Payment Tracking', icon: 'ri-wallet-line' },
        ] : [])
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

    const getRoleColor = (role: StaffRoleType, staff?: any) => {
        // Check if this staff member is the gym creator/owner
        if (staff && isGymCreator(staff)) {
            return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
        }

        switch (role) {
            case StaffRoleType.GYM_OWNER: return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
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

            // Working hours validation
            if (editedStaff.employmentDetails.workingHours) {
                const workingHours = editedStaff.employmentDetails.workingHours;

                if (workingHours.regularHoursPerWeek && workingHours.regularHoursPerWeek <= 0) {
                    toast.error('Regular hours per week must be greater than 0');
                    return;
                }

                if (workingHours.regularHoursPerDay && workingHours.regularHoursPerDay <= 0) {
                    toast.error('Regular hours per day must be greater than 0');
                    return;
                }

                if (workingHours.workDays && workingHours.workDays.length === 0) {
                    toast.error('At least one work day must be selected');
                    return;
                }

                // Time validation
                if (workingHours.startTime && workingHours.endTime) {
                    const startTime = new Date(`1970-01-01T${workingHours.startTime}:00`);
                    const endTime = new Date(`1970-01-01T${workingHours.endTime}:00`);
                    if (startTime >= endTime) {
                        toast.error('End time must be after start time');
                        return;
                    }
                }
            }

            // Leave entitlements validation
            if (editedStaff.employmentDetails.annualLeaveEntitlement && editedStaff.employmentDetails.annualLeaveEntitlement < 0) {
                toast.error('Annual leave entitlement cannot be negative');
                return;
            }

            if (editedStaff.employmentDetails.sickLeaveEntitlement && editedStaff.employmentDetails.sickLeaveEntitlement < 0) {
                toast.error('Sick leave entitlement cannot be negative');
                return;
            }

            if (editedStaff.employmentDetails.personalLeaveEntitlement && editedStaff.employmentDetails.personalLeaveEntitlement < 0) {
                toast.error('Personal leave entitlement cannot be negative');
                return;
            }

            if (editedStaff.employmentDetails.noticePeriod && editedStaff.employmentDetails.noticePeriod < 0) {
                toast.error('Notice period cannot be negative');
                return;
            }
        }

        // Extract only valid StaffProfileUpdateData fields for the mutation
        const updateData: StaffProfileUpdateData = {
            employeeId: editedStaff.employeeId,
            status: editedStaff.status,
            endDate: editedStaff.endDate,
            roleType: editedStaff.roleType,
            department: editedStaff.department,
            phoneNumber: editedStaff.phoneNumber,
            startDate: editedStaff.startDate,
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
        };

        // All fields are now supported by the mutation
        updateStaffMutation.mutate({
            staffId,
            ...updateData
        } as any);
    };

    const handleFieldChange = (field: keyof ExtendedStaffProfileUpdateData, value: any) => {
        setEditedStaff(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleEmploymentDetailChange = (field: keyof EmploymentDetails, value: any) => {
        setEditedStaff(prev => ({
            ...prev,
            employmentDetails: {
                ...prev.employmentDetails,
                [field]: value
            }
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

        const employmentDetails = staff.fullEmploymentDetails as EmploymentDetails | null;
        const isPendingInvite = staff.status === 'pending' && staff.isPending;
        const isInviteUser = staff.clerkId?.startsWith('temp_invite_');

        return (
            <div className="space-y-6">
                {/* Pending Invite Warning */}
                {isPendingInvite && (
                    <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-xl p-6">
                        <div className="flex items-start gap-3">
                            <i className="ri-mail-send-line text-yellow-400 text-xl mt-1"></i>
                            <div className="flex-1">
                                <h3 className="text-yellow-400 font-semibold mb-2">Pending Invitation</h3>
                                <p className="text-yellow-300/80 text-sm mb-3">
                                    This staff member has been invited but hasn't accepted the invitation yet.
                                    They need to check their email and complete the signup process to access the system.
                                </p>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-xs text-yellow-300/60">
                                        <i className="ri-time-line"></i>
                                        <span>Invited on {formatDate(staff.createdAt)}</span>
                                        {staff.invitationExpiresAt && (
                                            <span className="ml-2">
                                                • Expires {formatDate(staff.invitationExpiresAt)}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => {
                                                // Copy invitation link using the invitation ID if available
                                                const inviteId = staff.invitationId || staffId;
                                                const inviteLink = `${window.location.origin}/invitations/accept/${inviteId}`;
                                                navigator.clipboard.writeText(inviteLink).then(() => {
                                                    toast.success('Invitation link copied to clipboard');
                                                }).catch(() => {
                                                    toast.error('Failed to copy link');
                                                });
                                            }}
                                            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 text-xs rounded transition-colors"
                                        >
                                            <i className="ri-link mr-1"></i>
                                            Copy Link
                                        </button>
                                        <button
                                            onClick={() => {
                                                // TODO: Implement resend invitation API
                                                toast.success('Invitation resent', {
                                                    description: `A new invitation has been sent to ${staff.email}`
                                                });
                                            }}
                                            className="px-3 py-1 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 text-xs rounded transition-colors"
                                        >
                                            <i className="ri-mail-send-line mr-1"></i>
                                            Resend
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Basic Info Card */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center text-white text-2xl font-bold">
                            {staff.imageUrl ? (
                                <img
                                    src={staff.imageUrl}
                                    alt={staff.name || 'Staff'}
                                    className="w-full h-full rounded-xl object-cover"
                                />
                            ) : (
                                staff.name?.charAt(0)?.toUpperCase() || staff.employeeId?.charAt(0) || 'E'
                            )}
                        </div>
                        <div className="flex-1">
                            <h3 className="text-2xl font-bold text-white">{staff.name || 'Staff Member'}</h3>
                            <p className="text-gray-400">Employee #{staff.employeeId || 'N/A'}</p>
                            <p className="text-gray-500 text-sm">{staff.email}</p>
                            <div className="flex items-center gap-3 mt-2">
                                <div className={`px-3 py-1 rounded-full text-sm font-medium border ${getRoleColor(staff.roleType as StaffRoleType, staff as any)}`}>
                                    {isGymCreator(staff as any) ? STAFF_ROLE_LABELS[StaffRoleType.GYM_OWNER] : (STAFF_ROLE_LABELS[staff.roleType as StaffRoleType] || staff.roleType)}
                                </div>
                                <div className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(staff.status as StaffStatus)}`}>
                                    {STAFF_STATUS_LABELS[staff.status as StaffStatus] || staff.status.charAt(0).toUpperCase() + staff.status.slice(1)}
                                </div>
                            </div>
                        </div>
                    </div>
                    {isPendingInvite && (
                        <div className="text-xs text-yellow-400 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-2">
                            <i className="ri-information-line mr-1"></i>
                            Limited information available - Full profile will be created when user accepts invitation
                        </div>
                    )}
                    {isEditing && (
                        <div className="text-xs text-gray-400">
                            <i className="ri-edit-line mr-1"></i>
                            Editing Mode
                        </div>
                    )}
                </div>

                {/* Personal Information */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <i className="ri-user-line text-red-400"></i>
                        Personal Information
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="text-gray-400 text-sm">Full Name</label>
                            <div className="text-white mt-1">{staff.name || 'N/A'}</div>
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Email Address</label>
                            <div className="text-white mt-1">{staff.email || 'N/A'}</div>
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Employee ID</label>
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={editedStaff.employeeId ?? staff.employeeId ?? ''}
                                    onChange={(e) => handleFieldChange('employeeId', e.target.value)}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    placeholder="Employee ID"
                                />
                            ) : (
                                <div className="text-white mt-1">{staff.employeeId || 'N/A'}</div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Phone Number</label>
                            {isEditing ? (
                                <input
                                    type="tel"
                                    value={editedStaff.phoneNumber ?? staff.phone ?? ''}
                                    onChange={(e) => handleFieldChange('phoneNumber', e.target.value)}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    placeholder="Phone number"
                                />
                            ) : (
                                <div className="text-white mt-1">{staff.phone || 'Not provided'}</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Employment Details */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <i className="ri-briefcase-line text-blue-400"></i>
                        Employment Details
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                                <div className="text-white mt-1">{staff.department || 'N/A'}</div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Role Type</label>
                            {isEditing ? (
                                <select
                                    value={editedStaff.roleType ?? staff.roleType}
                                    onChange={(e) => handleFieldChange('roleType', e.target.value)}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                >
                                    {Object.entries(STAFF_ROLE_LABELS).map(([value, label]) => (
                                        <option key={value} value={value}>{label}</option>
                                    ))}
                                </select>
                            ) : (
                                <div className="text-white mt-1">{isGymCreator(staff as any) ? STAFF_ROLE_LABELS[StaffRoleType.GYM_OWNER] : (STAFF_ROLE_LABELS[staff.roleType as StaffRoleType] || 'N/A')}</div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Start Date</label>
                            {isEditing ? (
                                <input
                                    type="date"
                                    value={editedStaff.startDate ? new Date(editedStaff.startDate).toISOString().split('T')[0] : new Date(staff.startDate).toISOString().split('T')[0]}
                                    onChange={(e) => handleFieldChange('startDate', new Date(e.target.value))}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                />
                            ) : (
                                <div className="text-white mt-1">{formatDate(staff.startDate)}</div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Employment Status</label>
                            {isEditing ? (
                                <select
                                    value={editedStaff.status ?? staff.status}
                                    onChange={(e) => handleFieldChange('status', e.target.value)}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                >
                                    {Object.entries(STAFF_STATUS_LABELS).map(([value, label]) => (
                                        <option key={value} value={value}>{label}</option>
                                    ))}
                                </select>
                            ) : (
                                <div className="text-white mt-1">{STAFF_STATUS_LABELS[staff.status as StaffStatus] || 'N/A'}</div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Contract Type</label>
                            {isEditing ? (
                                <select
                                    value={editedStaff.employmentDetails?.contractType ?? employmentDetails?.contractType ?? 'FULL_TIME'}
                                    onChange={(e) => handleEmploymentDetailChange('contractType', e.target.value)}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                >
                                    <option value="FULL_TIME">Full Time</option>
                                    <option value="PART_TIME">Part Time</option>
                                    <option value="CONTRACT">Contract</option>
                                    <option value="INTERN">Intern</option>
                                    <option value="TEMPORARY">Temporary</option>
                                </select>
                            ) : (
                                <div className="text-white mt-1">{employmentDetails?.contractType || 'Not specified'}</div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Salary Type</label>
                            {isEditing ? (
                                <select
                                    value={editedStaff.employmentDetails?.salaryType ?? employmentDetails?.salaryType ?? 'MONTHLY'}
                                    onChange={(e) => handleEmploymentDetailChange('salaryType', e.target.value)}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                >
                                    {Object.entries(SALARY_TYPE_LABELS).map(([value, label]) => (
                                        <option key={value} value={value}>{label}</option>
                                    ))}
                                </select>
                            ) : (
                                <div className="text-white mt-1">{employmentDetails?.salaryType ? SALARY_TYPE_LABELS[employmentDetails.salaryType as SalaryType] : 'Not specified'}</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Compensation & Benefits */}
                {employmentDetails && (
                    <div className="bg-gray-800/30 rounded-xl p-6">
                        <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                            <i className="ri-money-rupee-circle-line text-green-400"></i>
                            Compensation & Benefits
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="text-gray-400 text-sm">Base Salary</label>
                                {isEditing ? (
                                    <input
                                        type="number"
                                        value={editedStaff.employmentDetails?.baseSalary ?? employmentDetails.baseSalary ?? 0}
                                        onChange={(e) => handleEmploymentDetailChange('baseSalary', parseFloat(e.target.value) || 0)}
                                        className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                        placeholder="Base salary amount"
                                        min="0"
                                    />
                                ) : (
                                    <div className="text-white mt-1">
                                        {employmentDetails.baseSalary ? formatCurrency(employmentDetails.baseSalary, employmentDetails.currency) : 'Not specified'}
                                    </div>
                                )}
                            </div>
                            <div>
                                <label className="text-gray-400 text-sm">Currency</label>
                                {isEditing ? (
                                    <select
                                        value={editedStaff.employmentDetails?.currency ?? employmentDetails.currency ?? 'INR'}
                                        onChange={(e) => handleEmploymentDetailChange('currency', e.target.value)}
                                        className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    >
                                        <option value="INR">INR (₹)</option>
                                        <option value="USD">USD ($)</option>
                                        <option value="EUR">EUR (€)</option>
                                        <option value="GBP">GBP (£)</option>
                                    </select>
                                ) : (
                                    <div className="text-white mt-1">{employmentDetails.currency || 'INR'}</div>
                                )}
                            </div>
                            <div>
                                <label className="text-gray-400 text-sm">Overtime Rate</label>
                                {isEditing ? (
                                    <input
                                        type="number"
                                        step="0.1"
                                        value={editedStaff.employmentDetails?.overtimeRate ?? employmentDetails.overtimeRate ?? 1.5}
                                        onChange={(e) => handleEmploymentDetailChange('overtimeRate', parseFloat(e.target.value) || 1.5)}
                                        className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                        placeholder="Overtime multiplier (e.g., 1.5)"
                                        min="1"
                                        max="3"
                                    />
                                ) : (
                                    <div className="text-white mt-1">{employmentDetails.overtimeRate ? `${employmentDetails.overtimeRate}x` : 'Not specified'}</div>
                                )}
                            </div>
                            <div>
                                <label className="text-gray-400 text-sm">Probation Period</label>
                                {isEditing ? (
                                    <input
                                        type="number"
                                        value={editedStaff.employmentDetails?.probationPeriod ?? employmentDetails.probationPeriod ?? 90}
                                        onChange={(e) => handleEmploymentDetailChange('probationPeriod', parseInt(e.target.value) || 90)}
                                        className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                        placeholder="Probation period in days"
                                        min="0"
                                        max="365"
                                    />
                                ) : (
                                    <div className="text-white mt-1">{employmentDetails.probationPeriod ? `${employmentDetails.probationPeriod} days` : 'Not specified'}</div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Work Schedule */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <i className="ri-time-line text-purple-400"></i>
                        Work Schedule
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="text-gray-400 text-sm">Regular Hours per Week</label>
                            {isEditing ? (
                                <input
                                    type="number"
                                    value={editedStaff.employmentDetails?.workingHours?.regularHoursPerWeek ?? employmentDetails?.workingHours?.regularHoursPerWeek ?? 40}
                                    onChange={(e) => {
                                        const value = parseInt(e.target.value) || 40;
                                        setEditedStaff(prev => ({
                                            ...prev,
                                            employmentDetails: {
                                                ...prev.employmentDetails,
                                                workingHours: {
                                                    ...prev.employmentDetails?.workingHours,
                                                    regularHoursPerWeek: value
                                                }
                                            }
                                        }));
                                    }}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    placeholder="40"
                                    min="1"
                                    max="80"
                                />
                            ) : (
                                <div className="text-white mt-1">{employmentDetails?.workingHours?.regularHoursPerWeek || 'Not specified'} hours</div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Regular Hours per Day</label>
                            {isEditing ? (
                                <input
                                    type="number"
                                    value={editedStaff.employmentDetails?.workingHours?.regularHoursPerDay ?? employmentDetails?.workingHours?.regularHoursPerDay ?? 8}
                                    onChange={(e) => {
                                        const value = parseInt(e.target.value) || 8;
                                        setEditedStaff(prev => ({
                                            ...prev,
                                            employmentDetails: {
                                                ...prev.employmentDetails,
                                                workingHours: {
                                                    ...prev.employmentDetails?.workingHours,
                                                    regularHoursPerDay: value
                                                }
                                            }
                                        }));
                                    }}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    placeholder="8"
                                    min="1"
                                    max="16"
                                />
                            ) : (
                                <div className="text-white mt-1">{employmentDetails?.workingHours?.regularHoursPerDay || 'Not specified'} hours</div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Start Time</label>
                            {isEditing ? (
                                <input
                                    type="time"
                                    value={editedStaff.employmentDetails?.workingHours?.startTime ?? employmentDetails?.workingHours?.startTime ?? '09:00'}
                                    onChange={(e) => {
                                        setEditedStaff(prev => ({
                                            ...prev,
                                            employmentDetails: {
                                                ...prev.employmentDetails,
                                                workingHours: {
                                                    ...prev.employmentDetails?.workingHours,
                                                    startTime: e.target.value
                                                }
                                            }
                                        }));
                                    }}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                />
                            ) : (
                                <div className="text-white mt-1">{employmentDetails?.workingHours?.startTime || 'Not specified'}</div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">End Time</label>
                            {isEditing ? (
                                <input
                                    type="time"
                                    value={editedStaff.employmentDetails?.workingHours?.endTime ?? employmentDetails?.workingHours?.endTime ?? '17:00'}
                                    onChange={(e) => {
                                        setEditedStaff(prev => ({
                                            ...prev,
                                            employmentDetails: {
                                                ...prev.employmentDetails,
                                                workingHours: {
                                                    ...prev.employmentDetails?.workingHours,
                                                    endTime: e.target.value
                                                }
                                            }
                                        }));
                                    }}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                />
                            ) : (
                                <div className="text-white mt-1">{employmentDetails?.workingHours?.endTime || 'Not specified'}</div>
                            )}
                        </div>
                        <div className="col-span-full">
                            <label className="text-gray-400 text-sm">Work Days</label>
                            {isEditing ? (
                                <div className="mt-2 grid grid-cols-4 md:grid-cols-7 gap-2">
                                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                                        const currentWorkDays = editedStaff.employmentDetails?.workingHours?.workDays ?? employmentDetails?.workingHours?.workDays ?? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
                                        const isSelected = currentWorkDays.includes(day as any);

                                        return (
                                            <button
                                                key={day}
                                                type="button"
                                                onClick={() => {
                                                    const newWorkDays = isSelected
                                                        ? currentWorkDays.filter(d => d !== day)
                                                        : [...currentWorkDays, day];

                                                    setEditedStaff(prev => ({
                                                        ...prev,
                                                        employmentDetails: {
                                                            ...prev.employmentDetails,
                                                            workingHours: {
                                                                ...prev.employmentDetails?.workingHours,
                                                                workDays: newWorkDays as ("Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday")[]
                                                            }
                                                        }
                                                    }));
                                                }}
                                                className={`px-3 py-2 text-sm rounded-lg border transition-colors ${isSelected
                                                    ? 'bg-red-500/20 text-red-400 border-red-500/50'
                                                    : 'bg-gray-700 text-gray-400 border-gray-600 hover:border-gray-500'
                                                    }`}
                                            >
                                                {day.substring(0, 3)}
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-white mt-1">
                                    {employmentDetails?.workingHours?.workDays?.length
                                        ? employmentDetails.workingHours.workDays.join(', ')
                                        : 'Not specified'
                                    }
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Leave Entitlements */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <i className="ri-calendar-line text-orange-400"></i>
                        Leave Entitlements
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="text-gray-400 text-sm">Annual Leave</label>
                            {isEditing ? (
                                <input
                                    type="number"
                                    value={editedStaff.employmentDetails?.annualLeaveEntitlement ?? employmentDetails?.annualLeaveEntitlement ?? 21}
                                    onChange={(e) => handleEmploymentDetailChange('annualLeaveEntitlement', parseInt(e.target.value) || 0)}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    placeholder="Annual leave days"
                                    min="0"
                                    max="365"
                                />
                            ) : (
                                <div className="text-white mt-1">{employmentDetails?.annualLeaveEntitlement || 0} days</div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Sick Leave</label>
                            {isEditing ? (
                                <input
                                    type="number"
                                    value={editedStaff.employmentDetails?.sickLeaveEntitlement ?? employmentDetails?.sickLeaveEntitlement ?? 10}
                                    onChange={(e) => handleEmploymentDetailChange('sickLeaveEntitlement', parseInt(e.target.value) || 0)}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    placeholder="Sick leave days"
                                    min="0"
                                    max="365"
                                />
                            ) : (
                                <div className="text-white mt-1">{employmentDetails?.sickLeaveEntitlement || 0} days</div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Personal Leave</label>
                            {isEditing ? (
                                <input
                                    type="number"
                                    value={editedStaff.employmentDetails?.personalLeaveEntitlement ?? employmentDetails?.personalLeaveEntitlement ?? 5}
                                    onChange={(e) => handleEmploymentDetailChange('personalLeaveEntitlement', parseInt(e.target.value) || 0)}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    placeholder="Personal leave days"
                                    min="0"
                                    max="365"
                                />
                            ) : (
                                <div className="text-white mt-1">{employmentDetails?.personalLeaveEntitlement || 0} days</div>
                            )}
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm">Notice Period</label>
                            {isEditing ? (
                                <input
                                    type="number"
                                    value={editedStaff.employmentDetails?.noticePeriod ?? employmentDetails?.noticePeriod ?? 30}
                                    onChange={(e) => handleEmploymentDetailChange('noticePeriod', parseInt(e.target.value) || 0)}
                                    className="w-full mt-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                                    placeholder="Notice period in days"
                                    min="0"
                                    max="365"
                                />
                            ) : (
                                <div className="text-white mt-1">{employmentDetails?.noticePeriod ? `${employmentDetails.noticePeriod} days` : 'Not specified'}</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* System Information */}
                <div className="bg-gray-800/30 rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <i className="ri-settings-line text-cyan-400"></i>
                        Staff Management System
                    </h4>
                    <div className="space-y-3 text-sm">
                        <div className="flex items-center gap-3">
                            <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                            <span className="text-gray-300">Simplified attendance tracking with check-in/checkout</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                            <span className="text-gray-300">Manual payment tracking for admin records</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
                            <span className="text-gray-300">Basic staff information and role management</span>
                        </div>
                    </div>
                    <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                        <div className="flex items-start gap-2">
                            <i className="ri-information-line text-blue-400 text-sm mt-0.5"></i>
                            <div className="text-blue-300 text-xs">
                                <p>This is a simplified staff management system focused on essential features.</p>
                                <p className="mt-1">Advanced payroll and leave management will be added in future updates.</p>
                            </div>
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
                            <h3 className="text-white font-bold mb-2">Staff Profile Not Found</h3>
                            <div className="text-gray-400 mb-4 space-y-2">
                                <p>{error.message || 'An error occurred while loading the staff profile.'}</p>
                                {error.message?.includes('not found') && (
                                    <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                                        <p className="text-blue-300 text-sm">
                                            <strong>Possible reasons:</strong>
                                        </p>
                                        <ul className="text-blue-300 text-xs mt-2 space-y-1 list-disc list-inside">
                                            <li>Staff member hasn't completed their profile setup</li>
                                            <li>User exists but doesn't have staff role assigned</li>
                                            <li>Staff profile was not created during invitation process</li>
                                        </ul>
                                    </div>
                                )}
                            </div>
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
                            {/* Biometric Enrollment Button */}
                            {!isPendingInvite && (
                                <button
                                    onClick={() => setShowBiometricModal(true)}
                                    className="px-4 py-2 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 border border-indigo-500/30 rounded-lg transition-colors flex items-center gap-2"
                                    title="Enroll biometric for staff"
                                >
                                    <i className="ri-fingerprint-line"></i>
                                    <span className="hidden sm:inline">Biometric</span>
                                </button>
                            )}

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
                                {activeTab === 'attendance' && (
                                    <SimplifiedAttendanceView
                                        staffId={staffId}
                                        gymId={staff.gymId || ''}
                                    />
                                )}
                                {activeTab === 'payments' && (
                                    <PaymentTrackingView
                                        staffId={staffId}
                                        gymId={staff.gymId || ''}
                                    />
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </motion.div>
            </motion.div>

            {/* Biometric Enrollment Modal */}
            {staff.userId && staff.gymId && (
                <BiometricEnrollmentModal
                    isOpen={showBiometricModal}
                    onClose={() => setShowBiometricModal(false)}
                    gymId={staff.gymId}
                    preSelectedUserId={staff.userId}
                />
            )}
        </AnimatePresence>
    );
}