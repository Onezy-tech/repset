"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { ReactNode, useState } from "react";
import { FeatureErrorHandler } from "./FeatureErrorHandler";

interface FeatureGateProps {
    featureCode: string;
    minimumLevel?: 'READ' | 'WRITE' | 'FULL';
    children: ReactNode;
    fallback?: ReactNode;
    loadingComponent?: ReactNode;
    onUpgrade?: () => void;
}

// Mock function - in real implementation, this would call your tRPC endpoint
async function checkFeatureAccess(featureCode: string, minimumLevel: string = 'READ') {
    // This would be replaced with actual tRPC call
    // For now, return a mock response
    return {
        hasAccess: true,
        permissionLevel: 'FULL',
        limitations: {},
    };
}

export function FeatureGate({
    featureCode,
    minimumLevel = 'READ',
    children,
    fallback,
    loadingComponent,
    onUpgrade
}: FeatureGateProps) {
    const [retryCount, setRetryCount] = useState(0);

    const { data: accessResult, isLoading, error } = useQuery({
        queryKey: ['featureAccess', featureCode, minimumLevel, retryCount],
        queryFn: () => checkFeatureAccess(featureCode, minimumLevel),
        retry: false,
    });

    const handleRetry = () => {
        setRetryCount(prev => prev + 1);
    };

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
                    onRetry={handleRetry}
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

    if (accessResult?.hasAccess) {
        return <>{children}</>;
    }

    // Access denied but no specific error - show generic message
    if (fallback) {
        return <>{fallback}</>;
    }

    return (
        <FeatureErrorHandler
            error={{
                type: 'FEATURE_ACCESS_DENIED',
                featureCode,
                reason: 'This feature is not available in your current plan',
            }}
            onRetry={handleRetry}
            onUpgrade={onUpgrade}
        />
    );
}

// Higher-order component version
export function withFeatureGate<P extends object>(
    Component: React.ComponentType<P>,
    featureCode: string,
    minimumLevel?: 'READ' | 'WRITE' | 'FULL'
) {
    return function FeatureGatedComponent(props: P) {
        return (
            <FeatureGate featureCode={featureCode} minimumLevel={minimumLevel}>
                <Component {...props} />
            </FeatureGate>
        );
    };
}