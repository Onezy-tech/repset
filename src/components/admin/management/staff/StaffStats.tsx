
'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { StaffMember } from '../gym/comprehensive';

interface StaffStats {
  totalStaff: number;
  activeStaff: number;
  pendingStaff: number;
  inactiveStaff: number;
  avgSalary: number;
  adminCount: number;
  staffCount: number;
}

interface StaffStatsProps {
  staff: StaffMember[];
  stats?: StaffStats | null;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  gymCreatorId?: string;
}

export default function StaffStats({ staff, stats, loading, error, onRetry, gymCreatorId }: StaffStatsProps) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Filter out gym creator from staff calculations
  const filteredStaff = staff?.filter(s => !gymCreatorId || s.user.id !== gymCreatorId) || [];

  // Use API stats if available, otherwise calculate from staff data
  const calculatedStats = {
    total: stats?.totalStaff ?? filteredStaff.length,
    active: stats?.activeStaff ?? filteredStaff.filter(s => s.status === 'active').length,
    pending: stats?.pendingStaff ?? filteredStaff.filter(s => s.status === 'pending').length,
    inactive: stats?.inactiveStaff ?? filteredStaff.filter(s => s.status === 'inactive').length,
    adminCount: stats?.adminCount ?? filteredStaff.filter(s => s.role === 'ADMIN').length,
    staffCount: stats?.staffCount ?? filteredStaff.filter(s => s.role === 'STAFF').length,
    avgSalary: stats?.avgSalary ?? 0
  };

  // Show error state only for critical errors, not empty data
  if (error && !loading && calculatedStats.total === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        <div className="col-span-full">
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 text-center">
            <div className="flex items-center justify-center gap-2 text-yellow-400 mb-2">
              <i className="ri-information-line text-xl"></i>
              <span className="font-medium">No Staff Data Available</span>
            </div>
            <p className="text-sm text-yellow-300 mb-3">
              Unable to load staff statistics. This might be because no staff members have been added yet.
            </p>
            {onRetry && (
              <button
                onClick={onRetry}
                className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-md text-sm font-medium transition-colors"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Staff',
      value: calculatedStats.total,
      icon: 'ri-team-line',
      color: 'blue',
      bgColor: 'bg-blue-500/10',
      textColor: 'text-blue-400',
      borderColor: 'border-blue-500/20'
    },
    {
      title: 'Active',
      value: calculatedStats.active,
      icon: 'ri-user-check-line',
      color: 'green',
      bgColor: 'bg-green-500/10',
      textColor: 'text-green-400',
      borderColor: 'border-green-500/20'
    },
    {
      title: 'Pending Invites',
      value: calculatedStats.pending,
      icon: 'ri-user-add-line',
      color: 'yellow',
      bgColor: 'bg-yellow-500/10',
      textColor: 'text-yellow-400',
      borderColor: 'border-yellow-500/20'
    },
    {
      title: 'Inactive',
      value: calculatedStats.inactive,
      icon: 'ri-user-forbid-line',
      color: 'red',
      bgColor: 'bg-red-500/10',
      textColor: 'text-red-400',
      borderColor: 'border-red-500/20'
    },
    {
      title: 'Admins',
      value: calculatedStats.adminCount,
      icon: 'ri-admin-line',
      color: 'purple',
      bgColor: 'bg-purple-500/10',
      textColor: 'text-purple-400',
      borderColor: 'border-purple-500/20'
    },
    {
      title: 'Average Salary',
      value: calculatedStats.avgSalary > 0 ? `₹${calculatedStats.avgSalary.toLocaleString()}` : 'N/A',
      icon: 'ri-money-dollar-circle-line',
      color: 'orange',
      bgColor: 'bg-orange-500/10',
      textColor: 'text-orange-400',
      borderColor: 'border-orange-500/20'
    }
  ];

  // Show loading state
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[...Array(6)].map((_, index) => (
          <div key={index} className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-4 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-700 rounded-lg"></div>
              <div className="flex-1">
                <div className="h-6 bg-gray-700 rounded mb-2"></div>
                <div className="h-4 bg-gray-700 rounded w-2/3"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <i className="ri-error-warning-line text-red-400 text-xl"></i>
            <div>
              <h3 className="text-red-400 font-semibold">Failed to load statistics</h3>
              <p className="text-red-300/80 text-sm">Unable to fetch staff statistics</p>
            </div>
          </div>
          {onRetry && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onRetry}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
            >
              <i className="ri-refresh-line mr-2"></i>
              Retry
            </motion.button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {statCards.map((stat, index) => (
        <motion.div
          key={stat.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
          className={`${stat.bgColor} ${stat.borderColor} border rounded-xl p-4 hover:shadow-lg transition-all duration-200`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-10 h-10 ${stat.bgColor} rounded-lg flex items-center justify-center border ${stat.borderColor} flex-shrink-0`}>
              <i className={`${stat.icon} ${stat.textColor} text-lg`}></i>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-gray-400 text-xs font-medium uppercase tracking-wide mb-1">
                {stat.title}
              </div>
              <div className={`text-2xl font-bold ${stat.textColor}`}>
                {stat.value}
              </div>
            </div>
          </div>

          {/* Progress indicator for specific stats */}
          {stat.title === 'Active' && calculatedStats.total > 0 && (
            <div className="mt-3 pt-3 border-t border-gray-700/30">
              <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                <span>Active Rate</span>
                <span className="font-semibold">{Math.round((calculatedStats.active / calculatedStats.total) * 100)}%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(calculatedStats.active / calculatedStats.total) * 100}%` }}
                  transition={{ delay: 0.5, duration: 1 }}
                  className="bg-green-500 h-1.5 rounded-full"
                />
              </div>
            </div>
          )}

          {stat.title === 'Pending Invites' && typeof stat.value === 'number' && stat.value > 0 && (
            <div className="mt-2 pt-2 border-t border-gray-700/30">
              <div className="text-xs text-yellow-400 font-medium flex items-center gap-1">
                <i className="ri-time-line"></i>
                Awaiting Response
              </div>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}
