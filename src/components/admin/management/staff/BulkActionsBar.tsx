
'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';

interface BulkActionsBarProps {
  selectedCount: number;
  onBulkAction: (action: string) => void;
  onClear: () => void;
}

export default function BulkActionsBar({ selectedCount, onBulkAction, onClear }: BulkActionsBarProps) {
  const [showConfirm, setShowConfirm] = useState<string | null>(null);

  const bulkActions = [
    {
      id: 'resend_invites',
      label: 'Resend Invites',
      icon: 'ri-mail-send-line',
      color: 'blue',
      description: 'Resend invitation emails to selected pending staff'
    },
    {
      id: 'change_role',
      label: 'Change Role',
      icon: 'ri-user-settings-line',
      color: 'purple',
      description: 'Update role for selected staff members'
    },
    {
      id: 'assign_location',
      label: 'Assign Location',
      icon: 'ri-map-pin-line',
      color: 'green',
      description: 'Assign gym locations to selected staff'
    },
    {
      id: 'suspend',
      label: 'Suspend',
      icon: 'ri-user-forbid-line',
      color: 'orange',
      description: 'Suspend access for selected staff members'
    },
    {
      id: 'activate',
      label: 'Activate',
      icon: 'ri-user-check-line',
      color: 'emerald',
      description: 'Activate access for selected staff members'
    },
    {
      id: 'export',
      label: 'Export Data',
      icon: 'ri-download-line',
      color: 'gray',
      description: 'Export selected staff data to CSV'
    }
  ];

  const getActionColors = (color: string) => {
    const colors = {
      blue: 'bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 border-blue-500/30',
      purple: 'bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 border-purple-500/30',
      green: 'bg-green-500/20 hover:bg-green-500/30 text-green-400 border-green-500/30',
      orange: 'bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 border-orange-500/30',
      emerald: 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border-emerald-500/30',
      gray: 'bg-gray-500/20 hover:bg-gray-500/30 text-gray-400 border-gray-500/30'
    };
    return colors[color as keyof typeof colors] || colors.gray;
  };

  const handleAction = (actionId: string) => {
    if (['suspend', 'activate'].includes(actionId)) {
      setShowConfirm(actionId);
    } else {
      onBulkAction(actionId);
    }
  };

  const confirmAction = () => {
    if (showConfirm) {
      onBulkAction(showConfirm);
      setShowConfirm(null);
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="bg-gradient-to-r from-red-500/10 to-red-600/10 backdrop-blur-xl border border-red-500/30 rounded-xl p-5 shadow-xl"
      >
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          {/* Selection Info */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center border border-red-500/30">
                <i className="ri-checkbox-multiple-line text-red-400 text-xl"></i>
              </div>
              <div>
                <div className="text-white font-bold text-lg">
                  {selectedCount} Selected
                </div>
                <div className="text-gray-400 text-sm">Choose an action to apply</div>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onClear}
              className="p-2.5 hover:bg-gray-800/50 text-gray-400 hover:text-white rounded-lg transition-all duration-200 border border-transparent hover:border-gray-700"
              title="Clear selection"
            >
              <i className="ri-close-line text-xl"></i>
            </motion.button>
          </div>

          {/* Bulk Actions */}
          <div className="flex flex-wrap gap-2 w-full lg:w-auto">
            {bulkActions.map((action, index) => (
              <motion.button
                key={action.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.05 * index }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleAction(action.id)}
                className={`px-4 py-2.5 rounded-lg border transition-all duration-200 text-sm whitespace-nowrap font-medium ${getActionColors(action.color)}`}
                title={action.description}
              >
                <i className={`${action.icon} mr-2`}></i>
                {action.label}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="mt-5 pt-5 border-t border-red-500/20">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-gray-400">
              <i className="ri-information-line text-base"></i>
              <span>Actions will be applied to all {selectedCount} selected staff member{selectedCount !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex items-center gap-3 ml-auto">
              <button
                onClick={() => onBulkAction('select_all_active')}
                className="text-blue-400 hover:text-blue-300 transition-colors font-medium"
              >
                <i className="ri-user-check-line mr-1"></i>
                Select all active
              </button>
              <span className="text-gray-600">|</span>
              <button
                onClick={() => onBulkAction('select_all_pending')}
                className="text-yellow-400 hover:text-yellow-300 transition-colors font-medium"
              >
                <i className="ri-user-add-line mr-1"></i>
                Select all pending
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Confirmation Dialog */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowConfirm(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={e => e.stopPropagation()}
              className="bg-gray-900 border border-gray-800 rounded-2xl p-6 max-w-md w-full"
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="ri-error-warning-line text-2xl text-orange-400"></i>
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  Bulk {showConfirm === 'suspend' ? 'Suspend' : 'Activate'} Staff
                </h3>
                <p className="text-gray-400 mb-6">
                  Are you sure you want to {showConfirm} {selectedCount} staff member{selectedCount !== 1 ? 's' : ''}?
                  This will {showConfirm === 'suspend' ? 'revoke their access' : 'restore their access'} to the system.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowConfirm(null)}
                    className="flex-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmAction}
                    className={`flex-1 px-4 py-2 rounded-lg transition-colors ${showConfirm === 'suspend'
                        ? 'bg-orange-500 hover:bg-orange-600 text-white'
                        : 'bg-green-500 hover:bg-green-600 text-white'
                      }`}
                  >
                    {showConfirm === 'suspend' ? 'Suspend All' : 'Activate All'}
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
