/**
 * Monitoring initialization utilities with graceful degradation
 * These functions ensure monitoring is properly set up and handle failures gracefully
 */

import {
    checkMonitoringDependencies,
    performMonitoringHealthCheck
} from './fallbacks';

export interface MonitoringInitializationResult {
    success: boolean;
    healthy: boolean;
    errors: string[];
    warnings: string[];
    timestamp: number;
}

/**
 * Initialize monitoring system with comprehensive error handling
 */
export async function initializeMonitoring(
    componentName?: string
): Promise<MonitoringInitializationResult> {
    const timestamp = Date.now();
    const errors: string[] = [];
    const warnings: string[] = [];
    let success = false;
    let healthy = false;

    try {
        // Check dependencies first
        const dependencyCheck = checkMonitoringDependencies();

        if (!dependencyCheck.available) {
            errors.push(...dependencyCheck.missing.map(dep => `Missing dependency: ${dep}`));
        } else {
            success = true;
        }

        warnings.push(...dependencyCheck.warnings);

        // Perform health check
        const healthCheck = performMonitoringHealthCheck();
        healthy = healthCheck.healthy;

        if (!healthy) {
            warnings.push(...healthCheck.issues);
        }

        // Log initialization result
        if (process.env.NODE_ENV === 'development') {
            const status = success && healthy ? 'SUCCESS' : success ? 'DEGRADED' : 'FAILED';
            console.log(
                `[Monitoring] Initialization ${status}${componentName ? ` for ${componentName}` : ''}`,
                { success, healthy, errors, warnings }
            );
        }

    } catch (error) {
        errors.push(`Initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);

        if (process.env.NODE_ENV === 'development') {
            console.error('[Monitoring] Initialization error:', error);
        }
    }

    return {
        success,
        healthy,
        errors,
        warnings,
        timestamp,
    };
}

/**
 * Safe monitoring initializer that never throws
 */
export function safeInitializeMonitoring(componentName?: string): Promise<MonitoringInitializationResult> {
    return initializeMonitoring(componentName).catch((error) => ({
        success: false,
        healthy: false,
        errors: [`Safe initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`],
        warnings: [],
        timestamp: Date.now(),
    }));
}

/**
 * Monitoring context provider for React components
 */
export interface MonitoringContextValue {
    initialized: boolean;
    healthy: boolean;
    errors: string[];
    warnings: string[];
    reinitialize: () => Promise<void>;
}

/**
 * Create monitoring context value with initialization
 */
export async function createMonitoringContext(
    componentName?: string
): Promise<MonitoringContextValue> {
    let initResult = await safeInitializeMonitoring(componentName);

    const reinitialize = async () => {
        initResult = await safeInitializeMonitoring(componentName);
    };

    return {
        initialized: initResult.success,
        healthy: initResult.healthy,
        errors: initResult.errors,
        warnings: initResult.warnings,
        reinitialize,
    };
}

/**
 * Monitoring middleware for pages that ensures monitoring is initialized
 */
export function withMonitoringInitialization<T extends Record<string, any>>(
    pageComponent: React.ComponentType<T>,
    componentName?: string
) {
    return function MonitoringWrappedComponent(props: T) {
        // Initialize monitoring on component mount
        React.useEffect(() => {
            safeInitializeMonitoring(componentName || pageComponent.name);
        }, []);

        return React.createElement(pageComponent, props);
    };
}

/**
 * Hook for monitoring initialization status
 */
export function useMonitoringInitialization(componentName?: string) {
    const [status, setStatus] = React.useState<MonitoringInitializationResult>({
        success: false,
        healthy: false,
        errors: [],
        warnings: [],
        timestamp: 0,
    });

    React.useEffect(() => {
        safeInitializeMonitoring(componentName).then(setStatus);
    }, [componentName]);

    const reinitialize = React.useCallback(async () => {
        const newStatus = await safeInitializeMonitoring(componentName);
        setStatus(newStatus);
    }, [componentName]);

    return {
        ...status,
        reinitialize,
    };
}

// Re-export React for the withMonitoringInitialization function
import * as React from 'react';
