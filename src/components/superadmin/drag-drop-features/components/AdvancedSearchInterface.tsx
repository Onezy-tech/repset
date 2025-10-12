"use client"


import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
    AdvancedFeatureFilters,
    FeatureDefinition,
    PlatformPlan,
    PlatformPlanFeature
} from '@/types/dragDrop';
import {
    Bookmark,
    Filter,
    Lightbulb,
    Search,
    Settings,
    TrendingUp,
    X
} from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';

import { useAdvancedFilters } from '../hooks/useAdvancedFilters';
import { AdvancedFilterPanel } from './AdvancedFilterPanel';
import { FeatureRecommendations } from './FeatureRecommendations';
import { FilterPresetManager } from './FilterPresetManager';

export interface AdvancedSearchInterfaceProps {
    features: FeatureDefinition[];
    plans: PlatformPlan[];
    planFeatures: Record<string, PlatformPlanFeature[]>;
    assignedPlans: Record<string, PlatformPlan[]>;
    onFiltersChange: (filters: AdvancedFeatureFilters) => void;
    onFeatureSelect?: (featureId: string) => void;
    onAssignFeature?: (featureId: string, planId: string) => void;
    selectedPlanId?: string;
    className?: string;
    compact?: boolean;
}

export function AdvancedSearchInterface({
    features,
    plans,
    planFeatures,
    assignedPlans,
    onFiltersChange,
    onFeatureSelect,
    onAssignFeature,
    selectedPlanId,
    className,
    compact = false,
}: AdvancedSearchInterfaceProps) {
    const [activeTab, setActiveTab] = useState<'search' | 'presets' | 'recommendations'>('search');
    const [isOpen, setIsOpen] = useState(false);

    const {
        filters,
        updateFilters,
        resetFilters,
        presets,
        savePreset,
        loadPreset,
        deletePreset,
        updatePreset,
        searchCriteria,
        updateSearchCriteria,
        getRecommendations,
        getFilterStats,
        hasActiveFilters,
    } = useAdvancedFilters();

    // Update parent when filters change
    React.useEffect(() => {
        onFiltersChange(filters);
    }, [filters, onFiltersChange]);

    // Get recommendations for selected plan
    const recommendations = useMemo(() => {
        if (!selectedPlanId) return [];

        return getRecommendations(
            {
                planId: selectedPlanId,
                includeAssigned: false,
                maxRecommendations: 10,
                minScore: 20,
            },
            features,
            plans,
            planFeatures
        );
    }, [selectedPlanId, features, plans, planFeatures, getRecommendations]);

    // Get filter statistics
    const filterStats = useMemo(() => {
        const stats = getFilterStats(features, assignedPlans);

        // Transform to match AdvancedFilterPanel interface
        return {
            totalFeatures: stats.total,
            filteredFeatures: stats.filtered,
            categories: stats.categories,
            tiers: stats.tiers,
            assignmentStats: stats.assignmentStats,
            searchMatches: stats.searchMatches,
        };
    }, [features, assignedPlans, getFilterStats]);

    // Handle quick search
    const handleQuickSearch = useCallback((query: string) => {
        updateSearchCriteria({ query });
    }, [updateSearchCriteria]);

    // Handle preset operations
    const handleDuplicatePreset = useCallback((presetId: string) => {
        const preset = presets.find(p => p.id === presetId);
        if (preset) {
            savePreset(`${preset.name} (Copy)`, preset.description);
        }
    }, [presets, savePreset]);

    // Export/Import functions
    const exportFilters = useCallback(() => {
        return JSON.stringify(filters, null, 2);
    }, [filters]);

    const importFilters = useCallback((filtersJson: string) => {
        try {
            const importedFilters = JSON.parse(filtersJson);
            updateFilters(importedFilters);
            return true;
        } catch {
            return false;
        }
    }, [presets, savePreset]);

    if (compact) {
        return (
            <div className={cn('flex items-center gap-2', className)}>
                {/* Quick Search */}
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Quick search features..."
                        value={searchCriteria.query}
                        onChange={(e) => handleQuickSearch(e.target.value)}
                        className="pl-10"
                    />
                </div>

                {/* Filter Status */}
                {hasActiveFilters && (
                    <Badge variant="secondary" className="text-xs">
                        {filterStats.filteredFeatures} of {filterStats.totalFeatures}
                    </Badge>
                )}

                {/* Advanced Options Sheet */}
                <Sheet open={isOpen} onOpenChange={setIsOpen}>
                    <SheetTrigger asChild>
                        <Button variant="outline" size="sm">
                            <Filter className="h-4 w-4 mr-2" />
                            Advanced
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="right" className="w-[600px] sm:w-[800px]">
                        <SheetHeader>
                            <SheetTitle>Advanced Search & Filters</SheetTitle>
                            <SheetDescription>
                                Use advanced search, saved presets, and feature recommendations.
                            </SheetDescription>
                        </SheetHeader>

                        <div className="mt-6">
                            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)}>
                                <TabsList className="grid w-full grid-cols-3">
                                    <TabsTrigger value="search" className="flex items-center gap-2">
                                        <Search className="h-4 w-4" />
                                        Search & Filter
                                    </TabsTrigger>
                                    <TabsTrigger value="presets" className="flex items-center gap-2">
                                        <Bookmark className="h-4 w-4" />
                                        Presets
                                    </TabsTrigger>
                                    <TabsTrigger value="recommendations" className="flex items-center gap-2">
                                        <Lightbulb className="h-4 w-4" />
                                        Recommendations
                                        {recommendations.length > 0 && (
                                            <Badge variant="secondary" className="text-xs ml-1">
                                                {recommendations.length}
                                            </Badge>
                                        )}
                                    </TabsTrigger>
                                </TabsList>

                                <TabsContent value="search" className="mt-6">
                                    <AdvancedFilterPanel
                                        features={features}
                                        plans={plans}
                                        filters={filters}
                                        onFiltersChange={onFiltersChange}
                                        presets={presets}
                                        onSavePreset={savePreset}
                                        onLoadPreset={loadPreset}
                                        onDeletePreset={deletePreset}
                                        onExportFilters={exportFilters}
                                        onImportFilters={importFilters}
                                        filterStats={filterStats}
                                        hasActiveFilters={hasActiveFilters}
                                        onResetFilters={resetFilters}
                                    />
                                </TabsContent>

                                <TabsContent value="presets" className="mt-6">
                                    <FilterPresetManager
                                        presets={presets}
                                        currentFilters={filters}
                                        onLoadPreset={loadPreset}
                                        onSavePreset={savePreset}
                                        onUpdatePreset={updatePreset}
                                        onDeletePreset={deletePreset}
                                        onDuplicatePreset={handleDuplicatePreset}
                                    />
                                </TabsContent>

                                <TabsContent value="recommendations" className="mt-6">
                                    {selectedPlanId && plans.find(p => p.id === selectedPlanId) ? (
                                        <FeatureRecommendations
                                            planId={selectedPlanId}
                                            plan={plans.find(p => p.id === selectedPlanId)!}
                                            features={features}
                                            plans={plans}
                                            planFeatures={planFeatures}
                                            recommendations={recommendations}
                                            onFeatureSelect={onFeatureSelect}
                                            onAssignFeature={onAssignFeature}
                                        />
                                    ) : (
                                        <Card>
                                            <CardContent className="text-center py-8">
                                                <Lightbulb className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                                <p className="text-sm text-muted-foreground">
                                                    Select a plan to see feature recommendations
                                                </p>
                                            </CardContent>
                                        </Card>
                                    )}
                                </TabsContent>
                            </Tabs>
                        </div>
                    </SheetContent>
                </Sheet>

                {/* Reset Button */}
                {hasActiveFilters && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={resetFilters}
                        className="h-8 px-2"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                )}
            </div>
        );
    }

    // Full interface for non-compact mode
    return (
        <Card className={cn('w-full', className)}>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <Search className="h-5 w-5" />
                        Advanced Search & Filters
                    </CardTitle>
                    <div className="flex items-center gap-2">
                        {hasActiveFilters && (
                            <Badge variant="secondary" className="text-xs">
                                {filterStats.filteredFeatures} of {filterStats.totalFeatures} features
                            </Badge>
                        )}
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={resetFilters}
                            disabled={!hasActiveFilters}
                        >
                            Reset All
                        </Button>
                    </div>
                </div>
            </CardHeader>

            <CardContent>
                <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)}>
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="search" className="flex items-center gap-2">
                            <Search className="h-4 w-4" />
                            Search & Filter
                        </TabsTrigger>
                        <TabsTrigger value="presets" className="flex items-center gap-2">
                            <Bookmark className="h-4 w-4" />
                            Presets ({presets.length})
                        </TabsTrigger>
                        <TabsTrigger value="recommendations" className="flex items-center gap-2">
                            <Lightbulb className="h-4 w-4" />
                            Recommendations
                            {recommendations.length > 0 && (
                                <Badge variant="secondary" className="text-xs ml-1">
                                    {recommendations.length}
                                </Badge>
                            )}
                        </TabsTrigger>
                    </TabsList>

                    <div className="mt-6">
                        <TabsContent value="search" className="space-y-6">
                            {/* Quick Search Bar */}
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Quick Search</Label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search features by name, description, or code..."
                                        value={searchCriteria.query}
                                        onChange={(e) => handleQuickSearch(e.target.value)}
                                        className="pl-10"
                                    />
                                </div>
                                {searchCriteria.query && (
                                    <div className="text-xs text-muted-foreground">
                                        Found {filterStats.searchMatches} matches
                                    </div>
                                )}
                            </div>

                            <Separator />

                            {/* Advanced Filter Panel */}
                            <AdvancedFilterPanel
                                features={features}
                                plans={plans}
                                filters={filters}
                                onFiltersChange={onFiltersChange}
                                presets={presets}
                                onSavePreset={savePreset}
                                onLoadPreset={loadPreset}
                                onDeletePreset={deletePreset}
                                onExportFilters={exportFilters}
                                onImportFilters={importFilters}
                                filterStats={filterStats}
                                hasActiveFilters={hasActiveFilters}
                                onResetFilters={resetFilters}
                                className="border-0 shadow-none"
                            />
                        </TabsContent>

                        <TabsContent value="presets">
                            <FilterPresetManager
                                presets={presets}
                                currentFilters={filters}
                                onLoadPreset={loadPreset}
                                onSavePreset={savePreset}
                                onUpdatePreset={updatePreset}
                                onDeletePreset={deletePreset}
                                onDuplicatePreset={handleDuplicatePreset}
                                className="border-0 shadow-none"
                            />
                        </TabsContent>

                        <TabsContent value="recommendations">
                            {selectedPlanId && plans.find(p => p.id === selectedPlanId) ? (
                                <FeatureRecommendations
                                    planId={selectedPlanId}
                                    plan={plans.find(p => p.id === selectedPlanId)!}
                                    features={features}
                                    plans={plans}
                                    planFeatures={planFeatures}
                                    recommendations={recommendations}
                                    onFeatureSelect={onFeatureSelect}
                                    onAssignFeature={onAssignFeature}
                                    className="border-0 shadow-none"
                                />
                            ) : (
                                <Card className="border-0 shadow-none">
                                    <CardContent className="text-center py-12">
                                        <Lightbulb className="h-16 w-16 mx-auto mb-6 opacity-50" />
                                        <h3 className="text-lg font-medium mb-2">No Plan Selected</h3>
                                        <p className="text-sm text-muted-foreground mb-4">
                                            Select a plan from the plan zones to see personalized feature recommendations.
                                        </p>
                                        <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
                                            <div className="flex items-center gap-1">
                                                <TrendingUp className="h-3 w-3" />
                                                <span>Smart recommendations</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Settings className="h-3 w-3" />
                                                <span>Tier compatibility</span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                        </TabsContent>
                    </div>
                </Tabs>
            </CardContent>
        </Card>
    );
}