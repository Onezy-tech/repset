/**
 * Error boundaries for staff management components
 * Provides graceful error handling and fallback UI for staff-related components
 */

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { logger } from '@/lib/logger';
import {
    ATTENDANCE_ERROR_MESSAGES,
    AttendanceError,
    PAYROLL_ERROR_MESSAGES,
    PayrollError,
    PermissionError,
    STAFF_ERROR_MESSAGES,
    StaffManagementError,
    ValidationError
} from '@/types/staff-errors';
import { AlertTriangle, Clock, DollarSign, RefreshCw, Users } from 'lucide-react';
import React, { Component, ReactNode } from 'react';

// ============================================================================
// Base Error Boundary Types
// ============================================================================

interface BaseErrorBoundaryProps {
    children: ReactNode;
    componentName: string;
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface ErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
    errorInfo: React.ErrorInfo | null;
    retryCount: number;
}

// ============================================================================
// Base Staff Error Boundary
// ============================================================================

export class BaseStaffErrorBoundary extends Component<BaseErrorBoundaryProps, ErrorBoundaryState> {
    private maxRetries = 3;
    private retryTimeoutId: NodeJS.Timeout | null = null;

    constructor(props: BaseErrorBoundaryProps) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
            retryCount: 0
        };
    }

    static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
        return {
            hasError: true,
            error
        };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        this.setState({ errorInfo });

        // Log the error with context
        logger.error(`Staff Component Error (${this.props.componentName})`, error, {
            componentStack: errorInfo.componentStack,
            errorBoundary: this.props.componentName,
            retryCount: this.state.retryCount
        });

        // Call custom error handler if provided
        this.props.onError?.(error, errorInfo);

        // Report to monitoring service if available
        this.reportError(error, errorInfo);
    }

    private reportError = (error: Error, errorInfo: React.ErrorInfo) => {
        // Here you would integrate with your error monitoring service
        // For example: Sentry, LogRocket, etc.
        try {
            // Example integration point
            if (typeof window !== 'undefined' && (window as any).errorReporter) {
                (window as any).errorReporter.captureException(error, {
                    tags: {
                        component: this.props.componentName,
                        errorBoundary: true
                    },
                    extra: {
                        componentStack: errorInfo.componentStack,
                        retryCount: this.state.retryCount
                    }
                });
            }
        } catch (reportingError) {
            logger.error('Failed to report error to monitoring service', reportingError);
        }
    };

    private handleRetry = () => {
        if (this.state.retryCount < this.maxRetries) {
            this.setState(prevState => ({
                hasError: false,
                error: null,
                errorInfo: null,
                retryCount: prevState.retryCount + 1
            }));

            // Auto-retry after a delay for certain error types
            if (this.shouldAutoRetry(this.state.error)) {
                this.retryTimeoutId = setTimeout(() => {
                    this.handleRetry();
                }, 2000);
            }
        }
    };

    private shouldAutoRetry = (error: Error | null): boolean => {
        if (!error) return false;

        // Auto-retry for network-related errors
        if (error.message.includes('fetch') || error.message.includes('network')) {
            return true;
        }

        // Don't auto-retry for validation or permission errors
        if (error instanceof ValidationError || error instanceof PermissionError) {
            return false;
        }

        return false;
    };

    private getErrorMessage = (error: Error): string => {
        if (error instanceof StaffManagementError) {
            return STAFF_ERROR_MESSAGES[error.code] || error.message;
        }
        if (error instanceof AttendanceError) {
            return ATTENDANCE_ERROR_MESSAGES[error.code] || error.message;
        }
        if (error instanceof PayrollError) {
            return PAYROLL_ERROR_MESSAGES[error.code] || error.message;
        }
        if (error instanceof ValidationError) {
            return `Validation Error: ${error.message}`;
        }
        if (error instanceof PermissionError) {
            return `Permission Error: ${error.message}`;
        }
        return error.message || 'An unexpected error occurred';
    };

    private getErrorIcon = (error: Error) => {
        if (error instanceof AttendanceError) return Clock;
        if (error instanceof PayrollError) return DollarSign;
        if (error instanceof PermissionError) return AlertTriangle;
        return Users;
    };

    private renderErrorFallback = () => {
        const { error } = this.state;
        const { componentName, fallback } = this.props;

        if (fallback) {
            return fallback;
        }

        if (!error) return null;

        const ErrorIcon = this.getErrorIcon(error);
        const errorMessage = this.getErrorMessage(error);
        const canRetry = this.state.retryCount < this.maxRetries;

        return (
            <Card className="w-full max-w-md mx-auto">
                <CardHeader className="text-center">
                    <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                        <ErrorIcon className="w-6 h-6 text-red-600" />
                    </div>
                    <CardTitle className="text-lg font-semibold text-gray-900">
                        {componentName} Error
                    </CardTitle>
                    <CardDescription>
                        Something went wrong with the {componentName.toLowerCase()} component
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Alert>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                            {errorMessage}
                        </AlertDescription>
                    </Alert>

                    {process.env.NODE_ENV === 'development' && (
                        <details className="text-sm text-gray-600">
                            <summary className="cursor-pointer font-medium">
                                Technical Details
                            </summary>
                            <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto">
                                {error.stack}
                            </pre>
                        </details>
                    )}

                    <div className="flex gap-2 justify-center">
                        {canRetry && (
                            <Button
                                onClick={this.handleRetry}
                                variant="outline"
                                size="sm"
                                className="flex items-center gap-2"
                            >
                                <RefreshCw className="w-4 h-4" />
                                Try Again ({this.maxRetries - this.state.retryCount} left)
                            </Button>
                        )}
                        <Button
                            onClick={() => window.location.reload()}
                            variant="default"
                            size="sm"
                        >
                            Reload Page
                        </Button>
                    </div>

                    {this.state.retryCount >= this.maxRetries && (
                        <Alert>
                            <AlertDescription className="text-sm">
                                If this problem persists, please contact support with the error details above.
                            </AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>
        );
    };

    componentWillUnmount() {
        if (this.retryTimeoutId) {
            clearTimeout(this.retryTimeoutId);
        }
    }

    render() {
        if (this.state.hasError) {
            return this.renderErrorFallback();
        }

        return this.props.children;
    }
}

// ============================================================================
// Specific Error Boundaries
// ============================================================================

/**
 * Error boundary for staff table component
 */
export function StaffTableErrorBoundary({
    children,
    fallback
}: {
    children: ReactNode;
    fallback?: ReactNode;
}) {
    return (
        <BaseStaffErrorBoundary
            componentName="Staff Table"
            fallback={fallback || (
                <div className="p-8 text-center">
                    <Users className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                        Unable to load staff table
                    </h3>
                    <p className="text-gray-600 mb-4">
                        There was an error loading the staff information. Please try refreshing the page.
                    </p>
                    <Button onClick={() => window.location.reload()}>
                        Refresh Page
                    </Button>
                </div>
            )}
        >
            {children}
        </BaseStaffErrorBoundary>
    );
}

/**
 * Error boundary for staff invitation modal
 */
export function StaffInvitationModalErrorBoundary({
    children,
    onClose
}: {
    children: ReactNode;
    onClose?: () => void;
}) {
    return (
        <BaseStaffErrorBoundary
            componentName="Staff Invitation Modal"
            fallback={
                <div className="p-6 text-center">
                    <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-red-500" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                        Invitation Error
                    </h3>
                    <p className="text-gray-600 mb-4">
                        There was an error with the staff invitation form. Please try again.
                    </p>
                    <div className="flex gap-2 justify-center">
                        <Button onClick={() => window.location.reload()} variant="outline">
                            Refresh Page
                        </Button>
                        {onClose && (
                            <Button onClick={onClose}>
                                Close Modal
                            </Button>
                        )}
                    </div>
                </div>
            }
        >
            {children}
        </BaseStaffErrorBoundary>
    );
}

/**
 * Error boundary for staff profile component
 */
export function StaffProfileErrorBoundary({
    children,
    staffId
}: {
    children: ReactNode;
    staffId?: string;
}) {
    return (
        <BaseStaffErrorBoundary
            componentName="Staff Profile"
            fallback={
                <div className="p-8 text-center">
                    <Users className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                        Unable to load staff profile
                    </h3>
                    <p className="text-gray-600 mb-4">
                        {staffId
                            ? `There was an error loading the profile for staff member ${staffId}.`
                            : "There was an error loading the staff profile."
                        }
                    </p>
                    <Button onClick={() => window.location.reload()}>
                        Refresh Page
                    </Button>
                </div>
            }
        >
            {children}
        </BaseStaffErrorBoundary>
    );
}

/**
 * Error boundary for attendance tracking component
 */
export function AttendanceTrackingErrorBoundary({
    children
}: {
    children: ReactNode;
}) {
    return (
        <BaseStaffErrorBoundary
            componentName="Attendance Tracking"
            fallback={
                <div className="p-8 text-center">
                    <Clock className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                        Attendance System Unavailable
                    </h3>
                    <p className="text-gray-600 mb-4">
                        There was an error loading the attendance tracking system. Please try again.
                    </p>
                    <Button onClick={() => window.location.reload()}>
                        Refresh Page
                    </Button>
                </div>
            }
        >
            {children}
        </BaseStaffErrorBoundary>
    );
}

/**
 * Error boundary for payroll management component
 */
export function PayrollManagementErrorBoundary({
    children
}: {
    children: ReactNode;
}) {
    return (
        <BaseStaffErrorBoundary
            componentName="Payroll Management"
            fallback={
                <div className="p-8 text-center">
                    <DollarSign className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                        Payroll System Unavailable
                    </h3>
                    <p className="text-gray-600 mb-4">
                        There was an error loading the payroll management system. Please try again.
                    </p>
                    <Button onClick={() => window.location.reload()}>
                        Refresh Page
                    </Button>
                </div>
            }
        >
            {children}
        </BaseStaffErrorBoundary>
    );
}

/**
 * Higher-order component for wrapping any staff component with error boundary
 */
export function withStaffErrorBoundary<P extends object>(
    Component: React.ComponentType<P>,
    componentName: string,
    fallback?: ReactNode
) {
    const WrappedComponent = (props: P) => (
        <BaseStaffErrorBoundary
            componentName={componentName}
            fallback={fallback}
        >
            <Component {...props} />
        </BaseStaffErrorBoundary>
    );

    WrappedComponent.displayName = `withStaffErrorBoundary(${Component.displayName || Component.name})`;
    return WrappedComponent;
}

// ============================================================================
// Error Boundary Hook
// ============================================================================

/**
 * Hook for handling errors in functional components
 */
export function useStaffErrorHandler() {
    const handleError = React.useCallback((error: Error, context?: Record<string, any>) => {
        logger.error('Staff component error', error, context);

        // Report to monitoring service
        if (typeof window !== 'undefined' && (window as any).errorReporter) {
            (window as any).errorReporter.captureException(error, {
                tags: { component: 'staff-management' },
                extra: context
            });
        }
    }, []);

    return { handleError };
}
