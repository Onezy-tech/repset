import { AdvancedFeatureFilters, FeatureDefinition, FilterPreset } from '@/types/dragDrop';
import { useCallback, useMemo, useState } from 'react';

export interface UseAdvancedSearchProps {
    features: FeatureDefinition[];
    assignedPlans?: Record<string, any[]>;
    onFiltersChange?: (filters: AdvancedFeatureFilters) => void;
}

export interface UseAdvancedSearchReturn {
    // Current filters
    filters: AdvancedFeatureFilters;
    setFilters: (filters: AdvancedFeatureFilters) => void;
    updateFilters: (updates: Partial<AdvancedFeatureFilters>) => void;

    // Filtered results
    filteredFeatures: FeatureDefinition[];
    searchResults: SearchResult[];

    // Search statistics
    totalFeatures: number;
    filteredCount: number;
    searchStats: SearchStats;

    // Filter presets
    presets: FilterPreset[];
    savePreset: (preset: Omit<FilterPreset, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>) => void;
    updatePreset: (id: string, updates: Partial<FilterPreset>) => void;
    deletePreset: (id: string) => void;
    applyPreset: (preset: FilterPreset) => void;

    // Search functions
    performSearch: (query: string) => void;
    clearSearch: () => void;
    resetFilters: () => void;

    // Validation
    validateFilters: (filters: AdvancedFeatureFilters) => ValidationResult;
}

interface SearchResult {
    feature: FeatureDefinition;
    score: number;
    matches: SearchMatch[];
    relevance: number;
}

interface SearchMatch {
    field: string;
    value: string;
    matchedText: string;
    score: number;
}

interface SearchStats {
    totalMatches: number;
    fieldMatches: Record<string, number>;
    averageScore: number;
    topCategories: Array<{ category: string; count: number }>;
}

interface ValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
}

const DEFAULT_FILTERS: AdvancedFeatureFilters = {
    categories: [],
    tiers: [],
    assignmentStatus: 'all',
    coreOnly: false,
    searchCriteria: {
        query: '',
        fields: [
            { field: 'name', weight: 1.0, enabled: true },
            { field: 'description', weight: 0.8, enabled: true },
            { field: 'code', weight: 0.9, enabled: true },
            { field: 'category', weight: 0.7, enabled: true },
            { field: 'metadata', weight: 0.5, enabled: false },
        ],
        matchType: 'any',
        caseSensitive: false,
        useRegex: false,
    },
};

export function useAdvancedSearch({
    features,
    assignedPlans = {},
    onFiltersChange,
}: UseAdvancedSearchProps): UseAdvancedSearchReturn {
    const [filters, setFiltersState] = useState<AdvancedFeatureFilters>(DEFAULT_FILTERS);
    const [presets, setPresets] = useState<FilterPreset[]>([]);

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

    // Perform advanced search
    const performAdvancedSearch = useCallback((
        features: FeatureDefinition[],
        searchCriteria: AdvancedFeatureFilters['searchCriteria']
    ): SearchResult[] => {
        if (!searchCriteria.query.trim()) {
            return features.map(feature => ({
                feature,
                score: 1.0,
                matches: [],
                relevance: 1.0,
            }));
        }

        const query = searchCriteria.caseSensitive
            ? searchCriteria.query
            : searchCriteria.query.toLowerCase();

        const enabledFields = searchCriteria.fields.filter(f => f.enabled);
        const results: SearchResult[] = [];

        for (const feature of features) {
            const matches: SearchMatch[] = [];
            let totalScore = 0;
            let totalWeight = 0;

            for (const field of enabledFields) {
                const fieldValue = getFieldValue(feature, field.field);
                if (!fieldValue) continue;

                const searchValue = searchCriteria.caseSensitive
                    ? fieldValue
                    : fieldValue.toLowerCase();

                let matchScore = 0;
                let matchedText = '';

                if (searchCriteria.useRegex) {
                    try {
                        const regex = new RegExp(query, searchCriteria.caseSensitive ? 'g' : 'gi');
                        const matches = searchValue.match(regex);
                        if (matches) {
                            matchScore = Math.min(1.0, matches.length * 0.3);
                            matchedText = matches.join(', ');
                        }
                    } catch (error) {
                        // Invalid regex, fall back to simple search
                        if (searchValue.includes(query)) {
                            matchScore = 0.8;
                            matchedText = query;
                        }
                    }
                } else {
                    // Simple text search
                    const terms = query.split(/\s+/).filter(term => term.length > 0);

                    if (searchCriteria.matchType === 'exact') {
                        if (searchValue === query) {
                            matchScore = 1.0;
                            matchedText = query;
                        }
                    } else if (searchCriteria.matchType === 'all') {
                        const matchedTerms = terms.filter(term => searchValue.includes(term));
                        if (matchedTerms.length === terms.length) {
                            matchScore = 0.9;
                            matchedText = matchedTerms.join(', ');
                        }
                    } else { // 'any'
                        const matchedTerms = terms.filter(term => searchValue.includes(term));
                        if (matchedTerms.length > 0) {
                            matchScore = (matchedTerms.length / terms.length) * 0.8;
                            matchedText = matchedTerms.join(', ');
                        }
                    }
                }

                if (matchScore > 0) {
                    matches.push({
                        field: field.field,
                        value: fieldValue,
                        matchedText,
                        score: matchScore,
                    });

                    totalScore += matchScore * field.weight;
                    totalWeight += field.weight;
                }
            }

            if (matches.length > 0) {
                const finalScore = totalWeight > 0 ? totalScore / totalWeight : 0;
                results.push({
                    feature,
                    score: finalScore,
                    matches,
                    relevance: finalScore,
                });
            }
        }

        return results.sort((a, b) => b.score - a.score);
    }, []);

    // Apply basic filters
    const applyBasicFilters = useCallback((
        features: FeatureDefinition[],
        filters: AdvancedFeatureFilters
    ): FeatureDefinition[] => {
        return features.filter(feature => {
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
                const isAssigned = Object.values(assignedPlans).some(planFeatures =>
                    planFeatures.some((pf: any) => pf.featureId === feature.id)
                );

                if (filters.assignmentStatus === 'assigned' && !isAssigned) {
                    return false;
                }
                if (filters.assignmentStatus === 'unassigned' && isAssigned) {
                    return false;
                }
            }

            return true;
        });
    }, [assignedPlans]);

    // Get filtered features
    const filteredFeatures = useMemo(() => {
        return applyBasicFilters(features, filters);
    }, [features, filters, applyBasicFilters]);

    // Get search results
    const searchResults = useMemo(() => {
        return performAdvancedSearch(filteredFeatures, filters.searchCriteria);
    }, [filteredFeatures, filters.searchCriteria, performAdvancedSearch]);

    // Calculate search statistics
    const searchStats = useMemo((): SearchStats => {
        const stats: SearchStats = {
            totalMatches: searchResults.length,
            fieldMatches: {},
            averageScore: 0,
            topCategories: [],
        };

        if (searchResults.length === 0) return stats;

        // Calculate field matches
        searchResults.forEach(result => {
            result.matches.forEach(match => {
                stats.fieldMatches[match.field] = (stats.fieldMatches[match.field] || 0) + 1;
            });
        });

        // Calculate average score
        stats.averageScore = searchResults.reduce((sum, result) => sum + result.score, 0) / searchResults.length;

        // Calculate top categories
        const categoryCount: Record<string, number> = {};
        searchResults.forEach(result => {
            categoryCount[result.feature.category] = (categoryCount[result.feature.category] || 0) + 1;
        });

        stats.topCategories = Object.entries(categoryCount)
            .map(([category, count]) => ({ category, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);

        return stats;
    }, [searchResults]);

    // Preset management
    const savePreset = useCallback((preset: Omit<FilterPreset, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>) => {
        const newPreset: FilterPreset = {
            ...preset,
            id: `preset_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            createdAt: new Date(),
            updatedAt: new Date(),
            usageCount: 0,
        };

        setPresets(prev => [...prev, newPreset]);
    }, []);

    const updatePreset = useCallback((id: string, updates: Partial<FilterPreset>) => {
        setPresets(prev => prev.map(preset =>
            preset.id === id
                ? { ...preset, ...updates, updatedAt: new Date() }
                : preset
        ));
    }, []);

    const deletePreset = useCallback((id: string) => {
        setPresets(prev => prev.filter(preset => preset.id !== id));
    }, []);

    const applyPreset = useCallback((preset: FilterPreset) => {
        setFilters(preset.filters);
        updatePreset(preset.id, { usageCount: preset.usageCount + 1 });
    }, [setFilters, updatePreset]);

    // Search functions
    const performSearch = useCallback((query: string) => {
        updateFilters({
            searchCriteria: {
                ...filters.searchCriteria,
                query,
            },
        });
    }, [filters.searchCriteria, updateFilters]);

    const clearSearch = useCallback(() => {
        updateFilters({
            searchCriteria: {
                ...filters.searchCriteria,
                query: '',
            },
        });
    }, [filters.searchCriteria, updateFilters]);

    const resetFilters = useCallback(() => {
        setFilters(DEFAULT_FILTERS);
    }, [setFilters]);

    // Validate filters
    const validateFilters = useCallback((filters: AdvancedFeatureFilters): ValidationResult => {
        const errors: string[] = [];
        const warnings: string[] = [];

        // Validate search criteria
        if (filters.searchCriteria.useRegex && filters.searchCriteria.query) {
            try {
                new RegExp(filters.searchCriteria.query);
            } catch (error) {
                errors.push('Invalid regular expression syntax');
            }
        }

        // Check if any search fields are enabled
        if (!filters.searchCriteria.fields.some(f => f.enabled)) {
            warnings.push('No search fields are enabled');
        }

        // Check for overly restrictive filters
        if (filters.categories.length > 0 && filters.tiers.length > 0 && filters.coreOnly) {
            warnings.push('Filters may be too restrictive');
        }

        return {
            isValid: errors.length === 0,
            errors,
            warnings,
        };
    }, []);

    return {
        // Current filters
        filters,
        setFilters,
        updateFilters,

        // Filtered results
        filteredFeatures,
        searchResults,

        // Search statistics
        totalFeatures: features.length,
        filteredCount: filteredFeatures.length,
        searchStats,

        // Filter presets
        presets,
        savePreset,
        updatePreset,
        deletePreset,
        applyPreset,

        // Search functions
        performSearch,
        clearSearch,
        resetFilters,

        // Validation
        validateFilters,
    };
}

// Helper function to get field value from feature
function getFieldValue(feature: FeatureDefinition, field: string): string {
    switch (field) {
        case 'name':
            return feature.name || '';
        case 'description':
            return feature.description || '';
        case 'code':
            return feature.code || '';
        case 'category':
            return feature.category || '';
        case 'metadata':
            return feature.metadata ? JSON.stringify(feature.metadata) : '';
        default:
            return '';
    }
}