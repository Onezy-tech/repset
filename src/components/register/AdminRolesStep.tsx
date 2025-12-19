'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface AdminRolesStepProps {
  data: {
    coAdminEmails: string[];
  };
  onChange: (data: any) => void;
  errors?: { [key: string]: string };
}

const CURRENT_USER_EMAIL = "john.doe@example.com"; // Mock current user

export default function AdminRolesStep({ data, onChange }: AdminRolesStepProps) {
  const [newEmail, setNewEmail] = useState('');
  const [emailError, setEmailError] = useState('');

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const addCoAdmin = () => {
    if (!newEmail.trim()) {
      setEmailError('Email is required');
      return;
    }
    
    if (!validateEmail(newEmail)) {
      setEmailError('Please enter a valid email address');
      return;
    }
    
    if (data.coAdminEmails.includes(newEmail)) {
      setEmailError('This email is already added');
      return;
    }
    
    onChange({ coAdminEmails: [...data.coAdminEmails, newEmail] });
    setNewEmail('');
    setEmailError('');
  };

  const removeCoAdmin = (email: string) => {
    onChange({ 
      coAdminEmails: data.coAdminEmails.filter(e => e !== email) 
    });
  };

  const roles = [
    {
      id: 'owner',
      name: 'Owner',
      description: 'Full access to all gym settings, billing, and management',
      permissions: [
        'Manage all gym settings',
        'Access billing and subscriptions',
        'Invite and remove staff',
        'View all reports and analytics',
        'Delete gym (with confirmation)'
      ],
      color: 'red',
      icon: 'ri-crown-line',
      current: true
    },
    {
      id: 'admin',
      name: 'Admin',
      description: 'Manage gym operations and staff (cannot access billing)',
      permissions: [
        'Manage gym settings',
        'Invite and remove staff',
        'View all reports and analytics',
        'Manage members and classes',
        'Cannot access billing'
      ],
      color: 'blue',
      icon: 'ri-shield-user-line',
      current: false
    },
    {
      id: 'manager',
      name: 'Manager',
      description: 'Day-to-day operations and member management',
      permissions: [
        'Manage members and check-ins',
        'Schedule and manage classes',
        'View operational reports',
        'Cannot manage staff',
        'Cannot change gym settings'
      ],
      color: 'green',
      icon: 'ri-user-settings-line',
      current: false
    },
    {
      id: 'staff',
      name: 'Staff',
      description: 'Basic access for daily operations',
      permissions: [
        'Check members in/out',
        'View class schedules',
        'Basic member interactions',
        'Cannot manage members',
        'Cannot view reports'
      ],
      color: 'purple',
      icon: 'ri-user-line',
      current: false
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="space-y-8"
    >
      <div className="text-center mb-8">
        <h2 className="text-3xl font-black text-white mb-2">Admins & Roles</h2>
        <p className="text-gray-400">Set up your gym's administrative team and understand role permissions</p>
      </div>

      {/* Current User as Owner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="bg-red-500/10 border border-red-500/30 rounded-xl p-6"
      >
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center">
            <i className="ri-crown-line text-white text-xl"></i>
          </div>
          <div>
            <h3 className="text-white font-bold text-lg">You will be the Owner</h3>
            <p className="text-red-400">{CURRENT_USER_EMAIL}</p>
          </div>
          <div className="ml-auto">
            <span className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-sm font-medium">
              Auto-assigned
            </span>
          </div>
        </div>
        <p className="text-gray-300 text-sm">
          As the gym owner, you'll have full access to all features, settings, and billing. 
          You can invite co-admins and staff members after your gym is approved.
        </p>
      </motion.div>

      {/* Role Explanations */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="space-y-4"
      >
        <h3 className="text-white font-bold text-lg flex items-center gap-2">
          <i className="ri-information-line text-blue-400"></i>
          Role Permissions Overview
        </h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {roles.map((role) => (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`bg-gray-800/30 border rounded-xl p-4 ${
                role.current 
                  ? 'border-red-500/50 bg-red-500/5' 
                  : 'border-gray-700/50'
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 bg-${role.color}-500/20 rounded-lg flex items-center justify-center`}>
                  <i className={`${role.icon} text-${role.color}-400`}></i>
                </div>
                <div>
                  <h4 className="text-white font-bold">{role.name}</h4>
                  {role.current && (
                    <span className="text-red-400 text-xs">Your Role</span>
                  )}
                </div>
              </div>
              
              <p className="text-gray-400 text-sm mb-3">{role.description}</p>
              
              <div className="space-y-1">
                {role.permissions.map((permission, permIndex) => (
                  <div key={permIndex} className="flex items-start gap-2">
                    <i className={`ri-check-line text-${role.color}-400 text-sm mt-0.5 flex-shrink-0`}></i>
                    <span className="text-gray-300 text-xs">{permission}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Co-Admin Invitations */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="space-y-4"
      >
        <h3 className="text-white font-bold text-lg flex items-center gap-2">
          <i className="ri-user-add-line text-green-400"></i>
          Invite Co-Admins
          <span className="text-gray-400 font-normal text-sm ml-2">(Optional)</span>
        </h3>
        
        <div className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-6">
          <p className="text-gray-400 text-sm mb-4">
            You can invite other people to help manage your gym. Co-admins will have the same permissions as you 
            (except they cannot delete the gym or change billing information).
          </p>
          
          <div className="flex gap-3 mb-4">
            <div className="flex-1">
              <input
                type="email"
                value={newEmail}
                onChange={(e) => {
                  setNewEmail(e.target.value);
                  setEmailError('');
                }}
                onKeyDown={(e) => e.key === 'Enter' && addCoAdmin()}
                placeholder="Enter co-admin email address"
                className={`w-full px-4 py-3 bg-gray-700/50 border rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-all duration-200 ${
                  emailError 
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' 
                    : 'border-gray-600 focus:border-green-500 focus:ring-green-500/20'
                }`}
              />
              {emailError && (
                <motion.p
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-red-400 text-sm mt-2 flex items-center gap-2"
                >
                  <i className="ri-error-warning-line"></i>
                  {emailError}
                </motion.p>
              )}
            </div>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={addCoAdmin}
              disabled={!newEmail.trim()}
              className={`px-6 py-3 rounded-xl font-medium transition-all duration-200 whitespace-nowrap ${
                newEmail.trim()
                  ? 'bg-green-500 hover:bg-green-600 text-white'
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
              }`}
            >
              <i className="ri-add-line mr-1"></i>
              Add
            </motion.button>
          </div>

          {/* Co-Admin List */}
          <AnimatePresence>
            {data.coAdminEmails.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-3"
              >
                <h4 className="text-white font-medium flex items-center gap-2">
                  <i className="ri-team-line text-blue-400"></i>
                  Co-Admins to Invite ({data.coAdminEmails.length})
                </h4>
                
                <div className="space-y-2">
                  {data.coAdminEmails.map((email, index) => (
                    <motion.div
                      key={email}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="flex items-center justify-between p-3 bg-gray-900/50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                          <i className="ri-user-line text-blue-400 text-sm"></i>
                        </div>
                        <div>
                          <div className="text-white text-sm">{email}</div>
                          <div className="text-gray-400 text-xs">Admin Role</div>
                        </div>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => removeCoAdmin(email)}
                        className="text-gray-400 hover:text-red-400 transition-colors"
                      >
                        <i className="ri-close-line"></i>
                      </motion.button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Important Notes */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-6"
      >
        <h3 className="text-yellow-400 font-bold mb-3 flex items-center gap-2">
          <i className="ri-lightbulb-line"></i>
          Important Notes
        </h3>
        <div className="space-y-2 text-sm text-gray-300">
          <div className="flex items-start gap-2">
            <i className="ri-arrow-right-s-line text-yellow-400 text-xs mt-1 flex-shrink-0"></i>
            <span>Invitations will be sent after your gym registration is approved</span>
          </div>
          <div className="flex items-start gap-2">
            <i className="ri-arrow-right-s-line text-yellow-400 text-xs mt-1 flex-shrink-0"></i>
            <span>Co-admins can invite staff members and manage day-to-day operations</span>
          </div>
          <div className="flex items-start gap-2">
            <i className="ri-arrow-right-s-line text-yellow-400 text-xs mt-1 flex-shrink-0"></i>
            <span>You can add or remove team members anytime from your admin dashboard</span>
          </div>
          <div className="flex items-start gap-2">
            <i className="ri-arrow-right-s-line text-yellow-400 text-xs mt-1 flex-shrink-0"></i>
            <span>Each team member will need to create their own Repset account</span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
