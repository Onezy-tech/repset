"use client";

import { useEffect, useState } from 'react';
// Direct imports from specific monitoring modules to avoid circular dependencies
import {
    checkMonitoringDependencies,
    createConsoleFallbacks,
    createNoOpFallbacks,
    createSafeMonitoringWrapper
} from '../fallbacks';
import { usePerformanceTracking } from '../metrics';
import { useClientPerformanceMonitoring } from '../performance';
import {
    trackExerciseFavorite,
    trackExerciseView,
    trackFilterApplication,
    trackSearchQuery
} from '../userActivity';

/**
 * Combined monitoring hook for React components that provides
 * comprehensive tracking for workout-related user interactions
 * 
 * Includes graceful degradation when monitoring dependencies are missing
 */
export function useWorkoutMonitoring(componentName: string, userId?: string) {
    const [monitoringInitialized, setMonitoringInitialized] = useState(false);
    const [monitoringHealthy, setMonitoringHealthy] = useState(true);

    // Check monitoring dependencies on mount with comprehensive error handling
    useEffect(() => {
        try {
            // Check if dependency check function is available
            if (typeof checkMonitoringDependencies !== 'function') {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`[Monitoring] checkMonitoringDependencies function not available for ${componentName}`);
                }
                setMonitoringHealthy(false);
                setMonitoringInitialized(true);
                return;
            }

            const dependencyCheck = checkMonitoringDependencies();

            if (!dependencyCheck.available) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(
                        `[Monitoring] Missing dependencies for ${componentName}:`,
                        dependencyCheck.missing
                    );
                    console.info('[Monitoring] Application will continue with fallback monitoring functions');
                }
                setMonitoringHealthy(false);
            }

            if (dependencyCheck.warnings.length > 0 && process.env.NODE_ENV === 'development') {
                console.warn(
                    `[Monitoring] Warnings for ${componentName}:`,
                    dependencyCheck.warnings
                );
            }

            setMonitoringInitialized(true);
        } catch (error) {
            if (process.env.NODE_ENV === 'development') {
                console.warn(`[Monitoring] Failed to check dependencies for ${componentName}:`, error);
            }
            setMonitoringHealthy(false);
            setMonitoringInitialized(true);
        }
    }, [componentName]);

    // Initialize monitoring hooks - always call hooks unconditionally to follow React rules
    let performanceTracking: { trackUserAction: (action: string, metadata?: Record<string, any>) => void };
    let clientPerformanceMonitoring: {
        trackPageLoad: (pageName: string, loadTime: number) => void;
        trackUserInteraction: (interaction: string, duration?: number) => void;
    };

    // Always call hooks first to follow React rules
    const rawPerformanceTracking = usePerformanceTracking(componentName);
    const rawClientPerformanceMonitoring = useClientPerformanceMonitoring();

    // Then validate and handle errors
    try {
        // Validate that the hooks returned valid objects
        if (!rawPerformanceTracking || typeof rawPerformanceTracking.trackUserAction !== 'function') {
            throw new Error('usePerformanceTracking hook returned invalid interface');
        }

        if (!rawClientPerformanceMonitoring ||
            typeof rawClientPerformanceMonitoring.trackPageLoad !== 'function' ||
            typeof rawClientPerformanceMonitoring.trackUserInteraction !== 'function') {
            throw new Error('useClientPerformanceMonitoring hook returned invalid interface');
        }

        // If validation passes, use the real implementations
        performanceTracking = rawPerformanceTracking;
        clientPerformanceMonitoring = rawClientPerformanceMonitoring;
    } catch (error) {
        if (process.env.NODE_ENV === 'development') {
            console.warn(`[Monitoring] Failed to initialize hooks for ${componentName}:`, error);
            console.warn('[Monitoring] Falling back to safe no-op implementations');
        }
        setMonitoringHealthy(false);

        // Provide comprehensive fallback objects that match the expected interface
        performanceTracking = {
            trackUserAction: (action: string, metadata?: Record<string, any>) => {
                if (process.env.NODE_ENV === 'development') {
                    console.debug(`[Monitoring Fallback] trackUserAction: ${action}`, metadata);
                }
            }
        };
        clientPerformanceMonitoring = {
            trackPageLoad: (pageName: string, loadTime: number) => {
                if (process.env.NODE_ENV === 'development') {
                    console.debug(`[Monitoring Fallback] trackPageLoad: ${pageName} (${loadTime}ms)`);
                }
            },
            trackUserInteraction: (interaction: string, duration?: number) => {
                if (process.env.NODE_ENV === 'development') {
                    console.debug(`[Monitoring Fallback] trackUserInteraction: ${interaction}`, { duration });
                }
            }
        };
    }

    // Create monitoring functions with graceful degradation
    const createMonitoringFunctions = () => {
        // Create safe wrapper functions that handle runtime errors
        const safeTrackUserAction = (action: string, metadata?: Record<string, any>) => {
            if (!monitoringHealthy || !performanceTracking?.trackUserAction) {
                return;
            }

            try {
                performanceTracking.trackUserAction(action, metadata);
            } catch (error) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`[Monitoring] Failed to track user action for ${componentName}:`, error);
                }
                setMonitoringHealthy(false);
            }
        };

        const safeTrackPageLoad = (pageName: string, loadTime: number) => {
            if (!monitoringHealthy || !clientPerformanceMonitoring?.trackPageLoad) {
                return;
            }

            try {
                clientPerformanceMonitoring.trackPageLoad(pageName, loadTime);
            } catch (error) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`[Monitoring] Failed to track page load for ${componentName}:`, error);
                }
                setMonitoringHealthy(false);
            }
        };

        const safeTrackUserInteraction = (interaction: string, duration?: number) => {
            if (!monitoringHealthy || !clientPerformanceMonitoring?.trackUserInteraction) {
                return;
            }

            try {
                clientPerformanceMonitoring.trackUserInteraction(interaction, duration);
            } catch (error) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`[Monitoring] Failed to track user interaction for ${componentName}:`, error);
                }
                setMonitoringHealthy(false);
            }
        };

        const trackExerciseInteraction = (exerciseId: string, exerciseName: string, action: string) => {
            if (!monitoringInitialized) {
                if (process.env.NODE_ENV === 'development') {
                    console.debug(`[Monitoring] Skipping exercise interaction tracking - not initialized: ${action}`);
                }
                return;
            }

            try {
                // Check if user activity tracking functions are available before calling them
                if (userId && monitoringHealthy) {
                    if (action === 'view' && typeof trackExerciseView === 'function') {
                        trackExerciseView(exerciseId, exerciseName, userId);
                    } else if (action === 'favorite' && typeof trackExerciseFavorite === 'function') {
                        trackExerciseFavorite(exerciseId, exerciseName, userId, true);
                    } else if (action === 'unfavorite' && typeof trackExerciseFavorite === 'function') {
                        trackExerciseFavorite(exerciseId, exerciseName, userId, false);
                    } else if (process.env.NODE_ENV === 'development') {
                        console.debug(`[Monitoring] User activity function not available for action: ${action}`);
                    }
                }

                // Always try to track the basic user action
                safeTrackUserAction(action, { exerciseId, exerciseName });
            } catch (error) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`[Monitoring] Failed to track exercise interaction for ${componentName}:`, error);
                }
                setMonitoringHealthy(false);
            }
        };

        const trackFilter = (filterType: string, filterValue: string, resultCount?: number) => {
            if (!monitoringInitialized) {
                if (process.env.NODE_ENV === 'development') {
                    console.debug(`[Monitoring] Skipping filter tracking - not initialized: ${filterType}=${filterValue}`);
                }
                return;
            }

            try {
                // Check if filter tracking function is available before calling it
                if (userId && monitoringHealthy && typeof trackFilterApplication === 'function') {
                    trackFilterApplication(
                        filterType as any,
                        filterValue,
                        userId,
                        resultCount
                    );
                } else if (process.env.NODE_ENV === 'development' && userId && monitoringHealthy) {
                    console.debug('[Monitoring] trackFilterApplication function not available');
                }

                // Always try to track the basic user action
                safeTrackUserAction('filter_applied', { filterType, filterValue, resultCount });
            } catch (error) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`[Monitoring] Failed to track filter for ${componentName}:`, error);
                }
                setMonitoringHealthy(false);
            }
        };

        const trackSearch = (query: string, resultCount: number, duration?: number) => {
            if (!monitoringInitialized) {
                if (process.env.NODE_ENV === 'development') {
                    console.debug(`[Monitoring] Skipping search tracking - not initialized: "${query}"`);
                }
                return;
            }

            try {
                // Check if search tracking function is available before calling it
                if (userId && monitoringHealthy && typeof trackSearchQuery === 'function') {
                    trackSearchQuery(query, resultCount, userId, duration);
                } else if (process.env.NODE_ENV === 'development' && userId && monitoringHealthy) {
                    console.debug('[Monitoring] trackSearchQuery function not available');
                }

                // Always try to track the basic user action
                safeTrackUserAction('search', { query, resultCount, duration });
            } catch (error) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`[Monitoring] Failed to track search for ${componentName}:`, error);
                }
                setMonitoringHealthy(false);
            }
        };

        return {
            trackUserAction: safeTrackUserAction,
            trackPageLoad: safeTrackPageLoad,
            trackUserInteraction: safeTrackUserInteraction,
            trackExerciseInteraction,
            trackFilter,
            trackSearch,
        };
    };

    // Create monitoring functions with fallback support
    const monitoringFunctions = createMonitoringFunctions();

    // Determine which fallback to use based on environment and health with error handling
    let fallbackFunctions;
    try {
        fallbackFunctions = process.env.NODE_ENV === 'development'
            ? (typeof createConsoleFallbacks === 'function' ? createConsoleFallbacks() : createNoOpFallbacks())
            : (typeof createNoOpFallbacks === 'function' ? createNoOpFallbacks() : {
                trackUserAction: () => { },
                trackPageLoad: () => { },
                trackUserInteraction: () => { },
                trackExerciseInteraction: () => { },
                trackFilter: () => { },
                trackSearch: () => { },
            });
    } catch (error) {
        if (process.env.NODE_ENV === 'development') {
            console.warn(`[Monitoring] Failed to create fallback functions for ${componentName}:`, error);
        }
        // Ultimate fallback - basic no-op functions
        fallbackFunctions = {
            trackUserAction: () => { },
            trackPageLoad: () => { },
            trackUserInteraction: () => { },
            trackExerciseInteraction: () => { },
            trackFilter: () => { },
            trackSearch: () => { },
        };
    }

    // Wrap with safe monitoring wrapper for additional protection
    let safeMonitoring;
    try {
        safeMonitoring = typeof createSafeMonitoringWrapper === 'function'
            ? createSafeMonitoringWrapper(monitoringFunctions, fallbackFunctions)
            : { ...monitoringFunctions, ...fallbackFunctions };
    } catch (error) {
        if (process.env.NODE_ENV === 'development') {
            console.warn(`[Monitoring] Failed to create safe monitoring wrapper for ${componentName}:`, error);
        }
        // Use fallback functions directly if wrapper creation fails
        safeMonitoring = fallbackFunctions;
    }

    return {
        ...safeMonitoring,
        // Additional metadata for debugging
        _monitoringStatus: {
            initialized: monitoringInitialized,
            healthy: monitoringHealthy,
            componentName,
            userId,
        },
    };
}