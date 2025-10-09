'use client';

import { api } from '@/trpc/provider';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface EditFeatureModalProps {
  isOpen: boolean;
  feature: any;
  onClose: () => void;
  onSuccess: () => void;
}

interface FeatureLimitations {
  maxMembers?: number;
  maxStaff?: number;
  maxGyms?: number;
  maxReports?: number;
  apiCallsPerMonth?: number;
  storageLimit?: number;
  customBrandingOptions?: string[];
}

interface FeatureMetadata {
  limitations: {
    [planTier: number]: FeatureLimitations;
  };
  dependencies?: string[];
  exclusions?: string[];
  betaFeature?: boolean;
  deprecationDate?: string;
}

export default function EditFeatureModal({ isOpen, feature, onClose, onSuccess }: EditFeatureModalProps) {
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    category: 'core',
    isCore: false,
    requiredPlanTier: 1,
    metadata: ''
  });
  const [metadataError, setMetadataError] = useState('');
  const [useAdvancedMetadata, setUseAdvancedMetadata] = useState(false);
  const [advancedMetadata, setAdvancedMetadata] = useState<FeatureMetadata>({
    limitations: {
      1: {},
      2: {},
      3: {}
    },
    dependencies: [],
    exclusions: [],
    betaFeature: false
  });

  const updateFeatureMutation = api.superAdmin.features.updateFeatureDefinition.useMutation({
    onSuccess: () => {
      onSuccess();
    }
  });

  useEffect(() => {
    if (feature) {
      setFormData({
        code: feature.code || '',
        name: feature.name || '',
        description: feature.description || '',
        category: feature.category || 'core',
        isCore: feature.isCore || false,
        requiredPlanTier: feature.requiredPlanTier || 1,
        metadata: feature.metadata ? JSON.stringify(feature.metadata, null, 2) : ''
      });

      // Check if metadata has the new structure
      if (feature.metadata && typeof feature.metadata === 'object') {
        const hasNewStructure = feature.metadata.limitations || feature.metadata.dependencies || feature.metadata.exclusions;
        if (hasNewStructure) {
          setUseAdvancedMetadata(true);
          setAdvancedMetadata({
            limitations: feature.metadata.limitations || { 1: {}, 2: {}, 3: {} },
            dependencies: feature.metadata.dependencies || [],
            exclusions: feature.metadata.exclusions || [],
            betaFeature: feature.metadata.betaFeature || false,
            deprecationDate: feature.metadata.deprecationDate
          });
        }
      }
    }
  }, [feature]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let metadata = {};

    if (useAdvancedMetadata) {
      // Use structured metadata
      metadata = {
        ...advancedMetadata,
        dependencies: advancedMetadata.dependencies?.filter(dep => dep.trim()) || [],
        exclusions: advancedMetadata.exclusions?.filter(exc => exc.trim()) || []
      };
    } else if (formData.metadata.trim()) {
      // Use raw JSON metadata
      try {
        metadata = JSON.parse(formData.metadata);
      } catch (error) {
        setMetadataError('Invalid JSON format in metadata');
        return;
      }
    }
    setMetadataError('');

    try {
      await updateFeatureMutation.mutateAsync({
        id: feature.id,
        code: formData.code.toUpperCase(),
        name: formData.name,
        description: formData.description || undefined,
        category: formData.category,
        isCore: formData.isCore,
        requiredPlanTier: formData.requiredPlanTier,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined
      });
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to update feature:', error);
    }
  };

  const categories = [
    { value: 'core', label: 'Core', icon: 'ri-shield-check-line' },
    { value: 'analytics', label: 'Analytics', icon: 'ri-bar-chart-line' },
    { value: 'staff', label: 'Staff Management', icon: 'ri-team-line' },
    { value: 'communication', label: 'Communication', icon: 'ri-message-line' },
    { value: 'advanced', label: 'Advanced', icon: 'ri-rocket-line' },
    { value: 'support', label: 'Support', icon: 'ri-customer-service-line' }
  ];

  const updateLimitation = (tier: number, key: keyof FeatureLimitations, value: number | string | undefined) => {
    setAdvancedMetadata(prev => ({
      ...prev,
      limitations: {
        ...prev.limitations,
        [tier]: {
          ...prev.limitations[tier],
          [key]: value === '' || value === undefined ? undefined :
            typeof value === 'string' ? (isNaN(Number(value)) ? value : Number(value)) : value
        }
      }
    }));
  };

  const addDependency = (dependency: string) => {
    if (dependency.trim() && !advancedMetadata.dependencies?.includes(dependency.trim())) {
      setAdvancedMetadata(prev => ({
        ...prev,
        dependencies: [...(prev.dependencies || []), dependency.trim()]
      }));
    }
  };

  const removeDependency = (dependency: string) => {
    setAdvancedMetadata(prev => ({
      ...prev,
      dependencies: prev.dependencies?.filter(dep => dep !== dependency) || []
    }));
  };

  const addExclusion = (exclusion: string) => {
    if (exclusion.trim() && !advancedMetadata.exclusions?.includes(exclusion.trim())) {
      setAdvancedMetadata(prev => ({
        ...prev,
        exclusions: [...(prev.exclusions || []), exclusion.trim()]
      }));
    }
  };

  const removeExclusion = (exclusion: string) => {
    setAdvancedMetadata(prev => ({
      ...prev,
      exclusions: prev.exclusions?.filter(exc => exc !== exclusion) || []
    }));
  };

  if (!isOpen || !feature) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="p-6 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white">Edit Feature: {feature.name}</h2>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors"
            >
              <i className="ri-close-line"></i>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Plan Usage Info */}
          <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <i className="ri-information-line text-blue-400"></i>
              <span className="text-sm font-medium text-blue-400">Feature Usage</span>
            </div>
            <p className="text-sm text-gray-300">
              This feature is currently used in {feature.platformPlanFeatures?.length || 0} platform plans.
              Changes will affect all plans using this feature.
            </p>
          </div>

          {/* Feature Code */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Feature Code <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={formData.code}
              onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '') }))}
              placeholder="e.g., ADVANCED_ANALYTICS"
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all font-mono"
              required
              disabled={feature.isCore} // Don't allow changing core feature codes
            />
            <p className="text-xs text-gray-500 mt-1">
              {feature.isCore ? 'Core feature codes cannot be changed' : 'Unique identifier using uppercase letters, numbers, and underscores only'}
            </p>
          </div>

          {/* Feature Name */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Feature Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Advanced Analytics"
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Brief description of what this feature provides..."
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all h-20 resize-none"
            />
          </div>

          {/* Category and Plan Tier */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Category <span className="text-red-400">*</span>
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                required
              >
                {categories.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Required Plan Tier <span className="text-red-400">*</span>
              </label>
              <select
                value={formData.requiredPlanTier}
                onChange={(e) => setFormData(prev => ({ ...prev, requiredPlanTier: parseInt(e.target.value) }))}
                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                required
              >
                <option value={1}>Tier 1 (Basic)</option>
                <option value={2}>Tier 2 (Pro)</option>
                <option value={3}>Tier 3 (Enterprise)</option>
              </select>
            </div>
          </div>

          {/* Core Feature Toggle */}
          <div className="flex items-center gap-3 p-4 bg-gray-800/30 rounded-lg border border-gray-700">
            <input
              type="checkbox"
              id="isCore"
              checked={formData.isCore}
              onChange={(e) => setFormData(prev => ({ ...prev, isCore: e.target.checked }))}
              className="w-4 h-4 text-green-600 bg-gray-700 border-gray-600 rounded focus:ring-green-500 focus:ring-2"
              disabled={feature.isCore} // Don't allow changing core status once set
            />
            <div>
              <label htmlFor="isCore" className="text-sm font-medium text-gray-300 cursor-pointer">
                Core Feature
              </label>
              <p className="text-xs text-gray-500">
                {feature.isCore ? 'Core status cannot be changed after creation' : 'Core features are always available to all plans and cannot be disabled'}
              </p>
            </div>
          </div>

          {/* Metadata Configuration */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <label className="block text-sm font-medium text-gray-300">
                Feature Configuration
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">Advanced Editor</span>
                <button
                  type="button"
                  onClick={() => setUseAdvancedMetadata(!useAdvancedMetadata)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${useAdvancedMetadata ? 'bg-blue-600' : 'bg-gray-600'
                    }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${useAdvancedMetadata ? 'translate-x-5' : 'translate-x-1'
                      }`}
                  />
                </button>
              </div>
            </div>

            {useAdvancedMetadata ? (
              <div className="space-y-6 p-4 bg-gray-800/30 rounded-lg border border-gray-700">
                {/* Plan Tier Limitations */}
                <div>
                  <h4 className="text-sm font-medium text-gray-300 mb-3">Plan Tier Limitations</h4>
                  <div className="space-y-4">
                    {[1, 2, 3].map(tier => (
                      <div key={tier} className="p-3 bg-gray-800 rounded-lg border border-gray-700">
                        <h5 className="text-sm font-medium text-gray-300 mb-2">
                          Tier {tier} ({tier === 1 ? 'Basic' : tier === 2 ? 'Pro' : 'Enterprise'})
                        </h5>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">Max Members</label>
                            <input
                              type="number"
                              value={advancedMetadata.limitations[tier]?.maxMembers || ''}
                              onChange={(e) => updateLimitation(tier, 'maxMembers', e.target.value)}
                              placeholder="Unlimited"
                              className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">Max Staff</label>
                            <input
                              type="number"
                              value={advancedMetadata.limitations[tier]?.maxStaff || ''}
                              onChange={(e) => updateLimitation(tier, 'maxStaff', e.target.value)}
                              placeholder="Unlimited"
                              className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">Max Gyms</label>
                            <input
                              type="number"
                              value={advancedMetadata.limitations[tier]?.maxGyms || ''}
                              onChange={(e) => updateLimitation(tier, 'maxGyms', e.target.value)}
                              placeholder="Unlimited"
                              className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">API Calls/Month</label>
                            <input
                              type="number"
                              value={advancedMetadata.limitations[tier]?.apiCallsPerMonth || ''}
                              onChange={(e) => updateLimitation(tier, 'apiCallsPerMonth', e.target.value)}
                              placeholder="Unlimited"
                              className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">Storage (MB)</label>
                            <input
                              type="number"
                              value={advancedMetadata.limitations[tier]?.storageLimit || ''}
                              onChange={(e) => updateLimitation(tier, 'storageLimit', e.target.value)}
                              placeholder="Unlimited"
                              className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Dependencies */}
                <div>
                  <h4 className="text-sm font-medium text-gray-300 mb-2">Feature Dependencies</h4>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Enter feature code (e.g., BASIC_MEMBER_MANAGEMENT)"
                        className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addDependency((e.target as HTMLInputElement).value);
                            (e.target as HTMLInputElement).value = '';
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          const input = (e.currentTarget.previousElementSibling as HTMLInputElement);
                          addDependency(input.value);
                          input.value = '';
                        }}
                        className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm"
                      >
                        Add
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {advancedMetadata.dependencies?.map((dep, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-blue-600/20 text-blue-300 rounded text-xs"
                        >
                          {dep}
                          <button
                            type="button"
                            onClick={() => removeDependency(dep)}
                            className="hover:text-blue-100"
                          >
                            <i className="ri-close-line"></i>
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Exclusions */}
                <div>
                  <h4 className="text-sm font-medium text-gray-300 mb-2">Feature Exclusions</h4>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Enter feature code that conflicts with this feature"
                        className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addExclusion((e.target as HTMLInputElement).value);
                            (e.target as HTMLInputElement).value = '';
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          const input = (e.currentTarget.previousElementSibling as HTMLInputElement);
                          addExclusion(input.value);
                          input.value = '';
                        }}
                        className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded text-sm"
                      >
                        Add
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {advancedMetadata.exclusions?.map((exc, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-red-600/20 text-red-300 rounded text-xs"
                        >
                          {exc}
                          <button
                            type="button"
                            onClick={() => removeExclusion(exc)}
                            className="hover:text-red-100"
                          >
                            <i className="ri-close-line"></i>
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Beta Feature Toggle */}
                <div className="flex items-center gap-3 p-3 bg-gray-800 rounded-lg border border-gray-700">
                  <input
                    type="checkbox"
                    id="betaFeatureEdit"
                    checked={advancedMetadata.betaFeature || false}
                    onChange={(e) => setAdvancedMetadata(prev => ({ ...prev, betaFeature: e.target.checked }))}
                    className="w-4 h-4 text-orange-600 bg-gray-700 border-gray-600 rounded focus:ring-orange-500 focus:ring-2"
                  />
                  <div>
                    <label htmlFor="betaFeatureEdit" className="text-sm font-medium text-gray-300 cursor-pointer">
                      Beta Feature
                    </label>
                    <p className="text-xs text-gray-500">
                      Mark this feature as experimental or in beta testing
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <textarea
                  value={formData.metadata}
                  onChange={(e) => setFormData(prev => ({ ...prev, metadata: e.target.value }))}
                  placeholder={`{\n  "limitations": {\n    "1": { "maxMembers": 100 },\n    "2": { "maxMembers": 500 }\n  },\n  "dependencies": ["BASIC_MEMBER_MANAGEMENT"]\n}`}
                  className={`w-full px-3 py-2 bg-gray-800 border rounded-lg text-white placeholder-gray-400 focus:ring-2 transition-all h-32 resize-none font-mono text-sm ${metadataError ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-gray-700 focus:border-blue-500 focus:ring-blue-500/20'
                    }`}
                />
                {metadataError && (
                  <p className="text-xs text-red-400 mt-1">{metadataError}</p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Raw JSON configuration for feature limitations and settings
                </p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateFeatureMutation.isLoading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {updateFeatureMutation.isLoading ? 'Updating...' : 'Update Feature'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}