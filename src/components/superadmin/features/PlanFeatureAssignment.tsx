'use client';

import { api } from '@/trpc';
import { motion } from 'framer-motion';
import { useState } from 'react';

export default function PlanFeatureAssignment() {
  const [selectedPlan, setSelectedPlan] = useState('');
  const [showBulkAssignment, setShowBulkAssignment] = useState(false);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [bulkPermissionLevel, setBulkPermissionLevel] = useState<'FULL' | 'LIMITED' | 'READ'>('FULL');

  // Fetch platform plans
  const { data: plansResponse } = api.superAdmin.getPlatformPlans.getAllPlatformPlans.useQuery();
  const plans = (plansResponse as any)?.plans || [];

  // Fetch features for the selected plan
  const {
    data: planFeaturesResponse,
    refetch: refetchPlanFeatures
  } = api.superAdmin.features.getPlanFeaturesGrouped.useQuery(
    { planId: selectedPlan },
    { enabled: !!selectedPlan }
  );

  // Fetch all available feature definitions
  const { data: allFeaturesResponse } = api.superAdmin.features.getAllFeatureDefinitions.useQuery();
  const allFeatures = allFeaturesResponse?.data || [];

  const planFeatures = planFeaturesResponse?.data || {};
  const assignFeatureMutation = api.superAdmin.features.assignFeatureToPlan.useMutation({
    onSuccess: () => refetchPlanFeatures()
  });

  const removeFeatureMutation = api.superAdmin.features.removeFeatureFromPlan.useMutation({
    onSuccess: () => refetchPlanFeatures()
  });

  const initializePlanFeaturesMutation = api.superAdmin.features.initializePlanFeatures.useMutation({
    onSuccess: () => refetchPlanFeatures()
  });

  const bulkAssignFeaturesMutation = api.superAdmin.features.bulkAssignFeaturesToPlan.useMutation({
    onSuccess: () => {
      refetchPlanFeatures();
      setSelectedFeatures([]);
      setShowBulkAssignment(false);
    }
  });

  const handleAssignFeature = async (featureId: string, isEnabled: boolean = true) => {
    if (!selectedPlan) return;

    try {
      await assignFeatureMutation.mutateAsync({
        planId: selectedPlan,
        featureId,
        isEnabled,
        permissionLevel: 'FULL' as any,
        limitations: {}
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to assign feature:', error);
    }
  };

  const handleRemoveFeature = async (featureId: string) => {
    if (!selectedPlan) return;

    try {
      await removeFeatureMutation.mutateAsync({
        planId: selectedPlan,
        featureId
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to remove feature:', error);
    }
  };

  const handleInitializePlanFeatures = async () => {
    if (!selectedPlan) return;

    try {
      await initializePlanFeaturesMutation.mutateAsync({
        planId: selectedPlan
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to initialize plan features:', error);
    }
  };

  const handleBulkAssignFeatures = async () => {
    if (!selectedPlan || selectedFeatures.length === 0) return;

    try {
      await bulkAssignFeaturesMutation.mutateAsync({
        planId: selectedPlan,
        features: selectedFeatures.map(featureId => ({
          featureId,
          isEnabled: true,
          permissionLevel: bulkPermissionLevel,
          limitations: {}
        }))
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to bulk assign features:', error);
    }
  };

  const toggleFeatureSelection = (featureId: string) => {
    setSelectedFeatures(prev =>
      prev.includes(featureId)
        ? prev.filter(id => id !== featureId)
        : [...prev, featureId]
    );
  };

  const selectAllRecommended = () => {
    if (!selectedPlanDetails) return;
    const recommendedFeatures = getRecommendedFeatures(selectedPlanDetails.tier);
    setSelectedFeatures(recommendedFeatures.map(f => f.id));
  };

  const getRecommendedFeatures = (planTier: number) => {
    return availableFeatures.filter(feature => {
      // Core features are always recommended
      if (feature.isCore) return true;

      // Features that match the plan tier exactly
      if (feature.requiredPlanTier === planTier) return true;

      // For higher tiers, include some lower tier features that add value
      if (planTier >= 2 && feature.category === 'analytics') return true;
      if (planTier >= 3 && ['communication', 'advanced'].includes(feature.category)) return true;

      return false;
    });
  };

  const selectedPlanDetails = plans.find((p: any) => p.id === selectedPlan);
  const assignedFeatureIds = Object.values(planFeatures).flat().map((pf: any) => pf.featureId);
  const availableFeatures = allFeatures.filter(f => !assignedFeatureIds.includes(f.id));

  const getCategoryIcon = (category: string) => {
    const iconMap: Record<string, string> = {
      'core': 'ri-shield-check-line',
      'analytics': 'ri-bar-chart-line',
      'staff': 'ri-team-line',
      'communication': 'ri-message-line',
      'advanced': 'ri-rocket-line',
      'support': 'ri-customer-service-line'
    };
    return iconMap[category] || 'ri-function-line';
  };

  const getCategoryColor = (category: string) => {
    const colorMap: Record<string, string> = {
      'core': 'text-green-400',
      'analytics': 'text-blue-400',
      'staff': 'text-purple-400',
      'communication': 'text-yellow-400',
      'advanced': 'text-red-400',
      'support': 'text-indigo-400'
    };
    return colorMap[category] || 'text-gray-400';
  };

  const getPermissionLevelColor = (level: string) => {
    const colorMap: Record<string, string> = {
      'FULL': 'text-green-400',
      'LIMITED': 'text-yellow-400',
      'READ': 'text-blue-400',
      'NONE': 'text-red-400'
    };
    return colorMap[level] || 'text-gray-400';
  };

  return (
    <div className="space-y-6">
      {/* Plan Selection */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex-1 max-w-md">
          <label className="block text-sm font-medium text-gray-300 mb-2">Select Platform Plan</label>
          <select
            value={selectedPlan}
            onChange={(e) => setSelectedPlan(e.target.value)}
            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
          >
            <option value="">Choose a plan...</option>
            {plans.map((plan: any) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} (Tier {plan.tier})
              </option>
            ))}
          </select>
        </div>

        {selectedPlan && (
          <div className="flex gap-2">
            <button
              onClick={handleInitializePlanFeatures}
              disabled={initializePlanFeaturesMutation.isLoading}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <i className="ri-magic-line"></i>
              {initializePlanFeaturesMutation.isLoading ? 'Initializing...' : 'Auto-Assign Features'}
            </button>
            <button
              onClick={() => setShowBulkAssignment(!showBulkAssignment)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2"
            >
              <i className="ri-checkbox-multiple-line"></i>
              Bulk Assign
            </button>
          </div>
        )}
      </div>

      {!selectedPlan ? (
        <div className="text-center py-12">
          <i className="ri-folder-settings-line text-gray-600 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-gray-300 mb-2">Select a Plan</h3>
          <p className="text-gray-500">Choose a platform plan to manage its feature assignments</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Assigned Features */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                Assigned Features ({Object.values(planFeatures).flat().length})
              </h3>
              {selectedPlanDetails && (
                <span className="px-3 py-1 bg-blue-500/10 text-blue-400 rounded-full text-sm">
                  Tier {selectedPlanDetails.tier}
                </span>
              )}
            </div>

            {Object.keys(planFeatures).length === 0 ? (
              <div className="text-center py-8 bg-gray-800/30 rounded-xl border border-gray-700">
                <i className="ri-inbox-line text-gray-600 text-3xl mb-3"></i>
                <h4 className="text-gray-300 font-medium mb-2">No Features Assigned</h4>
                <p className="text-gray-500 text-sm mb-4">This plan doesn't have any features assigned yet.</p>
                <button
                  onClick={handleInitializePlanFeatures}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm"
                >
                  Auto-Assign Default Features
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {Object.entries(planFeatures).map(([category, categoryFeatures]) => (
                  <div key={category} className="bg-gray-800/30 rounded-xl p-4 border border-gray-700">
                    <div className="flex items-center gap-2 mb-3">
                      <i className={`${getCategoryIcon(category)} ${getCategoryColor(category)}`}></i>
                      <h4 className="font-medium text-white capitalize">{category}</h4>
                      <span className="text-xs text-gray-400">({(categoryFeatures as any[]).length})</span>
                    </div>

                    <div className="space-y-2">
                      {(categoryFeatures as any[]).map((planFeature) => (
                        <div key={planFeature.id} className="flex items-start gap-3 p-3 bg-gray-900/50 rounded-lg">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-3 mb-1">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <span className="text-white font-medium text-sm truncate">{planFeature.feature.name}</span>
                                {planFeature.feature.isCore && (
                                  <span className="px-2 py-0.5 bg-green-500/10 text-green-400 rounded text-xs border border-green-500/20 whitespace-nowrap">
                                    Core
                                  </span>
                                )}
                              </div>

                              {!planFeature.feature.isCore && (
                                <button
                                  onClick={() => handleRemoveFeature(planFeature.featureId)}
                                  disabled={removeFeatureMutation.isLoading}
                                  className="p-1 text-red-400 hover:bg-red-500/10 rounded transition-colors disabled:opacity-50 flex-shrink-0"
                                >
                                  <i className="ri-close-line text-sm"></i>
                                </button>
                              )}
                            </div>

                            <code className="text-xs text-gray-400 font-mono block mb-1 break-all">{planFeature.feature.code}</code>

                            <div className="flex items-center gap-3 text-xs">
                              <span className={`${getPermissionLevelColor(planFeature.permissionLevel)} font-medium`}>
                                {planFeature.permissionLevel}
                              </span>
                              {planFeature.isEnabled ? (
                                <span className="text-green-400">Enabled</span>
                              ) : (
                                <span className="text-red-400">Disabled</span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Available Features */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                Available Features ({availableFeatures.length})
              </h3>
              {showBulkAssignment && selectedFeatures.length > 0 && (
                <span className="px-3 py-1 bg-blue-500/10 text-blue-400 rounded-full text-sm">
                  {selectedFeatures.length} selected
                </span>
              )}
            </div>

            {/* Tier-based Recommendations */}
            {selectedPlanDetails && availableFeatures.length > 0 && (
              <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-xl p-4 border border-blue-500/20">
                <div className="flex items-center gap-2 mb-3">
                  <i className="ri-lightbulb-line text-blue-400"></i>
                  <h4 className="font-medium text-blue-300">Recommended for Tier {selectedPlanDetails.tier}</h4>
                </div>
                <p className="text-sm text-gray-300 mb-3">
                  Based on your plan tier, we recommend these features for optimal functionality:
                </p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {getRecommendedFeatures(selectedPlanDetails.tier).slice(0, 5).map(feature => (
                    <span key={feature.id} className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded text-xs">
                      {feature.name}
                    </span>
                  ))}
                  {getRecommendedFeatures(selectedPlanDetails.tier).length > 5 && (
                    <span className="px-2 py-1 bg-gray-500/20 text-gray-400 rounded text-xs">
                      +{getRecommendedFeatures(selectedPlanDetails.tier).length - 5} more
                    </span>
                  )}
                </div>
                <button
                  onClick={selectAllRecommended}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm transition-colors"
                >
                  Select All Recommended
                </button>
              </div>
            )}

            {/* Bulk Assignment Controls */}
            {showBulkAssignment && (
              <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium text-white">Bulk Assignment</h4>
                  <button
                    onClick={() => setShowBulkAssignment(false)}
                    className="text-gray-400 hover:text-white"
                  >
                    <i className="ri-close-line"></i>
                  </button>
                </div>

                <div className="flex items-center gap-4 mb-4">
                  <div className="flex-1">
                    <label className="block text-sm text-gray-300 mb-1">Permission Level</label>
                    <select
                      value={bulkPermissionLevel}
                      onChange={(e) => setBulkPermissionLevel(e.target.value as any)}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                    >
                      <option value="FULL">Full Access</option>
                      <option value="LIMITED">Limited Access</option>
                      <option value="READ">Read Only</option>
                    </select>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedFeatures(availableFeatures.map(f => f.id))}
                      className="px-3 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded text-sm"
                    >
                      Select All
                    </button>
                    <button
                      onClick={() => setSelectedFeatures([])}
                      className="px-3 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded text-sm"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {selectedFeatures.length > 0 && (
                  <button
                    onClick={handleBulkAssignFeatures}
                    disabled={bulkAssignFeaturesMutation.isLoading}
                    className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    {bulkAssignFeaturesMutation.isLoading
                      ? 'Assigning Features...'
                      : `Assign ${selectedFeatures.length} Feature${selectedFeatures.length > 1 ? 's' : ''}`
                    }
                  </button>
                )}
              </div>
            )}

            {availableFeatures.length === 0 ? (
              <div className="text-center py-8 bg-gray-800/30 rounded-xl border border-gray-700">
                <i className="ri-checkbox-circle-line text-green-600 text-3xl mb-3"></i>
                <h4 className="text-gray-300 font-medium mb-2">All Features Assigned</h4>
                <p className="text-gray-500 text-sm">All available features for this plan tier have been assigned.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {availableFeatures
                  .filter(feature => selectedPlanDetails && feature.requiredPlanTier <= selectedPlanDetails.tier)
                  .map((feature) => {
                    const isRecommended = getRecommendedFeatures(selectedPlanDetails!.tier).some(f => f.id === feature.id);
                    const isSelected = selectedFeatures.includes(feature.id);

                    return (
                      <motion.div
                        key={feature.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`flex items-start gap-3 p-4 rounded-lg border transition-colors ${isSelected
                          ? 'bg-blue-500/10 border-blue-500/30'
                          : 'bg-gray-800/30 border-gray-700 hover:border-gray-600'
                          } ${isRecommended ? 'ring-1 ring-blue-500/20' : ''}`}
                      >
                        {showBulkAssignment && (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleFeatureSelection(feature.id)}
                            className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500 focus:ring-2 mt-0.5 flex-shrink-0"
                          />
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <i className={`${getCategoryIcon(feature.category)} ${getCategoryColor(feature.category)} text-sm flex-shrink-0`}></i>
                              <span className="text-white font-medium text-sm truncate">{feature.name}</span>
                            </div>

                            <div className="flex flex-wrap gap-1 items-center flex-shrink-0">
                              {feature.isCore && (
                                <span className="px-2 py-0.5 bg-green-500/10 text-green-400 rounded text-xs border border-green-500/20 whitespace-nowrap">
                                  Core
                                </span>
                              )}
                              {isRecommended && (
                                <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded text-xs border border-blue-500/20 whitespace-nowrap">
                                  Recommended
                                </span>
                              )}
                              <span className="px-2 py-0.5 bg-gray-500/10 text-gray-400 rounded text-xs whitespace-nowrap">
                                Tier {feature.requiredPlanTier}+
                              </span>
                            </div>
                          </div>

                          <code className="text-xs text-gray-400 font-mono block mb-1 break-all">{feature.code}</code>
                          {feature.description && (
                            <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{feature.description}</p>
                          )}
                        </div>

                        {!showBulkAssignment && (
                          <button
                            onClick={() => handleAssignFeature(feature.id)}
                            disabled={assignFeatureMutation.isLoading}
                            className="px-3 py-1.5 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 rounded-lg transition-colors text-sm disabled:opacity-50 flex items-center gap-2 flex-shrink-0"
                          >
                            <i className="ri-add-line"></i>
                            <span className="hidden sm:inline">Assign</span>
                          </button>
                        )}
                      </motion.div>
                    );
                  })}

                {/* Features that require higher tier */}
                {availableFeatures.filter(feature => selectedPlanDetails && feature.requiredPlanTier > selectedPlanDetails.tier).length > 0 && (
                  <div className="pt-4 border-t border-gray-800">
                    <h4 className="text-sm font-medium text-gray-400 mb-3">Requires Higher Tier</h4>
                    <div className="space-y-2">
                      {availableFeatures
                        .filter(feature => selectedPlanDetails && feature.requiredPlanTier > selectedPlanDetails.tier)
                        .map((feature) => (
                          <div key={feature.id} className="flex items-start gap-3 p-3 bg-gray-800/20 rounded-lg border border-gray-800 opacity-60">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-3 mb-1">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <i className={`${getCategoryIcon(feature.category)} text-gray-500 text-sm flex-shrink-0`}></i>
                                  <span className="text-gray-400 font-medium text-sm truncate">{feature.name}</span>
                                </div>
                                <span className="px-2 py-0.5 bg-red-500/10 text-red-400 rounded text-xs flex-shrink-0 whitespace-nowrap">
                                  Requires Tier {feature.requiredPlanTier}
                                </span>
                              </div>
                              <code className="text-xs text-gray-500 font-mono block break-all">{feature.code}</code>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}