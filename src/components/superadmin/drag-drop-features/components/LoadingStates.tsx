'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, RefreshCw } from 'lucide-react';
import React from 'react';

// Full page loading state
export const FullPageLoading: React.FC<{ message?: string }> = ({
    message = 'Loading feature management...'
}) => (
    <div className="flex flex-col items-center justify-center h-full min-h-[400px] space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">{message}</p>
    </div>
);

// Feature card skeleton
export const FeatureCardSkeleton: React.FC = () => (
    <Card className="w-full">
        <CardHeader className="pb-2">
            <div className="flex items-start justify-between">
                <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-5 w-12" />
            </div>
        </CardHeader>
        <CardContent className="pt-0">
            <div className="space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
                <div className="flex gap-2 mt-3">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-5 w-12" />
                </div>
            </div>
        </CardContent>
    </Card>
);

// Feature pool loading state
export const FeaturePoolLoading: React.FC<{ count?: number }> = ({ count = 6 }) => (
    <div className="space-y-3 p-4">
        {Array.from({ length: count }).map((_, index) => (
            <FeatureCardSkeleton key={index} />
        ))}
    </div>
);

// Plan card skeleton
export const PlanCardSkeleton: React.FC = () => (
    <Card className="w-full min-h-[200px]">
        <CardHeader>
            <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-12" />
            </div>
            <Skeleton className="h-3 w-32" />
        </CardHeader>
        <CardContent>
            <div className="space-y-3">
                <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-4 rounded" />
                    <Skeleton className="h-4 w-20" />
                </div>
                <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-4 rounded" />
                    <Skeleton className="h-4 w-24" />
                </div>
                <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-4 rounded" />
                    <Skeleton className="h-4 w-16" />
                </div>
            </div>
        </CardContent>
    </Card>
);

// Plan drop zones loading state
export const PlanDropZonesLoading: React.FC<{ count?: number }> = ({ count = 4 }) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
        {Array.from({ length: count }).map((_, index) => (
            <PlanCardSkeleton key={index} />
        ))}
    </div>
);

// Inline loading spinner
export const InlineLoading: React.FC<{
    message?: string;
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}> = ({
    message,
    size = 'md',
    className = ''
}) => {
        const sizeClasses = {
            sm: 'w-4 h-4',
            md: 'w-5 h-5',
            lg: 'w-6 h-6'
        };

        return (
            <div className={`flex items-center gap-2 ${className}`}>
                <Loader2 className={`animate-spin text-primary ${sizeClasses[size]}`} />
                {message && (
                    <span className="text-sm text-muted-foreground">{message}</span>
                )}
            </div>
        );
    };

// Operation loading overlay
export const OperationLoading: React.FC<{
    isVisible: boolean;
    message: string;
    progress?: number;
}> = ({ isVisible, message, progress }) => {
    if (!isVisible) return null;

    return (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
            <Card className="w-full max-w-md">
                <CardContent className="p-6">
                    <div className="flex flex-col items-center space-y-4">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        <div className="text-center">
                            <p className="font-medium">{message}</p>
                            {progress !== undefined && (
                                <div className="mt-2">
                                    <div className="w-full bg-secondary rounded-full h-2">
                                        <div
                                            className="bg-primary h-2 rounded-full transition-all duration-300"
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {Math.round(progress)}% complete
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

// Refresh button with loading state
export const RefreshButton: React.FC<{
    onRefresh: () => void;
    isLoading: boolean;
    disabled?: boolean;
    className?: string;
}> = ({ onRefresh, isLoading, disabled = false, className = '' }) => (
    <button
        onClick={onRefresh}
        disabled={disabled || isLoading}
        className={`inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
        <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        Refresh
    </button>
);

// Empty state component
export const EmptyState: React.FC<{
    title: string;
    description: string;
    icon?: React.ReactNode;
    action?: React.ReactNode;
}> = ({ title, description, icon, action }) => (
    <div className="flex flex-col items-center justify-center h-full min-h-[300px] space-y-4 text-center">
        {icon && (
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                {icon}
            </div>
        )}
        <div className="space-y-2">
            <h3 className="font-semibold text-lg">{title}</h3>
            <p className="text-sm text-muted-foreground max-w-md">{description}</p>
        </div>
        {action && action}
    </div>
);

// Connection status indicator
export const ConnectionStatus: React.FC<{
    isConnected: boolean;
    lastUpdate?: Date | null;
    className?: string;
}> = ({ isConnected, lastUpdate, className = '' }) => (
    <div className={`flex items-center gap-2 text-xs ${className}`}>
        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
        <span className="text-muted-foreground">
            {isConnected ? 'Connected' : 'Disconnected'}
            {lastUpdate && (
                <span className="ml-1">
                    • Last update: {lastUpdate.toLocaleTimeString()}
                </span>
            )}
        </span>
    </div>
);

export default {
    FullPageLoading,
    FeatureCardSkeleton,
    FeaturePoolLoading,
    PlanCardSkeleton,
    PlanDropZonesLoading,
    InlineLoading,
    OperationLoading,
    RefreshButton,
    EmptyState,
    ConnectionStatus
};