'use client';

import AnalyticsKPICards from '@/components/admin/tracking/analytics/AnalyticsKPICards';
import ClassAnalytics from '@/components/admin/tracking/analytics/ClassAnalytics';
import EquipmentAnalytics from '@/components/admin/tracking/analytics/EquipmentAnalytics';
import FinancialBreakdown from '@/components/admin/tracking/analytics/FinancialBreakdown';
import MemberAnalytics from '@/components/admin/tracking/analytics/MemberAnalytics';
import OperationalAnalytics from '@/components/admin/tracking/analytics/OperationalAnalytics';
import RevenueAnalytics from '@/components/admin/tracking/analytics/RevenueAnalytics';
import StaffAnalytics from '@/components/admin/tracking/analytics/StaffAnalytics';
import { FeatureGate } from '@/components/common/FeatureGate';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { PermissionLevel } from '@prisma/client';

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState('30d');
  const [activeTab, setActiveTab] = useState('overview');

  const dateRanges = [
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: '90d', label: 'Last 3 Months' },
    { value: '12m', label: 'Last 12 Months' },
  ];

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'ri-dashboard-line' },
    { id: 'revenue', label: 'Revenue', icon: 'ri-money-dollar-circle-line' },
    { id: 'members', label: 'Members', icon: 'ri-group-line' },
    { id: 'operations', label: 'Operations', icon: 'ri-settings-3-line' },
    { id: 'staff', label: 'Staff', icon: 'ri-team-line' },
    { id: 'equipment', label: 'Equipment', icon: 'ri-tools-line' },
    { id: 'classes', label: 'Classes', icon: 'ri-calendar-event-line' },
  ];

  return (
    <FeatureGate 
      featureCode="ADVANCED_ANALYTICS" 
      minimumLevel={PermissionLevel.READ}
      fallback={
        <div className="min-h-screen bg-gray-950 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white mb-4">Advanced Analytics</h1>
            <p className="text-gray-400">This feature is not available in your current plan.</p>
            <button className="mt-4 px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                    onClick={() => window.location.href = '/subscription?action=upgrade'}>
              Upgrade Plan
            </button>
          </div>
        </div>
      }
    >
      <div>
        <div className="space-y-6 sm:space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
        >
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white mb-2">
              Gym Analytics
            </h1>
            <p className="text-gray-400">
              Complete data insights for your gym operations and performance
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {/* Date Range Selector */}
            <div className="flex bg-gray-800/50 rounded-lg p-1">
              {dateRanges.map((range) => (
                <button
                  key={range.value}
                  onClick={() => setDateRange(range.value)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${dateRange === range.value
                    ? 'bg-red-500 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                    }`}
                >
                  {range.label}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg border border-gray-700 transition-all duration-200 whitespace-nowrap"
              >
                <i className="ri-download-line mr-2"></i>
                Export Report
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap"
              >
                <i className="ri-share-line mr-2"></i>
                Share
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* KPI Cards */}
        <AnalyticsKPICards dateRange={dateRange} />

        {/* Navigation Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border border-gray-800/50 rounded-xl p-2"
        >
          <div className="flex flex-wrap gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${activeTab === tab.id
                  ? 'bg-red-500 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                  }`}
              >
                <i className={`${tab.icon} text-base`}></i>
                {tab.label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Content based on active tab */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <RevenueAnalytics dateRange={dateRange} compact />
              <MemberAnalytics dateRange={dateRange} compact />
              <OperationalAnalytics dateRange={dateRange} compact />
              <FinancialBreakdown dateRange={dateRange} compact />
            </div>
          )}

          {activeTab === 'revenue' && <RevenueAnalytics dateRange={dateRange} />}
          {activeTab === 'members' && <MemberAnalytics dateRange={dateRange} />}
          {activeTab === 'operations' && <OperationalAnalytics dateRange={dateRange} />}
          {activeTab === 'staff' && <StaffAnalytics dateRange={dateRange} />}
          {activeTab === 'equipment' && <EquipmentAnalytics dateRange={dateRange} />}
          {activeTab === 'classes' && <ClassAnalytics dateRange={dateRange} />}
        </motion.div>
        </div>
      </div>
    </FeatureGate>
  );
}
