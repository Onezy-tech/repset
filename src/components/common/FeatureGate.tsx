"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ReactNode } from "react";
import { FeatureErrorHandler } from "./FeatureErrorHandler";
import { useFeatureAccess } from "@/hooks/usePermissions";
import { PermissionLevel } from "@prisma/client";

interface FeatureGateProps {
    featureCode: string;
    minimumLevel?: PermissionLevel;
    children: ReactNode;
    fallback?: ReactNode;
    loadingComponent?: ReactNode;
    onUpgrade?: () => void;
}

export function FeatureGate({
    featureCode,
    minimumLevel = PermissionLevel.READ,
    children,
    fallback,
    loadingComponent,
    onUpgrade
}: FeatureGateProps) {
    const { hasAccess, permissionLevel, isLoading, error, reason } = useFeatureAccess(featureCode);

    if (isLoading) {
        if (loadingComponent) {
            return <>{loadingComponent}</>;
        }

        return (
            <Card>
                <CardContent className="p-6">
                    <div className="space-y-3">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-8 w-1/4" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (error) {
        // Check if it's a feature access error
        const featureError = error as any;
        if (featureError?.data?.cause?.type === 'FEATURE_ACCESS_DENIED' ||
            featureError?.data?.cause?.type === 'FEATURE_LIMIT_EXCEEDED') {

            const errorData = {
                type: featureError.data.cause.type,
                featureCode: featureError.data.cause.featureCode || featureCode,
                reason: featureError.data.cause.reason || featureError.message,
                upgradeRequired: featureError.data.cause.upgradeRequired,
                limit: featureError.data.cause.limit,
                current: featureError.data.cause.current,
                resourceType: featureError.data.cause.resourceType,
            };

            return (
                <FeatureErrorHandler
                    error={errorData}
                    onRetry={() => window.location.reload()}
                    onUpgrade={onUpgrade}
                />
            );
        }

        // Generic error fallback
        if (fallback) {
            return <>{fallback}</>;
        }

        return (
            <Card className="border-red-200 bg-red-50">
                <CardContent className="p-6">
                    <div className="text-red-800">
                        Failed to check feature access. Please try again.
                    </div>
                </CardContent>
            </Card>
        );
    }

    // Check feature access and minimum permission level
    if (!hasAccess) {
        if (fallback) {
            return <>{fallback}</>;
        }

        return (
            <FeatureErrorHandler
                error={{
                    type: 'FEATURE_ACCESS_DENIED',
                    featureCode,
                    reason: reason || 'This feature is not available in your current plan',
                }}
                onRetry={() => window.location.reload()}
                onUpgrade={onUpgrade}
            />
        );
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
            if (fallback) {
                return <>{fallback}</>;
            }

            return (
                <FeatureErrorHandler
                    error={{
                        type: 'FEATURE_ACCESS_DENIED',
                        featureCode,
                        reason: `This feature requires ${minimumLevel} permission level. Your current level is ${permissionLevel}.`,
                    }}
                    onRetry={() => window.location.reload()}
                    onUpgrade={onUpgrade}
                />
            );
        }
    }

    return <>{children}</>;
}

// Higher-order component version
export function withFeatureGate<P extends object>(
    Component: React.ComponentType<P>,
    featureCode: string,
    minimumLevel?: PermissionLevel
) {
    return function FeatureGatedComponent(props: P) {
        return (
            <FeatureGate featureCode={featureCode} minimumLevel={minimumLevel}>
                <Component {...props} />
            </FeatureGate>
        );
    };
}
