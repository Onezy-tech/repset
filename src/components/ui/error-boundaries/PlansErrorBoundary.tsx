"use client";

import { categorizeError, logError } from "@/lib/errorHandling";
import { motion } from "framer-motion";
import { Component, ReactNode } from "react";

interface Props {
    children: ReactNode;
    componentName?: string;
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: any) => void;
    onRetry?: () => void;
    level?: 'page' | 'section' | 'component';
}

interface State {
    hasError: boolean;
    error?: Error;
    errorInfo?: any;
    retryCount: number;
}

export class PlansErrorBoundary extends Component<Props, State> {
    private maxRetries = 3;

    constructor(props: Props) {
        super(props);
        this.state = {
            hasError: false,
            retryCount: 0
        };
    }

    static getDerivedStateFromError(error: Error): Partial<State> {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: any) {
        this.setState({ errorInfo });

        // Log error with context
        logError(error, `${this.props.componentName || 'Plans Component'} Error Boundary`);

        // Call custom error handler if provided
        if (this.props.onError) {
            this.props.onError(error, errorInfo);
        }
    }

    handleRetry = () => {
        if (this.state.retryCount < this.maxRetries) {
            this.setState(prevState => ({
                hasError: false,
                error: undefined,
                errorInfo: undefined,
                retryCount: prevState.retryCount + 1
            }));

            // Call custom retry handler if provided
            if (this.props.onRetry) {
                this.props.onRetry();
            }
        }
    };

    handleReload = () => {
        window.location.reload();
    };

    render() {
        if (this.state.hasError && this.state.error) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            const errorInfo = categorizeError(this.state.error);
            const canRetry = this.state.retryCount < this.maxRetries && errorInfo.canRetry;
            const isPageLevel = this.props.level === 'page';

            return (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className={`${isPageLevel
                            ? 'min-h-[400px] flex items-center justify-center'
                            : ''
                        } bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center`}
                >
                    <div className="max-w-md mx-auto">
                        <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                            <i className={`${errorInfo.type === 'network' ? 'ri-wifi-off-line' :
                                    errorInfo.type === 'auth' ? 'ri-lock-line' :
                                        errorInfo.type === 'permission' ? 'ri-shield-line' :
                                            errorInfo.type === 'server' ? 'ri-server-line' :
                                                'ri-error-warning-line'
                                } text-red-400 text-xl`}></i>
                        </div>

                        <h3 className="text-white font-bold mb-2">
                            {isPageLevel ? 'Page Error' : `${this.props.componentName || 'Component'} Error`}
                        </h3>

                        <p className="text-gray-400 text-sm mb-2">
                            {errorInfo.userMessage}
                        </p>

                        {errorInfo.suggestedAction && (
                            <p className="text-gray-500 text-xs mb-4">
                                <i className="ri-lightbulb-line mr-1"></i>
                                {errorInfo.suggestedAction}
                            </p>
                        )}

                        {this.state.retryCount > 0 && (
                            <p className="text-yellow-400 text-xs mb-4">
                                <i className="ri-information-line mr-1"></i>
                                Retry attempt {this.state.retryCount} of {this.maxRetries}
                            </p>
                        )}

                        {/* Development error details */}
                        {process.env.NODE_ENV === "development" && (
                            <details className="bg-gray-800/50 border border-gray-700 rounded-lg p-3 mb-4 text-left">
                                <summary className="text-red-400 font-medium text-xs mb-2 cursor-pointer">
                                    Debug Information
                                </summary>
                                <div className="text-gray-300 text-xs font-mono break-all space-y-2">
                                    <div>
                                        <strong>Error:</strong> {this.state.error.message}
                                    </div>
                                    <div>
                                        <strong>Stack:</strong>
                                        <pre className="mt-1 text-xs overflow-auto">
                                            {this.state.error.stack}
                                        </pre>
                                    </div>
                                    {this.state.errorInfo?.componentStack && (
                                        <div>
                                            <strong>Component Stack:</strong>
                                            <pre className="mt-1 text-xs overflow-auto">
                                                {this.state.errorInfo.componentStack}
                                            </pre>
                                        </div>
                                    )}
                                </div>
                            </details>
                        )}

                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                            {canRetry && (
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={this.handleRetry}
                                    className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-all duration-200 text-sm"
                                >
                                    <i className="ri-refresh-line mr-2"></i>
                                    Try Again ({this.maxRetries - this.state.retryCount} left)
                                </motion.button>
                            )}

                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={this.handleReload}
                                className="px-4 py-2 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 text-sm"
                            >
                                <i className="ri-restart-line mr-2"></i>
                                Reload Page
                            </motion.button>
                        </div>

                        {!canRetry && this.state.retryCount >= this.maxRetries && (
                            <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                                <p className="text-yellow-400 text-xs">
                                    <i className="ri-error-warning-line mr-1"></i>
                                    Maximum retry attempts reached. Please reload the page or contact support if the problem persists.
                                </p>
                            </div>
                        )}
                    </div>
                </motion.div>
            );
        }

        return this.props.children;
    }
}

// Functional component wrapper for easier use
export default function PlansErrorBoundaryWrapper({
    children,
    componentName,
    fallback,
    onError,
    onRetry,
    level = 'component'
}: {
    children: ReactNode;
    componentName?: string;
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: any) => void;
    onRetry?: () => void;
    level?: 'page' | 'section' | 'component';
}) {
    return (
        <PlansErrorBoundary
            componentName={componentName}
            fallback={fallback}
            onError={onError}
            onRetry={onRetry}
            level={level}
        >
            {children}
        </PlansErrorBoundary>
    );
}
