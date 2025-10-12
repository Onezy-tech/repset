"use client"

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { FeatureDefinition, FeatureFilters, PlatformPlan } from '@/types/dragDrop';
import { Filter, RotateCcw, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

export interface FilterPanelProps {
    features: FeatureDefinition[];
    plans?: PlatformPlan[];
    filters: FeatureFilters;
    onFiltersChange: (filters: FeatureFilters) => void;
    searchTerm: string;
    onSearchChange: (term: string) => void;
    onClose?: () => void;
    className?: string;
    assignedPlans?: Record<string, PlatformPlan[]>;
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
}

export function FilterPanel({
    features,
    plans = [],
    filters,
    onFiltersChange,
    searchTerm,
    onSearchChange,
    onClose,
    className,
    assignedPlans = {},
}: FilterPanelProps) {
    // Debounced search state
    const [localSearchTerm, setLocalSearchTerm] = useState(searchTerm);

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            onSearchChange(localSearchTerm);
        }, 300);

        return () => clearTimeout(timer);
    }, [localSearchTerm, onSearchChange]);

    // Update local search when external search changes
    useEffect(() => {
        setLocalSearchTerm(searchTerm);
    }, [searchTerm]);

    // Calculate filter statistics
    const filterStats = useMemo((): FilterStats => {
        const stats: FilterStats = {
            totalFeatures: features.length,
            filteredFeatures: 0,
            categories: {},
            tiers: {},
            assignmentStats: {
                assigned: 0,
                unassigned: 0,
            },
        };

        // Count features by category and tier
        features.forEach((feature) => {
            // Category counts
            stats.categories[feature.category] = (stats.categories[feature.category] || 0) + 1;

            // Tier counts
            stats.tiers[feature.requiredPlanTier] = (stats.tiers[feature.requiredPlanTier] || 0) + 1;

            // Assignment counts
            const isAssigned = (assignedPlans[feature.id] || []).length > 0;
            if (isAssigned) {
                stats.assignmentStats.assigned++;
            } else {
                stats.assignmentStats.unassigned++;
            }
        });

        // Calculate filtered count
        stats.filteredFeatures = features.filter((feature) => {
            // Search filter
            if (searchTerm) {
                const searchLower = searchTerm.toLowerCase();
                const matchesSearch =
                    feature.name.toLowerCase().includes(searchLower) ||
                    feature.description?.toLowerCase().includes(searchLower) ||
                    feature.code.toLowerCase().includes(searchLower) ||
                    feature.category.toLowerCase().includes(searchLower);

                if (!matchesSearch) return false;
            }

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

            return true;
        }).length;

        return stats;
    }, [features, filters, searchTerm, assignedPlans]);

    // Get available categories and tiers
    const availableCategories = useMemo(() => {
        return Object.keys(filterStats.categories).sort();
    }, [filterStats.categories]);

    const availableTiers = useMemo(() => {
        return Object.keys(filterStats.tiers).map(Number).sort((a, b) => a - b);
    }, [filterStats.tiers]);

    // Handle filter changes
    const handleCategoryChange = (category: string, checked: boolean) => {
        const newCategories = checked
            ? [...filters.categories, category]
            : filters.categories.filter(c => c !== category);

        onFiltersChange({
            ...filters,
            categories: newCategories,
        });
    };

    const handleTierChange = (tier: number, checked: boolean) => {
        const newTiers = checked
            ? [...filters.tiers, tier]
            : filters.tiers.filter(t => t !== tier);

        onFiltersChange({
            ...filters,
            tiers: newTiers,
        });
    };

    const handleAssignmentStatusChange = (status: 'all' | 'assigned' | 'unassigned') => {
        onFiltersChange({
            ...filters,
            assignmentStatus: status,
        });
    };

    const handleCoreOnlyChange = (checked: boolean) => {
        onFiltersChange({
            ...filters,
            coreOnly: checked,
        });
    };

    // Reset all filters
    const resetFilters = () => {
        onFiltersChange({
            categories: [],
            tiers: [],
            assignmentStatus: 'all',
            coreOnly: false,
        });
        setLocalSearchTerm('');
    };

    // Check if any filters are active
    const hasActiveFilters =
        filters.categories.length > 0 ||
        filters.tiers.length > 0 ||
        filters.assignmentStatus !== 'all' ||
        filters.coreOnly ||
        searchTerm.length > 0;

    // Get category color
    const getCategoryColor = (category: string) => {
        const colors = {
            core: 'text-blue-400',
            analytics: 'text-purple-400',
            staff: 'text-green-400',
            communication: 'text-orange-400',
            advanced: 'text-red-400',
            support: 'text-yellow-400',
        };
        return colors[category as keyof typeof colors] || 'text-gray-400';
    };

    return (
        <Card className={cn('w-full h-full bg-gray-800/50 backdrop-blur-sm border-gray-700', className)}>
            <CardHeader className="flex pb-4">
                <div className="flex w-full items-center justify-between">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2 text-white">
                        <Filter className="h-5 w-5 text-primary" />
                        Filters
                    </CardTitle>
                    <div className="flex items-center gap-2">
                        {hasActiveFilters && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={resetFilters}
                                className="h-8 px-2 hover:bg-gray-700 transition-colors text-gray-400 hover:text-white"
                            >
                                <RotateCcw className="h-4 w-4" />
                            </Button>
                        )}
                        {onClose && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={onClose}
                                className="h-8 w-8 p-0 hover:bg-gray-700 transition-colors text-gray-400 hover:text-white"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                </div>

                {/* Enhanced Filter Stats */}
                <div className="flex w-fit items-center justify-between">
                    <div className="text-sm text-gray-400">
                        <span className="font-medium text-white">{filterStats.filteredFeatures}</span> of <span className="font-medium text-white">{filterStats.totalFeatures}</span> features
                    </div>
                    {hasActiveFilters && (
                        <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/30">
                            {Object.values(filters).filter(v => Array.isArray(v) ? v.length > 0 : v !== 'all' && v !== false).length} active
                        </Badge>
                    )}
                </div>
            </CardHeader>

            <CardContent className="w-full">
                <div className="h-full overflow-y-auto space-y-6">
                    {/* Search */}
                    <div className='flex w-full justify-between gap-5' >
                        <div className="space-y-2">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Search features..."
                                    value={localSearchTerm}
                                    onChange={(e) => setLocalSearchTerm(e.target.value)}
                                    className="pl-10 bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-primary"
                                />
                            </div>
                        </div>

                        {/* Assignment Status */}
                        <div className="space-y-3">
                            <Select
                                value={filters.assignmentStatus}
                                onValueChange={(value) => handleAssignmentStatusChange(value as any)}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All Features ({filterStats.totalFeatures})
                                    </SelectItem>
                                    <SelectItem value="assigned">
                                        Assigned ({filterStats.assignmentStats.assigned})
                                    </SelectItem>
                                    <SelectItem value="unassigned">
                                        Unassigned ({filterStats.assignmentStats.unassigned})
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>


                    {/* Categories */}
                    <div className="space-y-3">
                        <Label className="text-sm font-medium">Categories</Label>
                        <div className="space-y-2 grid grid-cols-6">
                            {availableCategories.map((category) => (
                                <div key={category} className="flex items-center">
                                    <Checkbox
                                        id={`category-${category}`}
                                        checked={filters.categories.includes(category)}
                                        onCheckedChange={(checked) => handleCategoryChange(category, !!checked)}
                                        className='border border-white'
                                    />
                                    <Badge variant="outline" className="text-xs">
                                        {filterStats.categories[category]}
                                    </Badge>
                                    <Label
                                        htmlFor={`category-${category}`}
                                        className={cn(
                                            'text-sm capitalize flex-1 cursor-pointer',
                                            getCategoryColor(category)
                                        )}
                                    >
                                        {category}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </div>


                    {/* Tiers */}
                    <div className="flex gap-5 items-center">
                        <Label className="text-sm font-medium">Plan Tiers</Label>
                        <div className="grid grid-cols-3">
                            {availableTiers.map((tier) => (
                                <div key={tier} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={`tier-${tier}`}
                                        checked={filters.tiers.includes(tier)}
                                        onCheckedChange={(checked) => handleTierChange(tier, !!checked)}
                                        className='border border-white'
                                    />
                                    <Label
                                        htmlFor={`tier-${tier}`}
                                        className="text-sm flex-1 cursor-pointer"
                                    >
                                        Tier {tier}
                                    </Label>
                                    <Badge variant="outline" className="text-xs">
                                        {filterStats.tiers[tier]}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Core Features */}
                    <div className="flex items-center justify-center space-y-3">
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="core-only"
                                checked={filters.coreOnly}
                                onCheckedChange={handleCoreOnlyChange}
                                className='border border-white'
                            />
                            <Label htmlFor="core-only" className="text-sm font-medium">
                                Core Features Only
                            </Label>
                        </div>
                    </div>

                    {/* Active Filters Summary */}
                    {hasActiveFilters && (
                        <>
                            <Separator />
                            <div className="space-y-3">
                                <Label className="text-sm font-medium">Active Filters</Label>
                                <div className="flex flex-wrap gap-2">
                                    {searchTerm && (
                                        <Badge variant="secondary" className="text-xs">
                                            Search: "{searchTerm}"
                                        </Badge>
                                    )}
                                    {filters.categories.map((category) => (
                                        <Badge key={category} variant="secondary" className="text-xs">
                                            {category}
                                        </Badge>
                                    ))}
                                    {filters.tiers.map((tier) => (
                                        <Badge key={tier} variant="secondary" className="text-xs">
                                            Tier {tier}
                                        </Badge>
                                    ))}
                                    {filters.assignmentStatus !== 'all' && (
                                        <Badge variant="secondary" className="text-xs">
                                            {filters.assignmentStatus}
                                        </Badge>
                                    )}
                                    {filters.coreOnly && (
                                        <Badge variant="secondary" className="text-xs">
                                            Core Only
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}