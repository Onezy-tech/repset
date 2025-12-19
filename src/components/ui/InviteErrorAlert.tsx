"use client";

import { motion } from "framer-motion";
import { AlertTriangle, RefreshCw, Users, X } from "lucide-react";
import { Button } from "./button";

interface InviteErrorAlertProps {
  error: string;
  email?: string;
  userType: "member" | "staff";
  onRetry?: () => void;
  onViewExisting?: () => void;
  onClose?: () => void;
  className?: string;
}

export function InviteErrorAlert({
  error,
  email,
  userType,
  onRetry,
  onViewExisting,
  onClose,
  className = "",
}: InviteErrorAlertProps) {
  const isDuplicateError = error.toLowerCase().includes("already has access");
  
  return (
    <motion.div
      initial={{ opacity: 0, y: -10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={`relative rounded-xl border border-red-500/30 bg-gradient-to-br from-red-900/20 to-red-800/10 backdrop-blur-sm p-4 shadow-lg ${className}`}
    >
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500/20 border border-red-500/30">
            <AlertTriangle className="h-4 w-4 text-red-400" />
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-red-300">
              {isDuplicateError ? "User Already Exists" : "Invitation Failed"}
            </h3>
            {onClose && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="h-6 w-6 p-0 text-red-400 hover:text-red-300 hover:bg-red-500/10"
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
          
          <p className="mt-1 text-sm text-red-200/90">
            {isDuplicateError ? (
              <>
                The email <span className="font-medium text-red-300">{email}</span> is already associated with a {userType} in this gym.
              </>
            ) : (
              error
            )}
          </p>
          
          {isDuplicateError && (
            <div className="mt-3 rounded-lg border border-red-500/20 bg-red-900/20 p-3">
              <p className="text-xs font-medium text-red-300 mb-2">
                <i className="ri-lightbulb-line mr-1"></i>
                What you can do:
              </p>
              <ul className="text-xs text-red-200/80 space-y-1">
                <li className="flex items-start">
                  <span className="text-red-400 mr-2">•</span>
                  Check if this person is already registered in your gym
                </li>
                <li className="flex items-start">
                  <span className="text-red-400 mr-2">•</span>
                  Use a different email address for the invitation
                </li>
                <li className="flex items-start">
                  <span className="text-red-400 mr-2">•</span>
                  Contact the person to confirm their current email
                </li>
              </ul>
            </div>
          )}
          
          <div className="mt-4 flex flex-col sm:flex-row gap-2">
            {isDuplicateError && onViewExisting && (
              <Button
                variant="outline"
                size="sm"
                onClick={onViewExisting}
                className="text-red-300 border-red-500/30 bg-red-900/20 hover:bg-red-800/30 hover:border-red-400/50 transition-all duration-200"
              >
                <Users className="h-4 w-4 mr-2" />
                View Existing {userType === "member" ? "Members" : "Staff"}
              </Button>
            )}
            
            {onRetry && (
              <Button
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="text-red-300 border-red-500/30 bg-red-900/20 hover:bg-red-800/30 hover:border-red-400/50 transition-all duration-200"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
