/**
 * Error Boundary Components
 * Provides graceful error handling and recovery for React components
 */

'use client';

import { logger } from '@/lib/monitoring/logger';
import { ErrorSeverity, RecoveryAction, WorkoutError, WorkoutErrorCode } from '@/types/workout';
import { motion } from 'framer-motion';
import React, { Component, ErrorInfo, ReactNode, useState } from 'react';
import { reportBoundaryError } from '../../lib/errorHandling/errorReporting';
import { InlineErrorDisplay } from './InlineErrorDisplay';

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
    return (
        <InlineErrorDisplay
            error={error}
            onRetry={retry}
            level={level}
            preserveFilters={true}
            preservePagination={true}
            showDetails={false}
        />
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