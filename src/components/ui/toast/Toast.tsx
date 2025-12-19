"use client";

import { motion } from "framer-motion";
import { useEffect } from "react";

export interface ToastProps {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
  onClose: (id: string) => void;
}

export default function Toast({
  id,
  type,
  title,
  message,
  duration = 5000,
  onClose,
}: ToastProps) {
  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        onClose(id);
      }, duration);

      return () => clearTimeout(timer);
    }
    // Return undefined explicitly when duration is 0 or negative
    return undefined;
  }, [id, duration, onClose]);

  const getToastStyles = () => {
    const baseStyles = "rounded-xl p-4 shadow-lg ring-1 backdrop-blur-sm";
    
    switch (type) {
      case 'success':
        return `${baseStyles} bg-green-900/80 ring-green-500/30 text-green-100`;
      case 'error':
        return `${baseStyles} bg-red-900/80 ring-red-500/30 text-red-100`;
      case 'warning':
        return `${baseStyles} bg-yellow-900/80 ring-yellow-500/30 text-yellow-100`;
      default:
        return `${baseStyles} bg-blue-900/80 ring-blue-500/30 text-blue-100`;
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'success':
        return 'ri-check-line';
      case 'error':
        return 'ri-close-line';
      case 'warning':
        return 'ri-alert-line';
      default:
        return 'ri-information-line';
    }
  };

  const getIconColor = () => {
    switch (type) {
      case 'success':
        return 'text-green-400';
      case 'error':
        return 'text-red-400';
      case 'warning':
        return 'text-yellow-400';
      default:
        return 'text-blue-400';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 300, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 300, scale: 0.95 }}
      transition={{ type: "spring", duration: 0.3 }}
      className={getToastStyles()}
    >
      <div className="flex items-start gap-3">
        <div className={`flex-shrink-0 ${getIconColor()}`}>
          <i className={`${getIcon()} text-lg`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm">{title}</div>
          {message && (
            <div className="text-xs opacity-90 mt-1">{message}</div>
          )}
        </div>
        <button
          onClick={() => onClose(id)}
          className="flex-shrink-0 text-white/60 hover:text-white/80 transition-colors"
        >
          <i className="ri-close-line text-sm" />
        </button>
      </div>
    </motion.div>
  );
}
