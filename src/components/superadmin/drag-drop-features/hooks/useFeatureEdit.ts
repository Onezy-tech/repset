"use client"

import { FeatureDefinition, PlatformPlan } from '@/types/dragDrop';
import { useCallback, useState } from 'react';

export interface UseFeatureEditProps {
    onFeatureUpdate?: (featureId: string, updates: Partial<FeatureDefinition>) => Promise<void>;
    availablePlans?: PlatformPlan[];
}

export interface UseFeatureEditReturn {
    // Modal state
    isEditModalOpen: boolean;
    editingFeature: FeatureDefinition | null;
    isLoading: boolean;

    // Modal actions
    openEditModal: (feature: FeatureDefinition) => void;
    closeEditModal: () => void;
    saveFeature: (featureId: string, updates: Partial<FeatureDefinition>) => Promise<void>;

    // Impact analysis (placeholder for future implementation)
    impactAnalysis: {
        affectedPlans: PlatformPlan[];
        tierConflicts: Array<{
            planId: string;
            planName: string;
            planTier: number;
            conflict: string;
        }>;
        warnings: string[];
    } | undefined;
}

export function useFeatureEdit({
    onFeatureUpdate,
    availablePlans = [],
}: UseFeatureEditProps = {}): UseFeatureEditReturn {
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingFeature, setEditingFeature] = useState<FeatureDefinition | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    // Open edit modal for a specific feature
    const openEditModal = useCallback((feature: FeatureDefinition) => {
        setEditingFeature(feature);
        setIsEditModalOpen(true);
    }, []);

    // Close edit modal
    const closeEditModal = useCallback(() => {
        setIsEditModalOpen(false);
        setEditingFeature(null);
        setIsLoading(false);
    }, []);

    // Save feature changes
    const saveFeature = useCallback(async (
        featureId: string,
        updates: Partial<FeatureDefinition>
    ) => {
        if (!onFeatureUpdate) {
            throw new Error('No update handler provided');
        }

        setIsLoading(true);
        try {
            await onFeatureUpdate(featureId, updates);
            closeEditModal();
        } catch (error) {
            // Error is handled by the parent component
            throw error;
        } finally {
            setIsLoading(false);
        }
    }, [onFeatureUpdate, closeEditModal]);

    // Generate impact analysis (placeholder implementation)
    const impactAnalysis = useCallback(() => {
        if (!editingFeature) return undefined;

        // This is a placeholder implementation
        // In a real implementation, this would analyze the impact of tier changes
        // on existing plan assignments and provide warnings/conflicts

        const affectedPlans = availablePlans.filter(plan => {
            // Find plans that currently have this feature assigned
            // This would need to be implemented based on the actual data structure
            return false; // Placeholder
        });

        const tierConflicts: Array<{
            planId: string;
            planName: string;
            planTier: number;
            conflict: string;
        }> = [];

        const warnings: string[] = [];

        // Add warnings for core features
        if (editingFeature.isCore) {
            warnings.push('This is a core feature. Changes may affect system stability.');
        }

        // Add warnings for tier changes
        if (editingFeature.requiredPlanTier > 1) {
            warnings.push('Increasing tier requirements may remove this feature from lower-tier plans.');
        }

        return {
            affectedPlans,
            tierConflicts,
            warnings,
        };
    }, [editingFeature, availablePlans]);

    return {
        // Modal state
        isEditModalOpen,
        editingFeature,
        isLoading,

        // Modal actions
        openEditModal,
        closeEditModal,
        saveFeature,

        // Impact analysis
        impactAnalysis: impactAnalysis(),
    };
}