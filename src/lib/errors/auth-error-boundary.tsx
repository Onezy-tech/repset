'use client';

import { Button } from '@/components/ui/button';
import { AlertTriangle, LogIn, RefreshCw, Shield } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { toast } from 'sonner';
import { extractAuthErrorInfo, type AuthErrorInfo } from './auth-error-handler';
import { ErrorCode } from './error-types';

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: ErrorInfo) => void;
    onAuthError?: (authErrorInfo: AuthErrorInfo) => void;
}

interface State {
    hasError: boolean;
    error?: Error;
    errorInfo?: ErrorInfo;
    authErrorInfo?: AuthErrorInfo;
}

/**
 * Enhanced error boundary with authentication-specific error handling
 * Implements Requirements 2.2, 2.4 for better authentication error messages
 */
export class AuthErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error): State {
        const authErrorInfo = extractAuthErrorInfo(error);

        return {
            hasError: true,
            error,
            authErrorInfo,
        };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        this.setState({
            error,
            errorInfo,
        });

        // Log error to console in development
        if (process.env.NODE_ENV === 'development') {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('AuthErrorBoundary caught an error:', error, errorInfo);
        }

        // Call custom error handler if provided
        this.props.onError?.(error, errorInfo);

        // Call auth-specific error handler if it's an auth error
        if (this.state.authErrorInfo?.isAuthError) {
            this.props.onAuthError?.(this.state.authErrorInfo);
        }
    }

    handleReset = () => {
        this.setState({
            hasError: false,
            error: undefined,
            errorInfo: undefined,
            authErrorInfo: undefined
        });
    };

    handleReload = () => {
        window.location.reload();
    };

    handleSignIn = () => {
        // Navigate to sign-in page
        window.location.href = '/sign-in';
    };

    render() {
        if (this.state.hasError && this.state.authErrorInfo) {
            const { authErrorInfo } = this.state;

            // Custom fallback UI
            if (this.props.fallback) {
                return this.props.fallback;
            }

            // Authentication error UI
            if (authErrorInfo.code === ErrorCode.UNAUTHORIZED) {
                return (
                    <div className="w-full p-6 border border-red-200 bg-red-50 rounded-lg">
                        <div className="flex items-start gap-4">
                            <div className="flex-shrink-0">
                                <LogIn className="w-6 h-6 text-red-600 mt-0.5" />
                            </div>

                            <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-red-800 mb-2">
                                    Authentication Required
                                </h3>

                                <p className="text-sm text-red-700 mb-4">
                                    {authErrorInfo.userMessage}
                                </p>

                                <div className="flex flex-wrap gap-3">
                                    <Button
                                        onClick={this.handleSignIn}
                                        className="bg-red-600 hover:bg-red-700 text-white"
                                        size="sm"
                                    >
                                        <LogIn className="w-4 h-4 mr-2" />
                                        Sign In
                                    </Button>
                                    <Button
                                        onClick={this.handleReset}
                                        variant="outline"
                                        size="sm"
                                    >
                                        Try Again
                                    </Button>
                                </div>

                                {process.env.NODE_ENV === 'development' && authErrorInfo.requestId && (
                                    <div className="mt-4 p-3 bg-red-100 rounded-md">
                                        <p className="text-xs text-red-600">
                                            Request ID: {authErrorInfo.requestId}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );
            }

            // Authorization error UI
            if (authErrorInfo.code === ErrorCode.FORBIDDEN) {
                return (
                    <div className="w-full p-6 border border-orange-200 bg-orange-50 rounded-lg">
                        <div className="flex items-start gap-4">
                            <div className="flex-shrink-0">
                                <Shield className="w-6 h-6 text-orange-600 mt-0.5" />
                            </div>

                            <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-orange-800 mb-2">
                                    Access Denied
                                </h3>

                                <p className="text-sm text-orange-700 mb-4">
                                    {authErrorInfo.userMessage}
                                </p>

                                {authErrorInfo.requiredRole && (
                                    <div className="mb-4 p-3 bg-orange-100 rounded-md">
                                        <p className="text-xs text-orange-700">
                                            <strong>Required Role:</strong> {authErrorInfo.requiredRole}
                                            {authErrorInfo.currentRole && (
                                                <>
                                                    <br />
                                                    <strong>Your Role:</strong> {authErrorInfo.currentRole}
                                                </>
                                            )}
                                        </p>
                                    </div>
                                )}

                                <div className="flex flex-wrap gap-3">
                                    <Button
                                        onClick={this.handleReset}
                                        variant="outline"
                                        size="sm"
                                    >
                                        Try Again
                                    </Button>
                                    <Button
                                        onClick={this.handleReload}
                                        variant="ghost"
                                        size="sm"
                                    >
                                        <RefreshCw className="w-4 h-4 mr-2" />
                                        Refresh Page
                                    </Button>
                                </div>

                                <div className="mt-4">
                                    <p className="text-xs text-orange-600">
                                        If you believe this is an error, please contact your administrator.
                                        {process.env.NODE_ENV === 'development' && authErrorInfo.requestId && (
                                            <>
                                                <br />
                                                Request ID: {authErrorInfo.requestId}
                                            </>
                                        )}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            }

            // Generic error UI for other auth-related errors
            return (
                <div className="w-full p-6 border border-red-200 bg-red-50 rounded-lg">
                    <div className="flex items-start gap-4">
                        <div className="flex-shrink-0">
                            <AlertTriangle className="w-6 h-6 text-red-600 mt-0.5" />
                        </div>

                        <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-red-800 mb-2">
                                Authentication Error
                            </h3>

                            <p className="text-sm text-red-700 mb-4">
                                {authErrorInfo.userMessage}
                            </p>

                            <div className="flex flex-wrap gap-3">
                                <Button
                                    onClick={this.handleReset}
                                    variant="outline"
                                    size="sm"
                                >
                                    Try Again
                                </Button>
                                <Button
                                    onClick={this.handleReload}
                                    variant="ghost"
                                    size="sm"
                                >
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    Refresh
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

/**
 * Hook-based error handler for functional components
 */
export function useAuthErrorHandler() {
    const router = useRouter();

    const handleAuthError = (error: unknown, operation?: string) => {
        const authErrorInfo = extractAuthErrorInfo(error);

        // Show appropriate toast
        if (authErrorInfo.code === ErrorCode.UNAUTHORIZED) {
            toast.error('Authentication Required', {
                description: authErrorInfo.userMessage,
                duration: 5000,
                action: {
                    label: 'Sign In',
                    onClick: () => router.push('/sign-in'),
                },
            });
        } else if (authErrorInfo.code === ErrorCode.FORBIDDEN) {
            toast.error('Access Denied', {
                description: authErrorInfo.userMessage,
                duration: 6000,
            });
        } else {
            toast.error('Error', {
                description: authErrorInfo.userMessage,
                duration: 4000,
            });
        }

        return authErrorInfo;
    };

    return { handleAuthError };
}

/**
 * Higher-order component for wrapping components with auth error handling
 */
export function withAuthErrorBoundary<P extends object>(
    Component: React.ComponentType<P>,
    options: {
        fallback?: ReactNode;
        onAuthError?: (authErrorInfo: AuthErrorInfo) => void;
    } = {}
) {
    return function WrappedComponent(props: P) {
        return (
            <AuthErrorBoundary
                fallback={options.fallback}
                onAuthError={options.onAuthError}
            >
                <Component {...props} />
            </AuthErrorBoundary>
        );
    };
}
