'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DndContext, DragOverlay, closestCenter } from '@dnd-kit/core';
import {
    Activity,
    BarChart3,
    Cpu,
    Database,
    Filter,
    Grid,
    List,
    Maximize2,
    Minimize2,
    Package,
    RefreshCw,
    Search,
    Settings,
    Sparkles,
    TrendingUp,
    Users
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

// Import all components
import {
    BulkSelectionPanel,
    EmptyState,
    ErrorBoundary,
    ErrorList,
    FeatureCard,
    FeaturePoolLoading,
    FeaturePoolWithEdit,
    FilterPanel,
    FullPageLoading,
    OperationLoading,
    PlanDropZones,
    PlanDropZonesLoading,
    RealTimeUpdates,
    RemovalZone
} from './components';

// Import hooks separately
import { useErrorHandler } from './components/ErrorHandling';

import { EnhancedFilterPanel } from './components/EnhancedFilterPanel';
import { FeatureRecommendationPanel } from './components/FeatureRecommendationPanel';
import { KeyboardShortcutsHelp } from './components/KeyboardShortcutsHelp';
import { VirtualizedFeaturePool } from './components/VirtualizedFeaturePool';

import {
    useBulkOperations,
    useDragAndDrop,
    useFeatureManagement,
    useKeyboardShortcutsHelp,
    useRealTimeUpdates
} from './hooks';

import type {
    AdvancedFeatureFilters,
    FeatureDefinition,
    RecommendationCriteria
} from '@/types/dragDrop';

export interface DragDropFeatureManagementPageProps {
    initialView?: 'grid' | 'list';
    enableRealTime?: boolean;
    className?: string;
    enableVirtualization?: boolean;
    virtualizationThreshold?: number;
    compactMode?: boolean;
    showStatistics?: boolean;
}

const DragDropFeatureManagementPageContent: React.FC<DragDropFeatureManagementPageProps> = ({
    initialView = 'grid',
    enableRealTime = true,
    className = '',
    enableVirtualization = true,
    virtualizationThreshold = 50,
    compactMode = false,
    showStatistics = true
}) => {
    // Client-side only state to prevent hydration issues
    const [mounted, setMounted] = useState(false);

    // Layout and UI state
    const [viewMode, setViewMode] = useState<'grid' | 'list'>(initialView);
    const [activeTab, setActiveTab] = useState<'features' | 'plans' | 'recommendations'>('features');
    const [searchTerm, setSearchTerm] = useState('');
    const [isCompactMode, setIsCompactMode] = useState(compactMode);
    const [showStatisticsPanel, setShowStatisticsPanel] = useState(showStatistics);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    // Ensure component is mounted on client
    useEffect(() => {
        setMounted(true);
    }, []);
    const [filters, setFilters] = useState<AdvancedFeatureFilters>({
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
    });
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const [showRecommendations, setShowRecommendations] = useState(false);
    const [selectedPlanForRecommendations, setSelectedPlanForRecommendations] = useState<string>('');

    // Error handling
    const { errors, removeError, clearErrors, handleError } = useErrorHandler();

    // Keyboard shortcuts help
    const { isOpen: isHelpOpen, toggleHelp } = useKeyboardShortcutsHelp();

    // Core hooks with error handling
    const {
        features,
        plans,
        planFeatures,
        assignFeature,
        removeFeature,
        moveFeature,
        bulkAssign,
        updateFeature,
        isLoading,
        error,
        refreshData
    } = useFeatureManagement({
        onError: (error: Error) => {
            handleError('network', error.message, {
                details: error.stack,
                recoverable: true,
                retryAction: refreshData
            });
        }
    });

    const {
        selectedFeatures,
        selectFeature,
        clearSelection,
        executeBulkAssign,
        executeBulkRemove,
        operationProgress,
        isExecuting
    } = useBulkOperations({
        onOperationError: (operation, error: Error) => {
            handleError('validation', error.message, {
                recoverable: true
            });
        }
    });

    const {
        dragState,
        handleDragStart,
        handleDragEnd
    } = useDragAndDrop({
        features,
        plans,
        onFeatureAssign: assignFeature,
        onFeatureRemove: removeFeature,
        onFeatureMove: moveFeature
    });

    const {
        subscribeToUpdates
    } = useRealTimeUpdates();

    // Handle initial error from useFeatureManagement
    useEffect(() => {
        if (error) {
            handleError('network', 'Failed to load feature management data', {
                details: error.message,
                recoverable: true,
                retryAction: refreshData
            });
        }
    }, [error, handleError, refreshData]);

    // Filtered features based on search and filters
    const filteredFeatures = useMemo(() => {
        if (!features) return [];

        try {
            return features.filter(feature => {
                // Search filter
                if (searchTerm) {
                    const searchLower = searchTerm.toLowerCase();
                    const matchesSearch =
                        feature.name.toLowerCase().includes(searchLower) ||
                        feature.description?.toLowerCase().includes(searchLower) ||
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

                // Core feature filter
                if (filters.coreOnly && !feature.isCore) {
                    return false;
                }

                // Assignment status filter
                if (filters.assignmentStatus !== 'all') {
                    const isAssigned = feature.platformPlanFeatures && feature.platformPlanFeatures.length > 0;
                    if (filters.assignmentStatus === 'assigned' && !isAssigned) return false;
                    if (filters.assignmentStatus === 'unassigned' && isAssigned) return false;
                }

                return true;
            });
        } catch (err) {
            handleError('unknown', 'Error filtering features', {
                details: err instanceof Error ? err.message : 'Unknown error',
                recoverable: true
            });
            return features;
        }
    }, [features, searchTerm, filters, handleError]);

    // Feature edit handler
    const handleFeatureEdit = useCallback((feature: FeatureDefinition) => {
        try {
            // This will be handled by the FeaturePoolWithEdit component
            console.log('Edit feature:', feature.id);
        } catch (err) {
            handleError('unknown', 'Error opening feature editor', {
                details: err instanceof Error ? err.message : 'Unknown error',
                recoverable: true
            });
        }
    }, [handleError]);

    // Keyboard navigation (temporarily disabled due to compilation issues)
    // const {
    //     focusedItemId,
    //     focusedItemType,
    //     getFocusProps,
    //     announceAction,
    // } = useKeyboardNavigation({
    //     features: filteredFeatures,
    //     plans: plans || [],
    //     selectedFeatures: selectedFeatures.map(f => f.id),
    //     onFeatureSelect: (featureId: string) => {
    //         const feature = features?.find(f => f.id === featureId);
    //         if (feature) {
    //             selectFeature(feature);
    //         }
    //     },
    //     onFeatureAssign: assignFeature,
    //     onFeatureRemove: removeFeature,
    //     onFeatureEdit: handleFeatureEdit,
    //     onBulkSelectAll: () => {
    //         filteredFeatures.forEach(feature => selectFeature(feature));
    //     },
    //     onBulkSelectNone: clearSelection,
    //     enabled: true,
    // });

    // Event handlers with error handling
    const handleFilterChange = useCallback((newFilters: AdvancedFeatureFilters) => {
        try {
            setFilters(newFilters);
            // Update search term from search criteria
            if (newFilters.searchCriteria.query !== searchTerm) {
                setSearchTerm(newFilters.searchCriteria.query);
            }
        } catch (err) {
            handleError('unknown', 'Error updating filters', {
                details: err instanceof Error ? err.message : 'Unknown error',
                recoverable: true
            });
        }
    }, [handleError, searchTerm]);

    const handleSearchChange = useCallback((term: string) => {
        try {
            setSearchTerm(term);
            // Update filters to match search term
            setFilters(prev => ({
                ...prev,
                searchCriteria: {
                    ...prev.searchCriteria,
                    query: term,
                },
            }));
        } catch (err) {
            handleError('unknown', 'Error updating search', {
                details: err instanceof Error ? err.message : 'Unknown error',
                recoverable: true
            });
        }
    }, [handleError]);

    const handleRefresh = useCallback(async () => {
        try {
            await refreshData();
            clearErrors();
        } catch (err) {
            handleError('network', 'Failed to refresh data', {
                details: err instanceof Error ? err.message : 'Unknown error',
                recoverable: true,
                retryAction: refreshData
            });
        }
    }, [refreshData, clearErrors, handleError]);

    const handleViewModeChange = useCallback((mode: 'grid' | 'list') => {
        try {
            setViewMode(mode);
        } catch (err) {
            handleError('unknown', 'Error changing view mode', {
                details: err instanceof Error ? err.message : 'Unknown error',
                recoverable: true
            });
        }
    }, [handleError]);

    const handleRecommendationRefresh = useCallback(async (criteria: RecommendationCriteria) => {
        try {
            // In a real implementation, this would call an API to get fresh recommendations
            // For now, we'll just refresh the data
            await refreshData();
        } catch (err) {
            handleError('network', 'Failed to refresh recommendations', {
                details: err instanceof Error ? err.message : 'Unknown error',
                recoverable: true,
                retryAction: refreshData
            });
        }
    }, [refreshData, handleError]);

    const handlePlanSelectForRecommendations = useCallback((planId: string) => {
        setSelectedPlanForRecommendations(planId);
    }, []);

    // Statistics for display
    const stats = useMemo(() => {
        try {
            const totalFeatures = features?.length || 0;
            const assignedFeatures = features?.filter(f =>
                f.platformPlanFeatures && f.platformPlanFeatures.length > 0
            ).length || 0;
            const coreFeatures = features?.filter(f => f.isCore).length || 0;
            const totalPlans = plans?.length || 0;

            return {
                totalFeatures,
                assignedFeatures,
                unassignedFeatures: totalFeatures - assignedFeatures,
                coreFeatures,
                totalPlans
            };
        } catch (err) {
            handleError('unknown', 'Error calculating statistics', {
                details: err instanceof Error ? err.message : 'Unknown error',
                recoverable: true
            });
            return {
                totalFeatures: 0,
                assignedFeatures: 0,
                unassignedFeatures: 0,
                coreFeatures: 0,
                totalPlans: 0
            };
        }
    }, [features, plans, handleError]);

    // Show loading state for initial mount to prevent hydration issues
    if (!mounted) {
        return <FullPageLoading message="Initializing interface..." />;
    }

    // Show loading state
    if (isLoading && !features) {
        return <FullPageLoading message="Loading feature management interface..." />;
    }

    // Show empty state if no data
    if (!isLoading && (!features || features.length === 0) && (!plans || plans.length === 0)) {
        return (
            <EmptyState
                title="No Features or Plans Found"
                description="There are no features or plans configured in the system. Please check your configuration or contact support."
                icon={<Package className="w-6 h-6" />}
                action={
                    <Button onClick={handleRefresh} variant="outline">
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Refresh
                    </Button>
                }
            />
        );
    }

    return (
        <div className={`min-h-screen bg-gray-950 text-white ${isFullscreen ? 'fixed inset-0 z-50' : ''} ${className}`}>
            {/* Operation Loading Overlay */}
            <OperationLoading
                isVisible={isExecuting}
                message="Processing bulk operation..."
                progress={operationProgress?.progress}
            />

            {/* Modern Header */}
            <div className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm">
                <div className="px-6 py-6">
                    {/* Top Row - Title and Actions */}
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-primary/10 rounded-lg">
                                    <Settings className="h-6 w-6 text-primary" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-white">
                                        Feature Management
                                    </h1>
                                    <p className="text-sm text-gray-400 mt-1">
                                        Drag and drop features to manage plan assignments
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Quick Stats */}
                            {showStatisticsPanel && (
                                <div className="flex items-center gap-3 mr-4">
                                    <div className="flex items-center gap-2 px-3 py-2 bg-gray-800 rounded-lg border border-gray-700">
                                        <Database className="h-4 w-4 text-blue-400" />
                                        <span className="text-sm font-medium text-white">{stats.totalFeatures}</span>
                                        <span className="text-xs text-gray-400">Features</span>
                                    </div>
                                    <div className="flex items-center gap-2 px-3 py-2 bg-gray-800 rounded-lg border border-gray-700">
                                        <Activity className="h-4 w-4 text-green-400" />
                                        <span className="text-sm font-medium text-white">{stats.assignedFeatures}</span>
                                        <span className="text-xs text-gray-400">Active</span>
                                    </div>
                                    <div className="flex items-center gap-2 px-3 py-2 bg-gray-800 rounded-lg border border-gray-700">
                                        <Cpu className="h-4 w-4 text-amber-400" />
                                        <span className="text-sm font-medium text-white">{stats.coreFeatures}</span>
                                        <span className="text-xs text-gray-400">Core</span>
                                    </div>
                                </div>
                            )}

                            {/* Action Buttons */}
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowStatisticsPanel(!showStatisticsPanel)}
                                className="h-9 w-9 p-0 text-gray-400 hover:text-white hover:bg-gray-800"
                            >
                                <BarChart3 className="h-4 w-4" />
                            </Button>

                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsFullscreen(!isFullscreen)}
                                className="h-9 w-9 p-0 text-gray-400 hover:text-white hover:bg-gray-800"
                            >
                                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                            </Button>

                            <Separator orientation="vertical" className="h-6 bg-gray-700" />

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleRefresh}
                                disabled={isLoading}
                                className="h-9 border-gray-700 text-gray-300 hover:text-white hover:bg-gray-800"
                            >
                                <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                                Refresh
                            </Button>
                        </div>
                    </div>

                    {/* Search and Controls Row */}
                    <div className="flex items-center justify-between gap-4">
                        {/* Search */}
                        <div className="flex-1 max-w-md">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Search features..."
                                    value={searchTerm}
                                    onChange={(e) => handleSearchChange(e.target.value)}
                                    className="pl-10 h-10 bg-gray-800 border-gray-700 text-white placeholder-gray-400 focus:border-primary focus:ring-primary"
                                />
                            </div>
                        </div>

                        {/* Control Buttons */}
                        <div className="flex items-center gap-3">
                            {/* View Mode Toggle */}
                            <div className="flex items-center bg-gray-800 rounded-lg p-1 border border-gray-700">
                                <Button
                                    variant={viewMode === 'grid' ? 'default' : 'ghost'}
                                    size="sm"
                                    onClick={() => handleViewModeChange('grid')}
                                    className="h-8 px-3 text-xs"
                                >
                                    <Grid className="w-3 h-3 mr-1" />
                                    Grid
                                </Button>
                                <Button
                                    variant={viewMode === 'list' ? 'default' : 'ghost'}
                                    size="sm"
                                    onClick={() => handleViewModeChange('list')}
                                    className="h-8 px-3 text-xs"
                                >
                                    <List className="w-3 h-3 mr-1" />
                                    List
                                </Button>
                            </div>

                            {/* Filter Toggle */}
                            <Button
                                variant={showAdvancedFilters ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                                className="h-10 border-gray-700 text-gray-300 hover:text-white hover:bg-gray-800"
                            >
                                <Filter className="w-4 h-4 mr-2" />
                                Filters
                                {(filters.categories.length > 0 || filters.tiers.length > 0 || filters.assignmentStatus !== 'all' || filters.coreOnly) && (
                                    <Badge variant="secondary" className="ml-2 bg-primary/20 text-primary text-xs">
                                        {[
                                            ...filters.categories,
                                            ...filters.tiers.map(t => `T${t}`),
                                            filters.assignmentStatus !== 'all' ? filters.assignmentStatus : null,
                                            filters.coreOnly ? 'core' : null
                                        ].filter(Boolean).length}
                                    </Badge>
                                )}
                            </Button>

                            {/* AI Recommendations */}
                            <Button
                                variant={showRecommendations ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setShowRecommendations(!showRecommendations)}
                                className="h-10 border-gray-700 text-gray-300 hover:text-white hover:bg-gray-800"
                            >
                                <Sparkles className="w-4 h-4 mr-2" />
                                AI Insights
                            </Button>

                            {/* Keyboard Shortcuts Help */}
                            <KeyboardShortcutsHelp
                                isOpen={isHelpOpen}
                                onOpenChange={toggleHelp}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Error Display */}
            {errors.length > 0 && (
                <div className="p-4 border-b">
                    <ErrorList
                        errors={errors}
                        onRetry={(error) => error.retryAction?.()}
                        onDismiss={removeError}
                        onClearAll={clearErrors}
                        maxVisible={2}
                    />
                </div>
            )}

            {/* Real-time Updates Status */}
            {enableRealTime && (
                <RealTimeUpdates />
            )}

            {/* Main Content */}
            <div className="overflow-hidden">
                <DndContext
                    collisionDetection={closestCenter}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                >
                    {/* Left Sidebar - Features and Filters */}
                    <div className={`transition-all w-full duration-300 ${sidebarCollapsed ? 'h-16' : isCompactMode ? 'h-80' : 'h-full'} border-r border-gray-800 bg-gray-900/30 flex flex-col`}>
                        {/* Sidebar Header */}
                        <div className="p-4 border-b border-gray-800">
                            <div className="flex items-center justify-between">

                                <div className="flex items-center gap-2">
                                    <Package className="h-4 w-4 text-primary" />
                                    <h3 className="font-semibold text-sm text-white">Feature Pool</h3>
                                </div>

                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                                    className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-gray-800"
                                >
                                    {sidebarCollapsed ? <Grid className="h-4 w-4" /> : <List className="h-4 w-4" />}
                                </Button>
                            </div>
                        </div>

                        {!sidebarCollapsed && (
                            <>
                                {/* Filter Panel */}
                                {showAdvancedFilters && (
                                    <div className="p-4 border-b border-gray-800 bg-gray-800/30">
                                        <EnhancedFilterPanel
                                            filters={filters}
                                            searchTerm={searchTerm}
                                            onFiltersChange={handleFilterChange}
                                            onSearchChange={handleSearchChange}
                                            features={features || []}
                                            plans={plans || []}
                                            onClose={() => setShowAdvancedFilters(false)}
                                        />
                                    </div>
                                )}

                                {/* Quick Filters */}
                                {!showAdvancedFilters && (
                                    <div className="p-4 border-b border-gray-800">
                                        <FilterPanel
                                            filters={{
                                                categories: filters.categories,
                                                tiers: filters.tiers,
                                                assignmentStatus: filters.assignmentStatus,
                                                coreOnly: filters.coreOnly,
                                            }}
                                            searchTerm={searchTerm}
                                            onFiltersChange={(newFilters) => {
                                                handleFilterChange({
                                                    ...filters,
                                                    ...newFilters,
                                                });
                                            }}
                                            onSearchChange={handleSearchChange}
                                            features={features || []}
                                            plans={plans || []}
                                        />
                                    </div>
                                )}

                                {/* Bulk Selection Panel */}
                                {selectedFeatures.length > 0 && (
                                    <div className="p-4 border-b border-gray-800 bg-primary/10">
                                        <BulkSelectionPanel
                                            selectedFeatures={selectedFeatures}
                                            availablePlans={plans || []}
                                            onBulkAssign={async (operation) => {
                                                if (operation.targetPlanId) {
                                                    return await executeBulkAssign(operation.targetPlanId, operation.permissionLevel);
                                                }
                                                throw new Error('Target plan ID is required');
                                            }}
                                            onBulkRemove={async (operation) => {
                                                if (operation.sourcePlanId) {
                                                    return await executeBulkRemove(operation.sourcePlanId);
                                                }
                                                throw new Error('Source plan ID is required');
                                            }}
                                            onBulkMove={async (operation) => {
                                                if (operation.targetPlanId) {
                                                    return await executeBulkAssign(operation.targetPlanId, operation.permissionLevel);
                                                }
                                                throw new Error('Target plan ID is required');
                                            }}
                                            onClearSelection={clearSelection}
                                            onRemoveFromSelection={(featureId) => {
                                                // Remove from selection logic would go here
                                                console.log('Remove from selection:', featureId);
                                            }}
                                            isLoading={isExecuting}
                                            lastResult={operationProgress ? {
                                                successful: [],
                                                failed: operationProgress.errors.map(e => ({ featureId: e.featureId, reason: e.reason })),
                                                summary: {
                                                    total: operationProgress.total,
                                                    successful: operationProgress.completed,
                                                    failed: operationProgress.errors.length
                                                }
                                            } : null}
                                        />
                                    </div>
                                )}

                                {/* Feature Pool */}
                                <div className="flex-1 bg-background/50 overflow-y-auto">
                                    {isLoading ? (
                                        <FeaturePoolLoading count={8} />
                                    ) : enableVirtualization && filteredFeatures.length > virtualizationThreshold ? (
                                        <VirtualizedFeaturePool
                                            features={filteredFeatures}
                                            selectedFeatures={selectedFeatures.map(f => f.id)}
                                            onFeatureSelect={(featureId: string) => {
                                                const feature = features.find(f => f.id === featureId);
                                                if (feature) {
                                                    selectFeature(feature);
                                                }
                                            }}
                                            onFeatureEdit={handleFeatureEdit}
                                            filters={{
                                                categories: filters.categories,
                                                tiers: filters.tiers,
                                                assignmentStatus: filters.assignmentStatus,
                                                coreOnly: filters.coreOnly,
                                            }}
                                            searchTerm={searchTerm}
                                            onSearchChange={handleSearchChange}
                                            onFiltersChange={(newFilters) => {
                                                handleFilterChange({
                                                    ...filters,
                                                    ...newFilters,
                                                });
                                            }}
                                            viewMode={viewMode}
                                            onViewModeChange={handleViewModeChange}
                                            enableVirtualization={enableVirtualization}
                                            onBulkSelectAll={() => {
                                                filteredFeatures.forEach(feature => selectFeature(feature));
                                            }}
                                            onBulkSelectNone={clearSelection}
                                        />
                                    ) : (
                                        <FeaturePoolWithEdit
                                            features={filteredFeatures}
                                            selectedFeatures={selectedFeatures.map(f => f.id)}
                                            onFeatureSelect={(featureId: string) => {
                                                const feature = features.find(f => f.id === featureId);
                                                if (feature) {
                                                    selectFeature(feature);
                                                }
                                            }}
                                            filters={{
                                                categories: filters.categories,
                                                tiers: filters.tiers,
                                                assignmentStatus: filters.assignmentStatus,
                                                coreOnly: filters.coreOnly,
                                            }}
                                            searchTerm={searchTerm}
                                            onSearchChange={handleSearchChange}
                                            onFiltersChange={(newFilters) => {
                                                handleFilterChange({
                                                    ...filters,
                                                    ...newFilters,
                                                });
                                            }}
                                            viewMode={viewMode}
                                        />
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Right Panel - Plans and Drop Zones */}
                    <div className="flex-1 flex flex-col bg-gray-950">
                        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'features' | 'plans' | 'recommendations')}>
                            <div className="border-b border-gray-800 bg-gray-900/50">
                                <TabsList className="m-4 mb-0 grid grid-cols-3 bg-gray-800 border border-gray-700">
                                    <TabsTrigger
                                        value="features"
                                        className="data-[state=active]:bg-primary data-[state=active]:text-white text-gray-300"
                                    >
                                        <Database className="h-4 w-4 mr-2" />
                                        Plan Assignment
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="plans"
                                        className="data-[state=active]:bg-primary data-[state=active]:text-white text-gray-300"
                                    >
                                        <Users className="h-4 w-4 mr-2" />
                                        Plan Overview
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="recommendations"
                                        className="data-[state=active]:bg-primary data-[state=active]:text-white text-gray-300"
                                    >
                                        <TrendingUp className="h-4 w-4 mr-2" />
                                        AI Insights
                                    </TabsTrigger>
                                </TabsList>
                            </div>

                            <TabsContent value="features" className="flex-1 m-0">
                                <div className="h-full flex flex-col">
                                    {/* Plan Drop Zones */}
                                    <div className="flex-1 p-6 overflow-y-auto">
                                        {isLoading ? (
                                            <PlanDropZonesLoading count={4} />
                                        ) : (
                                            <div className="space-y-4">
                                                <PlanDropZones
                                                    plans={plans || []}
                                                    planFeatures={planFeatures}
                                                    allFeatures={features || []}
                                                    draggedItem={dragState.draggedItem}
                                                    onFeatureDrop={assignFeature}
                                                    onFeatureMove={moveFeature}
                                                    onFeatureRemove={removeFeature}
                                                />
                                            </div>
                                        )}
                                    </div>

                                    {/* Removal Zone */}
                                    <div className="p-6 border-t border-border/50 bg-destructive/5">
                                        <RemovalZone
                                            draggedItem={dragState.draggedItem}
                                            allFeatures={features || []}
                                            onFeatureRemove={async (featureIds, sourcePlanId) => {
                                                // Handle bulk removal
                                                for (const featureId of featureIds) {
                                                    await removeFeature(featureId, sourcePlanId);
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            </TabsContent>

                            <TabsContent value="plans" className="flex-1 m-0">
                                <div className="p-6 overflow-y-auto h-full">
                                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                                        {plans?.map(plan => (
                                            <Card key={plan.id} className="bg-gray-800 border-gray-700 hover:shadow-lg hover:shadow-primary/10 transition-all duration-200 hover:border-primary/30">
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="flex items-center justify-between text-lg text-white">
                                                        <span className="truncate">{plan.name}</span>
                                                        <Badge variant="outline" className="ml-2 flex-shrink-0 border-primary/30 text-primary bg-primary/10">
                                                            Tier {plan.tier}
                                                        </Badge>
                                                    </CardTitle>
                                                    <div className="flex items-center gap-2 text-sm text-gray-400">
                                                        <span className="text-green-400 font-semibold">${plan.price}</span>
                                                        <Separator orientation="vertical" className="h-4 bg-gray-600" />
                                                        <span>{planFeatures[plan.id]?.length || 0} features</span>
                                                    </div>
                                                </CardHeader>
                                                <CardContent className="pt-0">
                                                    <div className="space-y-3">
                                                        <div className="flex items-center justify-between text-sm">
                                                            <span className="text-gray-400">Feature Coverage</span>
                                                            <span className="font-medium text-white">
                                                                {Math.round(((planFeatures[plan.id]?.length || 0) / (features?.length || 1)) * 100)}%
                                                            </span>
                                                        </div>
                                                        <div className="w-full bg-gray-700 rounded-full h-2">
                                                            <div
                                                                className="bg-primary h-2 rounded-full transition-all duration-300"
                                                                style={{
                                                                    width: `${Math.round(((planFeatures[plan.id]?.length || 0) / (features?.length || 1)) * 100)}%`
                                                                }}
                                                            />
                                                        </div>
                                                        {(plan as any).description && (
                                                            <p className="text-xs text-gray-400 line-clamp-2">
                                                                {(plan as any).description}
                                                            </p>
                                                        )}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                </div>
                            </TabsContent>

                            <TabsContent value="recommendations" className="flex-1 m-0">
                                <div className="p-6 bg-gradient-to-br from-background/50 to-muted/20 h-full overflow-y-auto">
                                    <FeatureRecommendationPanel
                                        plans={plans || []}
                                        features={features || []}
                                        planFeatures={planFeatures}
                                        selectedPlanId={selectedPlanForRecommendations}
                                        onPlanSelect={handlePlanSelectForRecommendations}
                                        onFeatureAssign={assignFeature}
                                        onRecommendationRefresh={handleRecommendationRefresh}
                                        className="h-full"
                                    />
                                </div>
                            </TabsContent>
                        </Tabs>
                    </div>

                    {/* Drag Overlay */}
                    <DragOverlay>
                        {dragState.draggedItem && dragState.draggedItem.featureIds && dragState.draggedItem.featureIds.length > 0 && (
                            <div className="opacity-80">
                                <FeatureCard
                                    feature={features.find(f => f.id === dragState.draggedItem!.featureIds[0])!}
                                    isDragging={true}
                                    isSelected={false}
                                />
                                {dragState.draggedItem.featureIds.length > 1 && (
                                    <Badge className="absolute -top-2 -right-2">
                                        +{dragState.draggedItem.featureIds.length - 1}
                                    </Badge>
                                )}
                            </div>
                        )}
                    </DragOverlay>
                </DndContext>
            </div>
        </div>
    );
};

// Main component wrapped with error boundary
export const DragDropFeatureManagementPage: React.FC<DragDropFeatureManagementPageProps> = (props) => {
    return (
        <ErrorBoundary
            onError={(error, errorInfo) => {
                console.error('DragDropFeatureManagementPage Error:', error, errorInfo);
                // In production, send to error reporting service
            }}
        >
            <DragDropFeatureManagementPageContent {...props} />
        </ErrorBoundary>
    );
};

export default DragDropFeatureManagementPage;