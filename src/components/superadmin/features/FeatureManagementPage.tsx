'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import CreateFeatureModal from './CreateFeatureModal';
import FeatureDefinitionsList from './FeatureDefinitionsList';
import FeatureUsageAnalytics from './FeatureUsageAnalytics';
import PlanFeatureAssignment from './PlanFeatureAssignment';

export default function FeatureManagementPage() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedView, setSelectedView] = useState<'features' | 'assignments' | 'analytics'>('features');

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-slate-950 flex">
      {/* Sidebar Navigation */}
      <motion.div
        initial={{ x: -300 }}
        animate={{ x: 0 }}
        className={`${sidebarCollapsed ? 'w-16' : 'w-64'} transition-all duration-300 bg-gray-900/50 backdrop-blur-xl border-r border-gray-800/50 flex flex-col`}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-xl border border-blue-500/20">
              <i className="ri-settings-3-line text-xl text-blue-400"></i>
            </div>
            {!sidebarCollapsed && (
              <div>
                <h1 className="text-lg font-bold text-white">Feature Management</h1>
                <p className="flex itetext-gray-400">Control platform features</p>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="absolute top-4 right-4 p-1 text-gray-400 hover:text-white transition-colors"
          >
            <i className={`ri-${sidebarCollapsed ? 'menu-unfold' : 'menu-fold'}-line`}></i>
          </button>
        </div>

        {/* Navigation Menu */}
        <div className="flex-1 p-4">
          <nav className="space-y-2">
            <button
              onClick={() => setSelectedView('features')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${selectedView === 'features'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                }`}
            >
              <i className="ri-settings-3-line text-lg"></i>
              {!sidebarCollapsed && <span className="text-sm font-medium">Features</span>}
            </button>

            <button
              onClick={() => setSelectedView('assignments')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${selectedView === 'assignments'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                }`}
            >
              <i className="ri-links-line text-lg"></i>
              {!sidebarCollapsed && <span className="text-sm font-medium">Plan Assignments</span>}
            </button>

            <button
              onClick={() => setSelectedView('analytics')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${selectedView === 'analytics'
                ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                }`}
            >
              <i className="ri-bar-chart-line text-lg"></i>
              {!sidebarCollapsed && <span className="text-sm font-medium">Analytics</span>}
            </button>
          </nav>
        </div>

        {/* Quick Actions */}
        {!sidebarCollapsed && (
          <div className="p-4 border-t border-gray-800/50">
            <button
              onClick={() => setShowCreateModal(true)}
              className="w-full px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2 text-sm"
            >
              <i className="ri-add-line"></i>
              Create Feature
            </button>
          </div>
        )}
      </motion.div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-900/30 backdrop-blur-xl border-b border-gray-800/50 p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {selectedView === 'features' && 'Feature Definitions'}
                  {selectedView === 'assignments' && 'Plan Feature Assignments'}
                  {selectedView === 'analytics' && 'Feature Analytics'}
                </h2>
                <p className="text-sm text-gray-400">
                  {selectedView === 'features' && 'Create and manage available platform features'}
                  {selectedView === 'assignments' && 'Assign features to subscription plans and configure permissions'}
                  {selectedView === 'analytics' && 'Monitor feature usage, adoption rates, and performance metrics'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {sidebarCollapsed && (
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg font-medium transition-all duration-300 flex items-center gap-2 text-sm"
                >
                  <i className="ri-add-line"></i>
                  Create Feature
                </button>
              )}

              <button className="px-4 py-2 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 hover:text-white border border-gray-700/50 hover:border-gray-600 rounded-lg font-medium transition-all duration-300 flex items-center gap-2 text-sm">
                <i className="ri-refresh-line"></i>
                Refresh
              </button>
            </div>
          </div>
        </motion.div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-6"
          >
            {selectedView === 'features' && (
              <FeatureDefinitionsList
                onCreateFeature={() => setShowCreateModal(true)}
              />
            )}

            {selectedView === 'assignments' && (
              <PlanFeatureAssignment />
            )}

            {selectedView === 'analytics' && (
              <FeatureUsageAnalytics />
            )}
          </motion.div>
        </div>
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
