"use client";

import React from "react";
import { toast } from "sonner";
import { 
  CheckCircle, 
  AlertCircle, 
  Info, 
  AlertTriangle,
  X,
  RefreshCw
} from "lucide-react";
import { Button } from "@/components/ui/button";

// Toast notification types
export type NotificationType = 'success' | 'error' | 'info' | 'warning';

// Enhanced toast notification functions with consistent styling
export const showSuccessToast = (message: string, options?: {
  description?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}) => {
  toast.success(message, {
    description: options?.description,
    duration: options?.duration || 4000,
    icon: <CheckCircle className="w-4 h-4" />,
    action: options?.action ? {
      label: options.action.label,
      onClick: options.action.onClick,
    } : undefined,
  });
};

export const showErrorToast = (error: any, options?: {
  fallbackMessage?: string;
  duration?: number;
  retry?: () => void;
}) => {
  const message = error?.message || error?.response?.data?.message || options?.fallbackMessage || "An error occurred";
  
  toast.error(message, {
    duration: options?.duration || 6000,
    icon: <AlertCircle className="w-4 h-4" />,
    action: options?.retry ? {
      label: "Retry",
      onClick: options.retry,
    } : undefined,
  });
};

export const showInfoToast = (message: string, options?: {
  description?: string;
  duration?: number;
}) => {
  toast.info(message, {
    description: options?.description,
    duration: options?.duration || 4000,
    icon: <Info className="w-4 h-4" />,
  });
};

export const showWarningToast = (message: string, options?: {
  description?: string;
  duration?: number;
}) => {
  toast.warning(message, {
    description: options?.description,
    duration: options?.duration || 5000,
    icon: <AlertTriangle className="w-4 h-4" />,
  });
};

// Specialized support system notifications
export const SupportNotifications = {
  // Message notifications
  messageSent: () => showSuccessToast("Message sent successfully"),
  
  messageFailed: (retry?: () => void) => showErrorToast(
    new Error("Failed to send message"), 
    { 
      fallbackMessage: "Failed to send message",
      retry 
    }
  ),

  // File upload notifications
  fileUploadStarted: (fileName: string) => showInfoToast(
    `Uploading ${fileName}...`,
    { description: "Please wait while your file is being uploaded" }
  ),

  fileUploadSuccess: (fileName: string) => showSuccessToast(
    `${fileName} uploaded successfully`
  ),

  fileUploadFailed: (fileName: string, retry?: () => void) => showErrorToast(
    new Error(`Failed to upload ${fileName}`),
    { retry }
  ),

  fileUploadTooLarge: (fileName: string, maxSize: string) => showWarningToast(
    `File "${fileName}" is too large`,
    { description: `Maximum file size is ${maxSize}` }
  ),

  fileTypeNotAllowed: (fileName: string) => showWarningToast(
    `File type not allowed for "${fileName}"`,
    { description: "Please select a supported file type" }
  ),

  // Connection notifications
  connectionLost: () => showWarningToast(
    "Connection lost",
    { 
      description: "Messages may not update in real-time",
      duration: 8000
    }
  ),

  connectionRestored: () => showSuccessToast(
    "Connection restored",
    { description: "Real-time updates are now working" }
  ),

  connectionFailed: (retry?: () => void) => showErrorToast(
    new Error("Failed to connect to support system"),
    { retry }
  ),

  // Ticket notifications
  ticketCreated: (ticketNumber: string) => showSuccessToast(
    "Support ticket created",
    { description: `Ticket #${ticketNumber} has been created` }
  ),

  ticketUpdated: () => showSuccessToast("Ticket updated successfully"),

  ticketClosed: () => showInfoToast(
    "Ticket has been closed",
    { description: "You can still view the conversation history" }
  ),

  ticketReopened: () => showInfoToast(
    "Ticket has been reopened",
    { description: "You can now continue the conversation" }
  ),

  // Permission notifications
  accessDenied: () => showErrorToast(
    new Error("Access denied"),
    { fallbackMessage: "You don't have permission to perform this action" }
  ),

  // General system notifications
  systemError: (retry?: () => void) => showErrorToast(
    new Error("System error occurred"),
    { 
      fallbackMessage: "An unexpected error occurred. Please try again.",
      retry
    }
  ),

  featureNotAvailable: () => showInfoToast(
    "Feature not available",
    { description: "This feature is currently not available" }
  ),

  // Typing notifications (for screen readers and accessibility)
  userTyping: (userName: string) => {
    // This could be used for accessibility announcements
    console.log(`${userName} is typing...`);
  },

  // Batch operations
  bulkOperationSuccess: (count: number, operation: string) => showSuccessToast(
    `${count} ${operation}(s) completed successfully`
  ),

  bulkOperationFailed: (count: number, operation: string, retry?: () => void) => showErrorToast(
    new Error(`Failed to complete ${count} ${operation}(s)`),
    { retry }
  ),
};

// Custom toast component for complex notifications
interface CustomToastProps {
  title: string;
  description?: string;
  type: NotificationType;
  actions?: Array<{
    label: string;
    onClick: () => void;
    variant?: 'default' | 'destructive' | 'outline';
  }>;
  onDismiss?: () => void;
}

export const CustomToast: React.FC<CustomToastProps> = ({
  title,
  description,
  type,
  actions,
  onDismiss
}) => {
  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-600" />;
      case 'info':
      default:
        return <Info className="w-5 h-5 text-blue-600" />;
    }
  };

  const getBgColor = () => {
    switch (type) {
      case 'success':
        return 'bg-green-50 border-green-200';
      case 'error':
        return 'bg-red-50 border-red-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      case 'info':
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  return (
    <div className={`rounded-lg border p-4 ${getBgColor()}`}>
      <div className="flex items-start space-x-3">
        {getIcon()}
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-gray-900">{title}</h4>
          {description && (
            <p className="text-sm text-gray-600 mt-1">{description}</p>
          )}
          {actions && actions.length > 0 && (
            <div className="flex space-x-2 mt-3">
              {actions.map((action, index) => (
                <Button
                  key={index}
                  size="sm"
                  variant={action.variant || 'default'}
                  onClick={action.onClick}
                  className="h-8 px-3 text-xs"
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

// Hook for managing notification state
export const useNotifications = () => {
  const showNotification = (
    type: NotificationType,
    title: string,
    options?: {
      description?: string;
      duration?: number;
      actions?: Array<{
        label: string;
        onClick: () => void;
      }>;
    }
  ) => {
    const toastId = toast.custom(
      (t) => (
        <CustomToast
          title={title}
          description={options?.description}
          type={type}
          actions={options?.actions}
          onDismiss={() => toast.dismiss(t)}
        />
      ),
      {
        duration: options?.duration || 5000,
      }
    );

    return toastId;
  };

  const dismissNotification = (toastId: string | number) => {
    toast.dismiss(toastId);
  };

  const dismissAll = () => {
    toast.dismiss();
  };

  return {
    showNotification,
    dismissNotification,
    dismissAll,
    // Convenience methods
    success: (title: string, options?: any) => showNotification('success', title, options),
    error: (title: string, options?: any) => showNotification('error', title, options),
    info: (title: string, options?: any) => showNotification('info', title, options),
    warning: (title: string, options?: any) => showNotification('warning', title, options),
  };
};

export default {
  showSuccessToast,
  showErrorToast,
  showInfoToast,
  showWarningToast,
  SupportNotifications,
  CustomToast,
  useNotifications,
};