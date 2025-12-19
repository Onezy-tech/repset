'use client';

import { categorizeError, ErrorInfo, logError } from '@/lib/errorHandling';
import React, { Component, ErrorInfo as ReactErrorInfo, ReactNode } from 'react';

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: ReactErrorInfo) => void;
    context?: string;
}

interface State {
    hasError: boolean;
    error: Error | null;
    errorInfo: ErrorInfo | null;
    retryCount: number;
}

export class SalaryErrorBoundary extends Component<Props, State> {
    private maxRetries = 3;

    constructor(props: Props) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
            retryCount: 0
        };
    }

    static getDerivedStateFromError(error: Error): Partial<State> {
        return {
            hasError: true,
            error
        };
    }

    componentDidCatch(error: Error, errorInfo: ReactErrorInfo) {
        const categorizedError = categorizeError(error);

        logError(error, this.props.context || 'SalaryErrorBoundary');

        this.setState({
            errorInfo: categorizedError
        });

        // Call custom error handler if provided
        this.props.onError?.(error, errorInfo);
    }

    handleRetry = () => {
        if (this.state.retryCount < this.maxRetries) {
            this.setState(prevState => ({
                hasError: false,
                error: null,
                errorInfo: null,
                retryCount: prevState.retryCount + 1
            }));
        }
    };

    handleReset = () => {
        this.setState({
            hasError: false,
            error: null,
            errorInfo: null,
            retryCount: 0
        });
    };

    render() {
        if (this.state.hasError) {
            // Use custom fallback if provided
            if (this.props.fallback) {
                return this.props.fallback;
            }

            const { error, errorInfo, retryCount } = this.state;
            const canRetry = errorInfo?.canRetry && retryCount < this.maxRetries;

            return (
                <div className="bg-red-900/20 border border-red-800 rounded-lg p-6">
                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-red-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                            <i className="ri-error-warning-line text-red-400 text-xl"></i>
                        </div>

                        <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-semibold text-red-400 mb-2">
                                Something went wrong
                            </h3>

                            <p className="text-red-300 mb-4">
                                {errorInfo?.userMessage || 'An unexpected error occurred in the salary system.'}
                            </p>

                            {errorInfo?.suggestedAction && (
                                <div className="bg-red-900/30 border border-red-800/50 rounded-lg p-3 mb-4">
                                    <p className="text-red-200 text-sm">
                                        <i className="ri-lightbulb-line mr-2"></i>
                                        {errorInfo.suggestedAction}
                                    </p>
                                </div>
                            )}

                            <div className="flex flex-wrap gap-3">
                                {canRetry && (
                                    <button
                                        onClick={this.handleRetry}
                                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-sm"
                                    >
                                        <i className="ri-refresh-line mr-2"></i>
                                        Try Again ({this.maxRetries - retryCount} left)
                                    </button>
                                )}

                                <button
                                    onClick={this.handleReset}
                                    className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors text-sm"
                                >
                                    <i className="ri-restart-line mr-2"></i>
                                    Reset
                                </button>

                                <button
                                    onClick={() => window.location.reload()}
                                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-sm"
                                >
                                    <i className="ri-refresh-line mr-2"></i>
                                    Reload Page
                                </button>
                            </div>

                            {process.env.NODE_ENV === 'development' && error && (
                                <details className="mt-4">
                                    <summary className="text-red-400 cursor-pointer text-sm">
                                        Technical Details (Development)
                                    </summary>
                                    <pre className="mt-2 p-3 bg-red-900/40 border border-red-800/50 rounded text-xs text-red-200 overflow-auto">
                                        {error.stack}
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

// Higher-order component for wrapping components with error boundary
export function withSalaryErrorBoundary<P extends object>(
    Component: React.ComponentType<P>,
    context?: string
) {
    const WrappedComponent = (props: P) => (
        <SalaryErrorBoundary context={context}>
            <Component {...props} />
        </SalaryErrorBoundary>
    );

    WrappedComponent.displayName = `withSalaryErrorBoundary(${Component.displayName || Component.name})`;

    return WrappedComponent;
}
