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
    console.log(`Initializing monitoring for ${pageName}...`);

    // Safe initialization that never throws
    const result = await safeInitializeMonitoring(pageName);

    if (result.success && result.healthy) {
        console.log(`✅ Monitoring fully operational for ${pageName}`);
    } else if (result.success) {
        console.log(`⚠️ Monitoring partially operational for ${pageName}:`, result.warnings);
    } else {
        console.log(`❌ Monitoring failed for ${pageName}:`, result.errors);
        console.log('📝 Application will continue with fallback tracking');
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
            console.log('Tracking user action:', action, metadata);
            // Simulate potential failure
            if (Math.random() < 0.1) {
                throw new Error('Monitoring service unavailable');
            }
        },

        trackPageLoad: (pageName: string, loadTime: number) => {
            console.log('Tracking page load:', pageName, loadTime);
            // Simulate potential failure
            if (Math.random() < 0.1) {
                throw new Error('Performance API unavailable');
            }
        },

        trackUserInteraction: (interaction: string, duration?: number) => {
            console.log('Tracking user interaction:', interaction, duration);
        },

        trackExerciseInteraction: (exerciseId: string, exerciseName: string, action: string) => {
            console.log('Tracking exercise interaction:', { exerciseId, exerciseName, action });
        },

        trackFilter: (filterType: string, filterValue: string, resultCount?: number) => {
            console.log('Tracking filter:', { filterType, filterValue, resultCount });
        },

        trackSearch: (query: string, resultCount: number, duration?: number) => {
            console.log('Tracking search:', { query, resultCount, duration });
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

    console.log('🧪 Testing graceful degradation...');

    // These calls will work even if the underlying functions fail
    for (let i = 0; i < 20; i++) {
        monitoring.trackUserAction(`test_action_${i}`, { iteration: i });
        monitoring.trackPageLoad(`test_page_${i}`, Math.random() * 1000);
        monitoring.trackSearch(`query_${i}`, Math.floor(Math.random() * 100));
    }

    console.log('✅ All monitoring calls completed without throwing errors');
    console.log('📊 Some calls may have failed internally but were handled gracefully');
}

/**
 * Example of monitoring health check
 */
export async function checkMonitoringHealth() {
    const result = await safeInitializeMonitoring('HealthCheck');

    console.log('🏥 Monitoring Health Check Results:');
    console.log(`Status: ${result.healthy ? '✅ Healthy' : '⚠️ Degraded'}`);
    console.log(`Initialized: ${result.success ? '✅ Yes' : '❌ No'}`);

    if (result.errors.length > 0) {
        console.log('❌ Errors:', result.errors);
    }

    if (result.warnings.length > 0) {
        console.log('⚠️ Warnings:', result.warnings);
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