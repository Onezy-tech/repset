"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { AlertTriangle, Lock, TrendingUp, Zap } from "lucide-react";

interface FeatureErrorProps {
    error: {
        type: 'FEATURE_ACCESS_DENIED' | 'FEATURE_LIMIT_EXCEEDED';
        featureCode: string;
        reason: string;
        upgradeRequired?: {
            currentPlan: string;
            requiredPlan: string;
            upgradeUrl: string;
        };
        limit?: number;
        current?: number;
        resourceType?: string;
    };
    onRetry?: () => void;
    onUpgrade?: () => void;
}

const featureDisplayNames: Record<string, string> = {
    'ADVANCED_STAFF_MANAGEMENT': 'Advanced Staff Management',
    'STAFF_ATTENDANCE_TRACKING': 'Staff Attendance Tracking',
    'STAFF_PAYROLL_MANAGEMENT': 'Staff Payroll Management',
    'ADVANCED_MEMBER_MANAGEMENT': 'Advanced Member Management',
    'MEMBER_ANALYTICS': 'Member Analytics',
    'MEMBER_MEASUREMENT_TRACKING': 'Member Measurement Tracking',
    'BASIC_ANALYTICS': 'Basic Analytics',
    'ADVANCED_ANALYTICS': 'Advanced Analytics',
    'FINANCIAL_REPORTS': 'Financial Reports',
    'ATTENDANCE_ANALYTICS': 'Attendance Analytics',
    'EMAIL_NOTIFICATIONS': 'Email Notifications',
    'SMS_NOTIFICATIONS': 'SMS Notifications',
    'WHATSAPP_INTEGRATION': 'WhatsApp Integration',
    'API_ACCESS': 'API Access',
    'CUSTOM_BRANDING': 'Custom Branding',
};

const resourceDisplayNames: Record<string, string> = {
    'maxMembers': 'members',
    'maxStaff': 'staff members',
    'maxGyms': 'gyms',
    'apiCallsPerMonth': 'API calls per month',
    'storageLimit': 'storage space',
};

export function FeatureErrorHandler({ error, onRetry, onUpgrade }: FeatureErrorProps) {
    const featureName = featureDisplayNames[error.featureCode] || error.featureCode;

    if (error.type === 'FEATURE_LIMIT_EXCEEDED') {
        const resourceName = resourceDisplayNames[error.resourceType || ''] || error.resourceType;

        return (
            <Card className="border-orange-200 bg-orange-50">
                <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-orange-600" />
                        <CardTitle className="text-orange-900">Limit Reached</CardTitle>
                    </div>
                    <CardDescription className="text-orange-700">
                        You've reached the limit for {featureName}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Alert className="border-orange-200 bg-orange-100">
                        <AlertDescription className="text-orange-800">
                            <strong>Current usage:</strong> {error.current} / {error.limit} {resourceName}
                        </AlertDescription>
                    </Alert>

                    <div className="text-sm text-orange-700">
                        To add more {resourceName}, you'll need to upgrade your plan or remove some existing {resourceName}.
                    </div>

                    {error.upgradeRequired && (
                        <div className="bg-white rounded-lg p-4 border border-orange-200">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="font-medium text-gray-900">Upgrade Available</div>
                                    <div className="text-sm text-gray-600">
                                        Current: <Badge variant="outline">{error.upgradeRequired.currentPlan}</Badge>
                                        {' → '}
                                        Recommended: <Badge className="bg-blue-100 text-blue-800">{error.upgradeRequired.requiredPlan}</Badge>
                                    </div>
                                </div>
                                <TrendingUp className="h-5 w-5 text-blue-600" />
                            </div>
                        </div>
                    )}
                </CardContent>
                <CardFooter className="flex gap-2 pt-4">
                    {error.upgradeRequired && (
                        <Button
                            onClick={onUpgrade || (() => window.open(error.upgradeRequired!.upgradeUrl, '_blank'))}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            <Zap className="h-4 w-4 mr-2" />
                            Upgrade Plan
                        </Button>
                    )}
                    {onRetry && (
                        <Button variant="outline" onClick={onRetry}>
                            Try Again
                        </Button>
                    )}
                </CardFooter>
            </Card>
        );
    }

    // Feature access denied
    return (
        <Card className="border-red-200 bg-red-50">
            <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                    <Lock className="h-5 w-5 text-red-600" />
                    <CardTitle className="text-red-900">Feature Not Available</CardTitle>
                </div>
                <CardDescription className="text-red-700">
                    {featureName} is not included in your current plan
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <Alert className="border-red-200 bg-red-100">
                    <AlertDescription className="text-red-800">
                        {error.reason}
                    </AlertDescription>
                </Alert>

                {error.upgradeRequired && (
                    <div className="bg-white rounded-lg p-4 border border-red-200">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="font-medium text-gray-900">Upgrade Required</div>
                                <div className="text-sm text-gray-600">
                                    Current: <Badge variant="outline">{error.upgradeRequired.currentPlan}</Badge>
                                    {' → '}
                                    Required: <Badge className="bg-green-100 text-green-800">{error.upgradeRequired.requiredPlan}</Badge>
                                </div>
                            </div>
                            <TrendingUp className="h-5 w-5 text-green-600" />
                        </div>
                        <div className="mt-2 text-sm text-gray-600">
                            Unlock {featureName} and other premium features with an upgrade.
                        </div>
                    </div>
                )}
            </CardContent>
            <CardFooter className="flex gap-2 pt-4">
                {error.upgradeRequired && (
                    <Button
                        onClick={onUpgrade || (() => window.open(error.upgradeRequired!.upgradeUrl, '_blank'))}
                        className="bg-green-600 hover:bg-green-700"
                    >
                        <Zap className="h-4 w-4 mr-2" />
                        Upgrade Now
                    </Button>
                )}
                {onRetry && (
                    <Button variant="outline" onClick={onRetry}>
                        Try Again
                    </Button>
                )}
            </CardFooter>
        </Card>
    );
}

// Hook to handle feature errors from tRPC
export function useFeatureErrorHandler() {
    const handleFeatureError = (error: any) => {
        if (error?.data?.cause?.type === 'FEATURE_ACCESS_DENIED') {
            return {
                type: 'FEATURE_ACCESS_DENIED' as const,
                featureCode: error.data.cause.featureCode,
                reason: error.data.cause.reason,
                upgradeRequired: error.data.cause.upgradeRequired,
            };
        }

        if (error?.data?.cause?.type === 'FEATURE_LIMIT_EXCEEDED') {
            return {
                type: 'FEATURE_LIMIT_EXCEEDED' as const,
                featureCode: error.data.cause.featureCode,
                reason: error.message,
                resourceType: error.data.cause.resourceType,
                limit: error.data.cause.limit,
                current: error.data.cause.current,
            };
        }

        return null;
    };

    return { handleFeatureError };
}