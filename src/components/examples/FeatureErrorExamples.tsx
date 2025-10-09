"use client";

import { FeatureErrorHandler } from "@/components/common/FeatureErrorHandler";
import { FeatureGate } from "@/components/common/FeatureGate";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFeatureError, useFeatureMutation } from "@/hooks/useFeatureError";
import { useState } from "react";

// Example component showing different feature error scenarios
export function FeatureErrorExamples() {
    const [selectedError, setSelectedError] = useState<string | null>(null);
    const { handleError, handleUpgrade } = useFeatureError();

    // Mock errors for demonstration
    const mockErrors = {
        accessDenied: {
            type: 'FEATURE_ACCESS_DENIED' as const,
            featureCode: 'ADVANCED_ANALYTICS',
            reason: 'Advanced Analytics is not included in your current plan',
            upgradeRequired: {
                currentPlan: 'Starter',
                requiredPlan: 'Professional',
                upgradeUrl: '/admin/subscription/upgrade?plan=professional',
            },
        },
        limitExceeded: {
            type: 'FEATURE_LIMIT_EXCEEDED' as const,
            featureCode: 'ADVANCED_MEMBER_MANAGEMENT',
            reason: 'You have reached the maximum number of members for your plan',
            current: 100,
            limit: 100,
            resourceType: 'maxMembers',
            upgradeRequired: {
                currentPlan: 'Starter',
                requiredPlan: 'Professional',
                upgradeUrl: '/admin/subscription/upgrade?plan=professional',
            },
        },
        noUpgrade: {
            type: 'FEATURE_ACCESS_DENIED' as const,
            featureCode: 'CUSTOM_BRANDING',
            reason: 'Custom branding is not available in your current plan',
        },
    };

    return (
        <div className="space-y-6 p-6">
            <Card>
                <CardHeader>
                    <CardTitle>Feature Error Handling Examples</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Button
                            variant="outline"
                            onClick={() => setSelectedError('accessDenied')}
                            className="h-auto p-4 text-left"
                        >
                            <div>
                                <div className="font-medium">Access Denied</div>
                                <div className="text-sm text-muted-foreground">
                                    Feature not in current plan
                                </div>
                            </div>
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => setSelectedError('limitExceeded')}
                            className="h-auto p-4 text-left"
                        >
                            <div>
                                <div className="font-medium">Limit Exceeded</div>
                                <div className="text-sm text-muted-foreground">
                                    Resource limit reached
                                </div>
                            </div>
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => setSelectedError('noUpgrade')}
                            className="h-auto p-4 text-left"
                        >
                            <div>
                                <div className="font-medium">No Upgrade Path</div>
                                <div className="text-sm text-muted-foreground">
                                    Feature unavailable
                                </div>
                            </div>
                        </Button>
                    </div>

                    {selectedError && (
                        <div className="mt-6">
                            <FeatureErrorHandler
                                error={mockErrors[selectedError as keyof typeof mockErrors]}
                                onRetry={() => setSelectedError(null)}
                                onUpgrade={() => handleUpgrade('ADVANCED_ANALYTICS', 'Starter')}
                            />
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Feature Gate Example</CardTitle>
                </CardHeader>
                <CardContent>
                    <FeatureGate
                        featureCode="ADVANCED_ANALYTICS"
                        minimumLevel="READ"
                        loadingComponent={
                            <div className="animate-pulse">
                                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                            </div>
                        }
                    >
                        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                            <h3 className="font-medium text-green-900">Advanced Analytics Dashboard</h3>
                            <p className="text-green-700 text-sm mt-1">
                                This content is only visible when the user has access to Advanced Analytics.
                            </p>
                        </div>
                    </FeatureGate>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Protected Actions Example</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <ProtectedActionExample />
                </CardContent>
            </Card>
        </div>
    );
}

// Example of a component with protected actions
function ProtectedActionExample() {
    const { wrapMutation } = useFeatureMutation();

    // Mock mutation that might fail with feature errors
    const mockMutation = {
        mutate: (data: any, options?: any) => {
            // Simulate feature error
            setTimeout(() => {
                const error = {
                    data: {
                        cause: {
                            type: 'FEATURE_ACCESS_DENIED',
                            featureCode: 'STAFF_PAYROLL_MANAGEMENT',
                            reason: 'Payroll management requires Professional plan or higher',
                            upgradeRequired: {
                                currentPlan: 'Starter',
                                requiredPlan: 'Professional',
                                upgradeUrl: '/admin/subscription/upgrade?plan=professional',
                            },
                        },
                    },
                };
                options?.onError?.(error);
            }, 1000);
        },
        mutateAsync: async (data: any) => {
            throw new Error('Mock error');
        },
        isLoading: false,
        error: null,
    };

    const protectedMutation = wrapMutation(mockMutation);

    const handleProtectedAction = () => {
        protectedMutation.mutate(
            { action: 'calculatePayroll' },
            {
                onSuccess: () => {
                    console.log('Payroll calculated successfully');
                },
            }
        );
    };

    return (
        <div className="space-y-4">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h3 className="font-medium text-blue-900">Payroll Management</h3>
                <p className="text-blue-700 text-sm mt-1">
                    Calculate monthly payroll for all staff members.
                </p>
            </div>

            <Button onClick={handleProtectedAction} disabled={protectedMutation.isLoading}>
                {protectedMutation.isLoading ? 'Calculating...' : 'Calculate Payroll'}
            </Button>

            <div className="text-sm text-muted-foreground">
                This action will trigger a feature access check. If you don't have access,
                you'll see an error message with upgrade options.
            </div>
        </div>
    );
}