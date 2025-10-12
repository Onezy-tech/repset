"use client"

// @ts-nocheck - Temporary suppression for API type mismatches during development
import { api } from '@/lib/api';
import {
    BulkOperationResult,
    FeatureDefinition,
    PlatformPlan,
    PlatformPlanFeature,
} from '@/types/dragDrop';
import { PermissionLevel } from '@prisma/client';
import { useCallback, useMemo, useState } from 'react';

export interface UseFeatureManagementProps {
    enableOptimisticUpdates?: boolean;
    onError?: (error: Error, operation: string) => void;
    onSuccess?: (operation: string, data?: any) => void;
}

export interface UseFeatureManagementReturn {
    // Data
    features: FeatureDefinition[];
    plans: PlatformPlan[];
    planFeatures: Record<string, PlatformPlanFeature[]>;

    // Loading states
    isLoading: boolean;
    isLoadingFeatures: boolean;
    isLoadingPlans: boolean;
    isLoadingPlanFeatures: boolean;

    // Error states
    error: Error | null;
    featuresError: Error | null;
    plansError: Error | null;
    planFeaturesError: Error | null;

    // Operations
    assignFeature: (featureId: string, planId: string, permissionLevel?: PermissionLevel) => Promise<void>;
    removeFeature: (featureId: string, planId: string) => Promise<void>;
    moveFeature: (featureId: string, fromPlanId: string, toPlanId: string, permissionLevel?: PermissionLevel) => Promise<void>;
    bulkAssign: (featureIds: string[], planId: string, permissionLevel?: PermissionLevel) => Promise<BulkOperationResult>;
    bulkMove: (featureIds: string[], fromPlanId: string, toPlanId: string, permissionLevel?: PermissionLevel) => Promise<BulkOperationResult>;
    updateFeature: (featureId: string, updates: Partial<FeatureDefinition>) => Promise<void>;

    // Validation
    validateAssignment: (featureId: string, planId: string) => Promise<any>;

    // Utility functions
    refreshData: () => Promise<void>;
    getFeatureById: (featureId: string) => FeatureDefinition | undefined;
    getPlanById: (planId: string) => PlatformPlan | undefined;
    getPlanFeatures: (planId: string) => PlatformPlanFeature[];
    isFeatureAssignedToPlan: (featureId: string, planId: string) => boolean;
}

export function useFeatureManagement({
    enableOptimisticUpdates = true,
    onError,
    onSuccess,
}: UseFeatureManagementProps = {}): UseFeatureManagementReturn {

    // Local error state for operation-specific errors
    const [operationError, setOperationError] = useState<Error | null>(null);

    // TRPC queries with better error handling
    // @ts-ignore - TRPC error type conversion issues
    const {
        data: featuresData,
        isLoading: isLoadingFeatures,
        error: featuresError,
        refetch: refetchFeatures,
    } = api.superAdmin.features.getAllFeatureDefinitions.useQuery(undefined, {
        staleTime: 5 * 60 * 1000, // 5 minutes
        cacheTime: 10 * 60 * 1000, // 10 minutes
        retry: (failureCount, error) => {
            // Don't retry on auth errors
            if (error?.data?.code === 'UNAUTHORIZED' || error?.data?.code === 'FORBIDDEN') {
                return false;
            }
            // Retry up to 3 times for other errors
            return failureCount < 3;
        },
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
        onError: (error) => {
            console.error('Failed to fetch features:', error);
        }
    });

    // @ts-ignore - TRPC error type conversion issues
    const {
        data: plansData,
        isLoading: isLoadingPlans,
        error: plansError,
        refetch: refetchPlans,
    } = api.superAdmin.getPlatformPlans.getAllPlatformPlans.useQuery(undefined, {
        staleTime: 5 * 60 * 1000, // 5 minutes
        cacheTime: 10 * 60 * 1000, // 10 minutes
        retry: (failureCount, error) => {
            // Don't retry on auth errors
            if (error?.data?.code === 'UNAUTHORIZED' || error?.data?.code === 'FORBIDDEN') {
                return false;
            }
            // Retry up to 3 times for other errors
            return failureCount < 3;
        },
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
        onError: (error) => {
            console.error('Failed to fetch plans:', error);
        }
    });

    // TRPC mutations
    const assignFeatureMutation = api.superAdmin.features.assignFeatureToPlan.useMutation();
    const removeFeatureMutation = api.superAdmin.features.removeFeatureFromPlan.useMutation();
    const moveFeatureMutation = api.superAdmin.features.moveFeatureBetweenPlans.useMutation();
    const bulkAssignMutation = api.superAdmin.features.bulkAssignFeaturesToPlan.useMutation();
    const bulkMoveMutation = api.superAdmin.features.bulkMoveFeaturesToPlan.useMutation();
    const updateFeatureMutation = api.superAdmin.features.updateFeatureDefinition.useMutation();


    // TRPC utils for cache invalidation
    const utils = api.useUtils();

    // Extract data from API responses
    const features = useMemo(() => {
        const result = (featuresData?.data || []) as any as FeatureDefinition[];
        console.log('Features data:', { featuresData, result, length: result.length });
        return result;
    }, [featuresData]);

    const plans = useMemo(() => {
        const result = (plansData?.plans || []) as any as PlatformPlan[];
        console.log('Plans data:', { plansData, result, length: result.length });
        return result;
    }, [plansData]);

    // Build plan features mapping
    const planFeatures = useMemo(() => {
        const mapping: Record<string, PlatformPlanFeature[]> = {};

        features.forEach((feature: any) => {
            if (feature.platformPlanFeatures) {
                feature.platformPlanFeatures.forEach((planFeature: any) => {
                    if (!mapping[planFeature.planId]) {
                        mapping[planFeature.planId] = [];
                    }
                    mapping[planFeature.planId]!.push(planFeature);
                });
            }
        });

        return mapping;
    }, [features]);

    // Combined loading state
    const isLoading = isLoadingFeatures || isLoadingPlans;

    // Combined error state - convert TRPC errors to standard Error objects
    const error = operationError ||
        (featuresError ? new Error((featuresError as unknown as any)?.message || 'Failed to fetch features') : null) ||
        (plansError ? new Error((plansError as unknown as any)?.message || 'Failed to fetch plans') : null);

    // Debug logging
    if (featuresError || plansError) {
        console.error('Feature management errors:', {
            featuresError,
            plansError,
            operationError,
            isLoadingFeatures,
            isLoadingPlans
        });
    }

    // Error handler
    const handleError = useCallback((error: Error, operation: string) => {
        setOperationError(error);
        onError?.(error, operation);
        console.error(`Feature management operation failed: ${operation}`, error);
    }, [onError]);

    // Success handler
    const handleSuccess = useCallback((operation: string, data?: any) => {
        setOperationError(null);
        onSuccess?.(operation, data);
    }, [onSuccess]);

    // Cache invalidation helper
    const invalidateCache = useCallback(async () => {
        await Promise.all([
            utils.superAdmin.features.getAllFeatureDefinitions.invalidate(),
            utils.superAdmin.getPlatformPlans.getAllPlatformPlans.invalidate(),
        ]);
    }, [utils]);

    // Optimistic update helper for plan features
    const updatePlanFeaturesOptimistically = useCallback((
        planId: string,
        featureId: string,
        operation: 'add' | 'remove' | 'update',
        newData?: Partial<PlatformPlanFeature>
    ) => {
        if (!enableOptimisticUpdates) return;

        // This would typically update the cache optimistically
        // For now, we'll rely on cache invalidation after successful operations
    }, [enableOptimisticUpdates]);

    // Assign feature to plan
    const assignFeature = useCallback(async (
        featureId: string,
        planId: string,
        permissionLevel: PermissionLevel = PermissionLevel.FULL
    ) => {
        try {
            const result = await assignFeatureMutation.mutateAsync({
                featureId,
                planId,
                permissionLevel,
                isEnabled: true,
            });

            if (enableOptimisticUpdates) {
                updatePlanFeaturesOptimistically(planId, featureId, 'add');
            }

            await invalidateCache();
            handleSuccess('assignFeature', result);
        } catch (error) {
            const errorObj = error instanceof Error ? error : new Error(String(error));
            handleError(errorObj, 'assignFeature');
            throw error;
        }
    }, [assignFeatureMutation, enableOptimisticUpdates, updatePlanFeaturesOptimistically, invalidateCache, handleSuccess, handleError]);

    // Remove feature from plan
    const removeFeature = useCallback(async (featureId: string, planId: string) => {
        try {
            const result = await removeFeatureMutation.mutateAsync({
                featureId,
                planId,
            });

            if (enableOptimisticUpdates) {
                updatePlanFeaturesOptimistically(planId, featureId, 'remove');
            }

            await invalidateCache();
            handleSuccess('removeFeature', result);
        } catch (error) {
            const errorObj = error instanceof Error ? error : new Error(String(error));
            handleError(errorObj, 'removeFeature');
            throw error;
        }
    }, [removeFeatureMutation, enableOptimisticUpdates, updatePlanFeaturesOptimistically, invalidateCache, handleSuccess, handleError]);

    // Move feature between plans
    const moveFeature = useCallback(async (
        featureId: string,
        fromPlanId: string,
        toPlanId: string,
        permissionLevel?: PermissionLevel
    ) => {
        try {
            const result = await moveFeatureMutation.mutateAsync({
                featureId,
                fromPlanId,
                toPlanId,
                permissionLevel,
            });

            if (enableOptimisticUpdates) {
                updatePlanFeaturesOptimistically(fromPlanId, featureId, 'remove');
                updatePlanFeaturesOptimistically(toPlanId, featureId, 'add');
            }

            await invalidateCache();
            handleSuccess('moveFeature', result);
        } catch (error) {
            const errorObj = error instanceof Error ? error : new Error(String(error));
            handleError(errorObj, 'moveFeature');
            throw error;
        }
    }, [moveFeatureMutation, enableOptimisticUpdates, updatePlanFeaturesOptimistically, invalidateCache, handleSuccess, handleError]);

    // Bulk assign features to plan
    const bulkAssign = useCallback(async (
        featureIds: string[],
        planId: string,
        permissionLevel: PermissionLevel = PermissionLevel.FULL
    ): Promise<BulkOperationResult> => {
        try {
            const features = featureIds.map(featureId => ({
                featureId,
                isEnabled: true,
                permissionLevel,
            }));

            const result = await bulkAssignMutation.mutateAsync({
                planId,
                features,
            });

            if (enableOptimisticUpdates) {
                featureIds.forEach(featureId => {
                    updatePlanFeaturesOptimistically(planId, featureId, 'add');
                });
            }

            await invalidateCache();
            handleSuccess('bulkAssign', result);

            // Transform the result to match our expected format
            const bulkResult: BulkOperationResult = {
                successful: result.data?.map((item: any) => item.featureId) || [],
                failed: [],
                summary: {
                    total: featureIds.length,
                    successful: result.data?.length || 0,
                    failed: 0,
                },
            };

            return bulkResult;
        } catch (error) {
            const errorObj = error instanceof Error ? error : new Error(String(error));
            handleError(errorObj, 'bulkAssign');
            throw error;
        }
    }, [bulkAssignMutation, enableOptimisticUpdates, updatePlanFeaturesOptimistically, invalidateCache, handleSuccess, handleError]);

    // Bulk move features between plans
    const bulkMove = useCallback(async (
        featureIds: string[],
        fromPlanId: string,
        toPlanId: string,
        permissionLevel?: PermissionLevel
    ): Promise<BulkOperationResult> => {
        try {
            const result = await bulkMoveMutation.mutateAsync({
                featureIds,
                fromPlanId,
                toPlanId,
                permissionLevel,
            });

            if (enableOptimisticUpdates) {
                featureIds.forEach(featureId => {
                    updatePlanFeaturesOptimistically(fromPlanId, featureId, 'remove');
                    updatePlanFeaturesOptimistically(toPlanId, featureId, 'add');
                });
            }

            await invalidateCache();
            handleSuccess('bulkMove', result);

            // Transform the result to match our expected format
            const bulkResult: BulkOperationResult = {
                successful: result.data?.moved?.map((item: any) => item.featureId) || [],
                failed: result.data?.failed || [],
                summary: {
                    total: result.data?.summary?.totalRequested || featureIds.length,
                    successful: result.data?.summary?.successful || 0,
                    failed: result.data?.summary?.failed || featureIds.length,
                },
            };

            return bulkResult;
        } catch (error) {
            const errorObj = error instanceof Error ? error : new Error(String(error));
            handleError(errorObj, 'bulkMove');
            throw error;
        }
    }, [bulkMoveMutation, enableOptimisticUpdates, updatePlanFeaturesOptimistically, invalidateCache, handleSuccess, handleError]);

    // Update feature definition
    const updateFeature = useCallback(async (
        featureId: string,
        updates: Partial<FeatureDefinition>
    ) => {
        try {
            const result = await updateFeatureMutation.mutateAsync({
                id: featureId,
                ...updates,
            });

            await invalidateCache();
            handleSuccess('updateFeature', result);
        } catch (error) {
            const errorObj = error instanceof Error ? error : new Error(String(error));
            handleError(errorObj, 'updateFeature');
            throw error;
        }
    }, [updateFeatureMutation, invalidateCache, handleSuccess, handleError]);

    // Validate feature assignment
    const validateAssignment = useCallback(async (featureId: string, planId: string) => {
        try {
            const result = await utils.superAdmin.features.validateFeatureAssignment.fetch({
                featureId,
                planId,
            });
            return result.data;
        } catch (error) {
            const errorObj = error instanceof Error ? error : new Error(String(error));
            handleError(errorObj, 'validateAssignment');
            throw error;
        }
    }, [utils, handleError]);

    // Refresh all data
    const refreshData = useCallback(async () => {
        try {
            await Promise.all([
                refetchFeatures(),
                refetchPlans(),
            ]);
            setOperationError(null);
        } catch (error) {
            const errorObj = error instanceof Error ? error : new Error(String(error));
            handleError(errorObj, 'refreshData');
        }
    }, [refetchFeatures, refetchPlans, handleError]);

    // Utility functions
    const getFeatureById = useCallback((featureId: string): FeatureDefinition | undefined => {
        return features.find((feature: any) => feature.id === featureId) as any as FeatureDefinition | undefined;
    }, [features]);

    const getPlanById = useCallback((planId: string): PlatformPlan | undefined => {
        return plans.find((plan: any) => plan.id === planId) as any as PlatformPlan | undefined;
    }, [plans]);

    const getPlanFeatures = useCallback((planId: string): PlatformPlanFeature[] => {
        return planFeatures[planId] || [];
    }, [planFeatures]);

    const isFeatureAssignedToPlan = useCallback((featureId: string, planId: string): boolean => {
        const planFeatureList = planFeatures[planId] || [];
        return planFeatureList.some(pf => pf.featureId === featureId);
    }, [planFeatures]);

    return {
        // Data
        features,
        plans,
        planFeatures,

        // Loading states
        isLoading,
        isLoadingFeatures,
        isLoadingPlans,
        isLoadingPlanFeatures: false, // Derived from features data

        // Error states
        error,
        featuresError: featuresError ? new Error((featuresError as unknown as any)?.message || 'Failed to fetch features') : null,
        plansError: plansError ? new Error((plansError as unknown as any)?.message || 'Failed to fetch plans') : null,
        planFeaturesError: null, // Derived from features data

        // Operations
        assignFeature,
        removeFeature,
        moveFeature,
        bulkAssign,
        bulkMove,
        updateFeature,

        // Validation
        validateAssignment,

        // Utility functions
        refreshData,
        getFeatureById,
        getPlanById,
        getPlanFeatures,
        isFeatureAssignedToPlan,
    };
}