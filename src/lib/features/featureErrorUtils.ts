import { TRPCError } from "@trpc/server";

export interface FeatureErrorData {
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
}

/**
 * Check if an error is a feature-related error
 */
export function isFeatureError(error: any): error is TRPCError & {
    cause: FeatureErrorData
} {
    return error?.data?.cause?.type === 'FEATURE_ACCESS_DENIED' ||
        error?.data?.cause?.type === 'FEATURE_LIMIT_EXCEEDED';
}

/**
 * Extract feature error data from a tRPC error
 */
export function extractFeatureError(error: any): FeatureErrorData | null {
    if (!isFeatureError(error)) {
        return null;
    }

    return {
        type: error.cause?.type || 'FEATURE_ACCESS_DENIED',
        featureCode: error.cause?.featureCode || 'UNKNOWN',
        reason: error.cause?.reason || error.message,
        upgradeRequired: error.cause?.upgradeRequired,
        limit: error.cause?.limit,
        current: error.cause?.current,
        resourceType: error.cause?.resourceType,
    };
}

/**
 * Create user-friendly error messages for feature errors
 */
export function createFeatureErrorMessage(error: FeatureErrorData): string {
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

    const featureName = featureDisplayNames[error.featureCode] || error.featureCode;

    if (error.type === 'FEATURE_LIMIT_EXCEEDED') {
        const resourceName = resourceDisplayNames[error.resourceType || ''] || error.resourceType;
        return `You've reached the limit for ${featureName}. Current usage: ${error.current}/${error.limit} ${resourceName}. Please upgrade your plan to add more ${resourceName}.`;
    }

    if (error.upgradeRequired) {
        return `${featureName} is not available in your current plan (${error.upgradeRequired.currentPlan}). Upgrade to ${error.upgradeRequired.requiredPlan} to unlock this feature.`;
    }

    return `${featureName} is not available in your current plan. Please upgrade to access this feature.`;
}

/**
 * Generate upgrade URL for a feature
 */
export function generateUpgradeUrl(featureCode: string, currentPlan?: string): string {
    const baseUrl = '/admin/subscription/upgrade';
    const params = new URLSearchParams();

    if (featureCode) {
        params.set('feature', featureCode);
    }

    if (currentPlan) {
        params.set('from', currentPlan);
    }

    return `${baseUrl}?${params.toString()}`;
}

/**
 * Get recommended plan tier for a feature
 */
export function getRecommendedPlanForFeature(featureCode: string): string {
    const featurePlanMapping: Record<string, string> = {
        'BASIC_GYM_MANAGEMENT': 'Starter',
        'BASIC_MEMBER_MANAGEMENT': 'Starter',
        'BASIC_STAFF_MANAGEMENT': 'Starter',
        'BASIC_PAYMENT_TRACKING': 'Starter',
        'BASIC_ANALYTICS': 'Starter',

        'ADVANCED_STAFF_MANAGEMENT': 'Professional',
        'STAFF_ATTENDANCE_TRACKING': 'Professional',
        'ADVANCED_MEMBER_MANAGEMENT': 'Professional',
        'MEMBER_ANALYTICS': 'Professional',
        'EMAIL_NOTIFICATIONS': 'Professional',
        'SMS_NOTIFICATIONS': 'Professional',

        'STAFF_PAYROLL_MANAGEMENT': 'Enterprise',
        'MEMBER_MEASUREMENT_TRACKING': 'Enterprise',
        'ADVANCED_ANALYTICS': 'Enterprise',
        'FINANCIAL_REPORTS': 'Enterprise',
        'ATTENDANCE_ANALYTICS': 'Enterprise',
        'WHATSAPP_INTEGRATION': 'Enterprise',
        'API_ACCESS': 'Enterprise',
        'CUSTOM_BRANDING': 'Enterprise',
    };

    return featurePlanMapping[featureCode] || 'Professional';
}

/**
 * Check if a feature requires an upgrade from current plan
 */
export function requiresUpgrade(featureCode: string, currentPlanTier: number): boolean {
    const featureTierMapping: Record<string, number> = {
        'BASIC_GYM_MANAGEMENT': 1,
        'BASIC_MEMBER_MANAGEMENT': 1,
        'BASIC_STAFF_MANAGEMENT': 1,
        'BASIC_PAYMENT_TRACKING': 1,
        'BASIC_ANALYTICS': 1,

        'ADVANCED_STAFF_MANAGEMENT': 2,
        'STAFF_ATTENDANCE_TRACKING': 2,
        'ADVANCED_MEMBER_MANAGEMENT': 2,
        'MEMBER_ANALYTICS': 2,
        'EMAIL_NOTIFICATIONS': 2,
        'SMS_NOTIFICATIONS': 2,

        'STAFF_PAYROLL_MANAGEMENT': 3,
        'MEMBER_MEASUREMENT_TRACKING': 3,
        'ADVANCED_ANALYTICS': 3,
        'FINANCIAL_REPORTS': 3,
        'ATTENDANCE_ANALYTICS': 3,
        'WHATSAPP_INTEGRATION': 3,
        'API_ACCESS': 3,
        'CUSTOM_BRANDING': 3,
    };

    const requiredTier = featureTierMapping[featureCode] || 2;
    return currentPlanTier < requiredTier;
}