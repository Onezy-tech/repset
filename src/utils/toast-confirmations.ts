import React from 'react';
import { ConfirmationToast, ConfirmationToastProps } from '../components/ui/ConfirmationToast';
import { toast } from 'sonner';

interface ToastConfirmationOptions {
  title: string;
  message: string;
  confirmText: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
  duration?: number;
}

export const showToastConfirmation = (
  options: ToastConfirmationOptions
): Promise<boolean> => {
  return new Promise((resolve) => {
    const {
      title,
      message,
      confirmText,
      cancelText = 'Cancel',
      variant = 'warning',
      duration = 10000,
    } = options;

    const handleConfirm = () => {
      toast.dismiss(toastId);
      resolve(true);
    };

    const handleCancel = () => {
      toast.dismiss(toastId);
      resolve(false);
    };

    const toastId = toast.custom(
      (t) =>
        React.createElement(ConfirmationToast, {
          title,
          message,
          confirmText,
          cancelText,
          variant,
          onConfirm: handleConfirm,
          onCancel: handleCancel,
        } as ConfirmationToastProps),
      {
        duration,
        id: 'confirmation-toast',
      }
    );
  });
};

// Convenience methods for common confirmation types
export const confirmDangerousAction = (title: string, message: string, confirmText: string = 'Delete') =>
  showToastConfirmation({
    title,
    message,
    confirmText,
    variant: 'danger',
  });

export const confirmAction = (title: string, message: string, confirmText: string = 'Confirm') =>
  showToastConfirmation({
    title,
    message,
    confirmText,
    variant: 'info',
  });

export const confirmWarningAction = (title: string, message: string, confirmText: string = 'Continue') =>
  showToastConfirmation({
    title,
    message,
    confirmText,
    variant: 'warning',
  });
