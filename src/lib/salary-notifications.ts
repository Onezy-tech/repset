'use client';

import { toast } from 'sonner';

export interface SalaryNotificationConfig {
    showSuccess?: boolean;
    showError?: boolean;
    showInfo?: boolean;
    showWarning?: boolean;
    duration?: number;
}

export class SalaryNotifications {
    private config: SalaryNotificationConfig;

    constructor(config: SalaryNotificationConfig = {}) {
        this.config = {
            showSuccess: true,
            showError: true,
            showInfo: true,
            showWarning: true,
            duration: 5000, // Longer duration for salary notifications
            ...config,
        };
    }

    // Payroll calculation notifications (Requirement 7.1)
    payrollCalculated(payPeriod: string, amount?: number) {
        if (!this.config.showInfo) return;

        const amountStr = amount ? ` (₹${amount.toLocaleString()})` : '';

        toast.info(`Your payroll for ${payPeriod} is ready for review${amountStr}`, {
            duration: this.config.duration,
            icon: '📊',
            action: {
                label: 'View Details',
                onClick: () => {
                    // This will be handled by the component that uses this notification
                    window.dispatchEvent(new CustomEvent('salary:viewPayroll', {
                        detail: { payPeriod }
                    }));
                }
            }
        });
    }

    // Payroll approval notifications (Requirement 7.2)
    payrollApproved(payPeriod: string, netAmount: number, paymentDate?: Date) {
        if (!this.config.showSuccess) return;

        const paymentStr = paymentDate
            ? ` Payment scheduled for ${paymentDate.toLocaleDateString()}.`
            : '';

        toast.success(`Payroll approved for ${payPeriod}! Net pay: ₹${netAmount.toLocaleString()}.${paymentStr}`, {
            duration: this.config.duration,
            icon: '✅',
            action: {
                label: 'Download Payslip',
                onClick: () => {
                    window.dispatchEvent(new CustomEvent('salary:downloadPayslip', {
                        detail: { payPeriod }
                    }));
                }
            }
        });
    }

    payrollProcessing(payPeriod: string) {
        if (!this.config.showInfo) return;

        toast.info(`Payment processing for ${payPeriod}. You will be notified once completed.`, {
            duration: this.config.duration,
            icon: '⏳',
        });
    }

    paymentCompleted(payPeriod: string, amount: number) {
        if (!this.config.showSuccess) return;

        toast.success(`Payment completed! ₹${amount.toLocaleString()} for ${payPeriod} has been processed.`, {
            duration: this.config.duration,
            icon: '💰',
        });
    }

    // Salary adjustment notifications (Requirement 7.3)
    salaryAdjustment(type: 'increase' | 'decrease' | 'bonus' | 'deduction', amount: number, reason?: string) {
        if (!this.config.showInfo) return;

        const typeEmoji = {
            increase: '📈',
            decrease: '📉',
            bonus: '🎉',
            deduction: '📋'
        };

        const typeText = {
            increase: 'Salary increase',
            decrease: 'Salary adjustment',
            bonus: 'Bonus added',
            deduction: 'Deduction applied'
        };

        const reasonStr = reason ? ` Reason: ${reason}` : '';
        const sign = type === 'decrease' || type === 'deduction' ? '-' : '+';

        toast.info(`${typeText[type]}: ${sign}₹${amount.toLocaleString()}.${reasonStr}`, {
            duration: this.config.duration,
            icon: typeEmoji[type],
            action: {
                label: 'View Details',
                onClick: () => {
                    window.dispatchEvent(new CustomEvent('salary:viewAdjustment', {
                        detail: { type, amount, reason }
                    }));
                }
            }
        });
    }

    benefitsUpdated(changes: string[]) {
        if (!this.config.showInfo) return;

        const changesStr = changes.length > 1
            ? `${changes.length} benefit changes`
            : changes[0];

        toast.info(`Employment benefits updated: ${changesStr}`, {
            duration: this.config.duration,
            icon: '🏥',
            action: {
                label: 'View Benefits',
                onClick: () => {
                    window.dispatchEvent(new CustomEvent('salary:viewBenefits'));
                }
            }
        });
    }

    // Payroll dispute notifications (Requirement 7.4)
    disputeSubmitted(disputeId: string) {
        if (!this.config.showInfo) return;

        toast.info(`Payroll dispute submitted (ID: ${disputeId}). We will review and respond within 2 business days.`, {
            duration: this.config.duration,
            icon: '📝',
        });
    }

    disputeResolved(disputeId: string, resolution: 'approved' | 'rejected', amount?: number) {
        if (!this.config.showSuccess && resolution === 'approved') return;
        if (!this.config.showWarning && resolution === 'rejected') return;

        const isApproved = resolution === 'approved';
        const amountStr = amount ? ` Adjustment: ₹${amount.toLocaleString()}` : '';

        const message = isApproved
            ? `Dispute ${disputeId} approved.${amountStr}`
            : `Dispute ${disputeId} was reviewed and rejected.`;

        if (isApproved) {
            toast.success(message, {
                duration: this.config.duration,
                icon: '✅',
            });
        } else {
            toast.warning(message, {
                duration: this.config.duration,
                icon: '❌',
                action: {
                    label: 'Contact HR',
                    onClick: () => {
                        window.dispatchEvent(new CustomEvent('salary:contactHR', {
                            detail: { disputeId }
                        }));
                    }
                }
            });
        }
    }

    // Data sync notifications
    syncSuccess() {
        if (!this.config.showSuccess) return;

        toast.success('Salary data synchronized successfully', {
            duration: 3000,
            icon: '🔄',
        });
    }

    syncError(error?: string) {
        if (!this.config.showError) return;

        toast.error(`Failed to sync salary data. ${error || 'Please refresh the page.'}`, {
            duration: this.config.duration,
            icon: '⚠️',
            action: {
                label: 'Retry',
                onClick: () => {
                    window.dispatchEvent(new CustomEvent('salary:retrySync'));
                }
            }
        });
    }

    // PDF generation notifications
    payslipGenerating() {
        if (!this.config.showInfo) return;

        toast.info('Generating payslip PDF...', {
            duration: 3000,
            icon: '📄',
        });
    }

    payslipGenerated(payPeriod: string) {
        if (!this.config.showSuccess) return;

        toast.success(`Payslip for ${payPeriod} downloaded successfully`, {
            duration: this.config.duration,
            icon: '📄',
        });
    }

    payslipError(error?: string) {
        if (!this.config.showError) return;

        toast.error(`Failed to generate payslip. ${error || 'Please try again.'}`, {
            duration: this.config.duration,
            icon: '❌',
            action: {
                label: 'Retry',
                onClick: () => {
                    window.dispatchEvent(new CustomEvent('salary:retryPayslip'));
                }
            }
        });
    }

    // Data loading notifications
    dataLoadError(component: string, error?: string) {
        if (!this.config.showError) return;

        toast.error(`Failed to load ${component.toLowerCase()}. ${error || 'Please try again.'}`, {
            duration: this.config.duration,
            icon: '⚠️',
            action: {
                label: 'Retry',
                onClick: () => {
                    window.dispatchEvent(new CustomEvent('salary:retryLoad', {
                        detail: { component }
                    }));
                }
            }
        });
    }

    dataRetrying(attempt: number, maxAttempts: number) {
        if (!this.config.showInfo) return;

        toast.info(`Retrying... (${attempt}/${maxAttempts})`, {
            duration: 2000,
            icon: '🔄',
        });
    }

    // Connection notifications
    connectionEstablished() {
        if (!this.config.showInfo) return;

        toast.success('Real-time salary updates connected', {
            duration: 3000,
            icon: '🔗',
        });
    }

    connectionLost() {
        if (!this.config.showWarning) return;

        toast.warning('Real-time connection lost. Salary data may not be up to date.', {
            duration: 5000,
            icon: '⚠️',
            action: {
                label: 'Refresh',
                onClick: () => {
                    window.location.reload();
                }
            }
        });
    }

    connectionRetrying() {
        if (!this.config.showInfo) return;

        toast.info('Reconnecting to salary updates...', {
            duration: 3000,
            icon: '🔄',
        });
    }

    // Validation notifications
    validationError(message: string) {
        if (!this.config.showError) return;

        toast.error(message, {
            duration: this.config.duration,
            icon: '⚠️',
        });
    }

    // Permission notifications
    permissionDenied(action: string) {
        if (!this.config.showError) return;

        toast.error(`Permission denied: ${action}`, {
            duration: this.config.duration,
            icon: '🚫',
        });
    }

    // Generic notifications
    success(message: string, icon?: string) {
        if (!this.config.showSuccess) return;

        toast.success(message, {
            duration: this.config.duration,
            icon: icon || '✅',
        });
    }

    error(message: string, icon?: string) {
        if (!this.config.showError) return;

        toast.error(message, {
            duration: this.config.duration,
            icon: icon || '❌',
        });
    }

    info(message: string, icon?: string) {
        if (!this.config.showInfo) return;

        toast.info(message, {
            duration: this.config.duration,
            icon: icon || 'ℹ️',
        });
    }

    warning(message: string, icon?: string) {
        if (!this.config.showWarning) return;

        toast.warning(message, {
            duration: this.config.duration,
            icon: icon || '⚠️',
        });
    }

    // Batch operations
    showMultiple(notifications: Array<{
        type: 'success' | 'error' | 'info' | 'warning';
        message: string;
        icon?: string;
    }>) {
        notifications.forEach(({ type, message, icon }) => {
            switch (type) {
                case 'success':
                    this.success(message, icon);
                    break;
                case 'error':
                    this.error(message, icon);
                    break;
                case 'info':
                    this.info(message, icon);
                    break;
                case 'warning':
                    this.warning(message, icon);
                    break;
            }
        });
    }

    // Dismiss all notifications
    dismissAll() {
        toast.dismiss();
    }
}

// Default instance
export const salaryNotifications = new SalaryNotifications();

// Utility functions for common use cases (Requirement 7.5 - ensure delivery)
export const notifyPayrollCalculated = (payPeriod: string, amount?: number) =>
    salaryNotifications.payrollCalculated(payPeriod, amount);

export const notifyPayrollApproved = (payPeriod: string, netAmount: number, paymentDate?: Date) =>
    salaryNotifications.payrollApproved(payPeriod, netAmount, paymentDate);

export const notifySalaryAdjustment = (type: 'increase' | 'decrease' | 'bonus' | 'deduction', amount: number, reason?: string) =>
    salaryNotifications.salaryAdjustment(type, amount, reason);

export const notifyDisputeResolved = (disputeId: string, resolution: 'approved' | 'rejected', amount?: number) =>
    salaryNotifications.disputeResolved(disputeId, resolution, amount);

export const notifyPayslipGenerated = (payPeriod: string) =>
    salaryNotifications.payslipGenerated(payPeriod);

export const notifySalaryError = (message: string) =>
    salaryNotifications.error(message);

export const notifySalaryDataLoadError = (component: string, error?: string) =>
    salaryNotifications.dataLoadError(component, error);