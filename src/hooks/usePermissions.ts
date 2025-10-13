/**
 * Permission Hooks
 * 
 * Provides React hooks for accessing user permissions, subscription status,
 * and plan features in components.
 */

import { api } from "@/trpc";
import { useUser } from "@clerk/nextjs";
import { useMemo } from "react";

/**
 * Subscription status and plan information
 */
export interface SubscriptionInfo {
    hasActiveSubscription: boolean;
    subscription: {
        id: string;
        status: string;
        planId: string;
        currentPeriodEnd: Date;
    } | null;
    planName: string;
    planTier: number;
    isLoading: boolean;
    error?: string;
}

/**
 * Common permissions data shared across components
 */
export interface CommonPermissions {
    canManageMembers: boolean;
    canManageStaff: boolean;
    canViewAnalytics: boolean;
    canManageFinances: boolean;
    canManageMultipleGyms: boolean;
    canCreatePlans: boolean;
    hasAdvancedAnalytics: boolean;
    isLoading: boolean;
    error?: string;
}

/**
 * Plan features data structure
 */
export interface PlanFeature {
    id: string;
    name: string;
    description: string;
    category: string;
    enabled: boolean;
    tier: number;
}

/**
 * Plan features response
 */
export interface PlanFeaturesData {
    data: PlanFeature[];
    isLoading: boolean;
    error?: string;
}

/**
 * Hook for accessing current user's subscription and permission data
 */
export function useMyPermissions(): SubscriptionInfo {
    const { user, isLoaded } = useUser();

    // Mock subscription data for now - replace with actual API calls
    const subscriptionQuery = api.user.getSubscription.useQuery(
        undefined,
        {
            enabled: isLoaded && !!user,
            retry: false,
        }
    );

    return useMemo(() => {
        if (!isLoaded || subscriptionQuery.isLoading) {
            return {
                hasActiveSubscription: false,
                subscription: null,
                planName: "Free",
                planTier: 0,
                isLoading: true,
            };
        }

        if (subscriptionQuery.error) {
            return {
                hasActiveSubscription: false,
                subscription: null,
                planName: "Free",
                planTier: 0,
                isLoading: false,
                error: "Failed to load subscription data",
            };
        }

        const subscriptionData = subscriptionQuery.data;

        return {
            hasActiveSubscription: subscriptionData?.hasActiveSubscription ?? false,
            subscription: subscriptionData?.subscription ?? null,
            planName: subscriptionData?.planName ?? "Free",
            planTier: subscriptionData?.planTier ?? 0,
            isLoading: false,
        };
    }, [isLoaded, subscriptionQuery.isLoading, subscriptionQuery.error, subscriptionQuery.data]);
}

/**
 * Hook for accessing common permissions shared across components
 */
export function useCommonPermissions(): CommonPermissions {
    const { user, isLoaded } = useUser();

    // Mock permissions data for now - replace with actual API calls
    const permissionsQuery = api.user.getPermissions.useQuery(
        undefined,
        {
            enabled: isLoaded && !!user,
            retry: false,
        }
    );

    return useMemo(() => {
        if (!isLoaded || permissionsQuery.isLoading) {
            return {
                canManageMembers: false,
                canManageStaff: false,
                canViewAnalytics: false,
                canManageFinances: false,
                canManageMultipleGyms: false,
                canCreatePlans: false,
                hasAdvancedAnalytics: false,
                isLoading: true,
            };
        }

        if (permissionsQuery.error) {
            return {
                canManageMembers: false,
                canManageStaff: false,
                canViewAnalytics: false,
                canManageFinances: false,
                canManageMultipleGyms: false,
                canCreatePlans: false,
                hasAdvancedAnalytics: false,
                isLoading: false,
                error: "Failed to load permissions data",
            };
        }

        const permissions = permissionsQuery.data;

        return {
            canManageMembers: permissions?.canManageMembers ?? false,
            canManageStaff: permissions?.canManageStaff ?? false,
            canViewAnalytics: permissions?.canViewAnalytics ?? false,
            canManageFinances: permissions?.canManageFinances ?? false,
            canManageMultipleGyms: permissions?.canManageMultipleGyms ?? false,
            canCreatePlans: permissions?.canCreatePlans ?? false,
            hasAdvancedAnalytics: permissions?.hasAdvancedAnalytics ?? false,
            isLoading: false,
        };
    }, [isLoaded, permissionsQuery.isLoading, permissionsQuery.error, permissionsQuery.data]);
}

/**
 * Hook for accessing plan features data
 */
export function usePlanFeatures(planId?: string): PlanFeaturesData {
    const planFeaturesQuery = api.plans.getFeatures.useQuery(
        { planId: planId ?? "" },
        {
            enabled: !!planId,
            retry: false,
        }
    );

    return useMemo(() => {
        const isLoading = planFeaturesQuery.isLoading;
        const error = planFeaturesQuery.error?.message;

        if (isLoading) {
            return {
                data: [],
                isLoading: true,
            };
        }

        if (error) {
            return {
                data: [],
                isLoading: false,
                error,
            };
        }

        return {
            data: planFeaturesQuery.data ?? [],
            isLoading: false,
        };
    }, [planFeaturesQuery.isLoading, planFeaturesQuery.error, planFeaturesQuery.data]);
}

/**
 * Hook for checking specific feature access
 */
export function useFeatureAccess(featureName: string, gymId?: string) {
    const { user, isLoaded } = useUser();

    const featureAccessQuery = api.user.checkFeatureAccess.useQuery(
        { featureName, gymId },
        {
            enabled: isLoaded && !!user && !!featureName,
            retry: false,
        }
    );

    return useMemo(() => {
        if (!isLoaded || featureAccessQuery.isLoading) {
            return {
                hasAccess: false,
                isLoading: true,
            };
        }

        if (featureAccessQuery.error) {
            return {
                hasAccess: false,
                isLoading: false,
                error: featureAccessQuery.error.message,
            };
        }

        return {
            hasAccess: featureAccessQuery.data?.hasAccess ?? false,
            isLoading: false,
            reason: featureAccessQuery.data?.reason,
        };
    }, [isLoaded, featureAccessQuery.isLoading, featureAccessQuery.error, featureAccessQuery.data]);
}

/**
 * Hook for bulk permission checking
 */
export function useBulkPermissions(permissions: string[], gymId?: string) {
    const { user, isLoaded } = useUser();

    const bulkPermissionsQuery = api.user.checkBulkPermissions.useQuery(
        { permissions, gymId },
        {
            enabled: isLoaded && !!user && permissions.length > 0,
            retry: false,
        }
    );

    return useMemo(() => {
        if (!isLoaded || bulkPermissionsQuery.isLoading) {
            return {
                permissions: {},
                isLoading: true,
            };
        }

        if (bulkPermissionsQuery.error) {
            return {
                permissions: {},
                isLoading: false,
                error: bulkPermissionsQuery.error.message,
            };
        }

        return {
            permissions: bulkPermissionsQuery.data ?? {},
            isLoading: false,
        };
    }, [isLoaded, bulkPermissionsQuery.isLoading, bulkPermissionsQuery.error, bulkPermissionsQuery.data]);
}