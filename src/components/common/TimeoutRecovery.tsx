'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';

interface TimeoutRecoveryProps {
    onRetry: () => void;
    onRefresh?: () => void;
    error?: string;
    className?: string;
}

export function TimeoutRecovery({
    onRetry,
    onRefresh,
    error,
    className = ''
}: TimeoutRecoveryProps) {
    const [isRetrying, setIsRetrying] = useState(false);

    const handleRetry = async () => {
        setIsRetrying(true);
        try {
            await onRetry();
        } finally {
            setIsRetrying(false);
        }
    };

    const handleRefresh = () => {
        if (onRefresh) {
            onRefresh();
        } else if (typeof window !== 'undefined') {
            window.location.reload();
        }
    };

    const isTimeoutError = error?.includes('timeout') || error?.includes('timed out');

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-6 bg-orange-500/10 border border-orange-500/20 rounded-lg ${className}`}
        >
            <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                    <i className="ri-time-line text-orange-400 text-2xl"></i>
                </div>

                <div className="flex-1">
                    <h3 className="text-orange-400 font-semibold mb-2">
                        {isTimeoutError ? 'Connection Timeout' : 'Connection Issue'}
                    </h3>

                    <p className="text-gray-300 mb-4">
                        {isTimeoutError
                            ? 'The request took too long to complete. This might be due to a slow internet connection or server issues.'
                            : error || 'Something went wrong while loading the data.'
                        }
                    </p>

                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={handleRetry}
                            disabled={isRetrying}
                            className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
                        >
                            {isRetrying ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    Retrying...
                                </>
                            ) : (
                                <>
                                    <i className="ri-refresh-line"></i>
                                    Try Again
                                </>
                            )}
                        </button>

                        <button
                            onClick={handleRefresh}
                            className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
                        >
                            <i className="ri-restart-line"></i>
                            Refresh Page
                        </button>
                    </div>

                    {isTimeoutError && (
                        <div className="mt-4 p-3 bg-gray-800/50 rounded-lg">
                            <p className="text-gray-400 text-sm">
                                <strong>Tips to resolve timeout issues:</strong>
                            </p>
                            <ul className="text-gray-400 text-sm mt-2 space-y-1">
                                <li>• Check your internet connection</li>
                                <li>• Try refreshing the page</li>
                                <li>• Wait a moment and try again</li>
                                <li>• Contact support if the issue persists</li>
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}