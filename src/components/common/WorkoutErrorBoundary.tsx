'use client';

import { logger } from '@/lib/monitoring/logger';
import { ErrorSeverity, WorkoutError, WorkoutErrorCode } from '@/types/workout';
import { Component, ErrorInfo, ReactNode } from 'react';
import { InlineErrorDisplay } from './InlineErrorDisplay';

interface WorkoutErrorBoundaryProps {
    children: ReactNode;
    level?: 'page' | 'section' | 'component';
    onError?: (error: WorkoutError, errorInfo: ErrorInfo) => void;
    preserveFilters?: boolean;
    preservePagination?: boolean;
}

interface WorkoutErrorBoundaryState {
    hasError: boolean;
    error: WorkoutError | null;
    errorInfo: ErrorInfo | null;
}

/**
 * Enhanced Error Boundary specifically for workout pages that:
 * - NEVER redirects to "pending failed" pages
 * - Always shows inline error displays
 * - Preserves user state (filters, pagination)
 * - Provides contextual retry mechanisms
 */
export class WorkoutErrorBoundary extends Component<WorkoutErrorBoundaryProps, WorkoutErrorBoundaryState> {
    constructor(props: WorkoutErrorBoundaryProps) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
        };
    }

    static getDerivedStateFromError(error: Error): Partial<WorkoutErrorBoundaryState> {
        const workoutError = WorkoutErrorBoundary.normalizeError(error);
        return {
            hasError: true,
            error: workoutError,
        };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        const workoutError = this.state.error || WorkoutErrorBoundary.normalizeError(error);

        // Log error but NEVER redirect to "pending failed" page
        logger.error('Workout Error Boundary caught error', {
            operation: 'workout_error_boundary',
            metadata: {
                errorId: workoutError.errorId,
                error: error.message,
                stack: error.stack,
                componentStack: errorInfo.componentStack,
                level: this.props.level || 'component',
                // Critical: Mark that this should NOT cause redirections
                preventRedirection: true,
                preserveUserState: true,
            }
        });

        // Call custom error handler if provided
        if (this.props.onError) {
            this.props.onError(workoutError, errorInfo);
        }

        this.setState({ errorInfo });
    }

    private static normalizeError(error: Error): WorkoutError {
        if (error instanceof WorkoutError) {
            return error;
        }

        // Determine error type based on error message/type
        let code = WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE;
        let severity = ErrorSeverity.MEDIUM;

        if (error.name === 'ChunkLoadError' || error.message.includes('Loading chunk')) {
            code = WorkoutErrorCode.NETWORK_ERROR;
            severity = ErrorSeverity.HIGH;
        } else if (error.message.includes('Network') || error.message.includes('fetch')) {
            code = WorkoutErrorCode.NETWORK_ERROR;
        } else if (error.message.includes('timeout')) {
            code = WorkoutErrorCode.SEARCH_TIMEOUT;
        }

        return new WorkoutError(
            code,
            error.message,
            true, // recoverable
            undefined,
            severity,
            {
                operation: 'workout_component_render',
                timestamp: new Date(),
                // Critical: Ensure no redirections occur
            }
        );
    }

    resetErrorBoundary = () => {
        this.setState({
            hasError: false,
            error: null,
            errorInfo: null,
        });
    };

    render() {
        if (this.state.hasError && this.state.error) {
            // Always show inline error instead of redirect per Requirement 3
            return (
                <InlineErrorDisplay
                    error={this.state.error}
                    onRetry={this.resetErrorBoundary}
                    level={this.props.level || 'component'}
                    preserveFilters={this.props.preserveFilters ?? true}
                    preservePagination={this.props.preservePagination ?? true}
                    showDetails={false}
                />
            );
        }

        return this.props.children;
    }
}

// Specialized workout error boundaries for different levels
export function WorkoutPageErrorBoundary({
    children,
    onError
}: {
    children: ReactNode;
    onError?: (error: WorkoutError, errorInfo: ErrorInfo) => void;
}) {
    return (
        <WorkoutErrorBoundary
            level="page"
            preserveFilters={true}
            preservePagination={true}
            onError={onError}
        >
            {children}
        </WorkoutErrorBoundary>
    );
}

export function WorkoutSectionErrorBoundary({
    children
}: {
    children: ReactNode;
}) {
    return (
        <WorkoutErrorBoundary
            level="section"
            preserveFilters={true}
            preservePagination={true}
        >
            {children}
        </WorkoutErrorBoundary>
    );
}

export function WorkoutComponentErrorBoundary({
    children
}: {
    children: ReactNode;
}) {
    return (
        <WorkoutErrorBoundary
            level="component"
            preserveFilters={true}
            preservePagination={true}
        >
            {children}
        </WorkoutErrorBoundary>
    );
}

// HOC for wrapping components with workout error boundary
export function withWorkoutErrorBoundary<P extends object>(
    Component: React.ComponentType<P>,
    level: 'page' | 'section' | 'component' = 'component'
) {
    const WrappedComponent = (props: P) => {
        const ErrorBoundaryComponent = level === 'page'
            ? WorkoutPageErrorBoundary
            : level === 'section'
                ? WorkoutSectionErrorBoundary
                : WorkoutComponentErrorBoundary;

        return (
            <ErrorBoundaryComponent>
                <Component {...props} />
            </ErrorBoundaryComponent>
        );
    };

    WrappedComponent.displayName = `withWorkoutErrorBoundary(${Component.displayName || Component.name})`;
    return WrappedComponent;
}