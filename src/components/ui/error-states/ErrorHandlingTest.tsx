"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ErrorDisplay, EmptyState } from "./index";
import StaffEmptyState from "./StaffEmptyState";
import MembersEmptyState from "./MembersEmptyState";
import PlansEmptyState from "./PlansEmptyState";

export default function ErrorHandlingTest() {
  const [selectedTest, setSelectedTest] = useState<string>('error-display');

  const mockErrors = {
    network: {
      message: 'fetch failed',
      data: null
    },
    auth: {
      message: 'Unauthorized',
      data: { httpStatus: 401 }
    },
    permission: {
      message: 'Forbidden',
      data: { httpStatus: 403 }
    },
    notFound: {
      message: 'Not Found',
      data: { httpStatus: 404 }
    },
    server: {
      message: 'Internal Server Error',
      data: { httpStatus: 500 }
    },
    rateLimit: {
      message: 'Too Many Requests',
      data: { httpStatus: 429 }
    }
  };

  const renderTestComponent = () => {
    switch (selectedTest) {
      case 'error-display':
        return (
          <div className="space-y-6">
            <h3 className="text-white font-bold text-lg">Error Display Tests</h3>
            <div className="grid gap-4">
              {Object.entries(mockErrors).map(([key, error]) => (
                <div key={key} className="space-y-2">
                  <h4 className="text-gray-300 font-medium capitalize">{key} Error</h4>
                  <ErrorDisplay
                    title={`${key.charAt(0).toUpperCase() + key.slice(1)} Error Test`}
                    error={error}
                    onRetry={() => console.log(`Retry ${key} error`)}
                    showReload={true}
                  />
                </div>
              ))}
            </div>
          </div>
        );

      case 'empty-states':
        return (
          <div className="space-y-6">
            <h3 className="text-white font-bold text-lg">Empty State Tests</h3>
            <div className="space-y-8">
              <div>
                <h4 className="text-gray-300 font-medium mb-4">Generic Empty State</h4>
                <EmptyState
                  title="No Data Available"
                  description="This is a generic empty state for testing purposes."
                  actionLabel="Create New"
                  onAction={() => console.log('Create new clicked')}
                  secondaryActionLabel="Import Data"
                  onSecondaryAction={() => console.log('Import data clicked')}
                />
              </div>

              <div>
                <h4 className="text-gray-300 font-medium mb-4">Staff Empty State (No Filters)</h4>
                <StaffEmptyState
                  hasFilters={false}
                  searchTerm=""
                  filterRole="all"
                  onClearFilters={() => console.log('Clear filters')}
                  onInviteStaff={() => console.log('Invite staff')}
                />
              </div>

              <div>
                <h4 className="text-gray-300 font-medium mb-4">Staff Empty State (With Filters)</h4>
                <StaffEmptyState
                  hasFilters={true}
                  searchTerm="john"
                  filterRole="trainer"
                  onClearFilters={() => console.log('Clear filters')}
                  onInviteStaff={() => console.log('Invite staff')}
                />
              </div>

              <div>
                <h4 className="text-gray-300 font-medium mb-4">Members Empty State (No Filters)</h4>
                <MembersEmptyState
                  hasFilters={false}
                  searchTerm=""
                  filterStatus="all"
                  onClearFilters={() => console.log('Clear filters')}
                  onAddMember={() => console.log('Add member')}
                />
              </div>

              <div>
                <h4 className="text-gray-300 font-medium mb-4">Members Empty State (With Filters)</h4>
                <MembersEmptyState
                  hasFilters={true}
                  searchTerm="jane"
                  filterStatus="active"
                  onClearFilters={() => console.log('Clear filters')}
                  onAddMember={() => console.log('Add member')}
                />
              </div>

              <div>
                <h4 className="text-gray-300 font-medium mb-4">Plans Empty State</h4>
                <PlansEmptyState
                  onCreatePlan={() => console.log('Create plan')}
                />
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
          <i className="ri-bug-line text-purple-400"></i>
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Error Handling Test Suite</h2>
          <p className="text-gray-400 text-sm">Test all error handling and empty state components</p>
        </div>
      </div>

      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setSelectedTest('error-display')}
          className={`px-4 py-2 rounded-lg transition-all duration-200 text-sm ${
            selectedTest === 'error-display'
              ? 'bg-red-500 text-white'
              : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
          }`}
        >
          Error Display
        </button>
        <button
          onClick={() => setSelectedTest('empty-states')}
          className={`px-4 py-2 rounded-lg transition-all duration-200 text-sm ${
            selectedTest === 'empty-states'
              ? 'bg-red-500 text-white'
              : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
          }`}
        >
          Empty States
        </button>
      </div>

      {renderTestComponent()}
    </motion.div>
  );
}