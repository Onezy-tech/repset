'use client';

import type { WorkoutError } from '@/types/workout';
import { motion } from 'framer-motion';
import { useState } from 'react';

// =====================================
// Workout-Specific Error Fallback Components
// =====================================

interface WorkoutErrorFallbackProps {
    error: WorkoutError;
    retry: () => void;
    onClearFilters?: () => void;
    onGoHome?: () => void;
}

/**
 * Fallback component for exercise list loading errors
 */
export function ExerciseListErrorFallback({
    error,
    retry,
    onClearFilters,
    onGoHome
}: WorkoutErrorFallbackProps) {
    const [isRetrying, setIsRetrying] = useState(false);

    const handleRetry = async () => {
        setIsRetrying(true);
        await new Promise(resolve => setTimeout(resolve, 500));
        retry();
        setIsRetrying(false);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16 px-4"
        >
            <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.1, type: 'spring' }}
                className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6"
            >
                <i className="ri-error-warning-line text-3xl text-red-400"></i>
            </motion.div>

            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
            >
                <h3 className="text-xl font-semibold text-white mb-2">
                    Unable to Load Exercises
                </h3>
                <p className="text-gray-400 mb-8 max-w-md mx-auto">
                    {error.getUserMessage()}
                </p>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex flex-col sm:flex-row gap-3 justify-center"
            >
                <button
                    onClick={handleRetry}
                    disabled={isRetrying}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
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

                {onClearFilters && (
                    <button
                        onClick={onClearFilters}
                        className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors"
                    >
                        <i className="ri-filter-off-line"></i>
                        Clear Filters
                    </button>
                )}

                {onGoHome && (
                    <button
                        onClick={onGoHome}
                        className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-800 hover:bg-gray-700 border border-gray-600 text-gray-300 font-medium rounded-lg transition-colors"
                    >
                        <i className="ri-home-line"></i>
                        Go Home
                    </button>
                )}
            </motion.div>

            {/* Error Details */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="mt-8"
            >
                <details className="text-left max-w-md mx-auto">
                    <summary className="text-sm text-gray-500 hover:text-gray-400 cursor-pointer">
                        Show error details
                    </summary>
                    <div className="mt-3 p-4 bg-gray-900/50 rounded-lg text-sm text-gray-400 space-y-2">
                        <div>
                            <span className="font-medium">Error ID:</span> {error.errorId}
                        </div>
                        <div>
                            <span className="font-medium">Code:</span> {error.code}
                        </div>
                        <div>
                            <span className="font-medium">Time:</span> {error.timestamp.toLocaleString()}
                        </div>
                    </div>
                </details>
            </motion.div>
        </motion.div>
    );
}

/**
 * Fallback component for exercise card loading errors
 */
export function ExerciseCardErrorFallback({ error, retry }: { error: WorkoutError; retry: () => void }) {
    return (
        <div className="bg-gray-900/50 backdrop-blur-xl border border-red-500/20 rounded-xl overflow-hidden">
            <div className="aspect-[4/3] bg-red-500/10 flex items-center justify-center">
                <i className="ri-error-warning-line text-2xl text-red-400"></i>
            </div>

            <div className="p-4 text-center">
                <p className="text-red-400 text-sm mb-3">Failed to load exercise</p>
                <button
                    onClick={retry}
                    className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded-lg transition-colors"
                >
                    Retry
                </button>
            </div>
        </div>
    );
}

/**
 * Fallback component for workout stats section errors
 */
export function WorkoutStatsErrorFallback({ error, retry }: { error: WorkoutError; retry: () => void }) {
    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-lg"
        >
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <i className="ri-alert-line text-orange-400"></i>
                    <div>
                        <p className="text-orange-400 font-medium text-sm">Stats unavailable</p>
                        <p className="text-gray-500 text-xs">Unable to load workout statistics</p>
                    </div>
                </div>

                <button
                    onClick={retry}
                    className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white text-xs rounded-lg transition-colors"
                >
                    Retry
                </button>
            </div>
        </motion.div>
    );
}

/**
 * Fallback component for workout filters section errors
 */
export function WorkoutFiltersErrorFallback({ error, retry }: { error: WorkoutError; retry: () => void }) {
    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg"
        >
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <i className="ri-filter-line text-yellow-400"></i>
                    <div>
                        <p className="text-yellow-400 font-medium text-sm">Filters unavailable</p>
                        <p className="text-gray-500 text-xs">Using default filter settings</p>
                    </div>
                </div>

                <button
                    onClick={retry}
                    className="px-3 py-1 bg-yellow-600 hover:bg-yellow-700 text-white text-xs rounded-lg transition-colors"
                >
                    Retry
                </button>
            </div>
        </motion.div>
    );
}

/**
 * Generic workout section error fallback
 */
export function WorkoutSectionGenericErrorFallback({
    error,
    retry,
    sectionName = 'section'
}: {
    error: WorkoutError;
    retry: () => void;
    sectionName?: string;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-6 bg-gray-800/30 border border-gray-700/50 rounded-lg text-center"
        >
            <i className="ri-information-line text-2xl text-gray-400 mb-3"></i>
            <p className="text-gray-400 text-sm mb-4">
                Error loading {sectionName}
            </p>
            <button
                onClick={retry}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors"
            >
                Retry
            </button>
        </motion.div>
    );
}