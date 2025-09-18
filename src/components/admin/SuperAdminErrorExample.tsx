/**
 * Example component demonstrating enhanced authentication error handling
 * for super admin operations - implements Requirements 2.2, 2.4
 */

'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { createAuthAwareQueryConfig, useTRPCErrorHandler } from '@/hooks/useTRPCErrorHandler';
import { AuthErrorBoundary } from '@/lib/errors/auth-error-boundary';
import { api } from '@/trpc/provider';
import { AlertCircle, Shield } from 'lucide-react';
import { useState } from 'react';

/**
 * Component that demonstrates authentication error handling for super admin operations
 */
function SuperAdminPlatformPlansComponent() {
    const [hasError, setHasError] = useState(false);

    // Use enhanced error handling hook
    const { handleError } = useTRPCErrorHandler({
        operation: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
        onAuthError: (authErrorInfo) => {
            console.log('Authentication error occurred:', authErrorInfo);
            setHasError(true);
        },
    });

    // Query with authentication-aware configuration
    const {
        data: platformPlans,
        isLoading,
        error,
        refetch,
    } = api.superAdmin.getPlatformPlans.getAllPlatformPlans.useQuery(
        undefined,
        createAuthAwareQueryConfig('superAdmin.getPlatformPlans.getAllPlatformPlans', {
            onAuthError: (authErrorInfo) => {
                console.log('Query-level auth error:', authErrorInfo);
                setHasError(true);
            },
        })
    );

    // Handle manual error testing
    const handleTestError = () => {
        if (error) {
            handleError(error);
        }
    };

    const handleRetry = () => {
        setHasError(false);
        refetch();
    };

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Shield className="w-5 h-5" />
                        Platform Plans (Super Admin)
                    </CardTitle>
                    <CardDescription>
                        Loading platform plans data...
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Platform Plans (Super Admin)
                </CardTitle>
                <CardDescription>
                    Demonstrates enhanced authentication error handling for super admin operations
                </CardDescription>
            </CardHeader>
            <CardContent>
                {hasError && (
                    <div className="mb-4 p-4 border border-red-200 bg-red-50 rounded-lg">
                        <div className="flex items-center gap-2 text-red-800 mb-2">
                            <AlertCircle className="w-4 h-4" />
                            <span className="font-medium">Authentication Error Detected</span>
                        </div>
                        <p className="text-sm text-red-700 mb-3">
                            The component detected an authentication error and handled it gracefully.
                        </p>
                        <Button onClick={handleRetry} size="sm" variant="outline">
                            Try Again
                        </Button>
                    </div>
                )}

                {error && (
                    <div className="mb-4 p-4 border border-orange-200 bg-orange-50 rounded-lg">
                        <div className="flex items-center gap-2 text-orange-800 mb-2">
                            <AlertCircle className="w-4 h-4" />
                            <span className="font-medium">Error Information</span>
                        </div>
                        <p className="text-sm text-orange-700 mb-3">
                            {error.message}
                        </p>
                        <div className="flex gap-2">
                            <Button onClick={handleTestError} size="sm" variant="outline">
                                Test Error Handler
                            </Button>
                            <Button onClick={handleRetry} size="sm" variant="outline">
                                Retry
                            </Button>
                        </div>
                    </div>
                )}

                {platformPlans && (
                    <div>
                        <p className="text-sm text-green-700 mb-3">
                            ✅ Successfully loaded {platformPlans.plans?.length || 0} platform plans
                        </p>
                        <pre className="text-xs bg-gray-100 p-3 rounded overflow-auto">
                            {JSON.stringify(platformPlans, null, 2)}
                        </pre>
                    </div>
                )}

                {!platformPlans && !error && !isLoading && (
                    <div className="text-center py-8 text-gray-500">
                        <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>No platform plans data available</p>
                        <Button onClick={handleRetry} className="mt-4" variant="outline">
                            Retry Loading
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

/**
 * Wrapped component with authentication error boundary
 */
export function SuperAdminErrorExample() {
    return (
        <AuthErrorBoundary
            onAuthError={(authErrorInfo) => {
                console.log('Error boundary caught auth error:', authErrorInfo);
            }}
        >
            <SuperAdminPlatformPlansComponent />
        </AuthErrorBoundary>
    );
}

export default SuperAdminErrorExample;