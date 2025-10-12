"use client"

import {
    AdvancedFeatureFilters,
    FeatureDefinition,
    FeatureRecommendation,
    FilterPreset,
    PlatformPlan,
    PlatformPlanFeature,
    RecommendationCriteria,
    SearchCriteria
} from '@/types/dragDrop';
import { useCallback, useMemo, useState } from 'react';

// Default search criteria
const defaultSearchCriteria: SearchCriteria = {
    query: '',
    fields: [
        { field: 'name', weight: 1.0, enabled: true },
        { field: 'description', weight: 0.8, enabled: true },
        { field: 'code', weight: 0.6, enabled: true },
        { field: 'category', weight: 0.4, enabled: true },
        { field: 'metadata', weight: 0.2, enabled: false },
    ],
    matchType: 'any',
    caseSensitive: false,
    useRegex: false,
};

// Default advanced filters
const defaultAdvancedFilters: AdvancedFeatureFilters = {
    categories: [],
    tiers: [],
    assignmentStatus: 'all',
    coreOnly: false,
    searchCriteria: defaultSearchCriteria,
};

// System filter presets
const systemPresets: FilterPreset[] = [
    {
        id: 'unassigned-features',
        name: 'Unassigned Features',
        description: 'Features not assigned to any plan',
        filters: {
            ...defaultAdvancedFilters,
            assignmentStatus: 'unassigned',
        },
        isDefault: false,
        isSystem: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        usageCount: 0,
    },
    {
        id: 'core-features',
        name: 'Core Features',
        description: 'Essential platform features',
        filters: {
            ...defaultAdvancedFilters,
            coreOnly: true,
        },
        isDefault: false,
        isSystem: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        usageCount: 0,
    },
    {
        id: 'high-tier-features',
        name: 'Premium Features',
        description: 'Features requiring tier 3 or higher',
        filters: {
            ...defaultAdvancedFilters,
            tiers: [3, 4, 5],
        },
        isDefault: false,
        isSystem: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        usageCount: 0,
    },
    {
        id: 'analytics-features',
        name: 'Analytics Features',
        description: 'All analytics and reporting features',
        filters: {
            ...defaultAdvancedFilters,
            categories: ['analytics'],
        },
        isDefault: false,
        isSystem: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        usageCount: 0,
    },
];

export interface UseAdvancedFiltersReturn {
    // Current filters
    filters: AdvancedFeatureFilters;
    setFilters: (filters: AdvancedFeatureFilters) => void;
    updateFilters: (updates: Partial<AdvancedFeatureFilters>) => void;
    resetFilters: () => void;

    // Filter presets
    presets: FilterPreset[];
    customPresets: FilterPreset[];
    systemPresets: FilterPreset[];
    savePreset: (name: string, description?: string) => void;
    loadPreset: (presetId: string) => void;
    deletePreset: (presetId: string) => void;
    updatePreset: (presetId: string, updates: Partial<FilterPreset>) => void;

    // Advanced search
    searchCriteria: SearchCriteria;
    updateSearchCriteria: (criteria: Partial<SearchCriteria>) => void;
    searchFeatures: (features: FeatureDefinition[]) => FeatureDefinition[];

    // Feature recommendations
    getRecommendations: (
        criteria: RecommendationCriteria,
        features: FeatureDefinition[],
        plans: PlatformPlan[],
        planFeatures: Record<string, PlatformPlanFeature[]>
    ) => FeatureRecommendation[];

    // Filter utilities
    applyFilters: (features: FeatureDefinition[], assignedPlans?: Record<string, PlatformPlan[]>) => FeatureDefinition[];
    getFilterStats: (features: FeatureDefinition[], assignedPlans?: Record<string, PlatformPlan[]>) => FilterStats;
    hasActiveFilters: boolean;
}

export interface FilterStats {
    total: number;
    filtered: number;
    categories: Record<string, number>;
    tiers: Record<number, number>;
    assignmentStats: {
        assigned: number;
        unassigned: number;
    };
    searchMatches: number;
}

export function useAdvancedFilters(
    initialFilters: AdvancedFeatureFilters = defaultAdvancedFilters
): UseAdvancedFiltersReturn {
    const [filters, setFilters] = useState<AdvancedFeatureFilters>(initialFilters);
    const [customPresets, setCustomPresets] = useState<FilterPreset[]>([]);

    // Update filters partially
    const updateFilters = useCallback((updates: Partial<AdvancedFeatureFilters>) => {
        setFilters(prev => ({ ...prev, ...updates }));
    }, []);

    // Reset filters to default
    const resetFilters = useCallback(() => {
        setFilters(defaultAdvancedFilters);
    }, []);

    // Search criteria helpers
    const searchCriteria = filters.searchCriteria;

    const updateSearchCriteria = useCallback((criteria: Partial<SearchCriteria>) => {
        updateFilters({
            searchCriteria: { ...searchCriteria, ...criteria }
        });
    }, [searchCriteria, updateFilters]);

    // Advanced search implementation
    const searchFeatures = useCallback((features: FeatureDefinition[]): FeatureDefinition[] => {
        if (!searchCriteria.query.trim()) {
            return features;
        }

        const query = searchCriteria.caseSensitive
            ? searchCriteria.query
            : searchCriteria.query.toLowerCase();

        let searchRegex: RegExp | null = null;
        if (searchCriteria.useRegex) {
            try {
                searchRegex = new RegExp(query, searchCriteria.caseSensitive ? 'g' : 'gi');
            } catch (e) {
                // Invalid regex, fall back to string search
                searchRegex = null;
            }
        }

        return features.map(feature => {
            let totalScore = 0;
            let matchCount = 0;

            // Calculate match score for each enabled field
            searchCriteria.fields.forEach(fieldConfig => {
                if (!fieldConfig.enabled) return;

                let fieldValue = '';
                switch (fieldConfig.field) {
                    case 'name':
                        fieldValue = feature.name;
                        break;
                    case 'description':
                        fieldValue = feature.description || '';
                        break;
                    case 'code':
                        fieldValue = feature.code;
                        break;
                    case 'category':
                        fieldValue = feature.category;
                        break;
                    case 'metadata':
                        fieldValue = JSON.stringify(feature.metadata || {});
                        break;
                }

                if (!searchCriteria.caseSensitive) {
                    fieldValue = fieldValue.toLowerCase();
                }

                let matches = false;
                if (searchRegex) {
                    matches = searchRegex.test(fieldValue);
                } else {
                    if (searchCriteria.matchType === 'exact') {
                        matches = fieldValue === query;
                    } else {
                        matches = fieldValue.includes(query);
                    }
                }

                if (matches) {
                    totalScore += fieldConfig.weight;
                    matchCount++;
                }
            });

            // Apply match type logic
            const hasMatch = searchCriteria.matchType === 'all'
                ? matchCount === searchCriteria.fields.filter(f => f.enabled).length
                : matchCount > 0;

            return {
                feature,
                score: totalScore,
                hasMatch
            };
        })
            .filter(result => result.hasMatch)
            .sort((a, b) => b.score - a.score)
            .map(result => result.feature);
    }, [searchCriteria]);

    // Apply all filters
    const applyFilters = useCallback((
        features: FeatureDefinition[],
        assignedPlans: Record<string, PlatformPlan[]> = {}
    ): FeatureDefinition[] => {
        let filtered = features;

        // Apply search first
        filtered = searchFeatures(filtered);

        // Apply other filters
        filtered = filtered.filter(feature => {
            // Category filter
            if (filters.categories.length > 0 && !filters.categories.includes(feature.category)) {
                return false;
            }

            // Tier filter
            if (filters.tiers.length > 0 && !filters.tiers.includes(feature.requiredPlanTier)) {
                return false;
            }

            // Core filter
            if (filters.coreOnly && !feature.isCore) {
                return false;
            }

            // Assignment status filter
            if (filters.assignmentStatus !== 'all') {
                const isAssigned = (assignedPlans[feature.id] || []).length > 0;
                if (filters.assignmentStatus === 'assigned' && !isAssigned) {
                    return false;
                }
                if (filters.assignmentStatus === 'unassigned' && isAssigned) {
                    return false;
                }
            }

            // Date range filter
            if (filters.dateRange) {
                const dateField = filters.dateRange.field === 'createdAt'
                    ? feature.createdAt
                    : feature.updatedAt;

                if (filters.dateRange.from && dateField < filters.dateRange.from) {
                    return false;
                }
                if (filters.dateRange.to && dateField > filters.dateRange.to) {
                    return false;
                }
            }

            return true;
        });

        return filtered;
    }, [filters, searchFeatures]);

    // Get filter statistics
    const getFilterStats = useCallback((
        features: FeatureDefinition[],
        assignedPlans: Record<string, PlatformPlan[]> = {}
    ): FilterStats => {
        const filtered = applyFilters(features, assignedPlans);
        const searchMatches = searchFeatures(features);

        const stats: FilterStats = {
            total: features.length,
            filtered: filtered.length,
            categories: {},
            tiers: {},
            assignmentStats: { assigned: 0, unassigned: 0 },
            searchMatches: searchMatches.length,
        };

        // Calculate category and tier distributions
        features.forEach(feature => {
            stats.categories[feature.category] = (stats.categories[feature.category] || 0) + 1;
            stats.tiers[feature.requiredPlanTier] = (stats.tiers[feature.requiredPlanTier] || 0) + 1;

            const isAssigned = (assignedPlans[feature.id] || []).length > 0;
            if (isAssigned) {
                stats.assignmentStats.assigned++;
            } else {
                stats.assignmentStats.unassigned++;
            }
        });

        return stats;
    }, [applyFilters, searchFeatures]);

    // Feature recommendation system
    const getRecommendations = useCallback((
        criteria: RecommendationCriteria,
        features: FeatureDefinition[],
        plans: PlatformPlan[],
        planFeatures: Record<string, PlatformPlanFeature[]>
    ): FeatureRecommendation[] => {
        const targetPlan = plans.find(p => p.id === criteria.planId);
        if (!targetPlan) return [];

        const currentFeatures = planFeatures[criteria.planId] || [];
        const currentFeatureIds = new Set(currentFeatures.map(pf => pf.featureId));

        // Filter features based on criteria
        const candidateFeatures = features.filter(feature => {
            // Exclude already assigned features unless specified
            if (!criteria.includeAssigned && currentFeatureIds.has(feature.id)) {
                return false;
            }

            // Exclude explicitly excluded features
            if (criteria.excludeFeatures?.includes(feature.id)) {
                return false;
            }

            // Filter by categories if specified
            if (criteria.categories && criteria.categories.length > 0) {
                if (!criteria.categories.includes(feature.category)) {
                    return false;
                }
            }

            // Check tier compatibility
            if (feature.requiredPlanTier > targetPlan.tier) {
                return false;
            }

            return true;
        });

        // Calculate recommendation scores
        const recommendations: FeatureRecommendation[] = candidateFeatures.map(feature => {
            const reasons = [];
            let score = 0;

            // Tier match scoring
            if (feature.requiredPlanTier === targetPlan.tier) {
                reasons.push({
                    type: 'tier_match' as const,
                    description: `Perfect tier match for ${targetPlan.name}`,
                    weight: 0.3,
                    confidence: 0.9
                });
                score += 30;
            } else if (feature.requiredPlanTier < targetPlan.tier) {
                const tierDiff = targetPlan.tier - feature.requiredPlanTier;
                const tierScore = Math.max(0, 20 - (tierDiff * 5));
                reasons.push({
                    type: 'tier_match' as const,
                    description: `Compatible with ${targetPlan.name} (tier ${targetPlan.tier})`,
                    weight: 0.2,
                    confidence: 0.7
                });
                score += tierScore;
            }

            // Category similarity scoring
            const sameCategoryFeatures = currentFeatures.filter(pf =>
                features.find(f => f.id === pf.featureId)?.category === feature.category
            );
            if (sameCategoryFeatures.length > 0) {
                reasons.push({
                    type: 'category_similarity' as const,
                    description: `Complements existing ${feature.category} features`,
                    weight: 0.25,
                    confidence: 0.8
                });
                score += 25;
            }

            // Core feature bonus
            if (feature.isCore) {
                reasons.push({
                    type: 'business_rule' as const,
                    description: 'Core feature essential for platform functionality',
                    weight: 0.2,
                    confidence: 0.95
                });
                score += 20;
            }

            // Usage pattern scoring (mock implementation)
            const usageScore = Math.random() * 15; // In real implementation, use actual usage data
            if (usageScore > 10) {
                reasons.push({
                    type: 'usage_pattern' as const,
                    description: 'Popular feature with high adoption rate',
                    weight: 0.15,
                    confidence: 0.6
                });
                score += usageScore;
            }

            return {
                featureId: feature.id,
                feature,
                score,
                reasons,
                planId: criteria.planId,
                plan: targetPlan
            };
        });

        // Filter by minimum score and sort
        return recommendations
            .filter(rec => rec.score >= criteria.minScore)
            .sort((a, b) => b.score - a.score)
            .slice(0, criteria.maxRecommendations);
    }, []);

    // Preset management
    const savePreset = useCallback((name: string, description?: string) => {
        const newPreset: FilterPreset = {
            id: `custom-${Date.now()}`,
            name,
            description,
            filters: { ...filters },
            isDefault: false,
            isSystem: false,
            createdAt: new Date(),
            updatedAt: new Date(),
            usageCount: 0,
        };

        setCustomPresets(prev => [...prev, newPreset]);
    }, [filters]);

    const loadPreset = useCallback((presetId: string) => {
        const preset = [...systemPresets, ...customPresets].find(p => p.id === presetId);
        if (preset) {
            setFilters(preset.filters);

            // Update usage count for custom presets
            if (!preset.isSystem) {
                setCustomPresets(prev => prev.map(p =>
                    p.id === presetId
                        ? { ...p, usageCount: p.usageCount + 1, updatedAt: new Date() }
                        : p
                ));
            }
        }
    }, [customPresets]);

    const deletePreset = useCallback((presetId: string) => {
        setCustomPresets(prev => prev.filter(p => p.id !== presetId));
    }, []);

    const updatePreset = useCallback((presetId: string, updates: Partial<FilterPreset>) => {
        setCustomPresets(prev => prev.map(p =>
            p.id === presetId
                ? { ...p, ...updates, updatedAt: new Date() }
                : p
        ));
    }, []);

    // Combined presets
    const presets = useMemo(() => [...systemPresets, ...customPresets], [customPresets]);

    // Check if any filters are active
    const hasActiveFilters = useMemo(() => {
        return (
            filters.categories.length > 0 ||
            filters.tiers.length > 0 ||
            filters.assignmentStatus !== 'all' ||
            filters.coreOnly ||
            filters.searchCriteria.query.trim().length > 0 ||
            !!filters.dateRange ||
            !!filters.usageStats ||
            !!filters.dependencies
        );
    }, [filters]);

    return {
        // Current filters
        filters,
        setFilters,
        updateFilters,
        resetFilters,

        // Filter presets
        presets,
        customPresets,
        systemPresets,
        savePreset,
        loadPreset,
        deletePreset,
        updatePreset,

        // Advanced search
        searchCriteria,
        updateSearchCriteria,
        searchFeatures,

        // Feature recommendations
        getRecommendations,

        // Filter utilities
        applyFilters,
        getFilterStats,
        hasActiveFilters,
    };
}