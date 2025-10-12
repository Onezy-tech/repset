import {
    AdvancedFeatureFilters,
    FeatureDefinition,
    FilterPreset,
    PlatformPlan,
    PlatformPlanFeature,
    SearchCriteria,
} from '@/types/dragDrop';
import { useCallback, useMemo, useState } from 'react';

export interface UseAdvancedFilteringProps {
    features: FeatureDefinition[];
    plans: PlatformPlan[];
    planFeatures: Record<string, PlatformPlanFeature[]>;
    onFiltersChange?: (filters: AdvancedFeatureFilters) => void;
}

export interface UseAdvancedFilteringReturn {
    // Current filters
    filters: AdvancedFeatureFilters;
    setFilters: (filters: AdvancedFeatureFilters) => void;
    updateFilters: (updates: Partial<AdvancedFeatureFilters>) => void;
    resetFilters: () => void;

    // Filtered results
    filteredFeatures: FeatureDefinition[];
    filterStats: FilterStats;

    // Search functionality
    searchCriteria: SearchCriteria;
    updateSearchCriteria: (criteria: Partial<SearchCriteria>) => void;
    performAdvancedSearch: (query: string, criteria?: Partial<SearchCriteria>) => FeatureDefinition[];

    // Filter presets
    presets: FilterPreset[];
    savePreset: (name: string, description?: string) => void;
    loadPreset: (presetId: string) => void;
    deletePreset: (presetId: string) => void;
    updatePreset: (presetId: string, updates: Partial<FilterPreset>) => void;

    // Utility functions
    hasActiveFilters: boolean;
    getFilterSummary: () => string;
    exportFilters: () => string;
    importFilters: (filtersJson: string) => boolean;
}

interface FilterStats {
    totalFeatures: number;
    filteredFeatures: number;
    categories: Record<string, number>;
    tiers: Record<number, number>;
    assignmentStats: {
        assigned: number;
        unassigned: number;
    };
    searchMatches: number;
}

const DEFAULT_SEARCH_CRITERIA: SearchCriteria = {
    query: '',
    fields: [
        { field: 'name', weight: 3, enabled: true },
        { field: 'description', weight: 2, enabled: true },
        { field: 'code', weight: 2, enabled: true },
        { field: 'category', weight: 1, enabled: true },
        { field: 'metadata', weight: 1, enabled: false },
    ],
    matchType: 'any',
    caseSensitive: false,
    useRegex: false,
};

const DEFAULT_FILTERS: AdvancedFeatureFilters = {
    categories: [],
    tiers: [],
    assignmentStatus: 'all',
    coreOnly: false,
    searchCriteria: DEFAULT_SEARCH_CRITERIA,
};

// System presets that are always available
const SYSTEM_PRESETS: FilterPreset[] = [
    {
        id: 'unassigned-features',
        name: 'Unassigned Features',
        description: 'Features not assigned to any plan',
        filters: {
            ...DEFAULT_FILTERS,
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
        description: 'Essential features that should be in all plans',
        filters: {
            ...DEFAULT_FILTERS,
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
            ...DEFAULT_FILTERS,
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
            ...DEFAULT_FILTERS,
            categories: ['analytics'],
        },
        isDefault: false,
        isSystem: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        usageCount: 0,
    },
];

export function useAdvancedFiltering({
    features,
    plans,
    planFeatures,
    onFiltersChange,
}: UseAdvancedFilteringProps): UseAdvancedFilteringReturn {
    // State
    const [filters, setFiltersState] = useState<AdvancedFeatureFilters>(DEFAULT_FILTERS);
    const [userPresets, setUserPresets] = useState<FilterPreset[]>([]);

    // Load presets from localStorage on mount
    useMemo(() => {
        try {
            const savedPresets = localStorage.getItem('feature-filter-presets');
            if (savedPresets) {
                const parsed = JSON.parse(savedPresets);
                setUserPresets(parsed);
            }
        } catch (error) {
            console.warn('Failed to load filter presets from localStorage:', error);
        }
    }, []);

    // Save presets to localStorage when they change
    const savePresetsToStorage = useCallback((presets: FilterPreset[]) => {
        try {
            localStorage.setItem('feature-filter-presets', JSON.stringify(presets));
        } catch (error) {
            console.warn('Failed to save filter presets to localStorage:', error);
        }
    }, []);

    // Combined presets (system + user)
    const presets = useMemo(() => {
        return [...SYSTEM_PRESETS, ...userPresets];
    }, [userPresets]);

    // Set filters with callback
    const setFilters = useCallback((newFilters: AdvancedFeatureFilters) => {
        setFiltersState(newFilters);
        onFiltersChange?.(newFilters);
    }, [onFiltersChange]);

    // Update filters partially
    const updateFilters = useCallback((updates: Partial<AdvancedFeatureFilters>) => {
        const newFilters = { ...filters, ...updates };
        setFilters(newFilters);
    }, [filters, setFilters]);

    // Reset filters
    const resetFilters = useCallback(() => {
        setFilters(DEFAULT_FILTERS);
    }, [setFilters]);

    // Search criteria shortcuts
    const searchCriteria = filters.searchCriteria;
    const updateSearchCriteria = useCallback((criteria: Partial<SearchCriteria>) => {
        updateFilters({
            searchCriteria: { ...searchCriteria, ...criteria },
        });
    }, [searchCriteria, updateFilters]);

    // Advanced search function
    const performAdvancedSearch = useCallback((
        query: string,
        criteria: Partial<SearchCriteria> = {}
    ): FeatureDefinition[] => {
        const searchCriteria = { ...filters.searchCriteria, ...criteria, query };

        if (!query.trim()) {
            return features;
        }

        const searchQuery = searchCriteria.caseSensitive ? query : query.toLowerCase();
        const isRegexSearch = searchCriteria.useRegex;
        let regex: RegExp | null = null;

        if (isRegexSearch) {
            try {
                regex = new RegExp(searchQuery, searchCriteria.caseSensitive ? 'g' : 'gi');
            } catch (error) {
                console.warn('Invalid regex pattern:', searchQuery);
                return [];
            }
        }

        return features.filter((feature) => {
            const matches: Array<{ field: string; score: number }> = [];

            searchCriteria.fields.forEach((fieldConfig) => {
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

                let isMatch = false;
                if (isRegexSearch && regex) {
                    isMatch = regex.test(fieldValue);
                } else {
                    isMatch = fieldValue.includes(searchQuery);
                }

                if (isMatch) {
                    matches.push({
                        field: fieldConfig.field,
                        score: fieldConfig.weight,
                    });
                }
            });

            // Apply match type logic
            if (searchCriteria.matchType === 'all') {
                const enabledFields = searchCriteria.fields.filter(f => f.enabled);
                return matches.length === enabledFields.length;
            } else if (searchCriteria.matchType === 'exact') {
                return matches.some(match => {
                    const fieldValue = getFieldValue(feature, match.field);
                    return searchCriteria.caseSensitive
                        ? fieldValue === query
                        : fieldValue.toLowerCase() === query.toLowerCase();
                });
            } else {
                // 'any' match type
                return matches.length > 0;
            }
        });
    }, [features, filters.searchCriteria]);

    // Helper function to get field value
    const getFieldValue = (feature: FeatureDefinition, field: string): string => {
        switch (field) {
            case 'name': return feature.name;
            case 'description': return feature.description || '';
            case 'code': return feature.code;
            case 'category': return feature.category;
            case 'metadata': return JSON.stringify(feature.metadata || {});
            default: return '';
        }
    };

    // Apply all filters to features
    const filteredFeatures = useMemo(() => {
        let result = features;

        // Apply search filter first
        if (filters.searchCriteria.query.trim()) {
            result = performAdvancedSearch(filters.searchCriteria.query, filters.searchCriteria);
        }

        // Apply other filters
        result = result.filter((feature) => {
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
                const assignedPlans = Object.values(planFeatures).flat()
                    .filter(pf => pf.featureId === feature.id);
                const isAssigned = assignedPlans.length > 0;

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
                const featureDate = new Date(dateField);

                if (filters.dateRange.from && featureDate < filters.dateRange.from) {
                    return false;
                }
                if (filters.dateRange.to && featureDate > filters.dateRange.to) {
                    return false;
                }
            }

            return true;
        });

        return result;
    }, [features, filters, planFeatures, performAdvancedSearch]);

    // Calculate filter statistics
    const filterStats = useMemo((): FilterStats => {
        const stats: FilterStats = {
            totalFeatures: features.length,
            filteredFeatures: filteredFeatures.length,
            categories: {},
            tiers: {},
            assignmentStats: {
                assigned: 0,
                unassigned: 0,
            },
            searchMatches: 0,
        };

        // Count features by category and tier
        features.forEach((feature) => {
            stats.categories[feature.category] = (stats.categories[feature.category] || 0) + 1;
            stats.tiers[feature.requiredPlanTier] = (stats.tiers[feature.requiredPlanTier] || 0) + 1;

            const assignedPlans = Object.values(planFeatures).flat()
                .filter(pf => pf.featureId === feature.id);
            if (assignedPlans.length > 0) {
                stats.assignmentStats.assigned++;
            } else {
                stats.assignmentStats.unassigned++;
            }
        });

        // Count search matches if there's a search query
        if (filters.searchCriteria.query.trim()) {
            stats.searchMatches = performAdvancedSearch(filters.searchCriteria.query).length;
        }

        return stats;
    }, [features, filteredFeatures, planFeatures, filters.searchCriteria, performAdvancedSearch]);

    // Check if any filters are active
    const hasActiveFilters = useMemo(() => {
        return (
            filters.categories.length > 0 ||
            filters.tiers.length > 0 ||
            filters.assignmentStatus !== 'all' ||
            filters.coreOnly ||
            filters.searchCriteria.query.trim().length > 0 ||
            filters.dateRange !== undefined ||
            filters.usageStats !== undefined ||
            filters.dependencies !== undefined ||
            Object.keys(filters.customFields || {}).length > 0
        );
    }, [filters]);

    // Get filter summary
    const getFilterSummary = useCallback((): string => {
        const parts: string[] = [];

        if (filters.searchCriteria.query.trim()) {
            parts.push(`Search: "${filters.searchCriteria.query}"`);
        }
        if (filters.categories.length > 0) {
            parts.push(`Categories: ${filters.categories.join(', ')}`);
        }
        if (filters.tiers.length > 0) {
            parts.push(`Tiers: ${filters.tiers.join(', ')}`);
        }
        if (filters.assignmentStatus !== 'all') {
            parts.push(`Status: ${filters.assignmentStatus}`);
        }
        if (filters.coreOnly) {
            parts.push('Core features only');
        }

        return parts.length > 0 ? parts.join(' | ') : 'No filters applied';
    }, [filters]);

    // Preset management
    const savePreset = useCallback((name: string, description?: string) => {
        const newPreset: FilterPreset = {
            id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name,
            description,
            filters: { ...filters },
            isDefault: false,
            isSystem: false,
            createdAt: new Date(),
            updatedAt: new Date(),
            usageCount: 0,
        };

        const updatedPresets = [...userPresets, newPreset];
        setUserPresets(updatedPresets);
        savePresetsToStorage(updatedPresets);
    }, [filters, userPresets, savePresetsToStorage]);

    const loadPreset = useCallback((presetId: string) => {
        const preset = presets.find(p => p.id === presetId);
        if (preset) {
            setFilters(preset.filters);

            // Update usage count for user presets
            if (!preset.isSystem) {
                const updatedPresets = userPresets.map(p =>
                    p.id === presetId
                        ? { ...p, usageCount: p.usageCount + 1, updatedAt: new Date() }
                        : p
                );
                setUserPresets(updatedPresets);
                savePresetsToStorage(updatedPresets);
            }
        }
    }, [presets, userPresets, setFilters, savePresetsToStorage]);

    const deletePreset = useCallback((presetId: string) => {
        const updatedPresets = userPresets.filter(p => p.id !== presetId);
        setUserPresets(updatedPresets);
        savePresetsToStorage(updatedPresets);
    }, [userPresets, savePresetsToStorage]);

    const updatePreset = useCallback((presetId: string, updates: Partial<FilterPreset>) => {
        const updatedPresets = userPresets.map(p =>
            p.id === presetId
                ? { ...p, ...updates, updatedAt: new Date() }
                : p
        );
        setUserPresets(updatedPresets);
        savePresetsToStorage(updatedPresets);
    }, [userPresets, savePresetsToStorage]);

    // Export/Import functionality
    const exportFilters = useCallback((): string => {
        return JSON.stringify({
            filters,
            presets: userPresets,
            exportedAt: new Date().toISOString(),
        }, null, 2);
    }, [filters, userPresets]);

    const importFilters = useCallback((filtersJson: string): boolean => {
        try {
            const data = JSON.parse(filtersJson);

            if (data.filters) {
                setFilters(data.filters);
            }

            if (data.presets && Array.isArray(data.presets)) {
                setUserPresets(data.presets);
                savePresetsToStorage(data.presets);
            }

            return true;
        } catch (error) {
            console.error('Failed to import filters:', error);
            return false;
        }
    }, [setFilters, savePresetsToStorage]);

    return {
        // Current filters
        filters,
        setFilters,
        updateFilters,
        resetFilters,

        // Filtered results
        filteredFeatures,
        filterStats,

        // Search functionality
        searchCriteria,
        updateSearchCriteria,
        performAdvancedSearch,

        // Filter presets
        presets,
        savePreset,
        loadPreset,
        deletePreset,
        updatePreset,

        // Utility functions
        hasActiveFilters,
        getFilterSummary,
        exportFilters,
        importFilters,
    };
}