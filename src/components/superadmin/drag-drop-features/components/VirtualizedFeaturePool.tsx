'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { FeatureDefinition, FeatureFilters, PlatformPlan } from '@/types/dragDrop';
import { CheckSquare, ChevronDown, ChevronRight, Filter, Grid, List, Search, Square } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import AutoSizer from 'react-virtualized-auto-sizer';
import { ListChildComponentProps, VariableSizeList } from 'react-window';
import { FeatureCard } from './FeatureCard';

export interface VirtualizedFeaturePoolProps {
    features: FeatureDefinition[];
    selectedFeatures: string[];
    onFeatureSelect: (featureId: string) => void;
    onFeatureEdit?: (feature: FeatureDefinition) => void;
    onFeatureRemove?: (feature: FeatureDefinition) => void;
    filters: FeatureFilters;
    searchTerm: string;
    onSearchChange: (term: string) => void;
    onFiltersChange: (filters: FeatureFilters) => void;
    assignedPlans?: Record<string, PlatformPlan[]>;
    showFilters?: boolean;
    onToggleFilters?: () => void;
    viewMode?: 'grid' | 'list';
    onViewModeChange?: (mode: 'grid' | 'list') => void;
    enableBulkSelect?: boolean;
    onBulkSelectAll?: () => void;
    onBulkSelectNone?: () => void;
    className?: string;
    // Virtualization specific props
    itemHeight?: number;
    overscanCount?: number;
    enableVirtualization?: boolean;
}

interface CategorySection {
    category: string;
    features: FeatureDefinition[];
    count: number;
    isExpanded: boolean;
}

interface VirtualListItem {
    type: 'category-header' | 'feature';
    category?: string;
    feature?: FeatureDefinition;
    isExpanded?: boolean;
    index: number;
}

// Default item heights
const CATEGORY_HEADER_HEIGHT = 48;
const FEATURE_ITEM_HEIGHT = 120; // Approximate height for feature cards
const GRID_COLUMNS = 3; // Number of columns in grid view

export function VirtualizedFeaturePool({
    features,
    selectedFeatures,
    onFeatureSelect,
    onFeatureEdit,
    onFeatureRemove,
    filters,
    searchTerm,
    onSearchChange,
    onFiltersChange,
    assignedPlans = {},
    showFilters = false,
    onToggleFilters,
    viewMode = 'grid',
    onViewModeChange,
    enableBulkSelect = true,
    onBulkSelectAll,
    onBulkSelectNone,
    className,
    itemHeight = FEATURE_ITEM_HEIGHT,
    overscanCount = 5,
    enableVirtualization = true,
}: VirtualizedFeaturePoolProps) {
    // State for expanded categories
    const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
        core: true,
        analytics: true,
        staff: true,
        communication: true,
        advanced: true,
        support: true,
    });

    const listRef = useRef<VariableSizeList>(null);

    // Filter and categorize features
    const categorizedFeatures = useMemo(() => {
        // Apply filters
        const filteredFeatures = features.filter((feature) => {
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
        });

        // Group by category
        const categories = filteredFeatures.reduce((acc, feature) => {
            if (!acc[feature.category]) {
                acc[feature.category] = [];
            }
            acc[feature.category]!.push(feature);
            return acc;
        }, {} as Record<string, FeatureDefinition[]>);

        // Convert to CategorySection array
        return Object.entries(categories).map(([category, categoryFeatures]) => ({
            category,
            features: categoryFeatures.sort((a, b) => a.name.localeCompare(b.name)),
            count: categoryFeatures.length,
            isExpanded: expandedCategories[category] ?? true,
        })).sort((a, b) => {
            // Sort categories by priority
            const categoryOrder = ['core', 'analytics', 'staff', 'communication', 'advanced', 'support'];
            const aIndex = categoryOrder.indexOf(a.category);
            const bIndex = categoryOrder.indexOf(b.category);
            return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
        });
    }, [features, searchTerm, filters, assignedPlans, expandedCategories]);

    // Create virtual list items
    const virtualListItems = useMemo(() => {
        const items: VirtualListItem[] = [];
        let index = 0;

        categorizedFeatures.forEach((categorySection) => {
            // Add category header
            items.push({
                type: 'category-header',
                category: categorySection.category,
                isExpanded: categorySection.isExpanded,
                index: index++,
            });

            // Add features if category is expanded
            if (categorySection.isExpanded) {
                if (viewMode === 'grid') {
                    // Group features into rows for grid view
                    for (let i = 0; i < categorySection.features.length; i += GRID_COLUMNS) {
                        const rowFeatures = categorySection.features.slice(i, i + GRID_COLUMNS);
                        rowFeatures.forEach((feature) => {
                            items.push({
                                type: 'feature',
                                feature,
                                index: index++,
                            });
                        });
                    }
                } else {
                    // Add features individually for list view
                    categorySection.features.forEach((feature) => {
                        items.push({
                            type: 'feature',
                            feature,
                            index: index++,
                        });
                    });
                }
            }
        });

        return items;
    }, [categorizedFeatures, viewMode]);

    // Calculate totals
    const totalFeatures = features.length;
    const filteredCount = categorizedFeatures.reduce((sum, cat) => sum + cat.count, 0);
    const selectedCount = selectedFeatures.length;

    // Toggle category expansion
    const toggleCategory = useCallback((category: string) => {
        setExpandedCategories(prev => ({
            ...prev,
            [category]: !prev[category],
        }));
    }, []);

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

    // Handle bulk selection
    const handleBulkSelectAll = useCallback(() => {
        onBulkSelectAll?.();
    }, [onBulkSelectAll]);

    const handleBulkSelectNone = useCallback(() => {
        onBulkSelectNone?.();
    }, [onBulkSelectNone]);

    // Check if all visible features are selected
    const allVisibleSelected = useMemo(() => {
        const allVisibleFeatureIds = categorizedFeatures.flatMap(cat =>
            cat.features.map(f => f.id)
        );
        return allVisibleFeatureIds.length > 0 &&
            allVisibleFeatureIds.every(id => selectedFeatures.includes(id));
    }, [categorizedFeatures, selectedFeatures]);

    // Get item size for virtual list
    const getItemSize = useCallback((index: number) => {
        const item = virtualListItems[index];
        if (!item) return itemHeight;

        return item.type === 'category-header' ? CATEGORY_HEADER_HEIGHT : itemHeight;
    }, [virtualListItems, itemHeight]);

    // Virtual list item renderer
    const VirtualListItemRenderer = useCallback(({ index, style }: ListChildComponentProps): JSX.Element | null => {
        const item = virtualListItems[index];
        if (!item) return null;

        if (item.type === 'category-header') {
            return (
                <div style={style}>
                    <Collapsible
                        open={item.isExpanded}
                        onOpenChange={() => item.category && toggleCategory(item.category)}
                    >
                        <CollapsibleTrigger asChild>
                            <Button
                                variant="ghost"
                                className="w-full justify-between p-2 h-auto hover:bg-gray-800/50"
                            >
                                <div className="flex items-center gap-2">
                                    {item.isExpanded ? (
                                        <ChevronDown className="h-4 w-4" />
                                    ) : (
                                        <ChevronRight className="h-4 w-4" />
                                    )}
                                    <span className={cn(
                                        'font-medium capitalize',
                                        getCategoryColor(item.category || '')
                                    )}>
                                        {item.category}
                                    </span>
                                    <Badge variant="outline" className="text-xs">
                                        {categorizedFeatures.find(cat => cat.category === item.category)?.count || 0}
                                    </Badge>
                                </div>
                            </Button>
                        </CollapsibleTrigger>
                    </Collapsible>
                </div>
            );
        }

        if (item.type === 'feature' && item.feature) {
            return (
                <div style={style} className="px-2 py-1">
                    <FeatureCard
                        feature={item.feature}
                        isSelected={selectedFeatures.includes(item.feature.id)}
                        isAssigned={!!assignedPlans[item.feature.id]?.length}
                        assignedPlans={assignedPlans[item.feature.id] || []}
                        onSelect={() => onFeatureSelect(item.feature!.id)}
                        onEdit={() => onFeatureEdit?.(item.feature!)}
                        onRemove={() => onFeatureRemove?.(item.feature!)}
                    />
                </div>
            );
        }

        return null;
    }, [
        virtualListItems,
        toggleCategory,
        getCategoryColor,
        categorizedFeatures,
        selectedFeatures,
        assignedPlans,
        onFeatureSelect,
        onFeatureEdit,
        onFeatureRemove,
    ]);

    // Non-virtualized fallback for small lists
    const renderNonVirtualized = () => (
        <div className="h-full overflow-y-auto space-y-4">
            {categorizedFeatures.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                    <Search className="h-8 w-8 mb-2" />
                    <p>No features found</p>
                    <p className="text-xs">Try adjusting your search or filters</p>
                </div>
            ) : (
                categorizedFeatures.map((categorySection) => (
                    <div key={categorySection.category} className="space-y-2">
                        {/* Category Header */}
                        <Collapsible
                            open={categorySection.isExpanded}
                            onOpenChange={() => toggleCategory(categorySection.category)}
                        >
                            <CollapsibleTrigger asChild>
                                <Button
                                    variant="ghost"
                                    className="w-full justify-between p-2 h-auto hover:bg-gray-800/50"
                                >
                                    <div className="flex items-center gap-2">
                                        {categorySection.isExpanded ? (
                                            <ChevronDown className="h-4 w-4" />
                                        ) : (
                                            <ChevronRight className="h-4 w-4" />
                                        )}
                                        <span className={cn(
                                            'font-medium capitalize',
                                            getCategoryColor(categorySection.category)
                                        )}>
                                            {categorySection.category}
                                        </span>
                                        <Badge variant="outline" className="text-xs">
                                            {categorySection.count}
                                        </Badge>
                                    </div>
                                </Button>
                            </CollapsibleTrigger>

                            <CollapsibleContent>
                                <div className={cn(
                                    'mt-2',
                                    viewMode === 'grid'
                                        ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'
                                        : 'space-y-2'
                                )}>
                                    {categorySection.features.map((feature) => (
                                        <FeatureCard
                                            key={feature.id}
                                            feature={feature}
                                            isSelected={selectedFeatures.includes(feature.id)}
                                            isAssigned={!!assignedPlans[feature.id]?.length}
                                            assignedPlans={assignedPlans[feature.id] || []}
                                            onSelect={() => onFeatureSelect(feature.id)}
                                            onEdit={() => onFeatureEdit?.(feature)}
                                            onRemove={() => onFeatureRemove?.(feature)}
                                        />
                                    ))}
                                </div>
                            </CollapsibleContent>
                        </Collapsible>
                    </div>
                ))
            )}
        </div>
    );

    // Determine if we should use virtualization
    const shouldVirtualize = enableVirtualization && filteredCount > 50;

    return (
        <Card className={cn('h-full flex flex-col', className)}>
            <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold">
                        Feature Pool {shouldVirtualize && <Badge variant="secondary" className="ml-2 text-xs">Virtualized</Badge>}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                        {/* View Mode Toggle */}
                        {onViewModeChange && (
                            <div className="flex items-center border rounded-md">
                                <Button
                                    variant={viewMode === 'grid' ? 'default' : 'ghost'}
                                    size="sm"
                                    onClick={() => onViewModeChange('grid')}
                                    className="rounded-r-none"
                                >
                                    <Grid className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant={viewMode === 'list' ? 'default' : 'ghost'}
                                    size="sm"
                                    onClick={() => onViewModeChange('list')}
                                    className="rounded-l-none"
                                >
                                    <List className="h-4 w-4" />
                                </Button>
                            </div>
                        )}

                        {/* Filter Toggle */}
                        {onToggleFilters && (
                            <Button
                                variant={showFilters ? 'default' : 'outline'}
                                size="sm"
                                onClick={onToggleFilters}
                            >
                                <Filter className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                </div>

                {/* Search Bar */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search features..."
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="pl-10"
                    />
                </div>

                {/* Stats and Bulk Actions */}
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center gap-4">
                        <span>
                            {filteredCount} of {totalFeatures} features
                        </span>
                        {selectedCount > 0 && (
                            <Badge variant="secondary">
                                {selectedCount} selected
                            </Badge>
                        )}
                    </div>

                    {/* Bulk Selection Controls */}
                    {enableBulkSelect && filteredCount > 0 && (
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={allVisibleSelected ? handleBulkSelectNone : handleBulkSelectAll}
                                className="h-8 px-2"
                            >
                                {allVisibleSelected ? (
                                    <CheckSquare className="h-4 w-4" />
                                ) : (
                                    <Square className="h-4 w-4" />
                                )}
                                <span className="ml-1">
                                    {allVisibleSelected ? 'Deselect All' : 'Select All'}
                                </span>
                            </Button>
                        </div>
                    )}
                </div>
            </CardHeader>

            <CardContent className="flex-1 overflow-hidden">
                {shouldVirtualize ? (
                    <AutoSizer>
                        {({ height, width }) => (
                            <VariableSizeList
                                ref={listRef}
                                height={height}
                                width={width}
                                itemCount={virtualListItems.length}
                                itemSize={getItemSize}
                                overscanCount={overscanCount}
                                itemData={virtualListItems}
                            >
                                {VirtualListItemRenderer}
                            </VariableSizeList>
                        )}
                    </AutoSizer>
                ) : (
                    renderNonVirtualized()
                )}
            </CardContent>
        </Card>
    );
}