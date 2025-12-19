"use client";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Component, ErrorInfo, ReactNode } from 'react';

interface PricingErrorBoundaryProps {
    children: ReactNode;
    fallbackTitle?: string;
    fallbackMessage?: string;
    level?: 'page' | 'section' | 'component';
}

interface PricingErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
    errorInfo: ErrorInfo | null;
}

/**
 * Specialized Error Boundary for Pricing Components
 * 
 * Provides graceful error handling specifically tailored for pricing page sections
 * with appropriate fallback UI and recovery options.
 */
export class PricingErrorBoundary extends Component<PricingErrorBoundaryProps, PricingErrorBoundaryState> {
    constructor(props: PricingErrorBoundaryProps) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
        };
    }

    static getDerivedStateFromError(error: Error): Partial<PricingErrorBoundaryState> {
        return {
            hasError: true,
            error,
        };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Pricing component error:', error, errorInfo);

        this.setState({
            errorInfo,
        });

        // Log error for monitoring and reporting
        this.logError(error, errorInfo);
    }

    handleRetry = () => {
        this.setState({
            hasError: false,
            error: null,
            errorInfo: null,
        });
    };

    render() {
        if (this.state.hasError) {
            const { level = 'component', fallbackTitle, fallbackMessage } = this.props;

            return (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="w-full"
                >
                    <Card className="bg-gray-900/50 border-red-500/30 backdrop-blur-xl">
                        <CardHeader className="text-center">
                            <div className="flex justify-center mb-4">
                                <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center">
                                    <AlertTriangle className="h-8 w-8 text-red-400" />
                                </div>
                            </div>
                            <CardTitle className="text-white">
                                {fallbackTitle || this.getDefaultTitle(level)}
                            </CardTitle>
                            <CardDescription className="text-gray-400">
                                {fallbackMessage || this.getDefaultMessage(level)}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="text-center space-y-4">
                            <Button
                                onClick={this.handleRetry}
                                className="bg-red-600 hover:bg-red-700 text-white"
                            >
                                <RefreshCw className="h-4 w-4 mr-2" />
                                Try Again
                            </Button>

                            {process.env.NODE_ENV === 'development' && this.state.error && (
                                <details className="mt-4 text-left">
                                    <summary className="text-sm text-gray-400 cursor-pointer hover:text-gray-300">
                                        Error Details (Development)
                                    </summary>
                                    <pre className="mt-2 text-xs text-red-400 bg-gray-800/50 p-4 rounded-lg overflow-auto">
                                        {this.state.error.message}
                                        {this.state.error.stack && (
                                            <>
                                                {'\n\nStack Trace:\n'}
                                                {this.state.error.stack}
                                            </>
                                        )}
                                    </pre>
                                </details>
                            )}
                        </CardContent>
                    </Card>
                </motion.div>
            );
        }

        return this.props.children;
    }

    private getDefaultTitle(level: string): string {
        switch (level) {
            case 'page':
                return 'Pricing Page Unavailable';
            case 'section':
                return 'Section Temporarily Unavailable';
            default:
                return 'Component Error';
        }
    }

    private getDefaultMessage(level: string): string {
        switch (level) {
            case 'page':
                return 'We\'re having trouble loading the pricing page. Please try again or contact support if the problem persists.';
            case 'section':
                return 'This section is temporarily unavailable. You can still view other parts of the pricing page.';
            default:
                return 'This component encountered an error. Please try refreshing to resolve the issue.';
        }
    }

    private logError(error: Error, errorInfo: ErrorInfo) {
        const errorData = {
            error: error.message,
            stack: error.stack,
            componentStack: errorInfo.componentStack,
            level: this.props.level || 'component',
            timestamp: new Date().toISOString(),
            userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'unknown',
            url: typeof window !== 'undefined' ? window.location.href : 'unknown',
        };

        // Console logging for development
        if (process.env.NODE_ENV === 'development') {
            console.error('Pricing Error Boundary:', errorData);
        }

        // In production, this would be sent to your error tracking service
        // Example: Sentry, LogRocket, Bugsnag, etc.
        if (process.env.NODE_ENV === 'production') {
            try {
                // Example error reporting (replace with your actual service)
                // Sentry.captureException(error, { extra: errorData });

                // For now, we'll use a simple fetch to a hypothetical endpoint
                // Replace this with your actual error reporting implementation
                if (typeof window !== 'undefined') {
                    fetch('/api/errors', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify(errorData),
                    }).catch(() => {
                        // Silently fail if error reporting fails
                        // to avoid infinite error loops
                    });
                }
            } catch (reportingError) {
                // Silently fail if error reporting fails
                console.warn('Failed to report error:', reportingError);
            }
        }
    }
}

/**
 * Convenience wrapper components for different error boundary levels
 */
export function PricingPageErrorBoundary({ children }: { children: ReactNode }) {
    return (
        <PricingErrorBoundary
            level="page"
            fallbackTitle="Pricing Page Error"
            fallbackMessage="We're having trouble loading the pricing information. Please try again in a moment."
        >
            {children}
        </PricingErrorBoundary>
    );
}

export function PricingSectionErrorBoundary({ children }: { children: ReactNode }) {
    return (
        <PricingErrorBoundary
            level="section"
            fallbackTitle="Section Unavailable"
            fallbackMessage="This pricing section is temporarily unavailable, but you can still view other plan information."
        >
            {children}
        </PricingErrorBoundary>
    );
}

export function PricingComponentErrorBoundary({ children }: { children: ReactNode }) {
    return (
        <PricingErrorBoundary
            level="component"
            fallbackTitle="Component Error"
            fallbackMessage="This component encountered an issue. Please try refreshing the page."
        >
            {children}
        </PricingErrorBoundary>
    );
}

/**
 * Specialized error boundary for individual plan cards
 */
export function PlanCardErrorBoundary({ children, planName }: { children: ReactNode; planName?: string }) {
    return (
        <PricingErrorBoundary
            level="component"
            fallbackTitle="Plan Unavailable"
            fallbackMessage={`The ${planName || 'selected'} plan information is temporarily unavailable. Other plans are still available for viewing.`}
        >
            {children}
        </PricingErrorBoundary>
    );
}

/**
 * Specialized error boundary for comparison table
 */
export function ComparisonTableErrorBoundary({ children }: { children: ReactNode }) {
    return (
        <PricingErrorBoundary
            level="component"
            fallbackTitle="Comparison Unavailable"
            fallbackMessage="The detailed plan comparison is temporarily unavailable. You can still view individual plan details above."
        >
            {children}
        </PricingErrorBoundary>
    );
}

/**
 * Specialized error boundary for FAQ section
 */
export function FAQErrorBoundary({ children }: { children: ReactNode }) {
    return (
        <PricingErrorBoundary
            level="component"
            fallbackTitle="FAQ Unavailable"
            fallbackMessage="The FAQ section is temporarily unavailable. Please contact support for any questions about our pricing."
        >
            {children}
        </PricingErrorBoundary>
    );
}
