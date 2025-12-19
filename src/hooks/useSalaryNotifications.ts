'use client';

import { SalaryNotificationConfig, SalaryNotifications } from '@/lib/salary-notifications';
import { useCallback, useEffect } from 'react';

export interface SalaryNotificationEvents {
    payrollCalculated: { payPeriod: string; amount?: number };
    payrollApproved: { payPeriod: string; netAmount: number; paymentDate?: Date };
    payrollProcessing: { payPeriod: string };
    paymentCompleted: { payPeriod: string; amount: number };
    salaryAdjustment: { type: 'increase' | 'decrease' | 'bonus' | 'deduction'; amount: number; reason?: string };
    benefitsUpdated: { changes: string[] };
    disputeSubmitted: { disputeId: string };
    disputeResolved: { disputeId: string; resolution: 'approved' | 'rejected'; amount?: number };
    payslipGenerated: { payPeriod: string };
    syncError: { error?: string };
    dataLoadError: { component: string; error?: string };
}

export interface UseSalaryNotificationsOptions {
    config?: SalaryNotificationConfig;
    onViewPayroll?: (payPeriod: string) => void;
    onDownloadPayslip?: (payPeriod: string) => void;
    onViewAdjustment?: (details: { type: string; amount: number; reason?: string }) => void;
    onViewBenefits?: () => void;
    onContactHR?: (disputeId: string) => void;
    onRetrySync?: () => void;
    onRetryPayslip?: () => void;
    onRetryLoad?: (component: string) => void;
}

export function useSalaryNotifications(options: UseSalaryNotificationsOptions = {}) {
    const {
        config,
        onViewPayroll,
        onDownloadPayslip,
        onViewAdjustment,
        onViewBenefits,
        onContactHR,
        onRetrySync,
        onRetryPayslip,
        onRetryLoad,
    } = options;

    // Create notifications instance with config
    const notifications = new SalaryNotifications(config);

    // Event handlers for custom events dispatched by notifications
    useEffect(() => {
        const handleViewPayroll = (event: CustomEvent) => {
            if (onViewPayroll) {
                onViewPayroll(event.detail.payPeriod);
            }
        };

        const handleDownloadPayslip = (event: CustomEvent) => {
            if (onDownloadPayslip) {
                onDownloadPayslip(event.detail.payPeriod);
            }
        };

        const handleViewAdjustment = (event: CustomEvent) => {
            if (onViewAdjustment) {
                onViewAdjustment(event.detail);
            }
        };

        const handleViewBenefits = () => {
            if (onViewBenefits) {
                onViewBenefits();
            }
        };

        const handleContactHR = (event: CustomEvent) => {
            if (onContactHR) {
                onContactHR(event.detail.disputeId);
            }
        };

        const handleRetrySync = () => {
            if (onRetrySync) {
                onRetrySync();
            }
        };

        const handleRetryPayslip = () => {
            if (onRetryPayslip) {
                onRetryPayslip();
            }
        };

        const handleRetryLoad = (event: CustomEvent) => {
            if (onRetryLoad) {
                onRetryLoad(event.detail.component);
            }
        };

        // Add event listeners
        window.addEventListener('salary:viewPayroll', handleViewPayroll as EventListener);
        window.addEventListener('salary:downloadPayslip', handleDownloadPayslip as EventListener);
        window.addEventListener('salary:viewAdjustment', handleViewAdjustment as EventListener);
        window.addEventListener('salary:viewBenefits', handleViewBenefits as EventListener);
        window.addEventListener('salary:contactHR', handleContactHR as EventListener);
        window.addEventListener('salary:retrySync', handleRetrySync as EventListener);
        window.addEventListener('salary:retryPayslip', handleRetryPayslip as EventListener);
        window.addEventListener('salary:retryLoad', handleRetryLoad as EventListener);

        // Cleanup
        return () => {
            window.removeEventListener('salary:viewPayroll', handleViewPayroll as EventListener);
            window.removeEventListener('salary:downloadPayslip', handleDownloadPayslip as EventListener);
            window.removeEventListener('salary:viewAdjustment', handleViewAdjustment as EventListener);
            window.removeEventListener('salary:viewBenefits', handleViewBenefits as EventListener);
            window.removeEventListener('salary:contactHR', handleContactHR as EventListener);
            window.removeEventListener('salary:retrySync', handleRetrySync as EventListener);
            window.removeEventListener('salary:retryPayslip', handleRetryPayslip as EventListener);
            window.removeEventListener('salary:retryLoad', handleRetryLoad as EventListener);
        };
    }, [onViewPayroll, onDownloadPayslip, onViewAdjustment, onViewBenefits, onContactHR, onRetrySync, onRetryPayslip, onRetryLoad]);

    // Notification methods
    const notify = useCallback(() => ({
        // Payroll notifications (Requirements 7.1, 7.2)
        payrollCalculated: (payPeriod: string, amount?: number) =>
            notifications.payrollCalculated(payPeriod, amount),

        payrollApproved: (payPeriod: string, netAmount: number, paymentDate?: Date) =>
            notifications.payrollApproved(payPeriod, netAmount, paymentDate),

        payrollProcessing: (payPeriod: string) =>
            notifications.payrollProcessing(payPeriod),

        paymentCompleted: (payPeriod: string, amount: number) =>
            notifications.paymentCompleted(payPeriod, amount),

        // Salary adjustment notifications (Requirement 7.3)
        salaryAdjustment: (type: 'increase' | 'decrease' | 'bonus' | 'deduction', amount: number, reason?: string) =>
            notifications.salaryAdjustment(type, amount, reason),

        benefitsUpdated: (changes: string[]) =>
            notifications.benefitsUpdated(changes),

        // Dispute notifications (Requirement 7.4)
        disputeSubmitted: (disputeId: string) =>
            notifications.disputeSubmitted(disputeId),

        disputeResolved: (disputeId: string, resolution: 'approved' | 'rejected', amount?: number) =>
            notifications.disputeResolved(disputeId, resolution, amount),

        // System notifications
        syncSuccess: () => notifications.syncSuccess(),
        syncError: (error?: string) => notifications.syncError(error),

        payslipGenerating: () => notifications.payslipGenerating(),
        payslipGenerated: (payPeriod: string) => notifications.payslipGenerated(payPeriod),
        payslipError: (error?: string) => notifications.payslipError(error),

        dataLoadError: (component: string, error?: string) =>
            notifications.dataLoadError(component, error),

        dataRetrying: (attempt: number, maxAttempts: number) =>
            notifications.dataRetrying(attempt, maxAttempts),

        connectionEstablished: () => notifications.connectionEstablished(),
        connectionLost: () => notifications.connectionLost(),
        connectionRetrying: () => notifications.connectionRetrying(),

        validationError: (message: string) => notifications.validationError(message),
        permissionDenied: (action: string) => notifications.permissionDenied(action),

        // Generic notifications
        success: (message: string, icon?: string) => notifications.success(message, icon),
        error: (message: string, icon?: string) => notifications.error(message, icon),
        info: (message: string, icon?: string) => notifications.info(message, icon),
        warning: (message: string, icon?: string) => notifications.warning(message, icon),

        // Batch operations
        showMultiple: (notificationList: Array<{
            type: 'success' | 'error' | 'info' | 'warning';
            message: string;
            icon?: string;
        }>) => notifications.showMultiple(notificationList),

        dismissAll: () => notifications.dismissAll(),
    }), [notifications]);

    return {
        notify: notify(),
        notifications, // Direct access to notifications instance if needed
    };
}

// Utility hook for simple notifications without event handlers
export function useSimpleSalaryNotifications(config?: SalaryNotificationConfig) {
    const { notify } = useSalaryNotifications({ config });
    return notify;
}
