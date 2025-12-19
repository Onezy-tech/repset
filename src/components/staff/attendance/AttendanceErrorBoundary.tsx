'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { toast } from 'sonner';

interface Props {
    children: ReactNode;
    componentName?: string;
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
    hasError: boolean;
    error: Error | null;
    retryCount: number;
}

export class AttendanceErrorBoundary extends Component<Props, State> {
    private maxRetries = 3;
    private retryTimeoutId: NodeJS.Timeout | null = null;

    constructor(props: Props) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            retryCount: 0,
        };
    }

    static getDerivedStateFromError(error: Error): Partial<State> {
        return {
            hasError: true,
            error,
        };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        const componentName = this.props.componentName || 'AttendanceComponent';

        // Log error to console in development
        if (process.env.NODE_ENV === 'development') {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`AttendanceErrorBoundary caught an error in ${componentName}:`, error, errorInfo);
        }

        // Call custom error handler if provided
        if (this.props.onError) {
            this.props.onError(error, errorInfo);
        }

        // Show toast notification
        toast.error(`Error in ${componentName}. Please try again.`);

        // Auto-retry for certain types of errors
        if (this.shouldAutoRetry(error) && this.state.retryCount < this.maxRetries) {
            this.scheduleRetry();
        }
    }

    shouldAutoRetry = (error: Error): boolean => {
        // Auto-retry for network errors, timeout errors, etc.
        const retryableErrors = [
            'NetworkError',
            'TimeoutError',
            'AbortError',
            'Failed to fetch',
            'Load failed',
        ];

        return retryableErrors.some(errorType =>
            error.message.includes(errorType) || error.name.includes(errorType)
        );
    };

    scheduleRetry = () => {
        if (this.retryTimeoutId) {
            clearTimeout(this.retryTimeoutId);
        }

        // Exponential backoff: 1s, 2s, 4s
        const delay = Math.pow(2, this.state.retryCount) * 1000;

        this.retryTimeoutId = setTimeout(() => {
            this.setState(prevState => ({
                hasError: false,
                error: null,
                retryCount: prevState.retryCount + 1,
            }));
        }, delay);
    };

    handleManualRetry = () => {
        this.setState({
            hasError: false,
            error: null,
            retryCount: 0,
        });
    };

    componentWillUnmount() {
        if (this.retryTimeoutId) {
            clearTimeout(this.retryTimeoutId);
        }
    }

    render() {
        if (this.state.hasError) {
            // Use custom fallback if provided
            if (this.props.fallback) {
                return this.props.fallback;
            }

            // Default error UI
            return (
                <div className="bg-red-900/20 backdrop-blur-sm border border-red-800 rounded-xl p-6 mb-8">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 bg-red-500/10 rounded-lg flex items-center justify-center">
                            <i className="ri-error-warning-line text-xl text-red-400"></i>
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-white">
                                {this.props.componentName || 'Attendance System'} Error
                            </h3>
                            <p className="text-sm text-red-400">
                                Something went wrong while loading this component
                            </p>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row gap-3">
                            <button
                                onClick={this.handleManualRetry}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                            >
                                <i className="ri-refresh-line mr-2"></i>
                                Try Again
                            </button>

                            <button
                                onClick={() => window.location.reload()}
                                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
                            >
                                <i className="ri-restart-line mr-2"></i>
                                Reload Page
                            </button>
                        </div>

                        {this.state.retryCount > 0 && (
                            <div className="p-3 bg-yellow-900/20 border border-yellow-800 rounded-lg">
                                <p className="text-xs text-yellow-400">
                                    Auto-retry attempt {this.state.retryCount} of {this.maxRetries}
                                </p>
                            </div>
                        )}

                        <div className="p-3 bg-gray-800/30 rounded-lg">
                            <p className="text-xs text-gray-400">
                                If this problem persists, please contact your administrator.
                            </p>
                            {process.env.NODE_ENV === 'development' && this.state.error && (
                                <details className="mt-2">
                                    <summary className="text-xs text-gray-500 cursor-pointer">
                                        Error Details (Development)
                                    </summary>
                                    <pre className="text-xs text-red-400 mt-1 overflow-auto">
                                        {this.state.error.stack}
                                    </pre>
                                </details>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

// Higher-order component for easier usage
export function withAttendanceErrorBoundary<P extends object>(
    Component: React.ComponentType<P>,
    options?: {
        componentName?: string;
        fallback?: ReactNode;
        onError?: (error: Error, errorInfo: ErrorInfo) => void;
    }
) {
    const WrappedComponent = (props: P) => (
        <AttendanceErrorBoundary
            componentName={options?.componentName}
            fallback={options?.fallback}
            onError={options?.onError}
        >
            <Component {...props} />
        </AttendanceErrorBoundary>
    );

    WrappedComponent.displayName = `withAttendanceErrorBoundary(${Component.displayName || Component.name})`;

    return WrappedComponent;
}
