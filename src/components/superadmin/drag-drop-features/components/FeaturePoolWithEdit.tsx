import { FeatureDefinition, FeatureFilters } from '@/types/dragDrop';
import React from 'react';
import { useFeatureEdit, useFeatureManagement } from '../hooks';
import { FeatureEditModal } from './FeatureEditModal';
import { FeaturePool } from './FeaturePool';

export interface FeaturePoolWithEditProps {
    features: FeatureDefinition[];
    selectedFeatures: string[];
    onFeatureSelect: (featureId: string) => void;
    filters: FeatureFilters;
    searchTerm: string;
    onSearchChange: (term: string) => void;
    onFiltersChange: (filters: FeatureFilters) => void;
    showFilters?: boolean;
    onToggleFilters?: () => void;
    viewMode?: 'grid' | 'list';
    onViewModeChange?: (mode: 'grid' | 'list') => void;
    enableBulkSelect?: boolean;
    onBulkSelectAll?: () => void;
    onBulkSelectNone?: () => void;
    className?: string;
}

/**
 * FeaturePoolWithEdit - Enhanced FeaturePool with integrated edit functionality
 * 
 * This component demonstrates how to integrate the FeatureEditModal with the FeaturePool
 * component, providing a complete feature management interface with edit capabilities.
 * 
 * Features:
 * - Double-click to edit features
 * - Right-click context menu with edit option
 * - Keyboard shortcuts (Ctrl+Enter to edit, Delete to remove)
 * - Form validation and error handling
 * - Impact analysis for tier changes
 * - Optimistic updates
 */
export function FeaturePoolWithEdit({
    features,
    selectedFeatures,
    onFeatureSelect,
    filters,
    searchTerm,
    onSearchChange,
    onFiltersChange,
    showFilters,
    onToggleFilters,
    viewMode,
    onViewModeChange,
    enableBulkSelect,
    onBulkSelectAll,
    onBulkSelectNone,
    className,
}: FeaturePoolWithEditProps) {
    // Feature management hook for API operations
    const {
        updateFeature,
        plans,
        planFeatures,
        isLoading: isFeatureManagementLoading
    } = useFeatureManagement({
        onError: (error, operation) => {
            console.error(`Feature management error in ${operation}:`, error);
            // You could show a toast notification here
        },
        onSuccess: (operation, data) => {
            console.log(`Feature management success in ${operation}:`, data);
            // You could show a success toast here
        },
    });

    // Feature edit hook for modal state management
    const {
        isEditModalOpen,
        editingFeature,
        isLoading: isEditLoading,
        openEditModal,
        closeEditModal,
        saveFeature,
        impactAnalysis,
    } = useFeatureEdit({
        onFeatureUpdate: updateFeature,
        availablePlans: plans,
    });

    // Build assigned plans mapping for display
    const assignedPlans = React.useMemo(() => {
        const mapping: Record<string, any[]> = {};

        Object.entries(planFeatures).forEach(([planId, planFeatureList]) => {
            planFeatureList.forEach(planFeature => {
                if (!mapping[planFeature.featureId]) {
                    mapping[planFeature.featureId] = [];
                }
                const plan = plans.find(p => p.id === planId);
                if (plan) {
                    mapping[planFeature.featureId]!.push(plan);
                }
            });
        });

        return mapping;
    }, [planFeatures, plans]);

    // Handle feature removal (placeholder - would need actual implementation)
    const handleFeatureRemove = React.useCallback((feature: FeatureDefinition) => {
        if (feature.isCore) {
            console.warn('Cannot remove core feature:', feature.name);
            return;
        }

        // This would typically show a confirmation dialog
        // and then call a remove feature API
        console.log('Remove feature:', feature.name);
    }, []);

    return (
        <>
            <FeaturePool
                features={features}
                selectedFeatures={selectedFeatures}
                onFeatureSelect={onFeatureSelect}
                onFeatureEdit={openEditModal}
                onFeatureRemove={handleFeatureRemove}
                filters={filters}
                searchTerm={searchTerm}
                onSearchChange={onSearchChange}
                onFiltersChange={onFiltersChange}
                assignedPlans={assignedPlans}
                showFilters={showFilters}
                onToggleFilters={onToggleFilters}
                viewMode={viewMode}
                onViewModeChange={onViewModeChange}
                enableBulkSelect={enableBulkSelect}
                onBulkSelectAll={onBulkSelectAll}
                onBulkSelectNone={onBulkSelectNone}
                className={className}
            />

            <FeatureEditModal
                isOpen={isEditModalOpen}
                onClose={closeEditModal}
                feature={editingFeature}
                onSave={saveFeature}
                isLoading={isEditLoading || isFeatureManagementLoading}
                availablePlans={plans}
                impactAnalysis={impactAnalysis}
            />
        </>
    );
}

// Example usage component showing how to integrate with a parent component
export function FeaturePoolExample() {
    const [selectedFeatures, setSelectedFeatures] = React.useState<string[]>([]);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [showFilters, setShowFilters] = React.useState(false);
    const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('grid');
    const [filters, setFilters] = React.useState<FeatureFilters>({
        categories: [],
        tiers: [],
        assignmentStatus: 'all',
        coreOnly: false,
    });

    // Get features from the feature management hook
    const { features } = useFeatureManagement();

    const handleFeatureSelect = React.useCallback((featureId: string) => {
        setSelectedFeatures(prev => {
            if (prev.includes(featureId)) {
                return prev.filter(id => id !== featureId);
            } else {
                return [...prev, featureId];
            }
        });
    }, []);

    const handleBulkSelectAll = React.useCallback(() => {
        const allFeatureIds = features.map(f => f.id);
        setSelectedFeatures(allFeatureIds);
    }, [features]);

    const handleBulkSelectNone = React.useCallback(() => {
        setSelectedFeatures([]);
    }, []);

    return (
        <div className="h-full">
            <FeaturePoolWithEdit
                features={features}
                selectedFeatures={selectedFeatures}
                onFeatureSelect={handleFeatureSelect}
                filters={filters}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                onFiltersChange={setFilters}
                showFilters={showFilters}
                onToggleFilters={() => setShowFilters(!showFilters)}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                enableBulkSelect={true}
                onBulkSelectAll={handleBulkSelectAll}
                onBulkSelectNone={handleBulkSelectNone}
            />
        </div>
    );
}