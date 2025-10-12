"use client"

import { BulkOperation, BulkOperationResult, FeatureDefinition } from '@/types/dragDrop';
import { PermissionLevel } from '@prisma/client';
import { useCallback, useState } from 'react';
import { useFeatureManagement } from './useFeatureManagement';

export interface UseBulkOperationsProps {
    onOperationStart?: (operation: BulkOperation) => void;
    onOperationComplete?: (operation: BulkOperation, result: BulkOperationResult) => void;
    onOperationError?: (operation: BulkOperation, error: Error) => void;
    onSelectionChange?: (selectedFeatures: FeatureDefinition[]) => void;
}

export interface BulkOperationProgress {
    operation: BulkOperation | null;
    isExecuting: boolean;
    progress: number; // 0-100
    currentStep: string;
    completed: number;
    total: number;
    errors: Array<{
        featureId: string;
        reason: string;
    }>;
}

export interface UseBulkOperationsReturn {
    // Selection state
    selectedFeatures: FeatureDefinition[];
    selectedFeatureIds: string[];
    selectionCount: number;

    // Selection operations
    selectFeature: (feature: FeatureDefinition) => void;
    deselectFeature: (featureId: string) => void;
    toggleFeatureSelection: (feature: FeatureDefinition) => void;
    selectMultipleFeatures: (features: FeatureDefinition[]) => void;
    selectAllFeatures: (features: FeatureDefinition[]) => void;
    clearSelection: () => void;
    isFeatureSelected: (featureId: string) => boolean;

    // Bulk operations
    executeBulkAssign: (planId: string, permissionLevel?: PermissionLevel) => Promise<BulkOperationResult>;
    executeBulkRemove: (planId: string) => Promise<BulkOperationResult>;
    executeBulkMove: (fromPlanId: string, toPlanId: string, permissionLevel?: PermissionLevel) => Promise<BulkOperationResult>;

    // Operation state
    operationProgress: BulkOperationProgress;
    lastResult: BulkOperationResult | null;
    isExecuting: boolean;

    // Validation
    validateBulkOperation: (operation: BulkOperation) => {
        isValid: boolean;
        warnings: string[];
        errors: string[];
        coreFeatureCount: number;
        tierConflicts: Array<{
            featureId: string;
            featureName: string;
            requiredTier: number;
            planTier: number;
        }>;
    };

    // Utility functions
    getSelectionStats: () => {
        total: number;
        coreFeatures: number;
        nonCoreFeatures: number;
        categories: string[];
        tiers: number[];
    };
}

export function useBulkOperations({
    onOperationStart,
    onOperationComplete,
    onOperationError,
    onSelectionChange,
}: UseBulkOperationsProps = {}): UseBulkOperationsReturn {
    // State
    const [selectedFeatures, setSelectedFeatures] = useState<FeatureDefinition[]>([]);
    const [operationProgress, setOperationProgress] = useState<BulkOperationProgress>({
        operation: null,
        isExecuting: false,
        progress: 0,
        currentStep: '',
        completed: 0,
        total: 0,
        errors: [],
    });
    const [lastResult, setLastResult] = useState<BulkOperationResult | null>(null);

    // Feature management hook
    const {
        bulkAssign,
        bulkMove,
        removeFeature,
        plans,
        getFeatureById,
        getPlanById,
    } = useFeatureManagement();

    // Derived state
    const selectedFeatureIds = selectedFeatures.map(f => f.id);
    const selectionCount = selectedFeatures.length;
    const isExecuting = operationProgress.isExecuting;

    // Selection operations
    const selectFeature = useCallback((feature: FeatureDefinition) => {
        setSelectedFeatures(prev => {
            if (prev.some(f => f.id === feature.id)) {
                return prev; // Already selected
            }
            const newSelection = [...prev, feature];
            onSelectionChange?.(newSelection);
            return newSelection;
        });
    }, [onSelectionChange]);

    const deselectFeature = useCallback((featureId: string) => {
        setSelectedFeatures(prev => {
            const newSelection = prev.filter(f => f.id !== featureId);
            onSelectionChange?.(newSelection);
            return newSelection;
        });
    }, [onSelectionChange]);

    const toggleFeatureSelection = useCallback((feature: FeatureDefinition) => {
        setSelectedFeatures(prev => {
            const isSelected = prev.some(f => f.id === feature.id);
            const newSelection = isSelected
                ? prev.filter(f => f.id !== feature.id)
                : [...prev, feature];
            onSelectionChange?.(newSelection);
            return newSelection;
        });
    }, [onSelectionChange]);

    const selectMultipleFeatures = useCallback((features: FeatureDefinition[]) => {
        setSelectedFeatures(prev => {
            const existingIds = new Set(prev.map(f => f.id));
            const newFeatures = features.filter(f => !existingIds.has(f.id));
            const newSelection = [...prev, ...newFeatures];
            onSelectionChange?.(newSelection);
            return newSelection;
        });
    }, [onSelectionChange]);

    const selectAllFeatures = useCallback((features: FeatureDefinition[]) => {
        setSelectedFeatures(features);
        onSelectionChange?.(features);
    }, [onSelectionChange]);

    const clearSelection = useCallback(() => {
        setSelectedFeatures([]);
        onSelectionChange?.([]);
    }, [onSelectionChange]);

    const isFeatureSelected = useCallback((featureId: string): boolean => {
        return selectedFeatures.some(f => f.id === featureId);
    }, [selectedFeatures]);

    // Progress tracking helper
    const updateProgress = useCallback((
        step: string,
        completed: number,
        total: number,
        errors: Array<{ featureId: string; reason: string }> = []
    ) => {
        const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
        setOperationProgress(prev => ({
            ...prev,
            currentStep: step,
            progress,
            completed,
            total,
            errors: [...prev.errors, ...errors],
        }));
    }, []);

    // Validation helper
    const validateBulkOperation = useCallback((operation: BulkOperation) => {
        const warnings: string[] = [];
        const errors: string[] = [];
        const tierConflicts: Array<{
            featureId: string;
            featureName: string;
            requiredTier: number;
            planTier: number;
        }> = [];

        // Get target plan for tier validation
        const targetPlan = operation.targetPlanId ? getPlanById(operation.targetPlanId) : null;

        // Count core features
        const coreFeatureCount = selectedFeatures.filter(f => f.isCore).length;

        // Validate each selected feature
        selectedFeatures.forEach(feature => {
            // Core feature validation for removal operations
            if (operation.type === 'remove' && feature.isCore) {
                warnings.push(`Core feature "${feature.name}" cannot be removed`);
            }

            // Tier compatibility validation
            if (targetPlan && feature.requiredPlanTier > targetPlan.tier) {
                tierConflicts.push({
                    featureId: feature.id,
                    featureName: feature.name,
                    requiredTier: feature.requiredPlanTier,
                    planTier: targetPlan.tier,
                });
                errors.push(`Feature "${feature.name}" requires tier ${feature.requiredPlanTier} but target plan is tier ${targetPlan.tier}`);
            }
        });

        // Operation-specific validations
        if (operation.type === 'move' && operation.sourcePlanId === operation.targetPlanId) {
            errors.push('Source and target plans cannot be the same');
        }

        if (selectedFeatures.length === 0) {
            errors.push('No features selected');
        }

        if (operation.type !== 'remove' && !operation.targetPlanId) {
            errors.push('Target plan is required');
        }

        if ((operation.type === 'remove' || operation.type === 'move') && !operation.sourcePlanId) {
            errors.push('Source plan is required');
        }

        return {
            isValid: errors.length === 0,
            warnings,
            errors,
            coreFeatureCount,
            tierConflicts,
        };
    }, [selectedFeatures, getPlanById]);

    // Execute bulk assign operation
    const executeBulkAssign = useCallback(async (
        planId: string,
        permissionLevel: PermissionLevel = PermissionLevel.READ
    ): Promise<BulkOperationResult> => {
        const operation: BulkOperation = {
            type: 'assign',
            featureIds: selectedFeatureIds,
            targetPlanId: planId,
            permissionLevel,
        };

        // Validate operation
        const validation = validateBulkOperation(operation);
        if (!validation.isValid) {
            const error = new Error(`Validation failed: ${validation.errors.join(', ')}`);
            onOperationError?.(operation, error);
            throw error;
        }

        // Start operation
        setOperationProgress({
            operation,
            isExecuting: true,
            progress: 0,
            currentStep: 'Starting bulk assignment...',
            completed: 0,
            total: selectedFeatureIds.length,
            errors: [],
        });

        onOperationStart?.(operation);

        try {
            updateProgress('Assigning features to plan...', 0, selectedFeatureIds.length);

            const result = await bulkAssign(selectedFeatureIds, planId, permissionLevel);

            updateProgress('Assignment completed', result.summary.successful, selectedFeatureIds.length);

            setLastResult(result);
            onOperationComplete?.(operation, result);

            // Clear selection if all operations were successful
            if (result.summary.failed === 0) {
                clearSelection();
            }

            return result;
        } catch (error) {
            const errorResult: BulkOperationResult = {
                successful: [],
                failed: selectedFeatureIds.map(id => ({
                    featureId: id,
                    reason: (error as Error).message,
                })),
                summary: {
                    total: selectedFeatureIds.length,
                    successful: 0,
                    failed: selectedFeatureIds.length,
                },
            };

            setLastResult(errorResult);
            onOperationError?.(operation, error as Error);
            throw error;
        } finally {
            setOperationProgress(prev => ({
                ...prev,
                isExecuting: false,
            }));
        }
    }, [selectedFeatureIds, validateBulkOperation, onOperationStart, onOperationComplete, onOperationError, bulkAssign, clearSelection, updateProgress]);

    // Execute bulk remove operation
    const executeBulkRemove = useCallback(async (planId: string): Promise<BulkOperationResult> => {
        const operation: BulkOperation = {
            type: 'remove',
            featureIds: selectedFeatureIds,
            sourcePlanId: planId,
        };

        // Validate operation
        const validation = validateBulkOperation(operation);
        if (!validation.isValid) {
            const error = new Error(`Validation failed: ${validation.errors.join(', ')}`);
            onOperationError?.(operation, error);
            throw error;
        }

        // Start operation
        setOperationProgress({
            operation,
            isExecuting: true,
            progress: 0,
            currentStep: 'Starting bulk removal...',
            completed: 0,
            total: selectedFeatureIds.length,
            errors: [],
        });

        onOperationStart?.(operation);

        try {
            updateProgress('Removing features from plan...', 0, selectedFeatureIds.length);

            const successful: string[] = [];
            const failed: Array<{ featureId: string; reason: string }> = [];

            // Process each feature individually since we don't have a bulk remove API
            for (let i = 0; i < selectedFeatures.length; i++) {
                const feature = selectedFeatures[i]!;

                try {
                    // Skip core features
                    if (feature.isCore) {
                        failed.push({
                            featureId: feature.id,
                            reason: 'Core features cannot be removed',
                        });
                        continue;
                    }

                    await removeFeature(feature.id, planId);
                    successful.push(feature.id);

                    updateProgress(
                        `Removing feature ${i + 1} of ${selectedFeatures.length}...`,
                        i + 1,
                        selectedFeatures.length
                    );
                } catch (error) {
                    failed.push({
                        featureId: feature.id,
                        reason: (error as Error).message,
                    });
                }
            }

            const result: BulkOperationResult = {
                successful,
                failed,
                summary: {
                    total: selectedFeatureIds.length,
                    successful: successful.length,
                    failed: failed.length,
                },
            };

            updateProgress('Removal completed', successful.length, selectedFeatureIds.length);

            setLastResult(result);
            onOperationComplete?.(operation, result);

            // Clear selection if all operations were successful
            if (result.summary.failed === 0) {
                clearSelection();
            }

            return result;
        } catch (error) {
            const errorResult: BulkOperationResult = {
                successful: [],
                failed: selectedFeatureIds.map(id => ({
                    featureId: id,
                    reason: (error as Error).message,
                })),
                summary: {
                    total: selectedFeatureIds.length,
                    successful: 0,
                    failed: selectedFeatureIds.length,
                },
            };

            setLastResult(errorResult);
            onOperationError?.(operation, error as Error);
            throw error;
        } finally {
            setOperationProgress(prev => ({
                ...prev,
                isExecuting: false,
            }));
        }
    }, [selectedFeatureIds, selectedFeatures, validateBulkOperation, onOperationStart, onOperationComplete, onOperationError, removeFeature, clearSelection, updateProgress]);

    // Execute bulk move operation
    const executeBulkMove = useCallback(async (
        fromPlanId: string,
        toPlanId: string,
        permissionLevel?: PermissionLevel
    ): Promise<BulkOperationResult> => {
        const operation: BulkOperation = {
            type: 'move',
            featureIds: selectedFeatureIds,
            sourcePlanId: fromPlanId,
            targetPlanId: toPlanId,
            permissionLevel,
        };

        // Validate operation
        const validation = validateBulkOperation(operation);
        if (!validation.isValid) {
            const error = new Error(`Validation failed: ${validation.errors.join(', ')}`);
            onOperationError?.(operation, error);
            throw error;
        }

        // Start operation
        setOperationProgress({
            operation,
            isExecuting: true,
            progress: 0,
            currentStep: 'Starting bulk move...',
            completed: 0,
            total: selectedFeatureIds.length,
            errors: [],
        });

        onOperationStart?.(operation);

        try {
            updateProgress('Moving features between plans...', 0, selectedFeatureIds.length);

            const result = await bulkMove(selectedFeatureIds, fromPlanId, toPlanId, permissionLevel);

            updateProgress('Move completed', result.summary.successful, selectedFeatureIds.length);

            setLastResult(result);
            onOperationComplete?.(operation, result);

            // Clear selection if all operations were successful
            if (result.summary.failed === 0) {
                clearSelection();
            }

            return result;
        } catch (error) {
            const errorResult: BulkOperationResult = {
                successful: [],
                failed: selectedFeatureIds.map(id => ({
                    featureId: id,
                    reason: (error as Error).message,
                })),
                summary: {
                    total: selectedFeatureIds.length,
                    successful: 0,
                    failed: selectedFeatureIds.length,
                },
            };

            setLastResult(errorResult);
            onOperationError?.(operation, error as Error);
            throw error;
        } finally {
            setOperationProgress(prev => ({
                ...prev,
                isExecuting: false,
            }));
        }
    }, [selectedFeatureIds, validateBulkOperation, onOperationStart, onOperationComplete, onOperationError, bulkMove, clearSelection, updateProgress]);

    // Get selection statistics
    const getSelectionStats = useCallback(() => {
        const coreFeatures = selectedFeatures.filter(f => f.isCore).length;
        const nonCoreFeatures = selectedFeatures.length - coreFeatures;
        const categories = [...new Set(selectedFeatures.map(f => f.category))];
        const tiers = [...new Set(selectedFeatures.map(f => f.requiredPlanTier))].sort((a, b) => a - b);

        return {
            total: selectedFeatures.length,
            coreFeatures,
            nonCoreFeatures,
            categories,
            tiers,
        };
    }, [selectedFeatures]);

    return {
        // Selection state
        selectedFeatures,
        selectedFeatureIds,
        selectionCount,

        // Selection operations
        selectFeature,
        deselectFeature,
        toggleFeatureSelection,
        selectMultipleFeatures,
        selectAllFeatures,
        clearSelection,
        isFeatureSelected,

        // Bulk operations
        executeBulkAssign,
        executeBulkRemove,
        executeBulkMove,

        // Operation state
        operationProgress,
        lastResult,
        isExecuting,

        // Validation
        validateBulkOperation,

        // Utility functions
        getSelectionStats,
    };
}