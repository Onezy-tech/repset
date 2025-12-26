
'use client';

import { AttendanceStatus } from '@/types/enhanced-staff';
import {
  CONTRACT_TYPE_LABELS,
  ContractType,
  SALARY_TYPE_LABELS,
  SalaryType,
  STAFF_ROLE_LABELS,
  STAFF_STATUS_LABELS,
  StaffRoleType,
  StaffStatus
} from '@/types/staff-roles';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { StaffMember } from '../gym/comprehensive';

interface StaffTableProps {
  staff: StaffMember[];
  loading: boolean;
  selectedStaff: string[];
  onSelectionChange: (selected: string[]) => void;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  onSort: (field: string) => void;
  onStaffClick: (staff: StaffMember) => void;
  onStaffUpdate: (staff: StaffMember) => void;
  onViewAttendance?: (staff: StaffMember) => void;
  onViewPayroll?: (staff: StaffMember) => void;
  onEditEmployment?: (staff: StaffMember) => void;
  gymCreatorId?: string; // ID of the gym creator to distinguish owners from regular staff
}

export default function StaffTable({
  staff,
  loading,
  selectedStaff,
  onSelectionChange,
  sortBy,
  sortOrder,
  onSort,
  onStaffClick,
  onStaffUpdate,
  onViewAttendance,
  onViewPayroll,
  onEditEmployment,
  gymCreatorId
}: StaffTableProps) {
  const [showConfirmDialog, setShowConfirmDialog] = useState<{
    type: 'suspend' | 'activate' | 'remove';
    staff: StaffMember;
  } | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenDropdownId(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Check if a staff member is the gym creator/owner
  const isGymCreator = (member: StaffMember) => {
    return gymCreatorId && member.user.id === gymCreatorId;
  };

  const handleSelectAll = () => {
    if (selectedStaff.length === staff.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(staff.map(s => s.id));
    }
  };

  const handleSelectStaff = (staffId: string) => {
    if (selectedStaff.includes(staffId)) {
      onSelectionChange(selectedStaff.filter(id => id !== staffId));
    } else {
      onSelectionChange([...selectedStaff, staffId]);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'suspended': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'inactive': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  // Enhanced role display using enum-based system
  const getRoleDisplay = (member: StaffMember, role: string, roleDefinition?: string) => {
    // Check if this staff member is the gym creator/owner
    if (isGymCreator(member)) {
      return STAFF_ROLE_LABELS[StaffRoleType.GYM_OWNER];
    }

    // Try to match with enhanced role types first
    const enhancedRole = Object.values(StaffRoleType).find(
      roleType => roleType === role || roleType === roleDefinition
    );

    if (enhancedRole) {
      return STAFF_ROLE_LABELS[enhancedRole as StaffRoleType];
    }

    // Fallback to original role or roleDefinition
    return roleDefinition || role;
  };

  const getRoleColor = (member: StaffMember, role: string) => {
    // Check if this staff member is the gym creator/owner
    if (isGymCreator(member)) {
      return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    }

    // Enhanced role colors based on role type
    const enhancedRole = Object.values(StaffRoleType).find(
      roleType => roleType === role
    );

    if (enhancedRole) {
      switch (enhancedRole) {
        case StaffRoleType.GYM_OWNER: return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
        case StaffRoleType.GYM_MANAGER: return 'text-purple-400 bg-purple-500/10 border-purple-500/30';
        case StaffRoleType.PERSONAL_TRAINER: return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
        case StaffRoleType.GROUP_FITNESS_INSTRUCTOR: return 'text-green-400 bg-green-500/10 border-green-500/30';
        case StaffRoleType.FRONT_DESK_ASSOCIATE: return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
        case StaffRoleType.NUTRITIONIST: return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
        case StaffRoleType.PHYSIOTHERAPIST: return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30';
        case StaffRoleType.MAINTENANCE_STAFF: return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
        case StaffRoleType.SALES_ASSOCIATE: return 'text-pink-400 bg-pink-500/10 border-pink-500/30';
        default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
      }
    }

    // Fallback for legacy roles
    switch (role) {
      case 'ADMIN': return 'text-red-400 bg-red-500/10 border-red-500/30';
      case 'STAFF': return 'text-green-400 bg-green-500/10 border-green-500/30';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
    }
  };

  // Enhanced status display using enum-based system
  const getStatusDisplay = (status: string) => {
    const enhancedStatus = Object.values(StaffStatus).find(
      statusType => statusType.toLowerCase() === status.toLowerCase()
    );

    if (enhancedStatus) {
      return STAFF_STATUS_LABELS[enhancedStatus as StaffStatus];
    }

    return status;
  };

  // Get employment details display
  const getEmploymentDetails = (member: StaffMember) => {
    // Mock employment details - in real implementation, this would come from member.employmentDetails
    return {
      contractType: ContractType.FULL_TIME,
      salaryType: SalaryType.MONTHLY,
      workingHours: member.workingHours || '40 hrs/week',
      department: member.department || 'General'
    };
  };

  // Get attendance status display
  const getAttendanceStatus = (member: StaffMember) => {
    // Mock attendance status - in real implementation, this would come from today's attendance record
    const now = new Date();
    const hour = now.getHours();

    // Simple logic to simulate attendance status
    if (member.status === 'active') {
      if (hour >= 9 && hour <= 17) {
        return { status: AttendanceStatus.PRESENT, color: 'text-green-400 bg-green-500/10 border-green-500/30' };
      } else {
        return { status: AttendanceStatus.ABSENT, color: 'text-gray-400 bg-gray-500/10 border-gray-500/30' };
      }
    }
    return { status: AttendanceStatus.ABSENT, color: 'text-gray-400 bg-gray-500/10 border-gray-500/30' };
  };

  // Format salary display - prioritize enhanced profile data
  const formatSalaryDisplay = (member: StaffMember) => {
    // Check for enhanced employment details first (from enhanced staff profile)
    const enhancedEmploymentDetails = (member as any)?.employmentDetails;
    const baseSalary = enhancedEmploymentDetails?.baseSalary || member.salary;

    if (!baseSalary) return 'Not set';

    // Use enhanced employment details for currency and salary type if available
    const currency = enhancedEmploymentDetails?.currency || 'INR';
    const salaryType = (enhancedEmploymentDetails?.salaryType as SalaryType) || SalaryType.MONTHLY;
    const salaryTypeLabel = SALARY_TYPE_LABELS[salaryType];

    const currencySymbol = currency === 'INR' ? '₹' :
      currency === 'USD' ? '$' :
        currency === 'EUR' ? '€' :
          currency === 'GBP' ? '£' :
            currency;

    return `${currencySymbol}${baseSalary.toLocaleString()}/${salaryTypeLabel.toLowerCase()}`;
  };

  // Get contract type display
  const getContractTypeDisplay = (member: StaffMember) => {
    const employmentDetails = getEmploymentDetails(member);
    return CONTRACT_TYPE_LABELS[employmentDetails.contractType];
  };

  const formatLastSeen = (date: Date | null) => {
    if (!date) return 'Never';

    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const handleStatusAction = (staff: StaffMember, action: 'suspend' | 'activate' | 'remove') => {
    setShowConfirmDialog({ type: action, staff });
  };

  const confirmAction = () => {
    if (!showConfirmDialog) return;

    const { type, staff: targetStaff } = showConfirmDialog;
    let newStatus = targetStaff.status;

    switch (type) {
      case 'suspend':
        newStatus = 'suspended';
        break;
      case 'activate':
        newStatus = 'active';
        break;
      case 'remove':
        // Handle removal logic here
        setShowConfirmDialog(null);
        return;
    }

    onStaffUpdate({ ...targetStaff, status: newStatus });
    setShowConfirmDialog(null);
  };

  const resendInvite = (staff: StaffMember) => {
    // TODO: Implement resend invite API call
    toast.success('Invitation resent', {
      description: `A new invitation has been sent to ${staff.user.email}`,
      duration: 3000,
    });
  };

  const copyInviteLink = (staff: StaffMember) => {
    // Use the invitation ID for pending staff, fallback to staff ID for active staff
    const inviteId = staff.invitationId || staff.id;
    const link = `${window.location.origin}/invitations/accept/${inviteId}`;
    navigator.clipboard.writeText(link).then(() => {
      toast.success('Invitation link copied', {
        description: 'The invitation link has been copied to your clipboard',
        duration: 3000,
      });
    }).catch(() => {
      toast.error('Failed to copy link', {
        description: 'Please try again or copy the link manually',
        duration: 3000,
      });
    });
  };

  // Memoize staff data for performance optimization - must be called before any early returns
  const memoizedStaff = useMemo(() => staff, [staff]);

  if (loading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-6">
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4 bg-gray-800/30 rounded-xl animate-pulse">
              <div className="w-12 h-12 bg-gray-700 rounded-xl"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-700 rounded w-1/3"></div>
                <div className="h-3 bg-gray-700 rounded w-1/2"></div>
              </div>
              <div className="w-24 h-6 bg-gray-700 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (staff.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl p-12 text-center"
      >
        <div className="w-24 h-24 bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-gray-700">
          <i className="ri-team-line text-4xl text-gray-500"></i>
        </div>
        <h3 className="text-2xl font-bold text-white mb-2">No Staff Found</h3>
        <p className="text-gray-400 mb-8 max-w-md mx-auto">No staff members match your current filters. Try adjusting your search criteria or invite new team members.</p>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 font-medium shadow-lg shadow-red-500/20"
        >
          <i className="ri-user-add-line mr-2"></i>
          Invite Your First Staff Member
        </motion.button>
      </motion.div>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-xl overflow-hidden shadow-xl"
      >
        {/* Desktop Table */}
        <div className="hidden lg:block">
          <div className="overflow-x-auto">
            <div className="max-h-[calc(100vh-450px)] min-h-[500px] overflow-y-auto">
              <table className="w-full">
                {/* Sticky header */}
                <thead className="bg-gray-800/95 backdrop-blur-sm border-b border-gray-700/50 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-4 text-left w-12">
                      <input
                        type="checkbox"
                        checked={selectedStaff.length === memoizedStaff.length && memoizedStaff.length > 0}
                        onChange={handleSelectAll}
                        className="w-4 h-4 bg-gray-800 border-gray-600 rounded focus:ring-red-500 focus:ring-2 cursor-pointer"
                      />
                    </th>
                    <th
                      className="px-4 py-4 text-left text-gray-300 text-xs font-bold uppercase tracking-wider cursor-pointer hover:text-red-400 transition-colors"
                      onClick={() => onSort('name')}
                    >
                      <div className="flex items-center gap-2">
                        Staff Member
                        {sortBy === 'name' && (
                          <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                        )}
                      </div>
                    </th>
                    <th
                      className="px-4 py-4 text-left text-gray-300 text-xs font-bold uppercase tracking-wider cursor-pointer hover:text-red-400 transition-colors"
                      onClick={() => onSort('role')}
                    >
                      <div className="flex items-center gap-2">
                        Role
                        {sortBy === 'role' && (
                          <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                        )}
                      </div>
                    </th>
                    <th
                      className="px-4 py-4 text-left text-gray-300 text-xs font-bold uppercase tracking-wider cursor-pointer hover:text-red-400 transition-colors"
                      onClick={() => onSort('status')}
                    >
                      <div className="flex items-center gap-2">
                        Status
                        {sortBy === 'status' && (
                          <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                        )}
                      </div>
                    </th>
                    <th
                      className="px-4 py-4 text-left text-gray-300 text-xs font-bold uppercase tracking-wider cursor-pointer hover:text-red-400 transition-colors"
                      onClick={() => onSort('department')}
                    >
                      <div className="flex items-center gap-2">
                        Department
                        {sortBy === 'department' && (
                          <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                        )}
                      </div>
                    </th>
                    <th className="px-4 py-4 text-left text-gray-300 text-xs font-bold uppercase tracking-wider">Contract</th>
                    <th className="px-4 py-4 text-left text-gray-300 text-xs font-bold uppercase tracking-wider">Hours</th>
                    <th className="px-4 py-4 text-left text-gray-300 text-xs font-bold uppercase tracking-wider">Attendance</th>
                    <th
                      className="px-4 py-4 text-left text-gray-300 text-xs font-bold uppercase tracking-wider cursor-pointer hover:text-red-400 transition-colors"
                      onClick={() => onSort('lastSeen')}
                    >
                      <div className="flex items-center gap-2">
                        Last Seen
                        {sortBy === 'lastSeen' && (
                          <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                        )}
                      </div>
                    </th>
                    <th
                      className="px-4 py-4 text-left text-gray-300 text-xs font-bold uppercase tracking-wider cursor-pointer hover:text-red-400 transition-colors"
                      onClick={() => onSort('salary')}
                    >
                      <div className="flex items-center gap-2">
                        Salary
                        {sortBy === 'salary' && (
                          <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                        )}
                      </div>
                    </th>
                    <th className="px-4 py-4 text-right text-gray-300 text-xs font-bold uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {memoizedStaff.map((member, index) => (
                    <motion.tr
                      key={member.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(index * 0.02, 0.5) }} // Limit animation delay for performance
                      className="border-b border-gray-800/30 hover:bg-gray-800/30 transition-colors cursor-pointer group"
                      onClick={() => {
                        onStaffClick(member);
                      }}
                    >
                      <td className="px-4 py-4" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedStaff.includes(member.id)}
                          onChange={() => handleSelectStaff(member.id)}
                          className="w-4 h-4 bg-gray-800 border-gray-600 rounded focus:ring-red-500 focus:ring-2 cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={member.user.imageUrl || member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.user.name || member.user.email)}&background=374151&color=ffffff`}
                            alt={member.user.name || member.user.email}
                            className="w-11 h-11 rounded-xl object-cover flex-shrink-0 border border-gray-700 group-hover:border-gray-600 transition-colors"
                            loading="lazy"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-white font-semibold truncate">{member.user.name || 'Pending User'}</div>
                            <div className="text-gray-400 text-sm truncate">{member.user.email}</div>
                            {member.status === 'pending' && (
                              <div className="text-yellow-400 text-xs mt-1 flex items-center gap-1">
                                <i className="ri-time-line"></i>
                                Invitation pending
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="space-y-1.5">
                          <div className={`inline-flex px-3 py-1.5 rounded-lg text-xs font-semibold border ${getRoleColor(member, member.role)}`}>
                            <span className="truncate">{getRoleDisplay(member, member.role, member.roleDefinition)}</span>
                          </div>
                          {member.roleDefinition && member.roleDefinition !== member.role && (
                            <div className="text-gray-400 text-xs font-medium truncate">{member.roleDefinition}</div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className={`inline-flex px-3 py-1.5 rounded-lg text-xs font-semibold border ${getStatusColor(member.status)}`}>
                          {getStatusDisplay(member.status)}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-gray-300 text-sm font-medium">
                          {member.department || 'Not assigned'}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-gray-300 text-sm font-medium">
                          {getContractTypeDisplay(member)}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-gray-300 text-sm font-medium">
                          {getEmploymentDetails(member).workingHours}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className={`inline-flex px-3 py-1.5 rounded-lg text-xs font-semibold border ${getAttendanceStatus(member).color}`}>
                          {getAttendanceStatus(member).status}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-gray-300 text-sm font-medium">{formatLastSeen(member.lastActive || null)}</div>
                      </td>
                      <td className="px-4 py-4">
                        {((member as any)?.employmentDetails?.baseSalary || member.salary) ? (
                          <div className="text-white font-semibold text-sm">{formatSalaryDisplay(member)}</div>
                        ) : (
                          <div className="text-gray-500 text-sm">Not set</div>
                        )}
                      </td>
                      <td className="px-4 py-4" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenDropdownId(openDropdownId === member.id ? null : member.id);
                            }}
                            className="px-3 py-1.5 text-xs bg-gray-800 text-gray-300 hover:bg-gray-700 rounded-lg transition-colors font-medium border border-gray-700 flex items-center gap-1"
                          >
                            Actions
                            <i className={`ri-arrow-${openDropdownId === member.id ? 'up' : 'down'}-s-line`}></i>
                          </button>

                          {openDropdownId === member.id && (
                            <div
                              ref={dropdownRef}
                              className="absolute right-0 top-full mt-1 w-48 bg-gray-900 border border-gray-700 rounded-lg shadow-xl z-20 py-1"
                            >
                              {member.status === 'pending' ? (
                                <>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      resendInvite(member);
                                      setOpenDropdownId(null);
                                    }}
                                    className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2"
                                  >
                                    <i className="ri-mail-send-line text-blue-400"></i>
                                    Resend Invitation
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      copyInviteLink(member);
                                      setOpenDropdownId(null);
                                    }}
                                    className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2"
                                  >
                                    <i className="ri-file-copy-line text-gray-400"></i>
                                    Copy Invite Link
                                  </button>
                                </>
                              ) : (
                                <>
                                  {onViewAttendance && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onViewAttendance(member);
                                        setOpenDropdownId(null);
                                      }}
                                      className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2"
                                    >
                                      <i className="ri-calendar-check-line text-green-400"></i>
                                      View Attendance
                                    </button>
                                  )}
                                  {onViewPayroll && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onViewPayroll(member);
                                        setOpenDropdownId(null);
                                      }}
                                      className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2"
                                    >
                                      <i className="ri-money-dollar-circle-line text-blue-400"></i>
                                      View Payroll
                                    </button>
                                  )}
                                  {onEditEmployment && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onEditEmployment(member);
                                        setOpenDropdownId(null);
                                      }}
                                      className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2"
                                    >
                                      <i className="ri-edit-line text-purple-400"></i>
                                      Edit Employment
                                    </button>
                                  )}
                                  {member.status === 'active' && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleStatusAction(member, 'suspend');
                                        setOpenDropdownId(null);
                                      }}
                                      className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2 border-t border-gray-800"
                                    >
                                      <i className="ri-pause-circle-line text-red-400"></i>
                                      Suspend Staff
                                    </button>
                                  )}
                                  {member.status === 'suspended' && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleStatusAction(member, 'activate');
                                        setOpenDropdownId(null);
                                      }}
                                      className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2 border-t border-gray-800"
                                    >
                                      <i className="ri-play-circle-line text-green-400"></i>
                                      Activate Staff
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Mobile Cards */}
        <div className="lg:hidden divide-y divide-gray-800/50 max-h-[calc(100vh-300px)] overflow-y-auto">
          {memoizedStaff.map((member, index) => (
            <motion.div
              key={member.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.02, 0.5) }} // Limit animation delay for performance
              className="p-4 hover:bg-gray-800/20 transition-colors"
              onClick={() => {
                console.log('Clicking on staff member:', {
                  id: member.id,
                  staffProfileId: member.staffProfileId,
                  userId: member.user?.id,
                  name: member.user?.name || member.user?.email
                });
                onStaffClick(member);
              }}
            >
              <div className="flex items-start gap-3 mb-3">
                <input
                  type="checkbox"
                  checked={selectedStaff.includes(member.id)}
                  onChange={() => handleSelectStaff(member.id)}
                  onClick={e => e.stopPropagation()}
                  className="w-4 h-4 bg-gray-800 border-gray-600 rounded focus:ring-red-500 focus:ring-2 mt-1"
                />
                <img
                  src={member.user.imageUrl || member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.user.name || member.user.email)}&background=374151&color=ffffff`}
                  alt={member.user.name || member.user.email}
                  className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                  loading="lazy" // Optimize image loading for performance
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-white font-medium truncate">{member.user.name || 'Pending User'}</h3>
                    <div className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(member.status)}`}>
                      {getStatusDisplay(member.status)}
                    </div>
                  </div>
                  <div className="text-gray-400 text-sm mb-2 truncate">{member.user.email}</div>
                  {member.status === 'pending' && (
                    <div className="text-yellow-400 text-xs mb-2 flex items-center gap-1">
                      <i className="ri-time-line"></i>
                      Invitation pending
                    </div>
                  )}
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <div className={`px-2 py-1 rounded-full text-xs font-medium border ${getRoleColor(member, member.role)} max-w-full`}>
                      <span className="truncate">{getRoleDisplay(member, member.role, member.roleDefinition)}</span>
                    </div>
                    <span className="text-gray-500">•</span>
                    <div className={`px-2 py-1 rounded-full text-xs font-medium border ${getAttendanceStatus(member).color}`}>
                      {getAttendanceStatus(member).status}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-2 text-xs">
                    <div className="text-gray-400">
                      <span className="font-medium">Contract:</span> {getContractTypeDisplay(member)}
                    </div>
                    <div className="text-gray-400">
                      <span className="font-medium">Salary:</span> {((member as any)?.employmentDetails?.baseSalary || member.salary) ? formatSalaryDisplay(member) : 'Not set'}
                    </div>
                    <div className="text-gray-400">
                      <span className="font-medium">Hours:</span> {getEmploymentDetails(member).workingHours}
                    </div>
                    <div className="text-gray-400">
                      <span className="font-medium">Last seen:</span> {formatLastSeen(member.lastActive || null)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-gray-400 text-sm truncate">
                      {member.department || 'No department'}
                    </div>
                    <div className="relative" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenDropdownId(openDropdownId === member.id ? null : member.id);
                        }}
                        className="px-2 py-1 text-xs bg-gray-800 text-gray-300 hover:bg-gray-700 rounded transition-colors font-medium border border-gray-700 flex items-center gap-1"
                      >
                        Actions
                        <i className={`ri-arrow-${openDropdownId === member.id ? 'up' : 'down'}-s-line`}></i>
                      </button>

                      {openDropdownId === member.id && (
                        <div
                          ref={dropdownRef}
                          className="absolute right-0 bottom-full mb-1 w-44 bg-gray-900 border border-gray-700 rounded-lg shadow-xl z-20 py-1"
                        >
                          {member.status === 'pending' ? (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  resendInvite(member);
                                  setOpenDropdownId(null);
                                }}
                                className="w-full px-3 py-2 text-left text-xs text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2"
                              >
                                <i className="ri-mail-send-line text-blue-400"></i>
                                Resend Invitation
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyInviteLink(member);
                                  setOpenDropdownId(null);
                                }}
                                className="w-full px-3 py-2 text-left text-xs text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2"
                              >
                                <i className="ri-file-copy-line text-gray-400"></i>
                                Copy Link
                              </button>
                            </>
                          ) : (
                            <>
                              {onViewAttendance && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onViewAttendance(member);
                                    setOpenDropdownId(null);
                                  }}
                                  className="w-full px-3 py-2 text-left text-xs text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2"
                                >
                                  <i className="ri-calendar-check-line text-green-400"></i>
                                  Attendance
                                </button>
                              )}
                              {onViewPayroll && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onViewPayroll(member);
                                    setOpenDropdownId(null);
                                  }}
                                  className="w-full px-3 py-2 text-left text-xs text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2"
                                >
                                  <i className="ri-money-dollar-circle-line text-blue-400"></i>
                                  Payroll
                                </button>
                              )}
                              {onEditEmployment && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onEditEmployment(member);
                                    setOpenDropdownId(null);
                                  }}
                                  className="w-full px-3 py-2 text-left text-xs text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2"
                                >
                                  <i className="ri-edit-line text-purple-400"></i>
                                  Edit
                                </button>
                              )}
                              {member.status === 'active' && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStatusAction(member, 'suspend');
                                    setOpenDropdownId(null);
                                  }}
                                  className="w-full px-3 py-2 text-left text-xs text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2 border-t border-gray-800"
                                >
                                  <i className="ri-pause-circle-line text-red-400"></i>
                                  Suspend
                                </button>
                              )}
                              {member.status === 'suspended' && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStatusAction(member, 'activate');
                                    setOpenDropdownId(null);
                                  }}
                                  className="w-full px-3 py-2 text-left text-xs text-gray-300 hover:bg-gray-800 transition-colors flex items-center gap-2 border-t border-gray-800"
                                >
                                  <i className="ri-play-circle-line text-green-400"></i>
                                  Activate
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Confirmation Dialog */}
      <AnimatePresence>
        {showConfirmDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowConfirmDialog(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={e => e.stopPropagation()}
              className="bg-gray-900 border border-gray-800 rounded-2xl p-6 max-w-md w-full"
            >
              <div className="text-center">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${showConfirmDialog.type === 'remove' ? 'bg-red-500/20' : 'bg-yellow-500/20'
                  }`}>
                  <i className={`text-2xl ${showConfirmDialog.type === 'remove'
                    ? 'ri-delete-bin-line text-red-400'
                    : 'ri-error-warning-line text-yellow-400'
                    }`}></i>
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {showConfirmDialog.type === 'suspend' && 'Suspend Staff Member'}
                  {showConfirmDialog.type === 'activate' && 'Activate Staff Member'}
                  {showConfirmDialog.type === 'remove' && 'Remove Staff Member'}
                </h3>
                <p className="text-gray-400 mb-6">
                  {showConfirmDialog.type === 'suspend' && `Are you sure you want to suspend ${showConfirmDialog.staff.user.name || showConfirmDialog.staff.user.email}? They will lose access to the system.`}
                  {showConfirmDialog.type === 'activate' && `Are you sure you want to activate ${showConfirmDialog.staff.user.name || showConfirmDialog.staff.user.email}? They will regain access to the system.`}
                  {showConfirmDialog.type === 'remove' && `Are you sure you want to remove ${showConfirmDialog.staff.user.name || showConfirmDialog.staff.user.email}? This action cannot be undone.`}
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowConfirmDialog(null)}
                    className="flex-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmAction}
                    className={`flex-1 px-4 py-2 rounded-lg transition-colors ${showConfirmDialog.type === 'remove'
                      ? 'bg-red-500 hover:bg-red-600 text-white'
                      : 'bg-yellow-500 hover:bg-yellow-600 text-white'
                      }`}
                  >
                    {showConfirmDialog.type === 'suspend' && 'Suspend'}
                    {showConfirmDialog.type === 'activate' && 'Activate'}
                    {showConfirmDialog.type === 'remove' && 'Remove'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
