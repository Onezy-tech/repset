
'use client';

import AttendanceCharts from '@/components/admin/tracking/attendance/AttendanceCharts';
import AttendanceFilters from '@/components/admin/tracking/attendance/AttendanceFilters';
import AttendanceOverview from '@/components/admin/tracking/attendance/AttendanceOverview';
import AttendanceTable from '@/components/admin/tracking/attendance/AttendanceTable';
import { motion } from 'framer-motion';
import { useState } from 'react';

export default function AttendancePage() {
  const [viewType, setViewType] = useState('overview');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0] || '');
  const [userType, setUserType] = useState('all');
  const [selectedGym, setSelectedGym] = useState('all');

  const tabVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  return (
    <div>
      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={tabVariants}
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold text-white">Attendance Management</h1>
            <p className="text-gray-400 mt-1">Track member and staff attendance across all gyms</p>
          </div>

          <div className="flex items-center gap-3">
            {/* View Toggle */}
            <div className="bg-gray-800/50 backdrop-blur-xl border border-gray-700/50 rounded-lg p-1 flex">
              {[
                { id: 'overview', label: 'Overview', icon: 'ri-dashboard-line' },
                { id: 'individual', label: 'Individual', icon: 'ri-user-line' },
                { id: 'analytics', label: 'Analytics', icon: 'ri-bar-chart-line' }
              ].map((tab) => (
                <motion.button
                  key={tab.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setViewType(tab.id)}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 whitespace-nowrap flex items-center gap-2 ${viewType === tab.id
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                    }`}
                >
                  <i className={tab.icon}></i>
                  <span className="hidden sm:inline">{tab.label}</span>
                </motion.button>
              ))}
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-all duration-200 text-sm font-medium whitespace-nowrap flex items-center gap-2"
            >
              <i className="ri-download-line"></i>
              <span className="hidden sm:inline">Export Report</span>
            </motion.button>
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={tabVariants}
          transition={{ delay: 0.1 }}
        >
          <AttendanceFilters />
        </motion.div>

        {/* Content */}
        <motion.div
          key={viewType}
          initial="hidden"
          animate="visible"
          variants={tabVariants}
          transition={{ delay: 0.2 }}
        >
          {viewType === 'overview' && (
            <div className="space-y-6">
              <AttendanceOverview />
              <AttendanceTable />
            </div>
          )}

          {viewType === 'individual' && (
            <AttendanceTable />
          )}

          {viewType === 'analytics' && (
            <AttendanceCharts />
          )}
        </motion.div>
      </div>
    </div>
  );
}
