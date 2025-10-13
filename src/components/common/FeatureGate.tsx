import { PermissionLevel } from '@prisma/client';
import React from 'react';

export interface FeatureGateProps {
    featureCode: string;
    requiredLevel?: PermissionLevel;
    minimumLevel?: PermissionLevel | string;
    fallback?: React.ReactNode;
    loadingComponent?: React.ReactNode;
    children: React.ReactNode;
}

/**
 * FeatureGate component - simplified version since feature system was removed
 * Always renders children as all features are now accessible
 */
export function FeatureGate({
    featureCode,
    requiredLevel = PermissionLevel.READ,
    minimumLevel,
    fallback = null,
    loadingComponent = null,
    children
}: FeatureGateProps) {
    // Since feature access system has been removed, always render children
    // Suppress unused variable warnings
    void featureCode;
    void requiredLevel;
    void minimumLevel;
    void fallback;
    void loadingComponent;

    return <>{children}</>;
}

export default FeatureGate;