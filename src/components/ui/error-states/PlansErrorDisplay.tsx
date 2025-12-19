"use client";

import { categorizeError, getRetryDelay, logError, shouldRetryError } from "@/lib/errorHandling";
import { motion } from "framer-motion";
import { useCallback, useState } from "react";

interface PlansErrorDisplayProps {
    title?: string;
    message?: string;
    error?: any;
    onRetry?: () => void | Promise<void>;
    onReload?: () => void;
    showReload?: boolean;
    className?: string;
    context?: string;
    maxRetries?: number;
    showContactSupport?: boolean;
}

export default function PlansErrorDisplay({
    title,
    message,
    error,
    onRetry,
    onReload,
    showReload = true,
    className = "",
    context = "Plans",
    maxRetries = 3,
    showContactSupport = true
}: PlansErrorDisplayProps) {
    const [isRetrying, setIsRetrying] = useState(false);
    const [retryCount, setRetryCount] = useState(0);
    const [retryDelay, setRetryDelay] = useState(0);

    // Log the error for debugging and monitoring
    if (error) {
        logError(error, `${context} Error Display`);
    }

    const errorInfo = error ? categorizeError(error) : null;

    const getErrorTitle = () => {
        if (title) return title;

        if (!errorInfo) return "Something went wrong";

        switch (errorInfo.type) {
            case 'network':
                return "Connection Problem";
            case 'auth':
                return "Authentication Required";
            case 'permission':
                return "Access Denied";
            case 'validation':
                return "Invalid Data";
            case 'server':
                return "Server Error";
            default:
                return "Unexpected Error";
        }
    };

    const getErrorMessage = () => {
        if (message) return message;
        return errorInfo?.userMessage || "An unexpected error occurred while loading plans data.";
    };

    const getErrorIcon = () => {
        if (!errorInfo) return "ri-error-warning-line";

        switch (errorInfo.type) {
            case 'auth':
                return "ri-lock-line";
            case 'permission':
                return "ri-shield-line";
            case 'network':
                return "ri-wifi-off-line";
            case 'validation':
                return "ri-file-search-line";
            case 'server':
                return "ri-server-line";
            default:
                return "ri-error-warning-line";
        }
    };

    const getSuggestedAction = () => {
        return errorInfo?.suggestedAction;
    };

    const canRetry = () => {
        return retryCount < maxRetries &&
            (errorInfo?.canRetry !== false || shouldRetryError(error)) &&
            onRetry &&
            !isRetrying;
    };

    const handleRetry = useCallback(async () => {
        if (!canRetry() || !onRetry) return;

        setIsRetrying(true);
        const currentRetryCount = retryCount + 1;
        setRetryCount(currentRetryCount);

        // Calculate and show retry delay for user feedback
        const delay = getRetryDelay(currentRetryCount - 1);
        setRetryDelay(delay);

        try {
            // Add delay for exponential backoff
            if (delay > 0) {
                await new Promise(resolve => setTimeout(resolve, delay));
            }

            await onRetry();
        } catch (retryError) {
            logError(retryError, `${context} Retry Failed`);
        } finally {
            setIsRetrying(false);
            setRetryDelay(0);
        }
    }, [canRetry, onRetry, retryCount, context]);

    const handleReload = () => {
        if (onReload) {
            onReload();
        } else {
            window.location.reload();
        }
    };

    const getIconColor = () => {
        switch (errorInfo?.type) {
            case 'auth':
            case 'permission':
                return "text-yellow-400";
            case 'network':
                return "text-blue-400";
            case 'validation':
                return "text-orange-400";
            case 'server':
                return "text-red-400";
            default:
                return "text-red-400";
        }
    };

    const getBorderColor = () => {
        switch (errorInfo?.type) {
            case 'auth':
            case 'permission':
                return "border-yellow-500/20";
            case 'network':
                return "border-blue-500/20";
            case 'validation':
                return "border-orange-500/20";
            case 'server':
                return "border-red-500/20";
            default:
                return "border-red-500/20";
        }
    };

    const getBackgroundColor = () => {
        switch (errorInfo?.type) {
            case 'auth':
            case 'permission':
                return "bg-yellow-500/10";
            case 'network':
                return "bg-blue-500/10";
            case 'validation':
                return "bg-orange-500/10";
            case 'server':
                return "bg-red-500/10";
            default:
                return "bg-red-500/10";
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className={`${getBackgroundColor()} border ${getBorderColor()} rounded-xl p-6 text-center ${className}`}
        >
            <div className={`w-12 h-12 ${getBackgroundColor()} rounded-full flex items-center justify-center mx-auto mb-4`}>
                <i className={`${getErrorIcon()} ${getIconColor()} text-xl`}></i>
            </div>

            <h3 className="text-white font-bold mb-2">{getErrorTitle()}</h3>
            <p className="text-gray-400 text-sm mb-2">{getErrorMessage()}</p>

            {getSuggestedAction() && (
                <p className="text-gray-500 text-xs mb-4">
                    <i className="ri-lightbulb-line mr-1"></i>
                    {getSuggestedAction()}
                </p>
            )}

            {retryCount > 0 && (
                <p className="text-yellow-400 text-xs mb-4">
                    <i className="ri-information-line mr-1"></i>
                    Retry attempt {retryCount} of {maxRetries}
                </p>
            )}

            {isRetrying && retryDelay > 0 && (
                <p className="text-blue-400 text-xs mb-4">
                    <i className="ri-time-line mr-1"></i>
                    Retrying in {Math.ceil(retryDelay / 1000)} seconds...
                </p>
            )}

            {/* Development error details */}
            {process.env.NODE_ENV === "development" && error && (
                <details className="bg-gray-800/50 border border-gray-700 rounded-lg p-3 mb-4 text-left">
                    <summary className="text-red-400 font-medium text-xs mb-2 cursor-pointer">
                        Debug Information
                    </summary>
                    <div className="text-gray-300 text-xs font-mono break-all space-y-2">
                        <div>
                            <strong>Error Type:</strong> {errorInfo?.type || 'unknown'}
                        </div>
                        <div>
                            <strong>Message:</strong> {error.message || 'No message'}
                        </div>
                        <div>
                            <strong>Can Retry:</strong> {errorInfo?.canRetry ? 'Yes' : 'No'}
                        </div>
                        <div>
                            <strong>Full Error:</strong>
                            <pre className="mt-1 text-xs overflow-auto max-h-32">
                                {JSON.stringify(error, null, 2)}
                            </pre>
                        </div>
                    </div>
                </details>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
                {canRetry() && (
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleRetry}
                        disabled={isRetrying}
                        className={`px-4 py-2 ${getBackgroundColor()} hover:opacity-80 ${getIconColor()} rounded-lg transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        {isRetrying ? (
                            <>
                                <i className="ri-loader-4-line animate-spin mr-2"></i>
                                Retrying...
                            </>
                        ) : (
                            <>
                                <i className="ri-refresh-line mr-2"></i>
                                Try Again ({maxRetries - retryCount} left)
                            </>
                        )}
                    </motion.button>
                )}

                {showReload && (
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleReload}
                        className="px-4 py-2 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 text-sm"
                    >
                        <i className="ri-restart-line mr-2"></i>
                        Reload Page
                    </motion.button>
                )}
            </div>

            {/* Max retries reached warning */}
            {retryCount >= maxRetries && (
                <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                    <p className="text-yellow-400 text-xs">
                        <i className="ri-error-warning-line mr-1"></i>
                        Maximum retry attempts reached. Please reload the page or try again later.
                    </p>
                </div>
            )}

            {/* Contact support */}
            {showContactSupport && (
                <div className="mt-4 pt-3 border-t border-gray-700/50">
                    <p className="text-xs text-gray-400">
                        Need help?{' '}
                        <a
                            href="mailto:support@repset.com"
                            className="text-blue-400 hover:text-blue-300 hover:underline"
                        >
                            Contact Support
                        </a>
                    </p>
                </div>
            )}
        </motion.div>
    );
}
