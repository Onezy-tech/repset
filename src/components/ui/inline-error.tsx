'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { WorkoutError, WorkoutErrorCode } from '@/types/workout';
import {
    AlertCircle,
    AlertTriangle,
    Clock,
    Info,
    RefreshCw,
    Search,
    Server,
    Wifi,
    XCircle
} from 'lucide-react';

interface InlineErrorProps {
    error: WorkoutError | Error;
    onRetry?: () => void;
    onDismiss?: () => void;
    className?: string;
    compact?: boolean;
    preserveState?: boolean;
}

/**
 * Get error category and appropriate icon
 */
function getErrorCategory(error: WorkoutError | Error) {
    if (!(error instanceof WorkoutError)) {
        return {
            category: 'generic',
            icon: AlertTriangle,
            severity: 'medium' as const,
            color: 'text-orange-500'
        };
    }

    switch (error.code) {
        case WorkoutErrorCode.NETWORK_ERROR:
        case WorkoutErrorCode.EXTERNAL_API_UNAVAILABLE:
            return {
                category: 'network',
                icon: Wifi,
                severity: error.severity.toLowerCase() as 'low' | 'medium' | 'high' | 'critical',
                color: 'text-red-500'
            };

        case WorkoutErrorCode.SEARCH_TIMEOUT:
        case WorkoutErrorCode.RATE_LIMIT_EXCEEDED:
            return {
                category: 'timeout',
                icon: Clock,
                severity: error.severity.toLowerCase() as 'low' | 'medium' | 'high' | 'critical',
                color: 'text-yellow-500'
            };

        case WorkoutErrorCode.CIRCUIT_BREAKER_OPEN:
        case WorkoutErrorCode.SERVICE_DEGRADED:
            return {
                category: 'api',
                icon: Server,
                severity: error.severity.toLowerCase() as 'low' | 'medium' | 'high' | 'critical',
                color: 'text-red-500'
            };

        case WorkoutErrorCode.INVALID_EXERCISE_ID:
        case WorkoutErrorCode.VALIDATION_ERROR:
            return {
                category: 'validation',
                icon: Search,
                severity: error.severity.toLowerCase() as 'low' | 'medium' | 'high' | 'critical',
                color: 'text-blue-500'
            };

        default:
            return {
                category: 'generic',
                icon: AlertTriangle,
                severity: error.severity.toLowerCase() as 'low' | 'medium' | 'high' | 'critical',
                color: 'text-orange-500'
            };
    }
}

/**
 * Get severity icon and styling
 */
function getSeverityIcon(severity: 'low' | 'medium' | 'high' | 'critical') {
    switch (severity) {
        case 'low':
            return { icon: Info, bgColor: 'bg-blue-50', borderColor: 'border-blue-200' };
        case 'medium':
            return { icon: AlertCircle, bgColor: 'bg-yellow-50', borderColor: 'border-yellow-200' };
        case 'high':
            return { icon: AlertTriangle, bgColor: 'bg-orange-50', borderColor: 'border-orange-200' };
        case 'critical':
            return { icon: XCircle, bgColor: 'bg-red-50', borderColor: 'border-red-200' };
        default:
            return { icon: AlertCircle, bgColor: 'bg-gray-50', borderColor: 'border-gray-200' };
    }
}

export function InlineError({
    error,
    onRetry,
    onDismiss,
    className,
    compact = false,
    preserveState = true
}: InlineErrorProps) {
    const { category, icon: CategoryIcon, severity, color } = getErrorCategory(error);
    const { icon: SeverityIcon, bgColor, borderColor } = getSeverityIcon(severity);

    const workoutError = error instanceof WorkoutError ? error : null;
    const message = workoutError?.getUserMessage() || error.message;
    const recoveryActions = workoutError?.getRecoveryActions() || [];

    const handleRetry = () => {
        if (onRetry) {
            onRetry();
        } else if (workoutError?.retryable) {
            // Default retry behavior that preserves state
            if (preserveState) {
                window.location.reload();
            } else {
                // Clear filters and retry
                const url = new URL(window.location.href);
                url.searchParams.delete('search');
                url.searchParams.delete('page');
                window.location.href = url.toString();
            }
        }
    };

    if (compact) {
        return (
            <div className={cn(
                "flex items-center gap-2 p-2 rounded-md border text-sm",
                bgColor,
                borderColor,
                className
            )}>
                <CategoryIcon className={cn("h-4 w-4 flex-shrink-0", color)} />
                <span className="flex-1 text-gray-700">{message}</span>
                {(onRetry || workoutError?.retryable) && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleRetry}
                        className="h-6 px-2 text-xs"
                    >
                        <RefreshCw className="h-3 w-3 mr-1" />
                        Retry
                    </Button>
                )}
                {onDismiss && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onDismiss}
                        className="h-6 w-6 p-0"
                    >
                        <XCircle className="h-3 w-3" />
                    </Button>
                )}
            </div>
        );
    }

    return (
        <Card className={cn("border-l-4", borderColor, className)}>
            <CardContent className={cn("p-4", bgColor)}>
                <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                        <CategoryIcon className={cn("h-5 w-5", color)} />
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium text-gray-900">
                                {category === 'network' && 'Connection Issue'}
                                {category === 'timeout' && 'Request Timeout'}
                                {category === 'api' && 'Service Issue'}
                                {category === 'validation' && 'Invalid Request'}
                                {category === 'generic' && 'Error'}
                            </h4>
                            <SeverityIcon className={cn("h-4 w-4", color)} />
                        </div>

                        <p className="text-sm text-gray-600 mb-3">
                            {message}
                        </p>

                        {workoutError && process.env.NODE_ENV === 'development' && (
                            <details className="mb-3">
                                <summary className="text-xs text-gray-500 cursor-pointer">
                                    Error Details (Development)
                                </summary>
                                <div className="mt-2 p-2 bg-gray-100 rounded text-xs font-mono">
                                    <div>Code: {workoutError.code}</div>
                                    <div>ID: {workoutError.errorId}</div>
                                    <div>Retryable: {workoutError.retryable ? 'Yes' : 'No'}</div>
                                    {workoutError.retryAfter && (
                                        <div>Retry After: {workoutError.retryAfter}ms</div>
                                    )}
                                </div>
                            </details>
                        )}

                        <div className="flex flex-wrap gap-2">
                            {/* Primary retry action */}
                            {(onRetry || workoutError?.retryable) && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleRetry}
                                    className="text-xs"
                                >
                                    <RefreshCw className="h-3 w-3 mr-1" />
                                    Try Again
                                </Button>
                            )}

                            {/* Recovery actions */}
                            {recoveryActions.slice(0, 2).map((action, index) => (
                                <Button
                                    key={index}
                                    variant={index === 0 ? "default" : "ghost"}
                                    size="sm"
                                    onClick={() => action.action()}
                                    className="text-xs"
                                >
                                    {action.label}
                                </Button>
                            ))}

                            {/* Dismiss button */}
                            {onDismiss && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={onDismiss}
                                    className="text-xs ml-auto"
                                >
                                    Dismiss
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

/**
 * Specialized error component for workout-specific errors
 */
export function WorkoutInlineError({
    error,
    onRetry,
    onDismiss,
    className,
    preserveFilters = true
}: InlineErrorProps & { preserveFilters?: boolean }) {
    const handleWorkoutRetry = () => {
        if (onRetry) {
            onRetry();
            return;
        }

        // Preserve current page state and filters
        if (preserveFilters) {
            window.location.reload();
        } else {
            // Navigate to clean state
            const url = new URL(window.location.href);
            url.searchParams.delete('search');
            url.searchParams.set('page', '1');
            window.location.href = url.toString();
        }
    };

    return (
        <InlineError
            error={error}
            onRetry={handleWorkoutRetry}
            onDismiss={onDismiss}
            className={className}
            preserveState={preserveFilters}
        />
    );
}

/**
 * Error banner for page-level errors
 */
export function ErrorBanner({
    error,
    onRetry,
    onDismiss,
    className
}: InlineErrorProps) {
    return (
        <div className={cn(
            "w-full p-3 border-l-4 border-red-400 bg-red-50",
            className
        )}>
            <InlineError
                error={error}
                onRetry={onRetry}
                onDismiss={onDismiss}
                compact
                className="bg-transparent border-none p-0"
            />
        </div>
    );
}
