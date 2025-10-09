'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  useFeatureAccess, 
  useMultipleFeatureAccess, 
  useMyPermissions,
  useResourceLimit,
  FeatureGate 
} from '@/hooks/usePermissions';

// Test component that demonstrates feature gating functionality
export default function FeaturePermissionTester() {
  const [testFeature, setTestFeature] = useState('CORE_MEMBER_MANAGEMENT');
  const [resourceCount, setResourceCount] = useState(5);

  // Test various permission hooks
  const { hasAccess, permissionLevel, limitations, isLoading } = useFeatureAccess(testFeature);
  const { permissionInfo, subscription, hasActiveSubscription } = useMyPermissions();
  const { canCreate, limit, remaining, isAtLimit } = useResourceLimit(
    'CORE_MEMBER_MANAGEMENT', 
    'members', 
    resourceCount
  );

  // Test multiple features
  const testFeatures = [
    'CORE_GYM_MANAGEMENT',
    'CORE_MEMBER_MANAGEMENT',
    'ANALYTICS_ADVANCED',
    'STAFF_BASIC',
    'MULTI_GYM_MANAGEMENT'
  ];

  const { permissions, hasFeatureAccess } = useMultipleFeatureAccess(testFeatures);

  const featureOptions = [
    'CORE_GYM_MANAGEMENT',
    'CORE_MEMBER_MANAGEMENT', 
    'CORE_PLAN_MANAGEMENT',
    'ANALYTICS_BASIC',
    'ANALYTICS_ADVANCED',
    'STAFF_BASIC',
    'STAFF_ADVANCED',
    'COMMUNICATION_SMS',
    'MULTI_GYM_MANAGEMENT',
    'API_ACCESS'
  ];

  const getPermissionLevelColor = (level: string) => {
    switch (level) {
      case 'FULL': return 'text-green-400';
      case 'LIMITED': return 'text-yellow-400';
      case 'READ': return 'text-blue-400';
      case 'NONE': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="text-3xl font-bold text-white mb-4">Feature Permission Tester</h1>
          <p className="text-gray-400">Test and verify that feature gating works correctly across different subscription plans</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Current Subscription Info */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-6"
          >
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <i className="ri-user-line text-blue-400"></i>
              Current Subscription
            </h2>
            
            {subscription ? (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-400">Plan:</span>
                  <span className="text-white font-semibold">{subscription.plan.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Tier:</span>
                  <span className="text-white">{subscription.plan.tier}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Status:</span>
                  <span className={`font-medium ${
                    hasActiveSubscription ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {subscription.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Features:</span>
                  <span className="text-white">{subscription.plan.features?.length || 0}</span>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <i className="ri-error-warning-line text-red-400 text-3xl mb-2"></i>
                <p className="text-red-400">No active subscription found</p>
              </div>
            )}
          </motion.div>

          {/* Feature Testing Controls */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-6"
          >
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <i className="ri-settings-3-line text-purple-400"></i>
              Test Controls
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Test Feature
                </label>
                <select
                  value={testFeature}
                  onChange={(e) => setTestFeature(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:border-blue-500"
                >
                  {featureOptions.map(feature => (
                    <option key={feature} value={feature}>{feature}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Resource Count (for limit testing)
                </label>
                <input
                  type="number"
                  value={resourceCount}
                  onChange={(e) => setResourceCount(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:border-blue-500"
                  min="0"
                  max="1000"
                />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Single Feature Test Results */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-6"
        >
          <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
            <i className="ri-test-tube-line text-green-400"></i>
            Single Feature Test: {testFeature}
          </h2>
          
          {isLoading ? (
            <div className="animate-pulse space-y-2">
              <div className="h-4 bg-gray-700 rounded w-1/3"></div>
              <div className="h-4 bg-gray-700 rounded w-1/4"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-gray-800/30 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <i className={`ri-shield-${hasAccess ? 'check' : 'close'}-line ${
                    hasAccess ? 'text-green-400' : 'text-red-400'
                  }`}></i>
                  <span className="font-medium">Access</span>
                </div>
                <p className={`text-lg font-bold ${
                  hasAccess ? 'text-green-400' : 'text-red-400'
                }`}>
                  {hasAccess ? 'Granted' : 'Denied'}
                </p>
              </div>
              
              <div className="p-4 bg-gray-800/30 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <i className="ri-award-line text-blue-400"></i>
                  <span className="font-medium">Permission Level</span>
                </div>
                <p className={`text-lg font-bold ${getPermissionLevelColor(permissionLevel)}`}>
                  {permissionLevel}
                </p>
              </div>
              
              <div className="p-4 bg-gray-800/30 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <i className="ri-settings-line text-orange-400"></i>
                  <span className="font-medium">Limitations</span>
                </div>
                <p className="text-gray-300 text-sm">
                  {limitations && Object.keys(limitations).length > 0 
                    ? Object.keys(limitations).length + ' restrictions'
                    : 'None'
                  }
                </p>
              </div>
            </div>
          )}
        </motion.div>

        {/* Multiple Features Test */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-6"
        >
          <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
            <i className="ri-list-check-2 text-blue-400"></i>
            Multiple Features Test
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {testFeatures.map(feature => {
              const hasFeature = hasFeatureAccess(feature);
              const permission = permissions[feature];
              
              return (
                <div key={feature} className="p-4 bg-gray-800/30 rounded-lg border border-gray-700">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-white text-sm">{feature}</h3>
                    <i className={`ri-${hasFeature ? 'check' : 'close'}-circle-line ${
                      hasFeature ? 'text-green-400' : 'text-red-400'
                    }`}></i>
                  </div>
                  <div className="space-y-1 text-xs text-gray-400">
                    <div>Access: <span className={hasFeature ? 'text-green-400' : 'text-red-400'}>
                      {hasFeature ? 'Yes' : 'No'}
                    </span></div>
                    {permission && (
                      <div>Level: <span className={getPermissionLevelColor(permission.permissionLevel)}>
                        {permission.permissionLevel}
                      </span></div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Resource Limits Test */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-6"
        >
          <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
            <i className="ri-bar-chart-box-line text-orange-400"></i>
            Resource Limits Test
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 bg-gray-800/30 rounded-lg">
              <div className="text-sm text-gray-400 mb-1">Can Create</div>
              <div className={`text-lg font-bold ${canCreate ? 'text-green-400' : 'text-red-400'}`}>
                {canCreate ? 'Yes' : 'No'}
              </div>
            </div>
            
            <div className="p-4 bg-gray-800/30 rounded-lg">
              <div className="text-sm text-gray-400 mb-1">Limit</div>
              <div className="text-lg font-bold text-white">
                {limit === -1 ? 'Unlimited' : limit}
              </div>
            </div>
            
            <div className="p-4 bg-gray-800/30 rounded-lg">
              <div className="text-sm text-gray-400 mb-1">Remaining</div>
              <div className="text-lg font-bold text-blue-400">
                {remaining}
              </div>
            </div>
            
            <div className="p-4 bg-gray-800/30 rounded-lg">
              <div className="text-sm text-gray-400 mb-1">At Limit</div>
              <div className={`text-lg font-bold ${isAtLimit ? 'text-red-400' : 'text-green-400'}`}>
                {isAtLimit ? 'Yes' : 'No'}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Feature Gate Demonstrations */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-6"
        >
          <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
            <i className="ri-door-line text-red-400"></i>
            Feature Gate Demonstrations
          </h2>
          
          <div className="space-y-4">
            <div className="p-4 bg-gray-800/30 rounded-lg border border-gray-700">
              <h3 className="font-medium text-white mb-2">Basic Feature Gate</h3>
              <FeatureGate featureCode="ANALYTICS_ADVANCED">
                <div className="p-3 bg-green-500/10 text-green-400 rounded border border-green-500/20">
                  ✓ Advanced Analytics is available! You can see this content.
                </div>
              </FeatureGate>
            </div>
            
            <div className="p-4 bg-gray-800/30 rounded-lg border border-gray-700">
              <h3 className="font-medium text-white mb-2">Feature Gate with Fallback</h3>
              <FeatureGate 
                featureCode="MULTI_GYM_MANAGEMENT"
                fallback={
                  <div className="p-3 bg-orange-500/10 text-orange-400 rounded border border-orange-500/20">
                    ⚠️ Multi-Gym Management not available. Upgrade your plan to access this feature.
                  </div>
                }
              >
                <div className="p-3 bg-green-500/10 text-green-400 rounded border border-green-500/20">
                  ✓ Multi-Gym Management is available! You can manage multiple gym locations.
                </div>
              </FeatureGate>
            </div>
            
            <div className="p-4 bg-gray-800/30 rounded-lg border border-gray-700">
              <h3 className="font-medium text-white mb-2">Feature Gate with Permission Level</h3>
              <FeatureGate 
                featureCode="CORE_MEMBER_MANAGEMENT" 
                minimumLevel="FULL"
                fallback={
                  <div className="p-3 bg-yellow-500/10 text-yellow-400 rounded border border-yellow-500/20">
                    ⚠️ You have read-only access to member management. Upgrade for full access.
                  </div>
                }
              >
                <div className="p-3 bg-green-500/10 text-green-400 rounded border border-green-500/20">
                  ✓ Full member management access available!
                </div>
              </FeatureGate>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}