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
    return useMemo(() => {
        // Mock plan features data for now
        const mockFeatures: PlanFeature[] = [
            {
                id: "member_management",
                name: "Member Management",
                description: "Manage gym members, profiles, and memberships",
                category: "Core",
                enabled: true,
                tier: 1,
            },
            {
                id: "staff_management",
                name: "Staff Management",
                description: "Manage staff members, roles, and permissions",
                category: "Management",
                enabled: planId !== "plan_free",
                tier: 2,
            },
            {
                id: "advanced_analytics",
                name: "Advanced Analytics",
                description: "Detailed reports and analytics dashboard",
                category: "Analytics",
                enabled: planId === "plan_premium",
                tier: 3,
            },
        ];

        return {
            data: mockFeatures,
            isLoading: false,
        };
    }, [planId]);
}

/**
 * Hook for checking specific feature access
 */
export function useFeatureAccess(featureName: string, gymId?: string) {
    const { user, isLoaded } = useUser();

    return useMemo(() => {
        if (!isLoaded) {
            return {
                hasAccess: false,
                isLoading: true,
            };
        }

        // Mock feature access - allow all features for now
        return {
            hasAccess: true,
            isLoading: false,
            reason: "Access granted",
        };
    }, [isLoaded, featureName, gymId]);
}

/**
 * Hook for bulk permission checking
 */
export function useBulkPermissions(permissions: string[], gymId?: string) {
    const { user, isLoaded } = useUser();

    return useMemo(() => {
        if (!isLoaded) {
            return {
                permissions: {},
                isLoading: true,
            };
        }

        // Mock bulk permissions - allow all permissions for now
        const mockPermissions: Record<string, boolean> = {};
        for (const permission of permissions) {
            mockPermissions[permission] = true;
        }

        return {
            permissions: mockPermissions,
            isLoading: false,
        };
    }, [isLoaded, permissions, gymId]);
}
