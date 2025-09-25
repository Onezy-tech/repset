'use client';

import { toast } from 'sonner';

export interface AttendanceNotificationConfig {
    showSuccess?: boolean;
    showError?: boolean;
    showInfo?: boolean;
    showWarning?: boolean;
    duration?: number;
}

export class AttendanceNotifications {
    private config: AttendanceNotificationConfig;

    constructor(config: AttendanceNotificationConfig = {}) {
        this.config = {
            showSuccess: true,
            showError: true,
            showInfo: true,
            showWarning: true,
            duration: 4000,
            ...config,
        };
    }

    // Check-in/out notifications
    checkInSuccess(time?: Date) {
        if (!this.config.showSuccess) return;

        const timeStr = time ? time.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit'
        }) : '';

        toast.success(`Successfully checked in${timeStr ? ` at ${timeStr}` : ''}`, {
            duration: this.config.duration,
            icon: '✅',
        });
    }

    checkOutSuccess(totalHours?: number) {
        if (!this.config.showSuccess) return;

        const hoursStr = totalHours ? ` Total hours: ${totalHours.toFixed(2)}` : '';

        toast.success(`Successfully checked out.${hoursStr}`, {
            duration: this.config.duration,
            icon: '✅',
        });
    }

    checkInError(error?: string) {
        if (!this.config.showError) return;

        toast.error(error || 'Failed to check in. Please try again.', {
            duration: this.config.duration,
            icon: '❌',
        });
    }

    checkOutError(error?: string) {
        if (!this.config.showError) return;

        toast.error(error || 'Failed to check out. Please try again.', {
            duration: this.config.duration,
            icon: '❌',
        });
    }

    // Break notifications
    breakStartSuccess() {
        if (!this.config.showSuccess) return;

        toast.success('Break started successfully', {
            duration: this.config.duration,
            icon: '⏸️',
        });
    }

    breakEndSuccess(duration?: number) {
        if (!this.config.showSuccess) return;

        const durationStr = duration ? ` Duration: ${duration} minutes` : '';

        toast.success(`Break ended.${durationStr}`, {
            duration: this.config.duration,
            icon: '▶️',
        });
    }

    breakStartError(error?: string) {
        if (!this.config.showError) return;

        toast.error(error || 'Failed to start break. Please try again.', {
            duration: this.config.duration,
            icon: '❌',
        });
    }

    breakEndError(error?: string) {
        if (!this.config.showError) return;

        toast.error(error || 'Failed to end break. Please try again.', {
            duration: this.config.duration,
            icon: '❌',
        });
    }

    // Data loading notifications
    dataLoadError(component: string, error?: string) {
        if (!this.config.showError) return;

        toast.error(`Failed to load ${component.toLowerCase()}. ${error || 'Please try again.'}`, {
            duration: this.config.duration,
            icon: '⚠️',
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

        toast.success('Real-time updates connected', {
            duration: 3000,
            icon: '🔗',
        });
    }

    connectionLost() {
        if (!this.config.showWarning) return;

        toast.warning('Real-time connection lost. Using polling updates.', {
            duration: 5000,
            icon: '⚠️',
        });
    }

    connectionRetrying() {
        if (!this.config.showInfo) return;

        toast.info('Reconnecting to real-time updates...', {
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
export const attendanceNotifications = new AttendanceNotifications();

// Utility functions for common use cases
export const notifyCheckIn = (time?: Date) => attendanceNotifications.checkInSuccess(time);
export const notifyCheckOut = (totalHours?: number) => attendanceNotifications.checkOutSuccess(totalHours);
export const notifyBreakStart = () => attendanceNotifications.breakStartSuccess();
export const notifyBreakEnd = (duration?: number) => attendanceNotifications.breakEndSuccess(duration);
export const notifyError = (message: string) => attendanceNotifications.error(message);
export const notifyDataLoadError = (component: string, error?: string) =>
    attendanceNotifications.dataLoadError(component, error);