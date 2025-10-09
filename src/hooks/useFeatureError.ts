import {
    FeatureErrorData,
    createFeatureErrorMessage,
    extractFeatureError,
    generateUpgradeUrl
} from '@/lib/features/featureErrorUtils';
import { useCallback } from 'react';
import { toast } from 'sonner';

interface UseFeatureErrorOptions {
    showToast?: boolean;
    redirectOnUpgrade?: boolean;
    onFeatureError?: (error: FeatureErrorData) => void;
    onUpgradeRequired?: (upgradeUrl: string) => void;
}

export function useFeatureError(options: UseFeatureErrorOptions = {}) {
    const {
        showToast = true,
        redirectOnUpgrade = true,
        onFeatureError,
        onUpgradeRequired,
    } = options;

    const handleError = useCallback((error: any) => {
        const featureError = extractFeatureError(error);

        if (!featureError) {
            // Not a feature error, return false to indicate it wasn't handled
            return false;
        }

        // Call custom error handler if provided
        if (onFeatureError) {
            onFeatureError(featureError);
        }

        // Show toast notification if enabled
        if (showToast) {
            const message = createFeatureErrorMessage(featureError);

            if (featureError.upgradeRequired) {
                toast.error(message, {
                    action: {
                        label: 'Upgrade',
                        onClick: () => {
                            const upgradeUrl = featureError.upgradeRequired?.upgradeUrl ||
                                generateUpgradeUrl(featureError.featureCode);

                            if (onUpgradeRequired) {
                                onUpgradeRequired(upgradeUrl);
                            } else if (redirectOnUpgrade) {
                                window.open(upgradeUrl, '_blank');
                            }
                        },
                    },
                    duration: 8000,
                });
            } else {
                toast.error(message, {
                    duration: 6000,
                });
            }
        }

        return true; // Indicate that the error was handled
    }, [showToast, redirectOnUpgrade, onFeatureError, onUpgradeRequired]);

    const handleUpgrade = useCallback((featureCode: string, currentPlan?: string) => {
        const upgradeUrl = generateUpgradeUrl(featureCode, currentPlan);

        if (onUpgradeRequired) {
            onUpgradeRequired(upgradeUrl);
        } else if (redirectOnUpgrade) {
            window.open(upgradeUrl, '_blank');
        }
    }, [redirectOnUpgrade, onUpgradeRequired]);

    return {
        handleError,
        handleUpgrade,
        extractFeatureError,
        createFeatureErrorMessage,
    };
}

// Specialized hook for tRPC mutations
export function useFeatureMutation<TData = any, TVariables = any>() {
    const { handleError } = useFeatureError();

    const wrapMutation = useCallback((mutation: any) => {
        return {
            ...mutation,
            mutate: (variables: TVariables, options?: any) => {
                return mutation.mutate(variables, {
                    ...options,
                    onError: (error: any) => {
                        const wasHandled = handleError(error);

                        // Call original onError if the error wasn't a feature error
                        if (!wasHandled && options?.onError) {
                            options.onError(error);
                        }
                    },
                });
            },
            mutateAsync: async (variables: TVariables, options?: any) => {
                try {
                    return await mutation.mutateAsync(variables, options);
                } catch (error) {
                    const wasHandled = handleError(error);

                    // Re-throw if it wasn't a feature error or if custom handling is needed
                    if (!wasHandled) {
                        throw error;
                    }

                    // For feature errors, we can choose to not re-throw to prevent
                    // additional error handling in the component
                    return null;
                }
            },
        };
    }, [handleError]);

    return { wrapMutation };
}

// Hook for queries with feature error handling
export function useFeatureQuery<TData = any>() {
    const { handleError } = useFeatureError({ showToast: false }); // Don't show toast for queries

    const wrapQuery = useCallback((query: any) => {
        const featureError = query.error ? extractFeatureError(query.error) : null;

        return {
            ...query,
            featureError,
            isFeatureError: !!featureError,
            handleFeatureError: () => handleError(query.error),
        };
    }, [handleError]);

    return { wrapQuery };
}