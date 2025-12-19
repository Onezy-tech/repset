/**
 * Example demonstrating graceful degradation in monitoring
 * This shows how the monitoring system continues to work even when dependencies fail
 */

import {
    createConsoleFallbacks,
    createNoOpFallbacks,
    createSafeMonitoringWrapper
} from '../fallbacks';
import { useWorkoutMonitoring } from '../hooks/useWorkoutMonitoring';
import { safeInitializeMonitoring } from '../initialization';

/**
 * Example React component using monitoring with graceful degradation
 */
export function ExampleWorkoutComponent({ userId }: { userId?: string }) {
    // This hook automatically handles graceful degradation
    const monitoring = useWorkoutMonitoring('ExampleWorkoutComponent', userId);

    const handleExerciseClick = (exerciseId: string, exerciseName: string) => {
        // This will work even if monitoring fails
        monitoring.trackExerciseInteraction(exerciseId, exerciseName, 'view');
    };

    const handleSearch = (query: string, resultCount: number) => {
        // This will work even if monitoring fails
        monitoring.trackSearch(query, resultCount);
    };

    const handleFilter = (filterType: string, filterValue: string, resultCount?: number) => {
        // This will work even if monitoring fails
        monitoring.trackFilter(filterType, filterValue, resultCount);
    };

    return {
        handleExerciseClick,
        handleSearch,
        handleFilter,
        // Expose monitoring status for debugging
        monitoringStatus: monitoring._monitoringStatus,
    };
}

/**
 * Example of manual monitoring initialization with graceful degradation
 */
export async function initializePageMonitoring(pageName: string) {
    // Safe initialization that never throws
    const result = await safeInitializeMonitoring(pageName);

    if (result.success && result.healthy) {
        } else if (result.success) {
        } else {
        }

    return result;
}

/**
 * Example of creating a safe monitoring wrapper for custom functions
 */
export function createSafeCustomMonitoring() {
    // Define your monitoring functions
    const customMonitoring = {
        trackUserAction: (action: string, metadata?: Record<string, any>) => {
            // This might fail if monitoring is broken
            // Simulate potential failure
            if (Math.random() < 0.1) {
                throw new Error('Monitoring service unavailable');
            }
        },

        trackPageLoad: (pageName: string, loadTime: number) => {
            // Simulate potential failure
            if (Math.random() < 0.1) {
                throw new Error('Performance API unavailable');
            }
        },

        trackUserInteraction: (interaction: string, duration?: number) => {
            },

        trackExerciseInteraction: (exerciseId: string, exerciseName: string, action: string) => {
            },

        trackFilter: (filterType: string, filterValue: string, resultCount?: number) => {
            },

        trackSearch: (query: string, resultCount: number, duration?: number) => {
            },
    };

    // Create fallbacks (use console fallbacks in development, no-op in production)
    const fallbacks = process.env.NODE_ENV === 'development'
        ? createConsoleFallbacks()
        : createNoOpFallbacks();

    // Wrap with safe monitoring wrapper
    const safeMonitoring = createSafeMonitoringWrapper(customMonitoring, fallbacks);

    return safeMonitoring;
}

/**
 * Example usage of the safe monitoring wrapper
 */
export function demonstrateGracefulDegradation() {
    const monitoring = createSafeCustomMonitoring();

    // These calls will work even if the underlying functions fail
    for (let i = 0; i < 20; i++) {
        monitoring.trackUserAction(`test_action_${i}`, { iteration: i });
        monitoring.trackPageLoad(`test_page_${i}`, Math.random() * 1000);
        monitoring.trackSearch(`query_${i}`, Math.floor(Math.random() * 100));
    }

    }

/**
 * Example of monitoring health check
 */
export async function checkMonitoringHealth() {
    const result = await safeInitializeMonitoring('HealthCheck');

    if (result.errors.length > 0) {
        }

    if (result.warnings.length > 0) {
        }

    return result;
}

// Export for easy testing
export const examples = {
    ExampleWorkoutComponent,
    initializePageMonitoring,
    createSafeCustomMonitoring,
    demonstrateGracefulDegradation,
    checkMonitoringHealth,
};
