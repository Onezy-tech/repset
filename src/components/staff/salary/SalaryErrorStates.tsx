'use client';

import { categorizeError } from '@/lib/errorHandling';
import { TRPCClientError } from '@trpc/client';

interface ErrorStateProps {
    error: Error | TRPCClientError<any>;
    onRetry?: () => void;
    onReset?: () => void;
    context?: string;
    className?: string;
}

export function SalaryErrorState({
    error,
    onRetry,
    onReset,
    context = 'salary data',
    className = ''
}: ErrorStateProps) {
    const errorInfo = categorizeError(error);

    return (
        <div className={`bg-red-900/20 border border-red-800 rounded-lg p-6 ${className}`}>
            <div className="flex items-center gap-3 mb-3">
                <i className="ri-error-warning-line text-xl text-red-400"></i>
                <h3 className="text-lg font-semibold text-red-400">
                    Failed to Load {context.charAt(0).toUpperCase() + context.slice(1)}
                </h3>
            </div>

            <p className="text-red-300 mb-4">
                {errorInfo.userMessage}
            </p>

            {errorInfo.suggestedAction && (
                <div className="bg-red-900/30 border border-red-800/50 rounded-lg p-3 mb-4">
                    <p className="text-red-200 text-sm">
                        <i className="ri-lightbulb-line mr-2"></i>
                        {errorInfo.suggestedAction}
                    </p>
                </div>
            )}

            <div className="flex flex-wrap gap-3">
                {errorInfo.canRetry && onRetry && (
                    <button
                        onClick={onRetry}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                    >
                        <i className="ri-refresh-line mr-2"></i>
                        Try Again
                    </button>
                )}

                {onReset && (
                    <button
                        onClick={onReset}
                        className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                    >
                        <i className="ri-restart-line mr-2"></i>
                        Reset
                    </button>
                )}

                <button
                    onClick={() => window.location.reload()}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                >
                    <i className="ri-refresh-line mr-2"></i>
                    Reload Page
                </button>
            </div>
        </div>
    );
}

interface NetworkErrorStateProps {
    onRetry?: () => void;
    className?: string;
}

export function NetworkErrorState({ onRetry, className = '' }: NetworkErrorStateProps) {
    return (
        <div className={`bg-orange-900/20 border border-orange-800 rounded-lg p-6 ${className}`}>
            <div className="flex items-center gap-3 mb-3">
                <i className="ri-wifi-off-line text-xl text-orange-400"></i>
                <h3 className="text-lg font-semibold text-orange-400">Connection Problem</h3>
            </div>

            <p className="text-orange-300 mb-4">
                Unable to connect to the server. Please check your internet connection.
            </p>

            <div className="flex flex-wrap gap-3">
                {onRetry && (
                    <button
                        onClick={onRetry}
                        className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors"
                    >
                        <i className="ri-refresh-line mr-2"></i>
                        Try Again
                    </button>
                )}

                <button
                    onClick={() => window.location.reload()}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                >
                    <i className="ri-refresh-line mr-2"></i>
                    Reload Page
                </button>
            </div>
        </div>
    );
}

interface PermissionErrorStateProps {
    resource?: string;
    className?: string;
}

export function PermissionErrorState({
    resource = 'salary information',
    className = ''
}: PermissionErrorStateProps) {
    return (
        <div className={`bg-yellow-900/20 border border-yellow-800 rounded-lg p-6 ${className}`}>
            <div className="flex items-center gap-3 mb-3">
                <i className="ri-lock-line text-xl text-yellow-400"></i>
                <h3 className="text-lg font-semibold text-yellow-400">Access Denied</h3>
            </div>

            <p className="text-yellow-300 mb-4">
                You don't have permission to access {resource}. Please contact your administrator.
            </p>

            <div className="bg-yellow-900/30 border border-yellow-800/50 rounded-lg p-3">
                <p className="text-yellow-200 text-sm">
                    <i className="ri-information-line mr-2"></i>
                    If you believe this is an error, please contact your gym administrator or HR department.
                </p>
            </div>
        </div>
    );
}

interface EmptyStateProps {
    title: string;
    description: string;
    icon?: string;
    action?: {
        label: string;
        onClick: () => void;
    };
    className?: string;
}

export function EmptyState({
    title,
    description,
    icon = 'ri-inbox-line',
    action,
    className = ''
}: EmptyStateProps) {
    return (
        <div className={`text-center py-12 ${className}`}>
            <i className={`${icon} text-4xl text-gray-400 mb-4`}></i>
            <h3 className="text-lg font-semibold text-gray-300 mb-2">{title}</h3>
            <p className="text-gray-400 mb-4">{description}</p>

            {action && (
                <button
                    onClick={action.onClick}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                >
                    {action.label}
                </button>
            )}
        </div>
    );
}

interface LoadingStateProps {
    message?: string;
    rows?: number;
    className?: string;
}

export function LoadingState({
    message = 'Loading...',
    rows = 3,
    className = ''
}: LoadingStateProps) {
    return (
        <div className={`animate-pulse ${className}`}>
            <div className="flex items-center gap-3 mb-4">
                <div className="w-6 h-6 bg-gray-700 rounded"></div>
                <div className="w-32 h-4 bg-gray-700 rounded"></div>
            </div>

            <div className="space-y-3">
                {Array.from({ length: rows }).map((_, index) => (
                    <div key={index} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                            <div className="space-y-2">
                                <div className="w-32 h-4 bg-gray-700 rounded"></div>
                                <div className="w-24 h-3 bg-gray-700 rounded"></div>
                            </div>
                            <div className="w-16 h-6 bg-gray-700 rounded-full"></div>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            {Array.from({ length: 3 }).map((_, i) => (
                                <div key={i} className="space-y-1">
                                    <div className="w-16 h-3 bg-gray-700 rounded"></div>
                                    <div className="w-20 h-4 bg-gray-700 rounded"></div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {message && (
                <div className="text-center mt-4">
                    <p className="text-gray-400 text-sm">{message}</p>
                </div>
            )}
        </div>
    );
}
