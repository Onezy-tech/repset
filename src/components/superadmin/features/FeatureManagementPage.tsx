'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import FeatureDefinitionsList from './FeatureDefinitionsList';
import CreateFeatureModal from './CreateFeatureModal';
import PlanFeatureAssignment from './PlanFeatureAssignment';

export default function FeatureManagementPage() {
  const [activeTab, setActiveTab] = useState('features');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const tabs = [
    {
      id: 'features',
      name: 'Feature Definitions',
      icon: 'ri-settings-3-line',
      description: 'Manage available features'
    },
    {
      id: 'assignments',
      name: 'Plan Assignments',
      icon: 'ri-links-line',
      description: 'Assign features to plans'
    },
    {
      id: 'overview',
      name: 'Overview',
      icon: 'ri-dashboard-line',
      description: 'Feature usage overview'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="p-6 space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Feature Management</h1>
            <p className="text-gray-400">
              Control what features are available to gym admins based on their subscription plans
            </p>
          </div>
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-lg transition-all duration-200 flex items-center gap-2"
            >
              <i className="ri-add-line"></i>
              Create Feature
            </motion.button>
          </div>
        </motion.div>

        {/* Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6"
        >
          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-2 mb-6 p-1 bg-gray-800/50 rounded-xl">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[200px] px-4 py-3 rounded-lg transition-all duration-300 flex items-center gap-3 ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                <i className={tab.icon}></i>
                <div className="text-left">
                  <div className="font-medium">{tab.name}</div>
                  <div className="text-xs opacity-75">{tab.description}</div>
                </div>
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="min-h-[500px]">
            {activeTab === 'features' && (
              <FeatureDefinitionsList 
                onCreateFeature={() => setShowCreateModal(true)}
              />
            )}
            {activeTab === 'assignments' && (
              <PlanFeatureAssignment />
            )}
            {activeTab === 'overview' && (
              <div className="text-center py-20">
                <i className="ri-bar-chart-line text-6xl text-gray-600 mb-4"></i>
                <h3 className="text-xl font-semibold text-gray-300 mb-2">Feature Usage Overview</h3>
                <p className="text-gray-500">Coming soon - Analytics and usage statistics</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Create Feature Modal */}
      <CreateFeatureModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
          // Trigger refresh of features list
        }}
      />
    </div>
  );
}