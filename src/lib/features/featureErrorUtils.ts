/**
 * Feature error utilities - simplified since feature system was removed
 */

export interface FeatureError {
    code: string;
    message: string;
    type: 'PERMISSION_DENIED' | 'LIMIT_EXCEEDED' | 'FEATURE_DISABLED' | 'SUBSCRIPTION_REQUIRED';
}

export interface FeatureErrorContext {
    featureCode: string;
    requiredLevel?: string;
    currentLevel?: string;
    limit?: number;
    current?: number;
}

/**
 * Creates a feature error object
 */
export function createFeatureError(
    type: FeatureError['type'],
    message: string,
    context?: FeatureErrorContext
): FeatureError {
    return {
        code: `FEATURE_${type}`,
        message,
        type
    };
}

/**
 * Checks if an error is a feature-related error
 */
export function isFeatureError(error: any): error is FeatureError {
    return error && typeof error === 'object' && 'type' in error && 'code' in error;
}

/**
 * Gets user-friendly error message for feature errors
 */
export function getFeatureErrorMessage(error: FeatureError): string {
    switch (error.type) {
        case 'PERMISSION_DENIED':
            return 'You do not have permission to access this feature.';
        case 'LIMIT_EXCEEDED':
            return 'You have reached the limit for this feature.';
        case 'FEATURE_DISABLED':
            return 'This feature is currently disabled.';
        case 'SUBSCRIPTION_REQUIRED':
            return 'This feature requires an active subscription.';
        default:
            return error.message || 'An unknown feature error occurred.';
    }
}

/**
 * Handles feature errors with appropriate user feedback
 */
export function handleFeatureError(error: FeatureError, context?: FeatureErrorContext): void {
    console.warn('Feature error:', error, context);
    // In a real implementation, you might show a toast notification or modal
}

// Additional exports for compatibility
export type FeatureErrorData = FeatureError & {
    upgradeRequired?: {
        upgradeUrl?: string;
    };
    featureCode?: string;
};

export const createFeatureErrorMessage = getFeatureErrorMessage;

/**
 * Extracts feature error from any error object
 */
export function extractFeatureError(error: any): FeatureErrorData | null {
    if (isFeatureError(error)) {
        return error as FeatureErrorData;
    }

    // Try to extract from nested error structures
    if (error?.data?.featureError) {
        return error.data.featureError as FeatureErrorData;
    }

    if (error?.message?.includes('FEATURE_')) {
        return createFeatureError('PERMISSION_DENIED', error.message) as FeatureErrorData;
    }

    return null;
}

/**
 * Generates upgrade URL for subscription-related errors
 */
export function generateUpgradeUrl(featureCodeOrPlan?: string, currentPlan?: string): string {
    const plan = currentPlan || featureCodeOrPlan;
    return '/upgrade' + (plan ? `?plan=${plan}` : '');
}