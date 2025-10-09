'use client';

import { Button } from '@/components/ui/button';
import { WorkoutError } from '@/types/workout';
import { motion } from 'framer-motion';
import { AlertTriangle, Home, RefreshCw, RotateCcw } from 'lucide-react';
import { useState } from 'react';

interface InlineErrorDisplayProps {
    error: Error | WorkoutError;
    onRetry?: () => void;
    onDismiss?: () => void;
    preserveFilters?: boolean;
    preservePagination?: boolean;
    showDetails?: boolean;
    className?: string;
    level?: 'page' | 'section' | 'component';
}

export function InlineErrorDisplay({
    error,
    onRetry,
    onDismiss,
    preserveFilters = true,
    preservePagination = true,
    showDetails = false,
    className = '',
    level = 'component'
}: InlineErrorDisplayProps) {
    const [isRetrying, setIsRetrying] = useState(false);
    const [showErrorDetails, setShowErrorDetails] = useState(showDetails);

    const handleRetry = async () => {
        if (!onRetry) return;

        setIsRetrying(true);
        try {
            await onRetry();
        } catch (retryError) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Retry failed:', retryError);
        } finally {
            setIsRetrying(false);
        }
    };

    const handleReload = () => {
        // Preserve current URL state (filters, pagination) during reload
        window.location.reload();
    };

    const handleGoHome = () => {
        // Navigate to home without losing context
        const currentUrl = new URL(window.location.href);
        const gymId = currentUrl.pathname.split('/')[1];
        if (gymId) {
            window.location.href = `/${gymId}/member/me/dashboard`;
        } else {
            window.location.href = '/';
        }
    };

    // Determine error type and message
    const isWorkoutError = error instanceof WorkoutError;
    const errorMessage = isWorkoutError
        ? error.getUserMessage()
        : error.message || 'An unexpected error occurred';

    const isTimeoutError = errorMessage.toLowerCase().includes('timeout') ||
        errorMessage.toLowerCase().includes('timed out');
    const isNetworkError = errorMessage.toLowerCase().includes('network') ||
        errorMessage.toLowerCase().includes('fetch');

    // Get container classes based on level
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

    // Get icon based on error type
    const getErrorIcon = () => {
        if (isTimeoutError) return <RefreshCw className="w-6 h-6 text-orange-400" />;
        if (isNetworkError) return <AlertTriangle className="w-6 h-6 text-red-400" />;
        return <AlertTriangle className="w-6 h-6 text-yellow-400" />;
    };

    // Get title based on level and error type
    const getErrorTitle = () => {
        if (level === 'page') {
            if (isTimeoutError) return 'Connection Timeout';
            if (isNetworkError) return 'Network Error';
            return 'Something went wrong';
        }

        if (isTimeoutError) return 'Request timed out';
        if (isNetworkError) return 'Connection failed';
        return 'Error loading content';
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`${getContainerClasses()} ${className}`}
        >
            <div className="flex items-start gap-4">
                {/* Error Icon */}
                <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1, type: 'spring' }}
                    className="flex-shrink-0 mt-1"
                >
                    {getErrorIcon()}
                </motion.div>

                {/* Error Content */}
                <div className="flex-1 min-w-0">
                    {/* Error Title and Message */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                    >
                        <h3 className="text-lg font-semibold text-white mb-2">
                            {getErrorTitle()}
                        </h3>
                        <p className="text-gray-400 mb-4">
                            {errorMessage}
                        </p>
                    </motion.div>

                    {/* State Preservation Notice */}
                    {(preserveFilters || preservePagination) && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.3 }}
                            className="mb-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg"
                        >
                            <p className="text-blue-400 text-sm">
                                <span className="font-medium">Don't worry!</span> Your current{' '}
                                {preserveFilters && preservePagination
                                    ? 'filters and page position'
                                    : preserveFilters
                                        ? 'filters'
                                        : 'page position'
                                } will be preserved when you retry.
                            </p>
                        </motion.div>
                    )}

                    {/* Action Buttons */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="flex flex-wrap gap-3 mb-4"
                    >
                        {onRetry && (
                            <Button
                                onClick={handleRetry}
                                disabled={isRetrying}
                                className="flex items-center gap-2"
                                variant="default"
                            >
                                {isRetrying ? (
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                ) : (
                                    <RotateCcw className="w-4 h-4" />
                                )}
                                {isRetrying ? 'Retrying...' : 'Try Again'}
                            </Button>
                        )}

                        <Button
                            onClick={handleReload}
                            variant="outline"
                            className="flex items-center gap-2"
                        >
                            <RefreshCw className="w-4 h-4" />
                            Reload Page
                        </Button>

                        {level === 'page' && (
                            <Button
                                onClick={handleGoHome}
                                variant="outline"
                                className="flex items-center gap-2"
                            >
                                <Home className="w-4 h-4" />
                                Go to Dashboard
                            </Button>
                        )}

                        {onDismiss && (
                            <Button
                                onClick={onDismiss}
                                variant="ghost"
                                className="text-gray-400 hover:text-white"
                            >
                                Dismiss
                            </Button>
                        )}
                    </motion.div>

                    {/* Error Details Toggle */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                    >
                        <button
                            onClick={() => setShowErrorDetails(!showErrorDetails)}
                            className="text-sm text-gray-500 hover:text-gray-400 transition-colors flex items-center gap-1"
                        >
                            {showErrorDetails ? 'Hide' : 'Show'} error details
                            <motion.div
                                animate={{ rotate: showErrorDetails ? 180 : 0 }}
                                transition={{ duration: 0.2 }}
                            >
                                ▼
                            </motion.div>
                        </button>

                        {showErrorDetails && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mt-3 p-4 bg-gray-900/50 rounded-lg text-left"
                            >
                                <div className="text-sm text-gray-400 space-y-2">
                                    {isWorkoutError && (
                                        <>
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
                                        </>
                                    )}

                                    {!isWorkoutError && (
                                        <>
                                            <div>
                                                <span className="font-medium">Error Type:</span> {error.name || 'Error'}
                                            </div>
                                            <div>
                                                <span className="font-medium">Message:</span> {error.message}
                                            </div>
                                            <div>
                                                <span className="font-medium">Time:</span> {new Date().toLocaleString()}
                                            </div>
                                        </>
                                    )}

                                    {preserveFilters && (
                                        <div>
                                            <span className="font-medium">State Preservation:</span> Filters and pagination preserved
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </motion.div>
                </div>
            </div>
        </motion.div>
    );
}

// Specialized inline error displays for different contexts
export function WorkoutInlineError(props: Omit<InlineErrorDisplayProps, 'level'>) {
    return <InlineErrorDisplay {...props} level="section" />;
}

export function PageInlineError(props: Omit<InlineErrorDisplayProps, 'level'>) {
    return <InlineErrorDisplay {...props} level="page" />;
}

export function ComponentInlineError(props: Omit<InlineErrorDisplayProps, 'level'>) {
    return <InlineErrorDisplay {...props} level="component" />;
}