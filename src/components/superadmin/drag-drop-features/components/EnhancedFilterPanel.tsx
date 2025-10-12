'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { AdvancedFeatureFilters, FeatureDefinition, PlatformPlan } from '@/types/dragDrop';
import {
    BookmarkPlus,
    Filter,
    Search,
    Settings,
    Sparkles,
    X,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import { useAdvancedSearch } from '../hooks/useAdvancedSearch';
import { AdvancedSearchModal } from './AdvancedSearchModal';
import { FilterPanel } from './FilterPanel';
import { FilterPresetsPanel } from './FilterPresetsPanel';

export interface EnhancedFilterPanelProps {
    features: FeatureDefinition[];
    plans?: PlatformPlan[];
    filters: AdvancedFeatureFilters;
    onFiltersChange: (filters: AdvancedFeatureFilters) => void;
    searchTerm: string;
    onSearchChange: (term: string) => void;
    onClose?: () => void;
    className?: string;
    assignedPlans?: Record<string, PlatformPlan[]>;
}

export function EnhancedFilterPanel({
    features,
    plans = [],
    filters,
    onFiltersChange,
    searchTerm,
    onSearchChange,
    onClose,
    className,
    assignedPlans = {},
}: EnhancedFilterPanelProps) {
    const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
    const [activeTab, setActiveTab] = useState('basic');

    // Use advanced search hook
    const {
        searchResults,
        searchStats,
        presets,
        savePreset,
        updatePreset,
        deletePreset,
        applyPreset,
        performSearch,
        clearSearch,
        resetFilters,
        validateFilters,
    } = useAdvancedSearch({
        features,
        assignedPlans,
        onFiltersChange,
    });

    // Handle preset selection
    const handlePresetSelect = useCallback((preset: any) => {
        onFiltersChange(preset.filters);
        applyPreset(preset);
    }, [onFiltersChange, applyPreset]);

    // Handle advanced search apply
    const handleAdvancedSearchApply = useCallback(() => {
        setShowAdvancedSearch(false);
        // The filters are already updated through the modal
    }, []);

    // Handle advanced search reset
    const handleAdvancedSearchReset = useCallback(() => {
        resetFilters();
    }, [resetFilters]);

    // Convert basic filters to advanced filters
    const basicFilters = {
        categories: filters.categories,
        tiers: filters.tiers,
        assignmentStatus: filters.assignmentStatus,
        coreOnly: filters.coreOnly,
    };

    // Check if advanced features are being used
    const isUsingAdvancedFeatures =
        filters.searchCriteria.matchType !== 'any' ||
        filters.searchCriteria.caseSensitive ||
        filters.searchCriteria.useRegex ||
        filters.searchCriteria.fields.some(f => f.weight !== 1.0 || !f.enabled) ||
        filters.dateRange ||
        filters.usageStats ||
        filters.dependencies;

    return (
        <>
            <Card className={cn('w-80 h-full flex flex-col', className)}>
                <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-semibold flex items-center gap-2">
                            <Filter className="h-5 w-5" />
                            Filters & Search
                        </CardTitle>
                        <div className="flex items-center gap-2">
                            {isUsingAdvancedFeatures && (
                                <Badge variant="secondary" className="text-xs">
                                    <Sparkles className="h-3 w-3 mr-1" />
                                    Advanced
                                </Badge>
                            )}
                            {onClose && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={onClose}
                                    className="h-8 w-8 p-0"
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Quick Stats */}
                    <div className="text-sm text-muted-foreground">
                        {searchTerm ? (
                            <div className="space-y-1">
                                <div>
                                    {searchResults.length} matches found
                                    {searchStats.averageScore > 0 && (
                                        <span className="ml-2">
                                            (avg: {Math.round(searchStats.averageScore * 100)}%)
                                        </span>
                                    )}
                                </div>
                                {searchStats.topCategories.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                        {searchStats.topCategories.slice(0, 3).map(({ category, count }) => (
                                            <Badge key={category} variant="outline" className="text-xs">
                                                {category}: {count}
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            `${features.length} features available`
                        )}
                    </div>
                </CardHeader>

                <CardContent className="flex-1 overflow-hidden p-0">
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
                        <div className="px-4">
                            <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="basic" className="text-xs">
                                    <Filter className="h-3 w-3 mr-1" />
                                    Basic
                                </TabsTrigger>
                                <TabsTrigger value="presets" className="text-xs">
                                    <BookmarkPlus className="h-3 w-3 mr-1" />
                                    Presets
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        <div className="flex-1 overflow-hidden">
                            <TabsContent value="basic" className="h-full m-0">
                                <ScrollArea className="h-full">
                                    <div className="p-4 space-y-4">
                                        {/* Quick Search */}
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <Label className="text-sm font-medium">Quick Search</Label>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setShowAdvancedSearch(true)}
                                                    className="h-6 px-2 text-xs"
                                                >
                                                    <Settings className="h-3 w-3 mr-1" />
                                                    Advanced
                                                </Button>
                                            </div>
                                            <div className="relative">
                                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                                <Input
                                                    placeholder="Search features..."
                                                    value={searchTerm}
                                                    onChange={(e) => onSearchChange(e.target.value)}
                                                    className="pl-10"
                                                />
                                            </div>
                                            {searchTerm && (
                                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                                    <span>
                                                        {searchResults.length} results
                                                    </span>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={clearSearch}
                                                        className="h-6 px-2 text-xs"
                                                    >
                                                        Clear
                                                    </Button>
                                                </div>
                                            )}
                                        </div>

                                        <Separator />

                                        {/* Basic Filter Panel */}
                                        <div className="space-y-4">
                                            <FilterPanel
                                                features={features}
                                                plans={plans}
                                                filters={basicFilters}
                                                onFiltersChange={(newFilters) => {
                                                    onFiltersChange({
                                                        ...filters,
                                                        ...newFilters,
                                                    });
                                                }}
                                                searchTerm={searchTerm}
                                                onSearchChange={onSearchChange}
                                                assignedPlans={assignedPlans}
                                                className="border-0 shadow-none p-0"
                                            />
                                        </div>
                                    </div>
                                </ScrollArea>
                            </TabsContent>

                            <TabsContent value="presets" className="h-full m-0">
                                <FilterPresetsPanel
                                    presets={presets}
                                    currentFilters={filters}
                                    onPresetSelect={handlePresetSelect}
                                    onPresetSave={savePreset}
                                    onPresetUpdate={updatePreset}
                                    onPresetDelete={deletePreset}
                                    className="border-0 shadow-none h-full"
                                />
                            </TabsContent>
                        </div>
                    </Tabs>
                </CardContent>
            </Card>

            <AdvancedSearchModal
                isOpen={showAdvancedSearch}
                onClose={() => setShowAdvancedSearch(false)}
                filters={filters}
                onFiltersChange={onFiltersChange}
                onApply={handleAdvancedSearchApply}
                onReset={handleAdvancedSearchReset}
            />
        </>
    );
}