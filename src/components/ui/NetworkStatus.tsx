"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { toast } from "sonner";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface NetworkStatusProps {
  onStatusChange?: (isOnline: boolean) => void;
  showToasts?: boolean;
  className?: string;
}

// ============================================================================
// NETWORK STATUS COMPONENT
// ============================================================================

export default function NetworkStatus({ 
  onStatusChange, 
  showToasts = true,
  className = "" 
}: NetworkStatusProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [showStatus, setShowStatus] = useState(false);

  useEffect(() => {
    // Initial status
    setIsOnline(navigator.onLine);

    const handleOnline = () => {
      setIsOnline(true);
      setShowStatus(true);
      
      if (showToasts) {
        toast.success("Connection restored", {
          duration: 3000,
          description: "You're back online. You can continue with your registration.",
        });
      }
      
      onStatusChange?.(true);
      
      // Hide status after 3 seconds
      setTimeout(() => setShowStatus(false), 3000);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowStatus(true);
      
      if (showToasts) {
        toast.error("Connection lost", {
          duration: 5000,
          description: "Please check your internet connection. Your form data is preserved.",
        });
      }
      
      onStatusChange?.(false);
    };

    // Add event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Cleanup
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [onStatusChange, showToasts]);

  // Don't show anything if online and not recently changed
  if (isOnline && !showStatus) {
    return null;
  }

  return (
    <AnimatePresence>
      {(showStatus || !isOnline) && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          transition={{ duration: 0.3 }}
          className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-50 ${className}`}
        >
          <div
            className={`px-4 py-2 rounded-lg border backdrop-blur-sm flex items-center gap-2 text-sm font-medium ${
              isOnline
                ? "bg-green-900/20 border-green-700/30 text-green-400"
                : "bg-red-900/20 border-red-700/30 text-red-400"
            }`}
          >
            <div
              className={`w-2 h-2 rounded-full ${
                isOnline ? "bg-green-400" : "bg-red-400"
              }`}
            />
            <span>
              {isOnline ? "Back online" : "No internet connection"}
            </span>
            {isOnline && (
              <i className="ri-check-line text-green-400" />
            )}
            {!isOnline && (
              <i className="ri-wifi-off-line text-red-400" />
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ============================================================================
// NETWORK STATUS HOOK
// ============================================================================

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    // Initial status
    setIsOnline(navigator.onLine);

    const handleOnline = () => {
      setIsOnline(true);
      if (wasOffline) {
        setWasOffline(false);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      setWasOffline(true);
    };

    // Add event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Cleanup
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [wasOffline]);

  return {
    isOnline,
    wasOffline,
  };
}
