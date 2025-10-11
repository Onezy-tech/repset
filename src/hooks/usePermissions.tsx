import { api } from '@/trpc/provider';
import { PermissionLevel } from '@prisma/client';
import React, { useMemo } from 'react';

/**
 * Hook for checking single feature access
 */
export function useFeatureAccess(featureCode: string) {
  const { data, isLoading, error } = api.permissions.checkFeatureAccess.useQuery(
    { featureCode },
    {
      enabled: !!featureCode,
      staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    }
  );

  return {
    hasAccess: data?.data?.hasAccess ?? false,
    permissionLevel: data?.data?.permissionLevel ?? PermissionLevel.NONE,
    limitations: data?.data?.limitations ?? {},
    reason: data?.data?.reason,
    isLoading,
    error
  };
}

/**
 * Hook for checking multiple feature access at once
 */
export function useMultipleFeatureAccess(featureCodes: string[]) {
  const { data, isLoading, error } = api.permissions.checkMultipleFeatures.useQuery(
    { featureCodes },
    {
      enabled: featureCodes.length > 0,
      staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    }
  );

  const permissions = data?.data ?? {};

  // Helper function to check if a specific feature has access
  const hasFeatureAccess = (featureCode: string) => {
    return permissions[featureCode]?.hasAccess ?? false;
  };

  // Helper function to get permission level for a feature
  const getPermissionLevel = (featureCode: string) => {
    return permissions[featureCode]?.permissionLevel ?? PermissionLevel.NONE;
  };

  // Helper function to get limitations for a feature
  const getFeatureLimitations = (featureCode: string) => {
    return permissions[featureCode]?.limitations ?? {};
  };

  return {
    permissions,
    hasFeatureAccess,
    getPermissionLevel,
    getFeatureLimitations,
    isLoading,
    error
  };
}

/**
 * Hook for getting admin's complete permission information
 */
export function useMyPermissions() {
  const { data, isLoading, error, refetch } = api.permissions.getMyPermissions.useQuery(
    undefined,
    {
      staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    }
  );

  const permissionInfo = data?.data;

  // Helper function to check if subscription provides access (including trials)
  const isSubscriptionAccessible = (subscription: any) => {
    if (!subscription) return false;
    
    // Active subscription always has access
    if (subscription.status === 'ACTIVE') return true;
    
    // Trial users have access if trial is active or expiring soon
    if (subscription.trialStatus === 'ACTIVE' || subscription.trialStatus === 'EXPIRING_SOON') {
      return true;
    }
    
    return false;
  };

  return {
    permissionInfo,
    subscription: permissionInfo?.subscription,
    hasActiveSubscription: isSubscriptionAccessible(permissionInfo?.subscription),
    planName: permissionInfo?.subscription?.plan.name,
    planTier: permissionInfo?.subscription?.plan.tier,
    platformPlanFeatures: permissionInfo?.subscription?.plan.features ?? [],
    // Deprecated: use platformPlanFeatures instead
    features: permissionInfo?.subscription?.plan.features ?? [],
    isLoading,
    error,
    refetch
  };
}

/**
 * Hook for getting admin's available features
 */
export function useMyFeatures() {
  const { data, isLoading, error } = api.permissions.getMyFeatures.useQuery(
    undefined,
    {
      staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    }
  );

  const features = data?.data ?? [];

  // Helper to check if a feature is available
  const hasFeature = (featureCode: string) => {
    return features.some(f => f.code === featureCode && f.hasAccess);
  };

  // Helper to get a specific feature
  const getFeature = (featureCode: string) => {
    return features.find(f => f.code === featureCode);
  };

  return {
    features,
    hasFeature,
    getFeature,
    isLoading,
    error
  };
}

/**
 * Hook for getting admin's features grouped by category
 */
export function useMyFeaturesGrouped() {
  const { data, isLoading, error } = api.permissions.getMyFeaturesGrouped.useQuery(
    undefined,
    {
      staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    }
  );

  const groupedFeatures = data?.data ?? {};

  // Helper to get features in a specific category
  const getFeaturesInCategory = (category: string) => {
    return groupedFeatures[category] ?? [];
  };

  // Helper to check if any features exist in a category
  const hasFeaturesInCategory = (category: string) => {
    return getFeaturesInCategory(category).length > 0;
  };

  return {
    groupedFeatures,
    getFeaturesInCategory,
    hasFeaturesInCategory,
    categories: Object.keys(groupedFeatures),
    isLoading,
    error
  };
}

/**
 * Hook for checking resource limits
 */
export function useResourceLimit(featureCode: string, resourceType: string, currentCount: number) {
  const { data, isLoading, error } = api.permissions.checkResourceLimit.useQuery(
    { featureCode, resourceType, currentCount },
    {
      enabled: !!featureCode && !!resourceType && currentCount >= 0,
      staleTime: 1 * 60 * 1000, // Cache for 1 minute (shorter for limits)
    }
  );

  const limitInfo = data?.data;

  return {
    canCreate: limitInfo?.canCreate ?? false,
    limit: limitInfo?.limit,
    remaining: limitInfo?.remaining,
    isUnlimited: limitInfo?.limit === -1,
    isAtLimit: limitInfo?.remaining === 0,
    isLoading,
    error
  };
}

/**
 * Hook for validating active subscription
 */
export function useActiveSubscription() {
  const { data, isLoading, error, refetch } = api.permissions.validateActiveSubscription.useQuery(
    undefined,
    {
      staleTime: 30 * 1000, // Cache for 30 seconds (short for subscription status)
      retry: (failureCount, error) => {
        // Don't retry on auth errors
        return failureCount < 2 && error.data?.code !== 'UNAUTHORIZED';
      }
    }
  );

  return {
    isActive: data?.data?.isActive ?? false,
    isLoading,
    error,
    refetch
  };
}

/**
 * Higher-order component for feature gating
 */
export function withFeatureGate(featureCode: string, fallback?: React.ComponentType) {
  return function FeatureGate<P extends object>(Component: React.ComponentType<P>) {
    return function GatedComponent(props: P) {
      const { hasAccess, isLoading } = useFeatureAccess(featureCode);

      if (isLoading) {
        return <div className="animate-pulse bg-gray-800 rounded h-10"></div>;
      }

      if (!hasAccess) {
        if (fallback) {
          const FallbackComponent = fallback;
          return <FallbackComponent />;
        }
        return null;
      }

      return <Component {...props} />;
    };
  };
}

/**
 * Component for conditionally rendering content based on feature access
 */
interface FeatureGateProps {
  featureCode: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  minimumLevel?: PermissionLevel;
}

export function FeatureGate({ featureCode, children, fallback, minimumLevel }: FeatureGateProps) {
  const { hasAccess, permissionLevel, isLoading } = useFeatureAccess(featureCode);

  if (isLoading) {
    return <div className="animate-pulse bg-gray-800 rounded h-10"></div>;
  }

  if (!hasAccess) {
    return fallback ? <>{fallback}</> : null;
  }

  // Check minimum permission level if specified
  if (minimumLevel) {
    const levelHierarchy = {
      [PermissionLevel.NONE]: 0,
      [PermissionLevel.READ]: 1,
      [PermissionLevel.LIMITED]: 2,
      [PermissionLevel.FULL]: 3
    };

    const currentLevel = levelHierarchy[permissionLevel];
    const requiredLevel = levelHierarchy[minimumLevel];

    if (currentLevel < requiredLevel) {
      return fallback ? <>{fallback}</> : null;
    }
  }

  return <>{children}</>;
}

/**
 * Hook for common permission patterns
 */
export function useCommonPermissions() {
  const coreFeatures = [
    'CORE_GYM_MANAGEMENT',
    'CORE_MEMBER_MANAGEMENT',
    'CORE_PLAN_MANAGEMENT',
    'CORE_PAYMENT_TRACKING'
  ];

  const advancedFeatures = [
    'ANALYTICS_ADVANCED',
    'STAFF_ADVANCED',
    'COMMUNICATION_SMS',
    'MULTI_GYM_MANAGEMENT',
    'API_ACCESS'
  ];

  const { permissions: corePermissions, isLoading: coreLoading } = useMultipleFeatureAccess(coreFeatures);
  const { permissions: advancedPermissions, isLoading: advancedLoading } = useMultipleFeatureAccess(advancedFeatures);
  const { isActive: hasActiveSubscription, isLoading: subLoading } = useActiveSubscription();

  const canCreateGym = useMemo(() => {
    return hasActiveSubscription && corePermissions['CORE_GYM_MANAGEMENT']?.hasAccess;
  }, [hasActiveSubscription, corePermissions]);

  const canManageMembers = useMemo(() => {
    return hasActiveSubscription && corePermissions['CORE_MEMBER_MANAGEMENT']?.hasAccess;
  }, [hasActiveSubscription, corePermissions]);

  const canCreatePlans = useMemo(() => {
    return hasActiveSubscription && corePermissions['CORE_PLAN_MANAGEMENT']?.hasAccess;
  }, [hasActiveSubscription, corePermissions]);

  const hasAdvancedAnalytics = useMemo(() => {
    return hasActiveSubscription && advancedPermissions['ANALYTICS_ADVANCED']?.hasAccess;
  }, [hasActiveSubscription, advancedPermissions]);

  const canManageMultipleGyms = useMemo(() => {
    return hasActiveSubscription && advancedPermissions['MULTI_GYM_MANAGEMENT']?.hasAccess;
  }, [hasActiveSubscription, advancedPermissions]);

  return {
    canCreateGym,
    canManageMembers,
    canCreatePlans,
    hasAdvancedAnalytics,
    canManageMultipleGyms,
    hasActiveSubscription,
    isLoading: coreLoading || advancedLoading || subLoading
  };
}