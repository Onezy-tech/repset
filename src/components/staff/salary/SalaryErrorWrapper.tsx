'use client';

import { TRPCClientError } from '@trpc/client';
import React, { ReactNode } from 'react';
import { toast } from 'sonner';
import { useSalaryErrorHandling } from '../../../hooks/useSalaryErrorHandling';
import { categorizeSalaryError, logSalaryError, SalaryErrorContext } from '../../../lib/salary-error-handling';
import { SalaryErrorBoundary } from './SalaryErrorBoundary';
import { EmptyState, LoadingState, NetworkErrorState, PermissionErrorState, SalaryErrorState } from './SalaryErrorStates';

interface SalaryErrorWrapperProps {
    children: ReactNode;
    context: SalaryErrorContext;
    isLoading?: boolean;
    error?: any;
    isEmpty?: boolean;
    emptyState?: {
        title: string;
        description: string;
        icon?: string;
        action?: {
            label: string;
            onClick: () => void;
        };
    };
    loadingState?: {
        message?: string;
        rows?: number;
    };
    onRetry?: () => void;
    onReset?: () => void;
    className?: string;
}

export function SalaryErrorWrapper({
    children,
    context,
    isLoading = false,
    error = null,
    isEmpty = false,
    emptyState,
    loadingState,
    onRetry,
    onReset,
    className = ''
}: SalaryErrorWrapperProps) {
    const errorHandling = useSalaryErrorHandling({
        context: `${context.operation} - ${context.component || 'Unknown Component'}`,
        showToast: false, // We'll handle toasts manually for better control
        logErrors: true
    });

    // Handle error logging and categorization
    React.useEffect(() => {
        if (error) {
            logSalaryError(error, context);

            const salaryError = categorizeSalaryError(error, context);

            // Show toast notification with recovery actions
            toast.error(salaryError.userMessage, {
                description: salaryError.suggestedAction,
                action: salaryError.recoveryActions.find(action => action.primary) ? {
                    label: salaryError.recoveryActions.find(action => action.primary)!.label,
                    onClick: salaryError.recoveryActions.find(action => action.primary)!.action
                } : undefined,
                duration: 10000 // Longer duration for error messages
            });
        }
    }, [error, context]);

    // Loading state
    if (isLoading) {
        return (
            <div className={className}>
                <LoadingState
                    message={loadingState?.message}
                    rows={loadingState?.rows}
                />
            </div>
        );
    }

    // Error states
    if (error) {
        const salaryError = categorizeSalaryError(error, context);

        // Network error
        if (salaryError.type === 'network') {
            return (
                <div className={className}>
                    <NetworkErrorState onRetry={onRetry} />
                </div>
            );
        }

        // Permission error
        if (salaryError.type === 'permission' || error.message?.includes('FORBIDDEN')) {
            return (
                <div className={className}>
                    <PermissionErrorState
                        resource={getResourceName(context.operation)}
                    />
                </div>
            );
        }

        // General error state
        return (
            <div className={className}>
                <SalaryErrorState
                    error={error}
                    onRetry={onRetry}
                    onReset={onReset}
                    context={getContextName(context.operation)}
                />
            </div>
        );
    }

    // Empty state
    if (isEmpty && emptyState) {
        return (
            <div className={className}>
                <EmptyState
                    title={emptyState.title}
                    description={emptyState.description}
                    icon={emptyState.icon}
                    action={emptyState.action}
                />
            </div>
        );
    }

    // Success state - render children with error boundary
    return (
        <div className={className}>
            <SalaryErrorBoundary
                context={`${context.operation} - ${context.component || 'Component'}`}
                onError={(error, errorInfo) => {
                    logSalaryError(error, context);
                }}
            >
                {children}
            </SalaryErrorBoundary>
        </div>
    );
}

// Helper function to get user-friendly resource names
function getResourceName(operation: SalaryErrorContext['operation']): string {
    switch (operation) {
        case 'getSalaryOverview':
            return 'salary overview';
        case 'getPayrollHistory':
            return 'payroll history';
        case 'getBenefits':
            return 'benefits information';
        case 'downloadPayslip':
            return 'payslip downloads';
        case 'getSalaryStats':
            return 'salary statistics';
        case 'triggerSync':
            return 'salary synchronization';
        default:
            return 'salary information';
    }
}

// Helper function to get user-friendly context names
function getContextName(operation: SalaryErrorContext['operation']): string {
    switch (operation) {
        case 'getSalaryOverview':
            return 'salary overview';
        case 'getPayrollHistory':
            return 'payroll history';
        case 'getBenefits':
            return 'benefits information';
        case 'downloadPayslip':
            return 'payslip';
        case 'getSalaryStats':
            return 'salary statistics';
        case 'triggerSync':
            return 'salary data';
        default:
            return 'salary information';
    }
}

// Higher-order component for easy wrapping
export function withSalaryErrorWrapper<P extends object>(
    Component: React.ComponentType<P>,
    context: SalaryErrorContext,
    options?: {
        emptyState?: SalaryErrorWrapperProps['emptyState'];
        loadingState?: SalaryErrorWrapperProps['loadingState'];
    }
) {
    const WrappedComponent = (props: P & {
        isLoading?: boolean;
        error?: Error | TRPCClientError<any> | null;
        isEmpty?: boolean;
        onRetry?: () => void;
        onReset?: () => void;
    }) => {
        const { isLoading, error, isEmpty, onRetry, onReset, ...componentProps } = props;

        return (
            <SalaryErrorWrapper
                context={context}
                isLoading={isLoading}
                error={error}
                isEmpty={isEmpty}
                emptyState={options?.emptyState}
                loadingState={options?.loadingState}
                onRetry={onRetry}
                onReset={onReset}
            >
                <Component {...(componentProps as P)} />
            </SalaryErrorWrapper>
        );
    };

    WrappedComponent.displayName = `withSalaryErrorWrapper(${Component.displayName || Component.name})`;

    return WrappedComponent;
}
