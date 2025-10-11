/**
 * Confirmation Toast Utility
 * Provides a toast-based confirmation dialog for destructive actions
 */

import React from 'react';
import { toast } from 'sonner';

export interface ConfirmationOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
  duration?: number;
}

export function showConfirmationToast(
  options: ConfirmationOptions,
  onConfirm: () => void,
  onCancel?: () => void
): void {
  const {
    title,
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    variant = 'danger',
    duration = 8000
  } = options;

  const getVariantStyles = (variant: string) => {
    switch (variant) {
      case 'danger':
        return {
          icon: '⚠️',
          confirmClass: 'bg-red-600 hover:bg-red-700 text-white',
          cancelClass: 'bg-gray-600 hover:bg-gray-700 text-white'
        };
      case 'warning':
        return {
          icon: '⚠️',
          confirmClass: 'bg-orange-600 hover:bg-orange-700 text-white',
          cancelClass: 'bg-gray-600 hover:bg-gray-700 text-white'
        };
      case 'info':
        return {
          icon: 'ℹ️',
          confirmClass: 'bg-blue-600 hover:bg-blue-700 text-white',
          cancelClass: 'bg-gray-600 hover:bg-gray-700 text-white'
        };
      default:
        return {
          icon: '❓',
          confirmClass: 'bg-gray-600 hover:bg-gray-700 text-white',
          cancelClass: 'bg-gray-600 hover:bg-gray-700 text-white'
        };
    }
  };

  const styles = getVariantStyles(variant);

  // Create the toast with custom React element content
  toast.custom(
    (t) => 
      React.createElement('div', {
        className: 'bg-gray-900 border border-gray-700 rounded-xl p-4 shadow-lg max-w-md'
      }, 
        React.createElement('div', {
          className: 'flex items-start gap-3'
        },
          React.createElement('div', {
            className: 'text-2xl'
          }, styles.icon),
          React.createElement('div', {
            className: 'flex-1'
          },
            React.createElement('h4', {
              className: 'font-semibold text-white mb-1'
            }, title),
            React.createElement('p', {
              className: 'text-gray-300 text-sm mb-4'
            }, message),
            React.createElement('div', {
              className: 'flex items-center gap-2 justify-end'
            },
              React.createElement('button', {
                onClick: () => {
                  toast.dismiss(t);
                  onCancel?.();
                },
                className: `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${styles.cancelClass}`
              }, cancelText),
              React.createElement('button', {
                onClick: () => {
                  toast.dismiss(t);
                  onConfirm();
                },
                className: `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${styles.confirmClass}`
              }, confirmText)
            )
          )
        )
      ),
    {
      duration,
      position: 'top-center',
    }
  );
}

// Convenience function for delete confirmations
export function showDeleteConfirmation(
  itemName: string,
  onConfirm: () => void,
  options?: Partial<ConfirmationOptions>
): void {
  showConfirmationToast(
    {
      title: 'Confirm Deletion',
      message: `Are you sure you want to delete "${itemName}"? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'danger',
      ...options
    },
    onConfirm
  );
}

// Convenience function for bulk delete confirmations
export function showBulkDeleteConfirmation(
  count: number,
  itemType: string,
  itemNames: string,
  onConfirm: () => void,
  options?: Partial<ConfirmationOptions>
): void {
  showConfirmationToast(
    {
      title: 'Confirm Bulk Deletion',
      message: `Are you sure you want to delete ${count} ${itemType}(s)${itemNames ? `: ${itemNames}` : ''}? This action cannot be undone.`,
      confirmText: `Delete ${count} items`,
      cancelText: 'Cancel',
      variant: 'danger',
      duration: 10000, // Longer duration for bulk actions
      ...options
    },
    onConfirm
  );
}