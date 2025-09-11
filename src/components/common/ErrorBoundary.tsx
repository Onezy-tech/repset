/**
 * Error Boundary Components
 * Provides graceful error handling and recovery for React components
 */

'use client';

import { logger } from '@/lib/monitoring/logger';
import { ErrorSeverity, RecoveryAction, WorkoutError, WorkoutErrorCode } from '@/types/workout';
import { AnimatePresence, motion } from 'framer-motion';
import React, { Component, ErrorInfo, ReactNode, useState } from 'react';
import { reportBoundaryError } from '../../lib/errorHandling/errorReporting';

// =====================================
// Error Boundary Props and State
// =====================================

interface ErrorBoundaryProps {
    children: ReactNode;
    fallback?: React.ComponentType<ErrorFallbackProps>;
    onError?: (error: WorkoutError, errorInfo: ErrorInfo) => void;
    level?: 'page' | 'section' | 'component';
    resetKeys?: Array<string | number>;
    resetOnPropsChange?: boolean;
}

interface ErrorBoundaryState {
    hasError: boolean;
    error: WorkoutError | null;
    errorInfo: ErrorInfo | null;
    errorId: string | null;
}

interface ErrorFallbackProps {
    error: WorkoutError;
    errorInfo: ErrorInfo | null;
    retry: () => void;
    level: 'page' | 'section' | 'component';
}

// =====================================
// Main Error Boundary Component
// =====================================

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    private resetTimeoutId: number | null = null;

    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
            errorId: null,
        };
    }

    static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
        const workoutError = ErrorBoundary.normalizeError(error);
        return {
            hasError: true,
            error: workoutError,
            errorId: workoutError.errorId,
        };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        const workoutError = this.state.error || ErrorBoundary.normalizeError(error);

        // Report to error reporting system
        reportBoundaryError(error, errorInfo, this.props.level || 'component');

        // Log the error
        logger.error('React Error Boundary caught error', {
            operation: 'error_boundary_catch',
            metadata: {
                errorId: workoutError.errorId,
                error: error.message,
                stack: error.stack,
                componentStack: errorInfo.componentStack,
                level: this.props.level || 'component',
            }
        });

        // Call custom error handler if provided
        if (this.props.onError) {
            this.props.onError(workoutError, errorInfo);
        }

        this.setState({ errorInfo });
    }

    componentDidUpdate(prevProps: ErrorBoundaryProps) {
        const { resetKeys, resetOnPropsChange } = this.props;
        const { hasError } = this.state;

        if (hasError && prevProps.resetKeys !== resetKeys) {
            if (resetKeys?.some((key, idx) => prevProps.resetKeys?.[idx] !== key)) {
                this.resetErrorBoundary();
            }
        }

        if (hasError && resetOnPropsChange && prevProps.children !== this.props.children) {
            this.resetErrorBoundary();
        }
    }

    componentWillUnmount() {
        if (this.resetTimeoutId) {
            clearTimeout(this.resetTimeoutId);
        }
    }

    resetErrorBoundary = () => {
        if (this.resetTimeoutId) {
            clearTimeout(this.resetTimeoutId);
        }

        this.setState({
            hasError: false,
            error: null,
            errorInfo: null,
            errorId: null,
        });
    };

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
            true,
            undefined,
            severity,
            {
                operation: 'component_render',
                timestamp: new Date(),
            }
        );
    }

    render() {
        if (this.state.hasError && this.state.error) {
            const FallbackComponent = this.props.fallback || DefaultErrorFallback;

            return (
                <FallbackComponent
                    error={this.state.error}
                    errorInfo={this.state.errorInfo}
                    retry={this.resetErrorBoundary}
                    level={this.props.level || 'component'}
                />
            );
        }

        return this.props.children;
    }
}

// =====================================
// Default Error Fallback Components
// =====================================

function DefaultErrorFallback({ error, retry, level }: ErrorFallbackProps) {
    const [isRetrying, setIsRetrying] = useState(false);
    const [showDetails, setShowDetails] = useState(false);

    const handleRetry = async () => {
        setIsRetrying(true);

        // Add a small delay to show loading state
        await new Promise(resolve => setTimeout(resolve, 500));

        retry();
        setIsRetrying(false);
    };

    const recoveryActions = error.getRecoveryActions();
    const userMessage = error.getUserMessage();

    const getIconForLevel = () => {
        switch (level) {
            case 'page':
                return 'ri-error-warning-line';
            case 'section':
                return 'ri-alert-line';
            default:
                return 'ri-information-line';
        }
    };

    const getContainerClasses = () => {
        const base = 'rounded-xl border backdrop-blur-sm';

        switch (level) {
            case 'page':
                return `${base} bg-red-500/10 border-red-500/20 p-8 mx-auto max-w-2xl`;
            case 'section':
                return `${base} bg-orange-500/10 border-orange-500/20 p-6`;
            default:
                return `${base} bg-yellow-500/10 border-yellow-500/20 p-4`;
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={getContainerClasses()}
        >
            <div className="text-center">
                {/* Error Icon */}
                <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1, type: 'spring' }}
                    className="mb-4"
                >
                    <i className={`${getIconForLevel()} text-4xl text-red-400`}></i>
                </motion.div>

                {/* Error Message */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                >
                    <h3 className="text-xl font-semibold text-white mb-2">
                        {level === 'page' ? 'Something went wrong' : 'Error loading content'}
                    </h3>
                    <p className="text-gray-400 mb-6">{userMessage}</p>
                </motion.div>

                {/* Recovery Actions */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="flex flex-wrap gap-3 justify-center mb-4"
                >
                    {recoveryActions.map((action, index) => (
                        <RecoveryActionButton
                            key={index}
                            action={action}
                            isRetrying={isRetrying && action.type === 'retry'}
                            onExecute={action.type === 'retry' ? handleRetry : action.action}
                        />
                    ))}
                </motion.div>

                {/* Error Details Toggle */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                >
                    <button
                        onClick={() => setShowDetails(!showDetails)}
                        className="text-sm text-gray-500 hover:text-gray-400 transition-colors"
                    >
                        {showDetails ? 'Hide' : 'Show'} error details
                        <i className={`ml-1 ${showDetails ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'}`}></i>
                    </button>

                    <AnimatePresence>
                        {showDetails && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mt-4 p-4 bg-gray-900/50 rounded-lg text-left"
                            >
                                <div className="text-sm text-gray-400 space-y-2">
                                    <div>
                                        <span className="font-medium">Error ID:</span> {error.errorId}
                                    </div>
                                    <div>
                                        <span className="font-medium">Code:</span> {error.code}
                                    </div>
                                    <div>
                                        <span className="font-medium">Severity:</span> {error.severity}
                                    </div>
                                    <div>
                                        <span className="font-medium">Time:</span> {error.timestamp.toLocaleString()}
                                    </div>
                                    {error.context?.operation && (
                                        <div>
                                            <span className="font-medium">Operation:</span> {error.context.operation}
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </motion.div>
    );
}

// =====================================
// Recovery Action Button Component
// =====================================

interface RecoveryActionButtonProps {
    action: RecoveryAction;
    isRetrying: boolean;
    onExecute: () => void | Promise<void>;
}

function RecoveryActionButton({ action, isRetrying, onExecute }: RecoveryActionButtonProps) {
    const [isExecuting, setIsExecuting] = useState(false);

    const handleClick = async () => {
        setIsExecuting(true);
        try {
            await onExecute();
        } catch (error) {
            logger.warn('Recovery action failed', {
                operation: 'recovery_action',
                metadata: { action: action.type, error: error?.toString() }
            });
        } finally {
            setIsExecuting(false);
        }
    };

    const getButtonClasses = () => {
        const base = 'px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2';

        switch (action.type) {
            case 'retry':
                return `${base} bg-red-600 hover:bg-red-700 text-white`;
            case 'fallback':
                return `${base} bg-blue-600 hover:bg-blue-700 text-white`;
            case 'cache':
                return `${base} bg-orange-600 hover:bg-orange-700 text-white`;
            default:
                return `${base} bg-gray-600 hover:bg-gray-700 text-white`;
        }
    };

    const getIcon = () => {
        if (isExecuting || isRetrying) {
            return 'ri-loader-4-line animate-spin';
        }

        switch (action.type) {
            case 'retry':
                return 'ri-refresh-line';
            case 'fallback':
                return 'ri-arrow-go-back-line';
            case 'cache':
                return 'ri-delete-bin-line';
            case 'redirect':
                return 'ri-external-link-line';
            default:
                return 'ri-tools-line';
        }
    };

    return (
        <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleClick}
            disabled={isExecuting || isRetrying}
            className={getButtonClasses()}
        >
            <i className={getIcon()}></i>
            {action.label}
        </motion.button>
    );
}

// =====================================
// Specialized Error Boundaries
// =====================================

export function WorkoutPageErrorBoundary({ children }: { children: ReactNode }) {
    return (
        <ErrorBoundary
            level="page"
            resetOnPropsChange={true}
            onError={(error) => {
                // Track page-level errors for monitoring
                logger.error('Page-level error boundary triggered', {
                    operation: 'page_error_boundary',
                    metadata: {
                        errorId: error.errorId,
                        code: error.code,
                        severity: error.severity,
                    }
                });
            }}
        >
            {children}
        </ErrorBoundary>
    );
}

export function WorkoutSectionErrorBoundary({ children }: { children: ReactNode }) {
    return (
        <ErrorBoundary
            level="section"
            resetOnPropsChange={true}
        >
            {children}
        </ErrorBoundary>
    );
}

export function WorkoutComponentErrorBoundary({ children }: { children: ReactNode }) {
    return (
        <ErrorBoundary
            level="component"
            resetOnPropsChange={true}
        >
            {children}
        </ErrorBoundary>
    );
}

// =====================================
// HOC for Error Boundary Wrapping
// =====================================

export function withErrorBoundary<P extends object>(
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

    WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;
    return WrappedComponent;
}