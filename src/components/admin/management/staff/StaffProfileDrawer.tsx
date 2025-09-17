
'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { StaffMember } from '../gym/comprehensive';

interface StaffProfileDrawerProps {
  staff: StaffMember | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (staff: StaffMember) => void;
}

export default function StaffProfileDrawer({ staff, isOpen, onClose, onUpdate }: StaffProfileDrawerProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [editedStaff, setEditedStaff] = useState<StaffMember | null>(null);
  const [showPermissionMatrix, setShowPermissionMatrix] = useState(false);

  useEffect(() => {
    if (staff) {
      setEditedStaff({ ...staff });
      setActiveTab('overview');
      setIsEditing(false);
    }
  }, [staff]);

  if (!staff || !isOpen) return null;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'ri-user-line' },
    { id: 'attendance', label: 'Attendance', icon: 'ri-time-line' },
    { id: 'payouts', label: 'Payouts', icon: 'ri-wallet-line' },
  ];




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
      case 'OWNER': return 'text-purple-400 bg-purple-500/10 border-purple-500/30';
      case 'ADMIN': return 'text-red-400 bg-red-500/10 border-red-500/30';
      case 'MANAGER': return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
      case 'TRAINER': return 'text-green-400 bg-green-500/10 border-green-500/30';
      case 'RECEPTION': return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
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

  const handleSave = () => {
    if (editedStaff) {
      onUpdate(editedStaff);
      setIsEditing(false);
    }
  };


  const renderOverviewTab = () => (
    <div className="space-y-6">
      {/* Basic Info */}
      <div className="bg-gray-800/30 rounded-xl p-6">
        <div className="flex items-center gap-4 mb-6">
          <img
            src={staff.avatar || staff.user.imageUrl || undefined}
            alt={staff.user.name || 'Staff member'}
            className="w-20 h-20 rounded-xl object-cover"
          />
          <div>
            <h3 className="text-2xl font-bold text-white">{staff.user.name || 'Staff Member'}</h3>
            <p className="text-gray-400">{staff.user.email}</p>
            <div className="flex items-center gap-3 mt-2">
              <div className={`px-3 py-1 rounded-full text-sm font-medium border ${getRoleColor(staff.role)}`}>
                {staff.role}
              </div>
              <div className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(staff.status)}`}>
                {staff.status}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-gray-400 text-sm">Phone</label>
            <div className="text-white">{staff.phone || 'Not provided'}</div>
          </div>
          <div>
            <label className="text-gray-400 text-sm">Joined</label>
            <div className="text-white">{formatDate(staff.joinedAt || staff.createdAt)}</div>
          </div>
          <div>
            <label className="text-gray-400 text-sm">Pay Rate</label>
            <div className="text-white">₹{staff.payRate?.toLocaleString() || staff.salary?.toLocaleString() || 'Not set'}/month</div>
          </div>
          <div>
            <label className="text-gray-400 text-sm">Commission</label>
            <div className="text-white">{staff.commission || 0}%</div>
          </div>
        </div>
      </div>
    </div>
  );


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
          className="fixed right-0 top-0 h-full w-full max-w-4xl bg-gray-900 border-l border-gray-800 overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-800">
            <div>
              <h2 className="text-2xl font-bold text-white">Staff Profile</h2>
              <p className="text-gray-400">{staff.user.name || 'Staff Member'}</p>
            </div>
            <div className="flex items-center gap-3">
              {isEditing ? (
                <>
                  <button
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                  >
                    Save Changes
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                >
                  <i className="ri-edit-line mr-2"></i>
                  Edit
                </button>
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
                  <div className="text-center py-12">
                    <i className="ri-time-line text-4xl text-gray-600 mb-4"></i>
                    <h3 className="text-white font-bold mb-2">Attendance Tracking</h3>
                    <p className="text-gray-400">Attendance tracking features coming soon</p>
                  </div>
                )}
                {activeTab === 'payouts' && (
                  <div className="text-center py-12">
                    <i className="ri-wallet-line text-4xl text-gray-600 mb-4"></i>
                    <h3 className="text-white font-bold mb-2">Payout Summary</h3>
                    <p className="text-gray-400">Payout management features coming soon</p>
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
