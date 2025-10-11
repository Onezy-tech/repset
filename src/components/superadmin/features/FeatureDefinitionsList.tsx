'use client';

import { api } from '@/trpc';
import { motion } from 'framer-motion';
import { useState } from 'react';
import EditFeatureModal from './EditFeatureModal';

interface FeatureDefinitionsListProps {
  onCreateFeature: () => void;
}

export default function FeatureDefinitionsList({ onCreateFeature }: FeatureDefinitionsListProps) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [editingFeature, setEditingFeature] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch all feature definitions
  const {
    data: featuresResponse,
    isLoading,
    error,
    refetch
  } = api.superAdmin.features.getAllFeatureDefinitions.useQuery();

  const features = featuresResponse?.data || [];

  // Delete feature mutation
  const deleteFeatureMutation = api.superAdmin.features.deleteFeatureDefinition.useMutation({
    onSuccess: () => {
      refetch();
    }
  });

  // Group features by category
  const groupedFeatures = features.reduce((acc, feature) => {
    if (!acc[feature.category]) {
      acc[feature.category] = [];
    }
    acc[feature.category]?.push(feature);
    return acc;
  }, {} as Record<string, any[]>);

  const categories = Object.keys(groupedFeatures).sort();

  // Filter features based on search and category
  const filteredFeatures = features.filter(feature => {
    const matchesSearch = feature.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      feature.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      feature.description?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = selectedCategory === 'all' || feature.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const handleDeleteFeature = async (featureId: string, featureName: string) => {
    if (confirm(`Are you sure you want to delete the feature "${featureName}"? This action cannot be undone.`)) {
      try {
        await deleteFeatureMutation.mutateAsync({ id: featureId });
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to delete feature:', error);
      }
    }
  };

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
      'core': 'bg-green-500/10 text-green-400 border-green-500/20',
      'analytics': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      'staff': 'bg-purple-500/10 text-purple-400 border-purple-500/20',
      'communication': 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
      'advanced': 'bg-red-500/10 text-red-400 border-red-500/20',
      'support': 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
    };
    return colorMap[category] || 'bg-gray-500/10 text-gray-400 border-gray-500/20';
  };

  const getTierBadgeColor = (tier: number) => {
    const colorMap: Record<number, string> = {
      1: 'bg-green-500/10 text-green-400',
      2: 'bg-blue-500/10 text-blue-400',
      3: 'bg-purple-500/10 text-purple-400'
    };
    return colorMap[tier] || 'bg-gray-500/10 text-gray-400';
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-gray-800/30 rounded-xl p-6 animate-pulse">
            <div className="h-6 bg-gray-700 rounded w-1/4 mb-3"></div>
            <div className="h-4 bg-gray-700 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-gray-700 rounded w-1/2"></div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <i className="ri-error-warning-line text-red-400 text-4xl mb-4"></i>
        <h3 className="text-lg font-semibold text-red-400 mb-2">Failed to Load Features</h3>
        <p className="text-gray-400 mb-4">Unable to fetch feature definitions</p>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <i className="ri-search-line absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
            <input
              type="text"
              placeholder="Search features..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
          >
            <option value="all">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </option>
            ))}
          </select>

          <button
            onClick={onCreateFeature}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <i className="ri-add-line"></i>
            New Feature
          </button>
        </div>
      </div>

      {/* Features List */}
      {filteredFeatures.length === 0 ? (
        <div className="text-center py-12">
          <i className="ri-function-line text-gray-600 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-gray-300 mb-2">No Features Found</h3>
          <p className="text-gray-500">
            {searchTerm || selectedCategory !== 'all' ? 'Try adjusting your search or filter criteria' : 'Get started by creating your first feature'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {filteredFeatures.map((feature, index) => (
            <motion.div
              key={feature.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ y: -2, transition: { duration: 0.2 } }}
              className="bg-gradient-to-br from-gray-800/40 via-gray-800/30 to-gray-900/40 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-gray-700/50 hover:border-gray-600/70 transition-all duration-300 shadow-lg hover:shadow-xl flex flex-col h-full"
            >
              {/* Feature Header */}
              <div className="flex items-start justify-between mb-4 gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center ${getCategoryColor(feature.category)} border shadow-lg flex-shrink-0`}>
                    <i className={`${getCategoryIcon(feature.category)} text-base sm:text-lg`}></i>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base sm:text-lg font-bold text-white mb-1 line-clamp-2 leading-tight">{feature.name}</h3>
                    <code className="text-xs text-gray-400 font-mono bg-gray-900/50 px-2 py-1 rounded break-all">{feature.code}</code>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 items-end flex-shrink-0">
                  {feature.isCore && (
                    <span className="px-2 py-0.5 bg-gradient-to-r from-emerald-500/20 to-green-500/20 text-emerald-400 rounded-full text-xs font-semibold border border-emerald-500/30 shadow-sm whitespace-nowrap">
                      ✨ Core
                    </span>
                  )}
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shadow-sm ${getTierBadgeColor(feature.requiredPlanTier)} border whitespace-nowrap`}>
                    Tier {feature.requiredPlanTier}+
                  </span>
                </div>
              </div>

              {/* Feature Description */}
              <div className="mb-4 flex-1">
                <p className="text-gray-300 text-sm leading-relaxed line-clamp-3">
                  {feature.description || 'No description provided for this feature.'}
                </p>
              </div>

              {/* Feature Stats Row */}
              <div className="flex items-center justify-between mb-4 p-3 bg-gray-900/30 rounded-xl border border-gray-700/30">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-2 h-2 bg-blue-400 rounded-full flex-shrink-0"></div>
                  <span className="text-xs text-gray-400 truncate">
                    {feature.platformPlanFeatures?.length || 0} plan{(feature.platformPlanFeatures?.length || 0) !== 1 ? 's' : ''}
                  </span>
                </div>
                <span className={`px-2 py-1 rounded-md text-xs font-medium ${getCategoryColor(feature.category)} capitalize flex-shrink-0`}>
                  {feature.category}
                </span>
              </div>

              {/* Feature Metadata Preview */}
              {feature.metadata && Object.keys(feature.metadata).length > 0 && (
                <div className="mb-4">
                  <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <i className="ri-settings-3-line text-indigo-400 text-sm flex-shrink-0"></i>
                      <span className="text-xs font-medium text-indigo-300 uppercase tracking-wide truncate">Configuration</span>
                    </div>
                    <div className="text-xs text-indigo-200/80">
                      {Object.keys(feature.metadata).length} setting{Object.keys(feature.metadata).length !== 1 ? 's' : ''} configured
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center gap-2 sm:gap-3 pt-2 mt-auto">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setEditingFeature(feature)}
                  className="flex-1 px-3 sm:px-4 py-2.5 bg-gradient-to-r from-blue-600/20 to-indigo-600/20 hover:from-blue-600/30 hover:to-indigo-600/30 text-blue-300 hover:text-blue-200 rounded-xl transition-all duration-200 text-sm font-medium flex items-center justify-center gap-2 border border-blue-500/20 min-w-0"
                >
                  <i className="ri-edit-line text-sm flex-shrink-0"></i>
                  <span className="hidden sm:inline">Edit</span>
                </motion.button>

                {!feature.isCore && (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleDeleteFeature(feature.id, feature.name)}
                    disabled={deleteFeatureMutation.isLoading}
                    className="px-3 sm:px-4 py-2.5 bg-gradient-to-r from-red-600/20 to-rose-600/20 hover:from-red-600/30 hover:to-rose-600/30 text-red-300 hover:text-red-200 rounded-xl transition-all duration-200 text-sm font-medium disabled:opacity-50 border border-red-500/20 flex items-center justify-center flex-shrink-0"
                  >
                    {deleteFeatureMutation.isLoading ? (
                      <div className="animate-spin w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full"></div>
                    ) : (
                      <i className="ri-delete-bin-line text-sm"></i>
                    )}
                  </motion.button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Edit Feature Modal */}
      {editingFeature && (
        <EditFeatureModal
          isOpen={!!editingFeature}
          feature={editingFeature}
          onClose={() => setEditingFeature(null)}
          onSuccess={() => {
            setEditingFeature(null);
            refetch();
          }}
        />
      )}
    </div>
  );
}