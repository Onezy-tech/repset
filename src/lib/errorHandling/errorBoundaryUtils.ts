/**
 * Error Boundary Utilities
 * Additional utilities for error boundary functionality and testing
 */

import { logger } from '@/lib/monitoring/logger';
import type { WorkoutError } from '@/types/workout';
import { ErrorInfo } from 'react';
import { reportBoundaryError } from './errorReporting';

/**
 * Enhanced error boundary error handler with comprehensive logging
 */
export function handleBoundaryError(
    error: Error,
    errorInfo: ErrorInfo,
    boundaryLevel: 'page' | 'section' | 'component',
    componentName?: string,
    additionalContext?: Record<string, any>
): void {
    // Log the error with full context
    logger.error('Error boundary caught error', {
        operation: 'error_boundary_catch',
        metadata: {
            boundaryLevel,
            componentName,
            errorMessage: error.message,
            errorStack: error.stack,
            componentStack: errorInfo.componentStack,
            additionalContext,
            timestamp: new Date().toISOString(),
        }
    }, error);

    // Report to error reporting system
    reportBoundaryError(error, errorInfo, boundaryLevel, componentName);

    // Log performance impact if available
    if (typeof performance !== 'undefined') {
        const memoryInfo = (performance as any).memory;
        if (memoryInfo) {
            logger.warn('Memory usage at error boundary catch', {
                operation: 'error_boundary_memory',
                metadata: {
                    usedJSHeapSize: memoryInfo.usedJSHeapSize,
                    totalJSHeapSize: memoryInfo.totalJSHeapSize,
                    jsHeapSizeLimit: memoryInfo.jsHeapSizeLimit,
                    boundaryLevel,
                    componentName,
                }
            });
        }
    }
}

/**
 * Create error boundary props with enhanced error handling
 */
export function createErrorBoundaryProps(
    boundaryLevel: 'page' | 'section' | 'component',
    componentName?: string,
    onError?: (error: WorkoutError, errorInfo: ErrorInfo) => void
) {
    return {
        level: boundaryLevel,
        onError: (error: WorkoutError, errorInfo: ErrorInfo) => {
            handleBoundaryError(error as Error, errorInfo, boundaryLevel, componentName);
            onError?.(error, errorInfo);
        },
        resetOnPropsChange: true,
    };
}

/**
 * Test error boundary functionality (development only)
 */
export function testErrorBoundary(boundaryName: string): void {
    if (process.env.NODE_ENV !== 'development') {
        console.warn('testErrorBoundary should only be used in development');
        return;
    }

    logger.info(`Testing error boundary: ${boundaryName}`, {
        operation: 'error_boundary_test',
        metadata: { boundaryName }
    });

    // This would be used to manually trigger errors for testing
    throw new Error(`Test error for ${boundaryName} error boundary`);
}

/**
 * Validate error boundary setup
 */
export function validateErrorBoundarySetup(): {
    hasErrorBoundaries: boolean;
    hasErrorReporting: boolean;
    hasLogging: boolean;
    issues: string[];
} {
    const issues: string[] = [];
    let hasErrorBoundaries = true;
    let hasErrorReporting = true;
    let hasLogging = true;

    // Check if error boundaries are available
    try {
        // This would check if the error boundary components can be imported
        // In a real implementation, this might check the React tree for error boundaries
    } catch (error) {
        hasErrorBoundaries = false;
        issues.push('Error boundary components not available');
    }

    // Check if error reporting is available
    try {
        reportBoundaryError(new Error('test'), { componentStack: 'test' }, 'component');
    } catch (error) {
        hasErrorReporting = false;
        issues.push('Error reporting system not available');
    }

    // Check if logging is available
    try {
        logger.info('Error boundary validation test');
    } catch (error) {
        hasLogging = false;
        issues.push('Logging system not available');
    }

    return {
        hasErrorBoundaries,
        hasErrorReporting,
        hasLogging,
        issues,
    };
}