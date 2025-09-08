/**
 * Section Completion Indicator Component
 * 
 * Shows completion status and progress for individual sections within the gym profile.
 * Used within existing section components to provide completion feedback.
 */

"use client";

import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import React from "react";

interface SectionCompletionIndicatorProps {
  sectionName: string;
  isCompleted: boolean;
  completionPercentage: number;
  priority?: "high" | "medium" | "low";
  showProgress?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SectionCompletionIndicator: React.FC<SectionCompletionIndicatorProps> = ({
  sectionName,
  isCompleted,
  completionPercentage,
  priority = "medium",
  showProgress = true,
  size = "md",
  className = "",
}) => {
  const sizeClasses = {
    sm: "text-xs",
    md: "text-sm", 
    lg: "text-base"
  };

  const iconSizes = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
    lg: "h-5 w-5"
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`flex items-center gap-2 ${className}`}
    >
      {/* Completion status icon */}
      {isCompleted ? (
        <CheckCircle2 className={`${iconSizes[size]} text-green-400`} />
      ) : (
        <AlertCircle className={`${iconSizes[size]} text-yellow-400`} />
      )}

      {/* Section name and status */}
      <div className="flex items-center gap-2">
        <span className={`${sizeClasses[size]} font-medium`}>
          {sectionName}
        </span>
        
        {/* Completion badge */}
        <Badge 
          variant={isCompleted ? "default" : "secondary"}
          className={`${size === "sm" ? "text-xs px-1.5 py-0.5" : "text-xs"}`}
        >
          {isCompleted ? "Complete" : `${Math.round(completionPercentage)}%`}
        </Badge>

        {/* Priority indicator */}
        {!isCompleted && priority === "high" && (
          <Badge 
            variant="outline" 
            className="text-xs border-red-500/30 text-red-400"
          >
            High Priority
          </Badge>
        )}
      </div>

      {/* Progress bar (optional) */}
      {showProgress && !isCompleted && (
        <div className="flex-1 min-w-[60px] max-w-[120px]">
          <Progress 
            value={completionPercentage} 
            className={size === "sm" ? "h-1" : "h-2"}
          />
        </div>
      )}
    </motion.div>
  );
};

export default SectionCompletionIndicator;