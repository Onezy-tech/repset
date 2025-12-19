"use client";

import { motion } from "framer-motion";
import { categorizeError, logError } from "@/lib/errorHandling";

interface ErrorDisplayProps {
  title?: string;
  message?: string;
  error?: any;
  onRetry?: () => void;
  onReload?: () => void;
  showReload?: boolean;
  className?: string;
}

export default function ErrorDisplay({
  title = "Something went wrong",
  message,
  error,
  onRetry,
  onReload,
  showReload = false,
  className = ""
}: ErrorDisplayProps) {
  
  // Log the error for debugging and monitoring
  if (error) {
    logError(error, 'ErrorDisplay');
  }
  
  const errorInfo = error ? categorizeError(error) : null;
  
  const getErrorMessage = () => {
    if (message) return message;
    return errorInfo?.userMessage || "An unexpected error occurred while loading data.";
  };

  const getErrorIcon = () => {
    if (!errorInfo) return "ri-error-warning-line";
    
    switch (errorInfo.type) {
      case 'auth':
      case 'permission':
        return "ri-lock-line";
      case 'network':
        return "ri-wifi-off-line";
      case 'validation':
        return "ri-file-search-line";
      case 'server':
        return "ri-server-line";
      default:
        return "ri-error-warning-line";
    }
  };

  const getSuggestedAction = () => {
    return errorInfo?.suggestedAction;
  };

  const canRetry = () => {
    return errorInfo?.canRetry !== false && onRetry;
  };

  const handleReload = () => {
    if (onReload) {
      onReload();
    } else {
      window.location.reload();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className={`bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center ${className}`}
    >
      <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
        <i className={`${getErrorIcon()} text-red-400 text-xl`}></i>
      </div>
      
      <h3 className="text-white font-bold mb-2">{title}</h3>
      <p className="text-gray-400 text-sm mb-2">{getErrorMessage()}</p>
      
      {getSuggestedAction() && (
        <p className="text-gray-500 text-xs mb-4">
          <i className="ri-lightbulb-line mr-1"></i>
          {getSuggestedAction()}
        </p>
      )}
      
      {/* Development error details */}
      {process.env.NODE_ENV === "development" && error && (
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-3 mb-4 text-left">
          <div className="text-red-400 font-medium text-xs mb-1">Debug Info:</div>
          <div className="text-gray-300 text-xs font-mono break-all">
            {JSON.stringify(error, null, 2)}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        {canRetry() && (
          <button
            onClick={onRetry}
            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-all duration-200 text-sm"
          >
            <i className="ri-refresh-line mr-2"></i>
            Try Again
          </button>
        )}
        
        {showReload && (
          <button
            onClick={handleReload}
            className="px-4 py-2 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 text-sm"
          >
            <i className="ri-restart-line mr-2"></i>
            Reload Page
          </button>
        )}
      </div>
    </motion.div>
  );
}
