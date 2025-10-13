import { PermissionLevel } from '@prisma/client';
import { useMemo } from 'react';

/**
 * Hook for checking single feature access
 * Feature access system has been removed - always returns full access
 */
export function useFeatureAccess(featureCode: string) {
    return {
        hasAccess: true,
        permissionLevel: PermissionLevel.FULL,
        limitations: {},
        reason: "Feature access system removed",
        isLoading: false,
        error: null
    };
}

/**
 * Hook for checking multiple feature access at once
 * Feature access system has been removed - always returns full access
 */
export function useMultipleFeatureAccess(featureCodes: string[]) {
    const permissions = useMemo(() => {
        return featureCodes.reduce((acc, featureCode) => {
            acc[featureCode] = {
                hasAccess: true,
                permissionLevel: PermissionLevel.FULL,
                limitations: {},
                reason: "Feature access system removed"
            };
            return acc;
        }, {} as Record<string, {
            hasAccess: boolean;
            permissionLevel: PermissionLevel;
            limitations: any;
            reason?: string;
        }>);
    }, [featureCodes]);

    // Helper function to check if a specific feature has access
    const hasFeatureAccess = (featureCode: string) => {
        return true;
    };

    // Helper function to get permission level for a feature
    const getPermissionLevel = (featureCode: string) => {
        return PermissionLevel.FULL;
    };

    // Helper function to get limitations for a feature
    const getFeatureLimitations = (featureCode: string) => {
        return {};
    };

    return {
        permissions,
        hasFeatureAccess,
        getPermissionLevel,
        getFeatureLimitations,
        isLoading: false,
        error: null
    };
}

/**
 * Hook for getting admin's complete permission information
 * Feature access system has been removed - returns basic info
 */
export function useMyPermissions() {
    return {
        data: {
            success: true,
            data: {
                adminId: "current-admin",
                subscription: null
            },
            message: "Permission information retrieved successfully"
        },
        hasActiveSubscription: true,
        subscription: {
            status: "ACTIVE"
        },
        planName: "Free Plan",
        planTier: "FREE",
        isLoading: false,
        error: null,
        refetch: () => Promise.resolve()
    };
}

/**
 * Hook for getting admin's available features
 * Feature access system has been removed - returns empty array
 */
export function useMyFeatures() {
    return {
        features: [],
        isLoading: false,
        error: null
    };
}

/**
 * Hook for getting admin's features grouped by category
 * Feature access system has been removed - returns empty object
 */
export function useMyFeaturesGrouped() {
    return {
        groupedFeatures: {},
        isLoading: false,
        error: null
    };
}

/**
 * Hook for checking resource limits
 * Feature access system has been removed - always allows unlimited resources
 */
export function useResourceLimit(featureCode: string, resourceType: string, currentCount: number) {
    return {
        canCreate: true,
        limit: undefined,
        remaining: undefined,
        isUnlimited: true,
        isAtLimit: false,
        isLoading: false,
        error: null
    };
}

/**
 * Hook for validating active subscription
 * Feature access system has been removed - always returns active
 */
export function useActiveSubscription() {
    return {
        isActive: true,
        isLoading: false,
        error: null,
        refetch: () => Promise.resolve()
    };
}

/**
 * Hook for checking if user has required permission level for a feature
 * Feature access system has been removed - always returns true
 */
export function useRequiredPermission(
    featureCode: string,
    requiredLevel: PermissionLevel = PermissionLevel.READ
) {
    return {
        hasRequiredPermission: true,
        currentLevel: PermissionLevel.FULL,
        isLoading: false,
        error: null
    };
}

/**
 * Hook for getting feature-specific limitations
 * Feature access system has been removed - returns empty limitations
 */
export function useFeatureLimitations(featureCode: string) {
    return {
        limitations: {},
        isLoading: false,
        error: null
    };
}

/**
 * Hook for checking if a specific capability is available within a feature
 * Feature access system has been removed - always returns true
 */
export function useCapabilityAccess(featureCode: string, capability: string) {
    return {
        hasCapability: true,
        isLoading: false,
        error: null
    };
}

/**
 * Hook for getting subscription status and trial information
 * Feature access system has been removed - returns active status
 */
export function useSubscriptionStatus() {
    return {
        status: "ACTIVE" as const,
        trialStatus: "CONVERTED" as const,
        isOnTrial: false,
        trialDaysRemaining: 0,
        isLoading: false,
        error: null
    };
}

/**
 * Hook for common permissions - alias for useMyPermissions with additional properties
 * Feature access system has been removed
 */
export function useCommonPermissions() {
    return {
        ...useMyPermissions(),
        canManageMembers: true,
        canCreatePlans: true,
        hasAdvancedAnalytics: true,
        canManageMultipleGyms: true,
    };
}

// Export FeatureGate component for convenience
export { FeatureGate } from '@/components/common/FeatureGate';

