'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import CreateFeatureModal from './CreateFeatureModal';
import FeatureDefinitionsList from './FeatureDefinitionsList';
import FeatureUsageAnalytics from './FeatureUsageAnalytics';
import PlanFeatureAssignment from './PlanFeatureAssignment';

export default function FeatureManagementPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const tabs = [
    {
      id: 'overview',
      name: 'Overview',
      icon: 'ri-dashboard-3-line',
      description: 'System overview & initialization',
      color: 'from-emerald-500 to-teal-500'
    },
    {
      id: 'features',
      name: 'Features',
      icon: 'ri-settings-3-line',
      description: 'Manage feature definitions',
      color: 'from-blue-500 to-indigo-500'
    },
    {
      id: 'assignments',
      name: 'Plans',
      icon: 'ri-links-line',
      description: 'Assign features to plans',
      color: 'from-purple-500 to-pink-500'
    },
    {
      id: 'analytics',
      name: 'Analytics',
      icon: 'ri-bar-chart-line',
      description: 'Usage insights & metrics',
      color: 'from-orange-500 to-red-500'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-slate-950">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-40" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23374151' fill-opacity='0.05'%3E%3Ccircle cx='30' cy='30' r='1.5'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
      }}></div>

      <div className="relative z-10 p-4 sm:p-6 lg:p-8">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-xl border border-blue-500/20">
                  <i className="ri-settings-3-line text-2xl text-blue-400"></i>
                </div>
                <div>
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-white via-blue-100 to-purple-100 bg-clip-text text-transparent">
                    Feature Management
                  </h1>
                  <p className="text-gray-400 text-sm sm:text-base mt-1 max-w-2xl">
                    Control platform features, manage plan assignments, and monitor usage across your gym management system
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowCreateModal(true)}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25"
              >
                <i className="ri-add-line text-lg"></i>
                <span className="hidden sm:inline">Create Feature</span>
                <span className="sm:hidden">Create</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                className="px-6 py-3 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 hover:text-white border border-gray-700/50 hover:border-gray-600 rounded-xl font-medium transition-all duration-300 flex items-center justify-center gap-2 backdrop-blur-sm"
              >
                <i className="ri-refresh-line text-lg"></i>
                <span className="hidden sm:inline">Refresh</span>
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Tab Navigation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mb-8"
        >
          <div className="flex flex-col sm:flex-row gap-2 p-2 bg-gray-900/30 backdrop-blur-xl border border-gray-800/50 rounded-2xl overflow-hidden">
            {tabs.map((tab) => (
              <motion.button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`flex-1 min-w-0 px-3 sm:px-4 py-3 sm:py-4 rounded-xl transition-all duration-300 ${activeTab === tab.id
                  ? `bg-gradient-to-r ${tab.color} text-white shadow-xl shadow-black/25`
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/30'
                  }`}
              >
                <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
                  <i className={`${tab.icon} text-lg sm:text-xl lg:text-2xl flex-shrink-0`}></i>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm sm:text-base truncate">{tab.name}</div>
                    <div className="text-xs opacity-80 truncate mt-0.5 hidden sm:block line-clamp-1">{tab.description}</div>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Main Content Area */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-gray-900/40 backdrop-blur-xl border border-gray-800/50 rounded-2xl overflow-hidden shadow-2xl"
        >
          <div className="p-6 sm:p-8">
            {/* Tab Content */}
            <div className="min-h-[600px]">
              {activeTab === 'overview' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="space-y-8"
                >
                  <div>
                    <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
                      <i className="ri-dashboard-3-line text-emerald-400"></i>
                      Platform Overview
                    </h2>
                    <p className="text-gray-400 mb-6">Monitor your platform's feature ecosystem and plan distribution</p>
                  </div>

                  {/* Platform Stats Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    <div className="bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border border-blue-500/20 rounded-xl p-4 sm:p-6">
                      <div className="flex items-start gap-3 sm:gap-4">
                        <div className="p-2 sm:p-3 bg-blue-500/20 rounded-xl flex-shrink-0">
                          <i className="ri-file-list-3-line text-xl sm:text-2xl text-blue-400"></i>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-lg sm:text-2xl font-bold text-white">Auto-Generated</div>
                          <div className="text-blue-300 text-sm">Feature Assignment</div>
                          <div className="text-xs text-blue-200/70 mt-1 line-clamp-2">Plans automatically get tier-based features</div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 rounded-xl p-4 sm:p-6">
                      <div className="flex items-start gap-3 sm:gap-4">
                        <div className="p-2 sm:p-3 bg-emerald-500/20 rounded-xl flex-shrink-0">
                          <i className="ri-shield-check-line text-xl sm:text-2xl text-emerald-400"></i>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-lg sm:text-2xl font-bold text-white">Tier-Based</div>
                          <div className="text-emerald-300 text-sm">Permission System</div>
                          <div className="text-xs text-emerald-200/70 mt-1 line-clamp-2">Features assigned by subscription tier</div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-xl p-4 sm:p-6">
                      <div className="flex items-start gap-3 sm:gap-4">
                        <div className="p-2 sm:p-3 bg-purple-500/20 rounded-xl flex-shrink-0">
                          <i className="ri-links-line text-xl sm:text-2xl text-purple-400"></i>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-lg sm:text-2xl font-bold text-white">Dynamic</div>
                          <div className="text-purple-300 text-sm">Plan Assignment</div>
                          <div className="text-xs text-purple-200/70 mt-1 line-clamp-2">Features adapt to plan changes</div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-orange-500/10 to-red-500/10 border border-orange-500/20 rounded-xl p-4 sm:p-6">
                      <div className="flex items-start gap-3 sm:gap-4">
                        <div className="p-2 sm:p-3 bg-orange-500/20 rounded-xl flex-shrink-0">
                          <i className="ri-bar-chart-line text-xl sm:text-2xl text-orange-400"></i>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-lg sm:text-2xl font-bold text-white">Real-time</div>
                          <div className="text-orange-300 text-sm">Usage Analytics</div>
                          <div className="text-xs text-orange-200/70 mt-1 line-clamp-2">Monitor feature adoption patterns</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* System Status */}
                  <div className="bg-gradient-to-r from-gray-800/40 to-gray-900/40 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-8">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-2 bg-emerald-500/20 rounded-xl">
                        <i className="ri-check-double-line text-2xl text-emerald-400"></i>
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white">System Status</h3>
                        <p className="text-gray-400">All systems operational</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-emerald-300 font-medium text-sm sm:text-base truncate">Feature System</span>
                          <span className="w-2 h-2 bg-emerald-400 rounded-full flex-shrink-0"></span>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold text-white mb-1">Operational</div>
                        <div className="text-xs text-emerald-200/70 line-clamp-2">Auto-assignment working perfectly</div>
                      </div>

                      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-blue-300 font-medium text-sm sm:text-base truncate">Plan Creation</span>
                          <span className="w-2 h-2 bg-blue-400 rounded-full flex-shrink-0"></span>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold text-white mb-1">Active</div>
                        <div className="text-xs text-blue-200/70 line-clamp-2">New plans get features automatically</div>
                      </div>

                      <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4 sm:col-span-2 lg:col-span-1">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-purple-300 font-medium text-sm sm:text-base truncate">Analytics</span>
                          <span className="w-2 h-2 bg-purple-400 rounded-full flex-shrink-0"></span>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold text-white mb-1">Tracking</div>
                        <div className="text-xs text-purple-200/70 line-clamp-2">Usage data being collected</div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'features' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  <div className="mb-6">
                    <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
                      <i className="ri-settings-3-line text-blue-400"></i>
                      Feature Definitions
                    </h2>
                    <p className="text-gray-400">Create and manage available platform features</p>
                  </div>
                  <FeatureDefinitionsList
                    onCreateFeature={() => setShowCreateModal(true)}
                  />
                </motion.div>
              )}

              {activeTab === 'assignments' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  <div className="mb-6">
                    <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
                      <i className="ri-links-line text-purple-400"></i>
                      Plan Feature Assignments
                    </h2>
                    <p className="text-gray-400">Assign features to subscription plans and configure permissions</p>
                  </div>
                  <PlanFeatureAssignment />
                </motion.div>
              )}

              {activeTab === 'analytics' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  <div className="mb-6">
                    <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
                      <i className="ri-bar-chart-line text-orange-400"></i>
                      Feature Analytics
                    </h2>
                    <p className="text-gray-400">Monitor feature usage, adoption rates, and performance metrics</p>
                  </div>
                  <FeatureUsageAnalytics />
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Create Feature Modal */}
      <CreateFeatureModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
        }}
      />
    </div>
  );
}
