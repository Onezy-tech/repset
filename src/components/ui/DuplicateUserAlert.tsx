"use client";

import { motion } from "framer-motion";
import { AlertCircle, Mail, Users } from "lucide-react";
import { Button } from "./button";

interface DuplicateUserAlertProps {
  email: string;
  userType: "member" | "staff";
  onViewExisting?: () => void;
  onChangeEmail?: () => void;
  className?: string;
}

export function DuplicateUserAlert({
  email,
  userType,
  onViewExisting,
  onChangeEmail,
  className = "",
}: DuplicateUserAlertProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={`relative rounded-xl border border-yellow-500/30 bg-gradient-to-br from-yellow-900/20 to-yellow-800/10 backdrop-blur-sm p-4 shadow-lg ${className}`}
    >
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-yellow-500/20 border border-yellow-500/30">
            <AlertCircle className="h-4 w-4 text-yellow-400" />
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-yellow-300">
            User Already Exists
          </h3>
          <p className="mt-1 text-sm text-yellow-200/90">
            The email <span className="font-medium text-yellow-300">{email}</span> is already associated with a {userType} in this gym.
          </p>
          
          <div className="mt-4 flex flex-col sm:flex-row gap-2">
            {onViewExisting && (
              <Button
                variant="outline"
                size="sm"
                onClick={onViewExisting}
                className="text-yellow-300 border-yellow-500/30 bg-yellow-900/20 hover:bg-yellow-800/30 hover:border-yellow-400/50 transition-all duration-200"
              >
                <Users className="h-4 w-4 mr-2" />
                View Existing {userType === "member" ? "Members" : "Staff"}
              </Button>
            )}
            
            {onChangeEmail && (
              <Button
                variant="outline"
                size="sm"
                onClick={onChangeEmail}
                className="text-yellow-300 border-yellow-500/30 bg-yellow-900/20 hover:bg-yellow-800/30 hover:border-yellow-400/50 transition-all duration-200"
              >
                <Mail className="h-4 w-4 mr-2" />
                Use Different Email
              </Button>
            )}
          </div>
          
          <div className="mt-3 flex items-start space-x-2 rounded-lg border border-yellow-500/20 bg-yellow-900/20 p-2">
            <i className="ri-lightbulb-line text-yellow-400 text-sm mt-0.5"></i>
            <p className="text-xs text-yellow-200/80">
              <span className="font-medium text-yellow-300">Tip:</span> Check if this person is already registered or use a different email address.
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
