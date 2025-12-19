"use client";

import { motion } from "framer-motion";
import { Component, ReactNode } from "react";

interface Props {
    children: ReactNode;
    componentName?: string;
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: any) => void;
    onRetry?: () => void;
    fallbackToSimpleSupport?: () => ReactNode;
}

interface State {
    hasError: boolean;
    error?: Error;
}

/**
 * Error boundary specifically designed for new support components
 * Provides graceful degradation and fallback to simple-support components when needed
 */
export class SupportComponentErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: any) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Support Component Error (${this.props.componentName || 'Unknown'}):`, error, errorInfo);

        // Call custom error handler if provided
        if (this.props.onError) {
            this.props.onError(error, errorInfo);
        }

        // Log error for monitoring (in production, this could send to error tracking service)
        if (process.env.NODE_ENV === 'production') {
            // Example: Send to error tracking service
            // errorTrackingService.captureException(error, { 
            //   component: this.props.componentName,
            //   errorInfo 
            // });
        }
    }

    handleRetry = () => {
        this.setState({ hasError: false, error: undefined });

        // Call custom retry handler if provided
        if (this.props.onRetry) {
            this.props.onRetry();
        }
    };

    handleFallbackToSimple = () => {
        if (this.props.fallbackToSimpleSupport) {
            return this.props.fallbackToSimpleSupport();
        }
        return null;
    };

    render() {
        if (this.state.hasError) {
            // Use custom fallback if provided
            if (this.props.fallback) {
                return this.props.fallback;
            }

            // Try to fallback to simple support component if available
            const simpleFallback = this.handleFallbackToSimple();
            if (simpleFallback) {
                return (
                    <div className="relative">
                        {/* Show a subtle indicator that we're using fallback */}
                        <div className="absolute top-2 right-2 z-10">
                            <div className="bg-yellow-500/20 border border-yellow-500/30 rounded-lg px-2 py-1 text-xs text-yellow-400">
                                Fallback Mode
                            </div>
                        </div>
                        {simpleFallback}
                    </div>
                );
            }

            // Default error UI
            return (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center"
                >
                    <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                        <i className="ri-error-warning-line text-red-400 text-xl"></i>
                    </div>
                    <h3 className="text-white font-bold mb-2">
                        {this.props.componentName || 'Support Component'} Error
                    </h3>
                    <p className="text-gray-400 text-sm mb-4">
                        This support component encountered an error and couldn't load properly.
                    </p>

                    {/* Development error details */}
                    {process.env.NODE_ENV === "development" && this.state.error && (
                        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-3 mb-4 text-left">
                            <div className="text-red-400 font-medium text-xs mb-1">Error Details:</div>
                            <div className="text-gray-300 text-xs font-mono break-all">
                                {this.state.error.message}
                            </div>
                            {this.state.error.stack && (
                                <details className="mt-2">
                                    <summary className="text-red-400 text-xs cursor-pointer">Stack Trace</summary>
                                    <pre className="text-gray-400 text-xs mt-1 whitespace-pre-wrap">
                                        {this.state.error.stack}
                                    </pre>
                                </details>
                            )}
                        </div>
                    )}

                    <div className="flex gap-2 justify-center">
                        <button
                            onClick={this.handleRetry}
                            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-all duration-200 text-sm flex items-center gap-2"
                        >
                            <i className="ri-refresh-line"></i>
                            Try Again
                        </button>

                        {this.props.fallbackToSimpleSupport && (
                            <button
                                onClick={() => {
                                    // Force re-render with simple component
                                    this.setState({ hasError: false });
                                    // The parent component should handle switching to simple support
                                }}
                                className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-all duration-200 text-sm flex items-center gap-2"
                            >
                                <i className="ri-arrow-go-back-line"></i>
                                Use Simple View
                            </button>
                        )}
                    </div>
                </motion.div>
            );
        }

        return this.props.children;
    }
}

// =============================================================================
// FUNCTIONAL COMPONENT WRAPPERS
// =============================================================================

/**
 * Functional component wrapper for easier use with new support components
 */
export default function SupportComponentErrorBoundaryWrapper({
    children,
    componentName,
    fallback,
    onError,
    onRetry,
    fallbackToSimpleSupport
}: {
    children: ReactNode;
    componentName?: string;
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: any) => void;
    onRetry?: () => void;
    fallbackToSimpleSupport?: () => ReactNode;
}) {
    return (
        <SupportComponentErrorBoundary
            componentName={componentName}
            fallback={fallback}
            onError={onError}
            onRetry={onRetry}
            fallbackToSimpleSupport={fallbackToSimpleSupport}
        >
            {children}
        </SupportComponentErrorBoundary>
    );
}

// =============================================================================
// SPECIALIZED ERROR BOUNDARIES FOR SPECIFIC COMPONENTS
// =============================================================================

/**
 * Error boundary specifically for SupportTicketList component
 */
export function SupportTicketListErrorBoundary({
    children,
    fallbackToSimpleTicketList
}: {
    children: ReactNode;
    fallbackToSimpleTicketList?: () => ReactNode;
}) {
    return (
        <SupportComponentErrorBoundaryWrapper
            componentName="SupportTicketList"
            fallbackToSimpleSupport={fallbackToSimpleTicketList}
        >
            {children}
        </SupportComponentErrorBoundaryWrapper>
    );
}

/**
 * Error boundary specifically for CreateTicketModal component
 */
export function CreateTicketModalErrorBoundary({
    children,
    fallbackToSimpleCreateForm
}: {
    children: ReactNode;
    fallbackToSimpleCreateForm?: () => ReactNode;
}) {
    return (
        <SupportComponentErrorBoundaryWrapper
            componentName="CreateTicketModal"
            fallbackToSimpleSupport={fallbackToSimpleCreateForm}
        >
            {children}
        </SupportComponentErrorBoundaryWrapper>
    );
}

/**
 * Error boundary specifically for TicketDetailPage component
 */
export function TicketDetailPageErrorBoundary({
    children,
    fallbackToSimpleDetailPage
}: {
    children: ReactNode;
    fallbackToSimpleDetailPage?: () => ReactNode;
}) {
    return (
        <SupportComponentErrorBoundaryWrapper
            componentName="TicketDetailPage"
            fallbackToSimpleSupport={fallbackToSimpleDetailPage}
        >
            {children}
        </SupportComponentErrorBoundaryWrapper>
    );
}

/**
 * Error boundary for SupportHeader component
 */
export function SupportHeaderErrorBoundary({
    children
}: {
    children: ReactNode;
}) {
    return (
        <SupportComponentErrorBoundaryWrapper
            componentName="SupportHeader"
            fallback={
                <div className="mb-8">
                    <div className="flex justify-between items-center">
                        <h1 className="text-3xl font-bold text-white">Support Tickets</h1>
                        <div className="text-sm text-gray-400">Header component unavailable</div>
                    </div>
                </div>
            }
        >
            {children}
        </SupportComponentErrorBoundaryWrapper>
    );
}

/**
 * Error boundary for SupportKPICards component
 */
export function SupportKPICardsErrorBoundary({
    children
}: {
    children: ReactNode;
}) {
    return (
        <SupportComponentErrorBoundaryWrapper
            componentName="SupportKPICards"
            fallback={
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6 mb-6">
                    <div className="text-center text-gray-400">
                        <i className="ri-bar-chart-line text-2xl mb-2 block"></i>
                        <p className="text-sm">KPI cards temporarily unavailable</p>
                    </div>
                </div>
            }
        >
            {children}
        </SupportComponentErrorBoundaryWrapper>
    );
}

/**
 * Error boundary for SupportFilters component
 */
export function SupportFiltersErrorBoundary({
    children
}: {
    children: ReactNode;
}) {
    return (
        <SupportComponentErrorBoundaryWrapper
            componentName="SupportFilters"
            fallback={
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6 mb-6">
                    <div className="text-center text-gray-400">
                        <i className="ri-filter-line text-2xl mb-2 block"></i>
                        <p className="text-sm">Filters temporarily unavailable</p>
                    </div>
                </div>
            }
        >
            {children}
        </SupportComponentErrorBoundaryWrapper>
    );
}
