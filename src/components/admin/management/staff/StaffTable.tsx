
'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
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
  onStaffUpdate
}: StaffTableProps) {
  const [showConfirmDialog, setShowConfirmDialog] = useState<{
    type: 'suspend' | 'activate' | 'remove';
    staff: StaffMember;
  } | null>(null);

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

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'text-red-400 bg-red-500/10 border-red-500/30';
      case 'STAFF': return 'text-green-400 bg-green-500/10 border-green-500/30';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
    }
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
        console.log('Removing staff:', targetStaff.id);
        setShowConfirmDialog(null);
        return;
    }

    onStaffUpdate({ ...targetStaff, status: newStatus });
    setShowConfirmDialog(null);
  };

  const resendInvite = (staff: StaffMember) => {
    console.log('Resending invite to:', staff.user.email);
    // TODO: Implement resend invite API call
    toast.success('Invitation resent', {
      description: `A new invitation has been sent to ${staff.user.email}`,
      duration: 3000,
    });
  };

  const copyInviteLink = (staff: StaffMember) => {
    const link = `${window.location.origin}/invitations/accept?token=${staff.id}`;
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

  if (loading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6">
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4 bg-gray-800/30 rounded-lg animate-pulse">
              <div className="w-12 h-12 bg-gray-700 rounded-lg"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-700 rounded w-1/4"></div>
                <div className="h-3 bg-gray-700 rounded w-1/2"></div>
              </div>
              <div className="w-20 h-6 bg-gray-700 rounded"></div>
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
        className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-12 text-center"
      >
        <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
          <i className="ri-team-line text-3xl text-gray-600"></i>
        </div>
        <h3 className="text-xl font-bold text-white mb-2">No Staff Found</h3>
        <p className="text-gray-400 mb-6">No staff members match your current filters.</p>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200"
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
        className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl overflow-hidden"
      >
        {/* Desktop Table */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-800/50 border-b border-gray-800/50">
              <tr>
                <th className="p-4 text-left">
                  <input
                    type="checkbox"
                    checked={selectedStaff.length === staff.length && staff.length > 0}
                    onChange={handleSelectAll}
                    className="w-4 h-4 bg-gray-800 border-gray-600 rounded focus:ring-red-500 focus:ring-2"
                  />
                </th>
                <th
                  className="p-4 text-left text-white font-semibold cursor-pointer hover:text-red-400 transition-colors"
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
                  className="p-4 text-left text-white font-semibold cursor-pointer hover:text-red-400 transition-colors"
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
                  className="p-4 text-left text-white font-semibold cursor-pointer hover:text-red-400 transition-colors"
                  onClick={() => onSort('status')}
                >
                  <div className="flex items-center gap-2">
                    Status
                    {sortBy === 'status' && (
                      <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                    )}
                  </div>
                </th>
                <th className="p-4 text-left text-white font-semibold">Department</th>
                <th className="p-4 text-left text-white font-semibold">Working Hours</th>
                <th
                  className="p-4 text-left text-white font-semibold cursor-pointer hover:text-red-400 transition-colors"
                  onClick={() => onSort('lastSeen')}
                >
                  <div className="flex items-center gap-2">
                    Last Seen
                    {sortBy === 'lastSeen' && (
                      <i className={`ri-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-line text-red-400`}></i>
                    )}
                  </div>
                </th>
                <th className="p-4 text-left text-white font-semibold">Salary</th>
                <th className="p-4 text-right text-white font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((member, index) => (
                <motion.tr
                  key={member.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="border-b border-gray-800/30 hover:bg-gray-800/20 transition-colors cursor-pointer"
                  onClick={() => onStaffClick(member)}
                >
                  <td className="p-4" onClick={e => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedStaff.includes(member.id)}
                      onChange={() => handleSelectStaff(member.id)}
                      className="w-4 h-4 bg-gray-800 border-gray-600 rounded focus:ring-red-500 focus:ring-2"
                    />
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={member.user.imageUrl || member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.user.name || member.user.email)}&background=374151&color=ffffff`}
                        alt={member.user.name || member.user.email}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                      <div>
                        <div className="text-white font-medium">{member.user.name || 'Pending User'}</div>
                        <div className="text-gray-400 text-sm">{member.user.email}</div>
                        {member.status === 'pending' && (
                          <div className="text-yellow-400 text-xs mt-1 flex items-center gap-1">
                            <i className="ri-time-line"></i>
                            Invitation pending
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="space-y-1">
                      <div className={`inline-flex px-2 py-1 rounded-full text-xs font-medium border ${getRoleColor(member.role)}`}>
                        {member.role}
                      </div>
                      {member.roleDefinition !== member.role && (
                        <div className="text-gray-400 text-xs">{member.roleDefinition}</div>
                      )}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className={`inline-flex px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(member.status)}`}>
                      {member.status}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="text-gray-400 text-sm">
                      {member.department}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="text-gray-400 text-sm">{member.workingHours}</div>
                  </td>
                  <td className="p-4">
                    <div className="text-gray-300 text-sm">{formatLastSeen(member.lastActive || null)}</div>
                  </td>
                  <td className="p-4">
                    {member.salary ? (
                      <div className="text-white font-medium">₹{member.salary.toLocaleString()}</div>
                    ) : (
                      <div className="text-gray-500 text-sm">Not set</div>
                    )}
                  </td>
                  <td className="p-4" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center gap-2 justify-end">
                      {member.status === 'pending' ? (
                        <>
                          <button
                            onClick={() => resendInvite(member)}
                            className="px-2 py-1 text-xs bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 rounded transition-colors"
                          >
                            Resend
                          </button>
                          <button
                            onClick={() => copyInviteLink(member)}
                            className="px-2 py-1 text-xs bg-gray-700 text-gray-300 hover:bg-gray-600 rounded transition-colors"
                          >
                            Copy Link
                          </button>
                        </>
                      ) : (
                        <>
                          {member.status === 'active' ? (
                            <button
                              onClick={() => handleStatusAction(member, 'suspend')}
                              className="px-2 py-1 text-xs bg-red-500/20 text-red-400 hover:bg-red-500/30 rounded transition-colors"
                            >
                              Suspend
                            </button>
                          ) : member.status === 'suspended' ? (
                            <button
                              onClick={() => handleStatusAction(member, 'activate')}
                              className="px-2 py-1 text-xs bg-green-500/20 text-green-400 hover:bg-green-500/30 rounded transition-colors"
                            >
                              Activate
                            </button>
                          ) : null}
                          <button
                            onClick={() => handleStatusAction(member, 'remove')}
                            className="px-2 py-1 text-xs bg-gray-700 text-gray-300 hover:bg-gray-600 rounded transition-colors"
                          >
                            Remove
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="lg:hidden divide-y divide-gray-800/50">
          {staff.map((member, index) => (
            <motion.div
              key={member.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="p-4 hover:bg-gray-800/20 transition-colors"
              onClick={() => onStaffClick(member)}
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
                  className="w-12 h-12 rounded-lg object-cover"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-white font-medium truncate">{member.user.name || 'Pending User'}</h3>
                    <div className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(member.status)}`}>
                      {member.status}
                    </div>
                  </div>
                  <div className="text-gray-400 text-sm mb-2">{member.user.email}</div>
                  {member.status === 'pending' && (
                    <div className="text-yellow-400 text-xs mb-2 flex items-center gap-1">
                      <i className="ri-time-line"></i>
                      Invitation pending
                    </div>
                  )}
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`px-2 py-1 rounded-full text-xs font-medium border ${getRoleColor(member.role)}`}>
                      {member.role}
                    </div>
                    <span className="text-gray-500">•</span>
                    <span className="text-gray-400 text-sm">
                      {member.salary ? `₹${member.salary.toLocaleString()}` : 'No salary set'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-gray-400 text-sm">
                      {member.workingHours} • {formatLastSeen(member.lastActive || null)}
                    </div>
                    <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                      {member.status === 'pending' ? (
                        <button
                          onClick={() => resendInvite(member)}
                          className="px-2 py-1 text-xs bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 rounded transition-colors"
                        >
                          Resend
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStatusAction(member, member.status === 'active' ? 'suspend' : 'activate')}
                          className={`px-2 py-1 text-xs rounded transition-colors ${member.status === 'active'
                            ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                            : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                            }`}
                        >
                          {member.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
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
