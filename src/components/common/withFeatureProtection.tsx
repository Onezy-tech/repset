"use client";

import { useFeatureAccess, useActiveSubscription } from '@/hooks/usePermissions';
import { PermissionLevel } from '@prisma/client';
import { ComponentType, ReactNode } from 'react';
import { FeatureGate } from './FeatureGate';

interface FeatureProtectionOptions {
  featureCode: string;
  minimumLevel?: PermissionLevel;
  requireActiveSubscription?: boolean;
  loadingComponent?: ReactNode;
  fallbackComponent?: ReactNode;
}

/**
 * Higher-order component that protects entire pages with feature gates
 * This provides route-level protection complementing the component-level FeatureGate
 */
export function withFeatureProtection<P extends object>(
  Component: ComponentType<P>,
  options: FeatureProtectionOptions
) {
  const {
    featureCode,
    minimumLevel = PermissionLevel.READ,
    requireActiveSubscription = true,
    loadingComponent,
    fallbackComponent
  } = options;

  const ProtectedComponent = (props: P) => {
    const { hasAccess, permissionLevel, isLoading, error, reason } = useFeatureAccess(featureCode);
    const { isActive: hasActiveSubscription, isLoading: subLoading } = useActiveSubscription();

    // Show loading state
    if (isLoading || (requireActiveSubscription && subLoading)) {
      if (loadingComponent) {
        return <>{loadingComponent}</>;
      }
      
      return (
        <div className="min-h-screen bg-gray-950 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-red-500 mx-auto"></div>
            <p className="text-gray-400 mt-4">Loading...</p>
          </div>
        </div>
      );
    }

    // Check active subscription if required
    if (requireActiveSubscription && !hasActiveSubscription) {
      return (
        <div className="min-h-screen bg-gray-950 flex items-center justify-center">
          <div className="text-center max-w-md">
            <div className="mb-6">
              <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-vip-crown-line text-3xl text-red-400"></i>
              </div>
            </div>
            <h1 className="text-2xl font-bold text-white mb-4">Subscription Required</h1>
            <p className="text-gray-400 mb-6">
              You need an active subscription to access this feature. Please activate your subscription or upgrade your plan.
            </p>
            <div className="space-y-3">
              <button 
                className="w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
                onClick={() => window.location.href = '/subscription?action=activate'}
              >
                Activate Subscription
              </button>
              <button 
                className="w-full px-6 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
                onClick={() => window.history.back()}
              >
                Go Back
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Use FeatureGate for the actual feature protection
    const defaultFallback = fallbackComponent || (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="mb-6">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-lock-line text-3xl text-red-400"></i>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white mb-4">Feature Not Available</h1>
          <p className="text-gray-400 mb-6">
            {reason || 'This feature is not included in your current subscription plan.'}
          </p>
          <div className="space-y-3">
            <button 
              className="w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
              onClick={() => window.location.href = '/subscription?action=upgrade'}
            >
              <i className="ri-arrow-up-line mr-2"></i>
              Upgrade Plan
            </button>
            <button 
              className="w-full px-6 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
              onClick={() => window.history.back()}
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );

    return (
      <FeatureGate
        featureCode={featureCode}
        minimumLevel={minimumLevel}
        fallback={defaultFallback}
        loadingComponent={loadingComponent}
      >
        <Component {...props} />
      </FeatureGate>
    );
  };

  // Preserve component name for debugging
  ProtectedComponent.displayName = `withFeatureProtection(${Component.displayName || Component.name || 'Component'})`;

  return ProtectedComponent;
}

/**
 * Pre-configured HOCs for common feature protection scenarios
 */
export const withMemberManagementProtection = <P extends object>(Component: ComponentType<P>) =>
  withFeatureProtection(Component, {
    featureCode: 'ADVANCED_MEMBER_MANAGEMENT',
    minimumLevel: PermissionLevel.FULL,
    requireActiveSubscription: true,
  });

export const withStaffManagementProtection = <P extends object>(Component: ComponentType<P>) =>
  withFeatureProtection(Component, {
    featureCode: 'ADVANCED_STAFF_MANAGEMENT',
    minimumLevel: PermissionLevel.FULL,
    requireActiveSubscription: true,
  });

export const withPlanManagementProtection = <P extends object>(Component: ComponentType<P>) =>
  withFeatureProtection(Component, {
    featureCode: 'CORE_PLAN_MANAGEMENT',
    minimumLevel: PermissionLevel.FULL,
    requireActiveSubscription: true,
  });

export const withAdvancedAnalyticsProtection = <P extends object>(Component: ComponentType<P>) =>
  withFeatureProtection(Component, {
    featureCode: 'ADVANCED_ANALYTICS',
    minimumLevel: PermissionLevel.READ,
    requireActiveSubscription: true,
  });

export const withBasicAnalyticsProtection = <P extends object>(Component: ComponentType<P>) =>
  withFeatureProtection(Component, {
    featureCode: 'BASIC_ANALYTICS',
    minimumLevel: PermissionLevel.READ,
    requireActiveSubscription: true,
  });