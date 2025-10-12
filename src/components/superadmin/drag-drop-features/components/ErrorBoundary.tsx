'use client';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, Bug, Home, RefreshCw } from 'lucide-react';
import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
    hasError: boolean;
    error: Error | null;
    errorInfo: ErrorInfo | null;
    errorId: string;
}

export class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
            errorId: ''
        };
    }

    static getDerivedStateFromError(error: Error): Partial<State> {
        // Update state so the next render will show the fallback UI
        return {
            hasError: true,
            error,
            errorId: `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        // Log error details
        console.error('ErrorBoundary caught an error:', error, errorInfo);

        this.setState({
            error,
            errorInfo
        });

        // Call custom error handler if provided
        if (this.props.onError) {
            this.props.onError(error, errorInfo);
        }

        // In production, you might want to send this to an error reporting service
        if (process.env.NODE_ENV === 'production') {
            // Example: Send to error reporting service
            // errorReportingService.captureException(error, { extra: errorInfo });
        }
    }

    handleRetry = () => {
        this.setState({
            hasError: false,
            error: null,
            errorInfo: null,
            errorId: ''
        });
    };

    handleReload = () => {
        window.location.reload();
    };

    handleGoHome = () => {
        window.location.href = '/superadmin';
    };

    render() {
        if (this.state.hasError) {
            // Custom fallback UI
            if (this.props.fallback) {
                return this.props.fallback;
            }

            // Default error UI
            return (
                <div className="min-h-screen flex items-center justify-center p-4 bg-background">
                    <Card className="w-full max-w-2xl">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-red-600">
                                <AlertTriangle className="w-5 h-5" />
                                Something went wrong
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Alert variant="destructive">
                                <Bug className="w-4 h-4" />
                                <AlertTitle>Application Error</AlertTitle>
                                <AlertDescription>
                                    The drag-and-drop feature management interface encountered an unexpected error.
                                    This has been logged for investigation.
                                </AlertDescription>
                            </Alert>

                            {process.env.NODE_ENV === 'development' && this.state.error && (
                                <div className="space-y-2">
                                    <h4 className="font-semibold text-sm">Error Details (Development Mode)</h4>
                                    <div className="bg-muted p-3 rounded-md text-xs font-mono overflow-auto max-h-40">
                                        <div className="text-red-600 font-semibold mb-2">
                                            {this.state.error.name}: {this.state.error.message}
                                        </div>
                                        <div className="text-muted-foreground">
                                            {this.state.error.stack}
                                        </div>
                                    </div>
                                    {this.state.errorInfo && (
                                        <div className="bg-muted p-3 rounded-md text-xs font-mono overflow-auto max-h-40">
                                            <div className="font-semibold mb-2">Component Stack:</div>
                                            <div className="text-muted-foreground">
                                                {this.state.errorInfo.componentStack}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="text-sm text-muted-foreground">
                                <p>Error ID: <code className="bg-muted px-1 rounded">{this.state.errorId}</code></p>
                                <p className="mt-1">
                                    If this problem persists, please contact support with the error ID above.
                                </p>
                            </div>

                            <div className="flex gap-2 pt-4">
                                <Button onClick={this.handleRetry} variant="default">
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    Try Again
                                </Button>
                                <Button onClick={this.handleReload} variant="outline">
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    Reload Page
                                </Button>
                                <Button onClick={this.handleGoHome} variant="outline">
                                    <Home className="w-4 h-4 mr-2" />
                                    Go to Dashboard
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;