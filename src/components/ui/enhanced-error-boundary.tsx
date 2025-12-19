'use client';

import { ErrorSeverity, WorkoutError, WorkoutErrorCode } from '@/types/workout';
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ErrorBanner, InlineError, WorkoutInlineError } from './inline-error';

interface EnhancedErrorBoundaryProps {
    children: ReactNode;
    level: 'page' | 'section' | 'component';
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: ErrorInfo) => void;
    preserveState?: boolean;
    showBanner?: boolean;
    retryable?: boolean;
}

interface EnhancedErrorBoundaryState {
    hasError: boolean;
    error?: Error;
    errorInfo?: ErrorInfo;
    retryCount: number;
    dismissed: boolean;
}

/**
 * Enhanced Error Boundary that never redirects and preserves user state
 */
export class EnhancedErrorBoundary extends Component<
    EnhancedErrorBoundaryProps,
    EnhancedErrorBoundaryState
> {
    private maxRetries = 3;

    constructor(props: EnhancedErrorBoundaryProps) {
        super(props);
        this.state = {
            hasError: false,
            retryCount: 0,
            dismissed: false,
        };
    }

    static getDerivedStateFromError(error: Error): Partial<EnhancedErrorBoundaryState> {
        return {
            hasError: true,
            error,
        };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        this.setState({
            error,
            errorInfo,
        });

        // Enhanced error logging with context preservation
        this.logErrorWithContext(error, errorInfo);

        // Call custom error handler if provided
        this.props.onError?.(error, errorInfo);
    }

    private logErrorWithContext = (error: Error, errorInfo: ErrorInfo) => {
        const context = {
            level: this.props.level,
            url: window.location.href,
            userAgent: navigator.userAgent,
            timestamp: new Date().toISOString(),
            retryCount: this.state.retryCount,
            // Preserve current page state
            currentFilters: this.getCurrentFilters(),
            currentPage: this.getCurrentPage(),
        };

        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Enhanced Error Boundary caught error:', {
            error: {
                message: error.message,
                stack: error.stack,
                name: error.name,
            },
            errorInfo,
            context,
        });

        // In production, send to error reporting service
        if (process.env.NODE_ENV === 'production') {
            // Example: Send to error reporting service with context
            // errorReporter.captureException(error, { contexts: { react: errorInfo, app: context } });
        }
    };

    private getCurrentFilters = () => {
        try {
            const url = new URL(window.location.href);
            return {
                search: url.searchParams.get('search'),
                page: url.searchParams.get('page'),
                muscles: url.searchParams.getAll('muscles'),
                equipment: url.searchParams.getAll('equipment'),
                bodyParts: url.searchParams.getAll('bodyParts'),
            };
        } catch {
            return {};
        }
    };

    private getCurrentPage = () => {
        try {
            const url = new URL(window.location.href);
            return parseInt(url.searchParams.get('page') || '1', 10);
        } catch {
            return 1;
        }
    };

    private handleRetry = () => {
        if (this.state.retryCount >= this.maxRetries) {
            return;
        }

        this.setState(prevState => ({
            hasError: false,
            error: undefined,
            errorInfo: undefined,
            retryCount: prevState.retryCount + 1,
            dismissed: false,
        }));
    };

    private handleDismiss = () => {
        this.setState({ dismissed: true });
    };

    private createWorkoutError = (originalError: Error): WorkoutError => {
        // Convert generic errors to WorkoutError for better handling
        if (originalError instanceof WorkoutError) {
            return originalError;
        }

        // Categorize error based on message/type
        let code = WorkoutErrorCode.GENERIC_ERROR;
        let severity = ErrorSeverity.MEDIUM;
        const retryable = true;

        if (originalError.message.includes('fetch') || originalError.message.includes('network')) {
            code = WorkoutErrorCode.NETWORK_ERROR;
            severity = ErrorSeverity.HIGH;
        } else if (originalError.message.includes('timeout')) {
            code = WorkoutErrorCode.SEARCH_TIMEOUT;
            severity = ErrorSeverity.MEDIUM;
        } else if (originalError.name === 'ChunkLoadError') {
            code = WorkoutErrorCode.CACHE_ERROR;
            severity = ErrorSeverity.LOW;
        }

        return new WorkoutError(
            code,
            originalError.message,
            retryable,
            undefined,
            severity,
            {
                operation: `${this.props.level}_error_boundary`,
                timestamp: new Date(),
                filters: this.getCurrentFilters(),
            }
        );
    };

    render() {
        if (this.state.hasError && !this.state.dismissed) {
            const workoutError = this.createWorkoutError(this.state.error!);

            // Custom fallback UI
            if (this.props.fallback) {
                return this.props.fallback;
            }

            // Level-specific error displays
            switch (this.props.level) {
                case 'page':
                    return (
                        <div className="min-h-[400px] flex items-center justify-center p-4">
                            <div className="max-w-md w-full">
                                <WorkoutInlineError
                                    error={workoutError}
                                    onRetry={this.state.retryCount < this.maxRetries ? this.handleRetry : undefined}
                                    onDismiss={this.handleDismiss}
                                    preserveFilters={this.props.preserveState !== false}
                                />

                                {this.state.retryCount >= this.maxRetries && (
                                    <div className="mt-4 p-3 bg-gray-50 rounded-md text-sm text-gray-600 text-center">
                                        Maximum retry attempts reached. Please refresh the page or contact support if the issue persists.
                                    </div>
                                )}
                            </div>
                        </div>
                    );

                case 'section':
                    if (this.props.showBanner) {
                        return (
                            <ErrorBanner
                                error={workoutError}
                                onRetry={this.state.retryCount < this.maxRetries ? this.handleRetry : undefined}
                                onDismiss={this.handleDismiss}
                            />
                        );
                    }

                    return (
                        <div className="p-4">
                            <WorkoutInlineError
                                error={workoutError}
                                onRetry={this.state.retryCount < this.maxRetries ? this.handleRetry : undefined}
                                onDismiss={this.handleDismiss}
                                compact
                                preserveFilters={this.props.preserveState !== false}
                            />
                        </div>
                    );

                case 'component':
                    return (
                        <InlineError
                            error={workoutError}
                            onRetry={this.state.retryCount < this.maxRetries ? this.handleRetry : undefined}
                            onDismiss={this.handleDismiss}
                            compact
                            preserveState={this.props.preserveState !== false}
                        />
                    );

                default:
                    return (
                        <InlineError
                            error={workoutError}
                            onRetry={this.state.retryCount < this.maxRetries ? this.handleRetry : undefined}
                            onDismiss={this.handleDismiss}
                            preserveState={this.props.preserveState !== false}
                        />
                    );
            }
        }

        return this.props.children;
    }
}

/**
 * Specialized error boundaries for different workout components
 */

export function WorkoutPageErrorBoundary({
    children,
    onError
}: {
    children: ReactNode;
    onError?: (error: Error, errorInfo: ErrorInfo) => void;
}) {
    return (
        <EnhancedErrorBoundary
            level="page"
            onError={onError}
            preserveState={true}
            retryable={true}
        >
            {children}
        </EnhancedErrorBoundary>
    );
}

export function WorkoutSectionErrorBoundary({
    children,
    showBanner = false,
    onError
}: {
    children: ReactNode;
    showBanner?: boolean;
    onError?: (error: Error, errorInfo: ErrorInfo) => void;
}) {
    return (
        <EnhancedErrorBoundary
            level="section"
            onError={onError}
            preserveState={true}
            showBanner={showBanner}
            retryable={true}
        >
            {children}
        </EnhancedErrorBoundary>
    );
}

export function WorkoutComponentErrorBoundary({
    children,
    onError
}: {
    children: ReactNode;
    onError?: (error: Error, errorInfo: ErrorInfo) => void;
}) {
    return (
        <EnhancedErrorBoundary
            level="component"
            onError={onError}
            preserveState={true}
            retryable={true}
        >
            {children}
        </EnhancedErrorBoundary>
    );
}

/**
 * HOC for wrapping components with enhanced error boundary
 */
export function withEnhancedErrorBoundary<P extends object>(
    Component: React.ComponentType<P>,
    level: 'page' | 'section' | 'component' = 'component',
    options?: {
        fallback?: ReactNode;
        onError?: (error: Error, errorInfo: ErrorInfo) => void;
        preserveState?: boolean;
        showBanner?: boolean;
    }
) {
    const WrappedComponent = (props: P) => (
        <EnhancedErrorBoundary
            level={level}
            fallback={options?.fallback}
            onError={options?.onError}
            preserveState={options?.preserveState}
            showBanner={options?.showBanner}
        >
            <Component {...props} />
        </EnhancedErrorBoundary>
    );

    WrappedComponent.displayName = `withEnhancedErrorBoundary(${Component.displayName || Component.name})`;

    return WrappedComponent;
}
