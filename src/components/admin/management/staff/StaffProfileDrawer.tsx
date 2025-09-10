
'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Staff {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  role: 'OWNER' | 'ADMIN' | 'MANAGER' | 'TRAINER' | 'RECEPTION';
  status: 'active' | 'pending' | 'suspended' | 'inactive';
  locations: string[];
  shift: {
    today: string | null;
    schedule: any[];
  };
  lastSeen: string;
  payRate: number;
  commission: number;
  certifications: {
    name: string;
    expiryDate: string;
    status: 'valid' | 'expiring' | 'expired';
  }[];
  joinedAt: string;
  permissions: string[];
  twoFactorEnabled: boolean;
}

interface StaffProfileDrawerProps {
  staff: Staff | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (staff: Staff) => void;
}

export default function StaffProfileDrawer({ staff, isOpen, onClose, onUpdate }: StaffProfileDrawerProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [editedStaff, setEditedStaff] = useState<Staff | null>(null);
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
    { id: 'permissions', label: 'Permissions', icon: 'ri-shield-user-line' },
    { id: 'schedule', label: 'Schedule', icon: 'ri-calendar-line' },
    { id: 'attendance', label: 'Attendance', icon: 'ri-time-line' },
    { id: 'payouts', label: 'Payouts', icon: 'ri-wallet-line' },
    { id: 'documents', label: 'Documents', icon: 'ri-file-list-line' },
    { id: 'notes', label: 'Notes', icon: 'ri-sticky-note-line' },
    { id: 'audit', label: 'Audit Log', icon: 'ri-history-line' }
  ];

  const allPermissions = [
    { category: 'Members', permissions: ['view_members', 'manage_members', 'check_in_members'] },
    { category: 'Staff', permissions: ['view_staff', 'manage_staff', 'invite_staff'] },
    { category: 'Classes', permissions: ['view_classes', 'manage_classes', 'schedule_classes'] },
    { category: 'Payments', permissions: ['view_payments', 'handle_payments', 'process_refunds'] },
    { category: 'Reports', permissions: ['view_reports', 'export_reports', 'advanced_analytics'] },
    { category: 'Settings', permissions: ['manage_settings', 'manage_locations', 'system_config'] }
  ];

  const rolePermissionPresets = {
    OWNER: allPermissions.flatMap(cat => cat.permissions),
    ADMIN: ['view_members', 'manage_members', 'view_staff', 'manage_staff', 'view_classes', 'manage_classes', 'view_payments', 'handle_payments', 'view_reports', 'manage_settings'],
    MANAGER: ['view_members', 'manage_members', 'view_staff', 'view_classes', 'manage_classes', 'view_payments', 'handle_payments', 'view_reports'],
    TRAINER: ['view_members', 'check_in_members', 'view_classes', 'manage_classes', 'schedule_classes'],
    RECEPTION: ['view_members', 'check_in_members', 'handle_payments', 'view_classes']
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
      case 'OWNER': return 'text-purple-400 bg-purple-500/10 border-purple-500/30';
      case 'ADMIN': return 'text-red-400 bg-red-500/10 border-red-500/30';
      case 'MANAGER': return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
      case 'TRAINER': return 'text-green-400 bg-green-500/10 border-green-500/30';
      case 'RECEPTION': return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
    }
  };

  const getCertificationStatusColor = (status: string) => {
    switch (status) {
      case 'valid': return 'text-green-400 bg-green-500/10 border-green-500/30';
      case 'expiring': return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
      case 'expired': return 'text-red-400 bg-red-500/10 border-red-500/30';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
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

  const handlePermissionChange = (permission: string, checked: boolean) => {
    if (!editedStaff) return;
    
    const newPermissions = checked 
      ? [...editedStaff.permissions, permission]
      : editedStaff.permissions.filter(p => p !== permission);
    
    setEditedStaff({ ...editedStaff, permissions: newPermissions });
  };

  const applyRolePreset = (role: string) => {
    if (!editedStaff) return;
    const permissions = rolePermissionPresets[role as keyof typeof rolePermissionPresets] || [];
    setEditedStaff({ ...editedStaff, permissions });
  };

  const renderOverviewTab = () => (
    <div className="space-y-6">
      {/* Basic Info */}
      <div className="bg-gray-800/30 rounded-xl p-6">
        <div className="flex items-center gap-4 mb-6">
          <img
            src={staff.avatar}
            alt={staff.name}
            className="w-20 h-20 rounded-xl object-cover"
          />
          <div>
            <h3 className="text-2xl font-bold text-white">{staff.name}</h3>
            <p className="text-gray-400">{staff.email}</p>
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
            <div className="text-white">{staff.phone}</div>
          </div>
          <div>
            <label className="text-gray-400 text-sm">Joined</label>
            <div className="text-white">{formatDate(staff.joinedAt)}</div>
          </div>
          <div>
            <label className="text-gray-400 text-sm">Pay Rate</label>
            <div className="text-white">₹{staff.payRate.toLocaleString()}/month</div>
          </div>
          <div>
            <label className="text-gray-400 text-sm">Commission</label>
            <div className="text-white">{staff.commission}%</div>
          </div>
        </div>
      </div>

      {/* Locations */}
      <div className="bg-gray-800/30 rounded-xl p-6">
        <h4 className="text-white font-semibold mb-4">Assigned Locations</h4>
        <div className="flex flex-wrap gap-2">
          {staff.locations.map(location => (
            <span key={location} className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm">
              {location}
            </span>
          ))}
        </div>
      </div>

      {/* Security */}
      <div className="bg-gray-800/30 rounded-xl p-6">
        <h4 className="text-white font-semibold mb-4">Security</h4>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-white font-medium">Two-Factor Authentication</div>
              <div className="text-gray-400 text-sm">Secure account with 2FA</div>
            </div>
            <div className={`px-3 py-1 rounded-full text-sm ${
              staff.twoFactorEnabled ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
            }`}>
              {staff.twoFactorEnabled ? 'Enabled' : 'Disabled'}
            </div>
          </div>
          <div className="flex gap-3">
            <button className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors text-sm">
              Reset Password
            </button>
            <button className="px-4 py-2 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 rounded-lg transition-colors text-sm">
              Revoke Sessions
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPermissionsTab = () => (
    <div className="space-y-6">
      {/* Role Presets */}
      <div className="bg-gray-800/30 rounded-xl p-6">
        <h4 className="text-white font-semibold mb-4">Role Presets</h4>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {Object.keys(rolePermissionPresets).map(role => (
            <button
              key={role}
              onClick={() => applyRolePreset(role)}
              className={`p-3 rounded-lg border transition-colors text-sm ${
                staff.role === role ? getRoleColor(role) : 'bg-gray-700/50 text-gray-300 border-gray-600 hover:border-gray-500'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      {/* Permission Matrix */}
      <div className="bg-gray-800/30 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-white font-semibold">Permissions</h4>
          <button
            onClick={() => setShowPermissionMatrix(!showPermissionMatrix)}
            className="text-blue-400 hover:text-blue-300 text-sm"
          >
            {showPermissionMatrix ? 'Hide Matrix' : 'Show Matrix'}
          </button>
        </div>

        {showPermissionMatrix ? (
          <div className="space-y-4">
            {allPermissions.map(category => (
              <div key={category.category}>
                <h5 className="text-white font-medium mb-3">{category.category}</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {category.permissions.map(permission => (
                    <label key={permission} className="flex items-center gap-3 p-3 bg-gray-700/30 rounded-lg cursor-pointer hover:bg-gray-700/50 transition-colors">
                      <input
                        type="checkbox"
                        checked={staff.permissions.includes(permission)}
                        onChange={(e) => handlePermissionChange(permission, e.target.checked)}
                        className="w-4 h-4 bg-gray-800 border-gray-600 rounded focus:ring-red-500 focus:ring-2"
                      />
                      <span className="text-white text-sm">{permission.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {staff.permissions.map(permission => (
              <span key={permission} className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm">
                {permission.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderDocumentsTab = () => (
    <div className="space-y-6">
      {/* Certifications */}
      <div className="bg-gray-800/30 rounded-xl p-6">
        <h4 className="text-white font-semibold mb-4">Certifications</h4>
        <div className="space-y-3">
          {staff.certifications.map((cert, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-700/30 rounded-lg">
              <div>
                <div className="text-white font-medium">{cert.name}</div>
                <div className="text-gray-400 text-sm">Expires: {formatDate(cert.expiryDate)}</div>
              </div>
              <div className={`px-3 py-1 rounded-full text-sm border ${getCertificationStatusColor(cert.status)}`}>
                {cert.status}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Upload Documents */}
      <div className="bg-gray-800/30 rounded-xl p-6">
        <h4 className="text-white font-semibold mb-4">Upload New Document</h4>
        <div className="border-2 border-dashed border-gray-600 rounded-lg p-8 text-center">
          <i className="ri-upload-cloud-line text-4xl text-gray-500 mb-4"></i>
          <p className="text-gray-400 mb-4">Drag and drop files here or click to browse</p>
          <button className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg">
            Choose Files
          </button>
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
              <p className="text-gray-400">{staff.name}</p>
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
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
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
                {activeTab === 'permissions' && renderPermissionsTab()}
                {activeTab === 'documents' && renderDocumentsTab()}
                {activeTab === 'schedule' && (
                  <div className="text-center py-12">
                    <i className="ri-calendar-line text-4xl text-gray-600 mb-4"></i>
                    <h3 className="text-white font-bold mb-2">Schedule Management</h3>
                    <p className="text-gray-400">Schedule management features coming soon</p>
                  </div>
                )}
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
                {activeTab === 'notes' && (
                  <div className="text-center py-12">
                    <i className="ri-sticky-note-line text-4xl text-gray-600 mb-4"></i>
                    <h3 className="text-white font-bold mb-2">Staff Notes</h3>
                    <p className="text-gray-400">Note-taking features coming soon</p>
                  </div>
                )}
                {activeTab === 'audit' && (
                  <div className="text-center py-12">
                    <i className="ri-history-line text-4xl text-gray-600 mb-4"></i>
                    <h3 className="text-white font-bold mb-2">Audit Log</h3>
                    <p className="text-gray-400">Activity logging features coming soon</p>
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
