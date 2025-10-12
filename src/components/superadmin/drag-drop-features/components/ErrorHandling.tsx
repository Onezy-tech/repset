'use client';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
    AlertCircle,
    AlertTriangle,
    CheckCircle,
    ChevronDown,
    ChevronRight,
    Copy,
    RefreshCw,
    XCircle
} from 'lucide-react';
import React, { useState } from 'react';

export interface ErrorInfo {
    type: 'network' | 'validation' | 'permission' | 'conflict' | 'unknown';
    message: string;
    details?: string;
    code?: string;
    timestamp: Date;
    recoverable: boolean;
    retryAction?: () => void;
    context?: Record<string, any>;
}

export interface ErrorDisplayProps {
    error: ErrorInfo;
    onRetry?: () => void;
    onDismiss?: () => void;
    className?: string;
}

// Individual error display component
export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
    error,
    onRetry,
    onDismiss,
    className = ''
}) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [copied, setCopied] = useState(false);

    const getErrorIcon = () => {
        switch (error.type) {
            case 'network':
                return <AlertTriangle className="w-4 h-4" />;
            case 'validation':
                return <AlertCircle className="w-4 h-4" />;
            case 'permission':
                return <XCircle className="w-4 h-4" />;
            case 'conflict':
                return <AlertTriangle className="w-4 h-4" />;
            default:
                return <AlertTriangle className="w-4 h-4" />;
        }
    };

    const getErrorVariant = () => {
        switch (error.type) {
            case 'validation':
                return 'default';
            case 'permission':
                return 'destructive';
            case 'network':
                return 'destructive';
            case 'conflict':
                return 'default';
            default:
                return 'destructive';
        }
    };

    const getErrorTitle = () => {
        switch (error.type) {
            case 'network':
                return 'Connection Error';
            case 'validation':
                return 'Validation Error';
            case 'permission':
                return 'Permission Denied';
            case 'conflict':
                return 'Conflict Detected';
            default:
                return 'Error';
        }
    };

    const handleCopyError = async () => {
        const errorText = `
Error Type: ${error.type}
Message: ${error.message}
Code: ${error.code || 'N/A'}
Timestamp: ${error.timestamp.toISOString()}
Details: ${error.details || 'N/A'}
Context: ${error.context ? JSON.stringify(error.context, null, 2) : 'N/A'}
        `.trim();

        try {
            await navigator.clipboard.writeText(errorText);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy error details:', err);
        }
    };

    return (
        <Alert variant={getErrorVariant()} className={className}>
            {getErrorIcon()}
            <div className="flex-1">
                <AlertTitle className="flex items-center justify-between">
                    {getErrorTitle()}
                    <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                            {error.type}
                        </Badge>
                        {error.code && (
                            <Badge variant="secondary" className="text-xs">
                                {error.code}
                            </Badge>
                        )}
                    </div>
                </AlertTitle>
                <AlertDescription className="mt-2">
                    <p>{error.message}</p>

                    {(error.details || error.context) && (
                        <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
                            <CollapsibleTrigger className="flex items-center gap-1 mt-2 text-xs hover:underline">
                                {isExpanded ? (
                                    <ChevronDown className="w-3 h-3" />
                                ) : (
                                    <ChevronRight className="w-3 h-3" />
                                )}
                                Show details
                            </CollapsibleTrigger>
                            <CollapsibleContent className="mt-2">
                                {error.details && (
                                    <div className="bg-muted p-2 rounded text-xs font-mono">
                                        {error.details}
                                    </div>
                                )}
                                {error.context && (
                                    <div className="mt-2">
                                        <p className="text-xs font-semibold mb-1">Context:</p>
                                        <div className="bg-muted p-2 rounded text-xs font-mono">
                                            {JSON.stringify(error.context, null, 2)}
                                        </div>
                                    </div>
                                )}
                            </CollapsibleContent>
                        </Collapsible>
                    )}

                    <div className="flex items-center gap-2 mt-3">
                        {error.recoverable && (onRetry || error.retryAction) && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={onRetry || error.retryAction}
                            >
                                <RefreshCw className="w-3 h-3 mr-1" />
                                Retry
                            </Button>
                        )}
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleCopyError}
                        >
                            {copied ? (
                                <CheckCircle className="w-3 h-3 mr-1" />
                            ) : (
                                <Copy className="w-3 h-3 mr-1" />
                            )}
                            {copied ? 'Copied' : 'Copy'}
                        </Button>
                        {onDismiss && (
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={onDismiss}
                            >
                                Dismiss
                            </Button>
                        )}
                    </div>
                </AlertDescription>
            </div>
        </Alert>
    );
};

// Multiple errors display
export interface ErrorListProps {
    errors: ErrorInfo[];
    onRetry?: (error: ErrorInfo) => void;
    onDismiss?: (error: ErrorInfo) => void;
    onClearAll?: () => void;
    maxVisible?: number;
    className?: string;
}

export const ErrorList: React.FC<ErrorListProps> = ({
    errors,
    onRetry,
    onDismiss,
    onClearAll,
    maxVisible = 3,
    className = ''
}) => {
    const [showAll, setShowAll] = useState(false);

    if (errors.length === 0) return null;

    const visibleErrors = showAll ? errors : errors.slice(0, maxVisible);
    const hasMore = errors.length > maxVisible;

    return (
        <div className={`space-y-3 ${className}`}>
            {onClearAll && errors.length > 1 && (
                <div className="flex justify-between items-center">
                    <p className="text-sm font-medium">
                        {errors.length} error{errors.length > 1 ? 's' : ''} occurred
                    </p>
                    <Button size="sm" variant="outline" onClick={onClearAll}>
                        Clear All
                    </Button>
                </div>
            )}

            {visibleErrors.map((error, index) => (
                <ErrorDisplay
                    key={`${error.timestamp.getTime()}-${index}`}
                    error={error}
                    onRetry={onRetry ? () => onRetry(error) : undefined}
                    onDismiss={onDismiss ? () => onDismiss(error) : undefined}
                />
            ))}

            {hasMore && !showAll && (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAll(true)}
                    className="w-full"
                >
                    Show {errors.length - maxVisible} more error{errors.length - maxVisible > 1 ? 's' : ''}
                </Button>
            )}

            {showAll && hasMore && (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAll(false)}
                    className="w-full"
                >
                    Show less
                </Button>
            )}
        </div>
    );
};

// Error toast notification
export interface ErrorToastProps {
    error: ErrorInfo;
    onRetry?: () => void;
    onDismiss?: () => void;
    autoHide?: boolean;
    duration?: number;
}

export const ErrorToast: React.FC<ErrorToastProps> = ({
    error,
    onRetry,
    onDismiss,
    autoHide = true,
    duration = 5000
}) => {
    const [isVisible, setIsVisible] = useState(true);

    React.useEffect(() => {
        if (autoHide && error.recoverable) {
            const timer = setTimeout(() => {
                setIsVisible(false);
                onDismiss?.();
            }, duration);
            return () => clearTimeout(timer);
        }
        return undefined;
    }, [autoHide, duration, error.recoverable, onDismiss]);

    if (!isVisible) return null;

    return (
        <div className="fixed top-4 right-4 z-50 w-96">
            <ErrorDisplay
                error={error}
                onRetry={onRetry}
                onDismiss={() => {
                    setIsVisible(false);
                    onDismiss?.();
                }}
            />
        </div>
    );
};

// Utility function to create error info
export const createErrorInfo = (
    type: ErrorInfo['type'],
    message: string,
    options: Partial<Omit<ErrorInfo, 'type' | 'message' | 'timestamp'>> = {}
): ErrorInfo => ({
    type,
    message,
    timestamp: new Date(),
    recoverable: true,
    ...options
});

// Hook for managing errors
export const useErrorHandler = () => {
    const [errors, setErrors] = useState<ErrorInfo[]>([]);

    const addError = (error: ErrorInfo) => {
        setErrors(prev => [...prev, error]);
    };

    const removeError = (error: ErrorInfo) => {
        setErrors(prev => prev.filter(e => e !== error));
    };

    const clearErrors = () => {
        setErrors([]);
    };

    const handleError = (
        type: ErrorInfo['type'],
        message: string,
        options?: Partial<Omit<ErrorInfo, 'type' | 'message' | 'timestamp'>>
    ) => {
        const errorInfo = createErrorInfo(type, message, options);
        addError(errorInfo);
        return errorInfo;
    };

    return {
        errors,
        addError,
        removeError,
        clearErrors,
        handleError
    };
};

export default {
    ErrorDisplay,
    ErrorList,
    ErrorToast,
    createErrorInfo,
    useErrorHandler
};