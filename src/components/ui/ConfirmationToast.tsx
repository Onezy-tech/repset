'use client';

import React from 'react';

export interface ConfirmationToastProps {
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  variant: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationToast({
  title,
  message,
  confirmText,
  cancelText,
  variant,
  onConfirm,
  onCancel,
}: ConfirmationToastProps) {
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

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 shadow-lg max-w-md">
      <div className="flex items-start gap-3">
        <div className="text-2xl">{styles.icon}</div>
        <div className="flex-1">
          <h4 className="font-semibold text-white mb-1">{title}</h4>
          <p className="text-gray-300 text-sm mb-4">{message}</p>
          <div className="flex items-center gap-2 justify-end">
            <button
              onClick={onCancel}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${styles.cancelClass}`}
            >
              {cancelText}
            </button>
            <button
              onClick={onConfirm}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${styles.confirmClass}`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
