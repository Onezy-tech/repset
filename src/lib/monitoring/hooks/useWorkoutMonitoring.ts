"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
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

    // Helper to prevent unnecessary state updates
    const updateMonitoringHealthy = useCallback((newValue: boolean) => {
        setMonitoringHealthy(prev => prev !== newValue ? newValue : prev);
    }, []);

    // Check monitoring dependencies on mount with comprehensive error handling
    useEffect(() => {
        try {
            // Check if dependency check function is available
            if (typeof checkMonitoringDependencies !== 'function') {
                if (process.env.NODE_ENV === 'development') {
                    console.warn('Monitoring dependency check function not available');
                }
                setMonitoringHealthy(false);
                setMonitoringInitialized(true);
                return;
            }

            const dependencyCheck = checkMonitoringDependencies();

            if (!dependencyCheck.available) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`Monitoring dependencies not available for ${componentName}: ${dependencyCheck.warnings.join(', ')}`);
                }
                updateMonitoringHealthy(false);
            }

            if (dependencyCheck.warnings.length > 0 && process.env.NODE_ENV === 'development') {
                console.warn(`Monitoring warnings for ${componentName}: ${dependencyCheck.warnings.join(', ')}`);
            }

            setMonitoringInitialized(true);
        } catch (error) {
            if (process.env.NODE_ENV === 'development') {
                console.error(`Monitoring initialization failed for ${componentName}:`, error);
            }
            updateMonitoringHealthy(false);
            setMonitoringInitialized(true);
        }
    }, [componentName]);

    // Initialize monitoring hooks - always call hooks unconditionally to follow React rules
    const rawPerformanceTracking = usePerformanceTracking(componentName);
    const rawClientPerformanceMonitoring = useClientPerformanceMonitoring();

    // Create safe wrappers for the monitoring functions
    const performanceTracking = rawPerformanceTracking || {
        trackUserAction: (action: string, metadata?: Record<string, any>) => {
            if (process.env.NODE_ENV === 'development') {
                console.log(`Performance tracking unavailable for ${componentName}, using fallback: ${action}`, metadata);
            }
        }
    };

    const clientPerformanceMonitoring = rawClientPerformanceMonitoring || {
        trackPageLoad: (pageName: string, loadTime: number) => {
            if (process.env.NODE_ENV === 'development') {
                console.log(`Client performance monitoring unavailable for ${componentName}, using fallback: ${pageName} loaded in ${loadTime}ms`);
            }
        },
        trackUserInteraction: (interaction: string, duration?: number) => {
            if (process.env.NODE_ENV === 'development') {
                console.log(`Client performance monitoring unavailable for ${componentName}, using fallback: ${interaction}${duration ? ` (${duration}ms)` : ''}`);
            }
        }
    };

    // Create monitoring functions with graceful degradation - memoized
    const monitoringFunctions = useMemo(() => {
        // Create safe wrapper functions that handle runtime errors
        const safeTrackUserAction = (action: string, metadata?: Record<string, any>) => {
            if (!monitoringHealthy || !performanceTracking?.trackUserAction) {
                return;
            }

            try {
                performanceTracking.trackUserAction(action, metadata);
            } catch (error) {
                if (process.env.NODE_ENV === 'development') {
                    console.error(`Performance tracking failed for ${componentName}:`, error);
                }
                updateMonitoringHealthy(false);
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
                    console.error(`Page load tracking failed for ${componentName}:`, error);
                }
                updateMonitoringHealthy(false);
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
                    console.error(`User interaction tracking failed for ${componentName}:`, error);
                }
                updateMonitoringHealthy(false);
            }
        };

        const trackExerciseInteraction = (exerciseId: string, exerciseName: string, action: string) => {
            if (!monitoringInitialized) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`Exercise interaction tracking called before initialization for ${componentName}`);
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
                        console.warn(`Unknown exercise action or tracking function unavailable: ${action}`);
                    }
                }

                // Always try to track the basic user action
                safeTrackUserAction(action, { exerciseId, exerciseName });
            } catch (error) {
                if (process.env.NODE_ENV === 'development') {
                    console.error(`Exercise interaction tracking failed for ${componentName}:`, error);
                }
                updateMonitoringHealthy(false);
            }
        };

        const trackFilter = (filterType: string, filterValue: string, resultCount?: number) => {
            if (!monitoringInitialized) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`Filter tracking called before initialization for ${componentName}`);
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
                    console.warn(`Filter tracking function unavailable for ${filterType}: ${filterValue}`);
                }

                // Always try to track the basic user action
                safeTrackUserAction('filter_applied', { filterType, filterValue, resultCount });
            } catch (error) {
                if (process.env.NODE_ENV === 'development') {
                    console.error(`Filter tracking failed for ${componentName}:`, error);
                }
                updateMonitoringHealthy(false);
            }
        };

        const trackSearch = (query: string, resultCount: number, duration?: number) => {
            if (!monitoringInitialized) {
                if (process.env.NODE_ENV === 'development') {
                    console.warn(`Search tracking called before initialization for ${componentName}`);
                }
                return;
            }

            try {
                // Check if search tracking function is available before calling it
                if (userId && monitoringHealthy && typeof trackSearchQuery === 'function') {
                    trackSearchQuery(query, resultCount, userId, duration);
                } else if (process.env.NODE_ENV === 'development' && userId && monitoringHealthy) {
                    console.warn(`Search tracking function unavailable for query: ${query}`);
                }

                // Always try to track the basic user action
                safeTrackUserAction('search', { query, resultCount, duration });
            } catch (error) {
                if (process.env.NODE_ENV === 'development') {
                    console.error(`Search tracking failed for ${componentName}:`, error);
                }
                updateMonitoringHealthy(false);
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
    }, [monitoringHealthy, monitoringInitialized, performanceTracking, clientPerformanceMonitoring, componentName, userId, updateMonitoringHealthy]);

    // Determine which fallback to use based on environment and health with error handling - memoized
    const fallbackFunctions = useMemo(() => {
        try {
            return process.env.NODE_ENV === 'development'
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
                console.error(`Fallback function creation failed for ${componentName}:`, error);
            }
            // Ultimate fallback - basic no-op functions
            return {
                trackUserAction: () => { },
                trackPageLoad: () => { },
                trackUserInteraction: () => { },
                trackExerciseInteraction: () => { },
                trackFilter: () => { },
                trackSearch: () => { },
            };
        }
    }, [componentName]);

    // Wrap with safe monitoring wrapper for additional protection - memoized
    const safeMonitoring = useMemo(() => {
        try {
            return typeof createSafeMonitoringWrapper === 'function'
                ? createSafeMonitoringWrapper(monitoringFunctions, fallbackFunctions)
                : { ...monitoringFunctions, ...fallbackFunctions };
        } catch (error) {
            if (process.env.NODE_ENV === 'development') {
                console.error(`Safe monitoring wrapper creation failed for ${componentName}:`, error);
            }
            // Use fallback functions directly if wrapper creation fails
            return fallbackFunctions;
        }
    }, [monitoringFunctions, fallbackFunctions, componentName]);

    // Memoize the monitoring status to prevent unnecessary re-renders
    const monitoringStatus = useMemo(() => ({
        initialized: monitoringInitialized,
        healthy: monitoringHealthy,
        componentName,
        userId,
    }), [monitoringInitialized, monitoringHealthy, componentName, userId]);

    return {
        ...safeMonitoring,
        // Additional metadata for debugging
        _monitoringStatus: monitoringStatus,
    };
}
