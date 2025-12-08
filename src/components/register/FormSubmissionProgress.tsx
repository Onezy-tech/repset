"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

interface FormSubmissionProgressProps {
  isSubmitting: boolean;
  progress?: number;
  stage?: string;
  estimatedTime?: number;
  onCancel?: () => void;
}

interface ProgressStage {
  id: string;
  label: string;
  description: string;
  duration: number; // in milliseconds
  icon: string;
}

const SUBMISSION_STAGES: ProgressStage[] = [
  {
    id: "validation",
    label: "Validating",
    description: "Checking form data",
    duration: 500,
    icon: "ri-shield-check-line"
  },
  {
    id: "processing",
    label: "Processing",
    description: "Creating your gym profile",
    duration: 1500,
    icon: "ri-settings-3-line"
  },
  {
    id: "saving",
    label: "Saving",
    description: "Storing information securely",
    duration: 800,
    icon: "ri-database-2-line"
  },
  {
    id: "finalizing",
    label: "Finalizing",
    description: "Setting up your dashboard",
    duration: 700,
    icon: "ri-check-double-line"
  }
];

export default function FormSubmissionProgress({
  isSubmitting,
  progress,
  stage,
  estimatedTime,
  onCancel
}: FormSubmissionProgressProps) {
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [stageProgress, setStageProgress] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [smoothProgress, setSmoothProgress] = useState(0);

  // Reset when submission starts
  useEffect(() => {
    if (isSubmitting && !startTime) {
      setStartTime(Date.now());
      setCurrentStageIndex(0);
      setStageProgress(0);
      setElapsedTime(0);
      setSmoothProgress(0);
    } else if (!isSubmitting) {
      setStartTime(null);
      setCurrentStageIndex(0);
      setStageProgress(0);
      setElapsedTime(0);
      setSmoothProgress(0);
    }
  }, [isSubmitting, startTime]);

  // Update elapsed time and smooth progress
  useEffect(() => {
    if (!isSubmitting || !startTime) return;

    const interval = setInterval(() => {
      setElapsedTime(Date.now() - startTime);

      // Smooth progress interpolation when external progress is provided
      if (progress !== undefined) {
        setSmoothProgress(prev => {
          const diff = progress - prev;
          // Gradually move towards target progress
          if (Math.abs(diff) < 0.5) return progress;
          return prev + diff * 0.3; // Smooth interpolation factor
        });
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isSubmitting, startTime, progress]);

  // Auto-progress through stages if no external progress provided
  useEffect(() => {
    if (!isSubmitting) return;

    // If external progress is provided, sync stage index with progress
    if (progress !== undefined) {
      const calculatedStageIndex = Math.min(
        Math.floor((progress / 100) * SUBMISSION_STAGES.length),
        SUBMISSION_STAGES.length - 1
      );
      setCurrentStageIndex(calculatedStageIndex);
      return;
    }

    // Auto-progress when no external progress
    const currentStage = SUBMISSION_STAGES[currentStageIndex];
    if (!currentStage) return;

    const stageInterval = setInterval(() => {
      setStageProgress(prev => {
        const newProgress = prev + (100 / (currentStage.duration / 100));

        if (newProgress >= 100) {
          // Move to next stage
          if (currentStageIndex < SUBMISSION_STAGES.length - 1) {
            setCurrentStageIndex(prev => prev + 1);
            setStageProgress(0);
          }
          return 100;
        }

        return newProgress;
      });
    }, 100);

    return () => clearInterval(stageInterval);
  }, [isSubmitting, currentStageIndex, progress]);

  if (!isSubmitting) return null;

  const currentStage = SUBMISSION_STAGES[currentStageIndex] || SUBMISSION_STAGES[0];

  // Safety check - should never happen but TypeScript requires it
  if (!currentStage) return null;

  const totalProgress = progress !== undefined
    ? smoothProgress
    : ((currentStageIndex * 100) + stageProgress) / SUBMISSION_STAGES.length;

  const remainingTime = estimatedTime
    ? Math.max(0, estimatedTime - elapsedTime)
    : Math.max(0, 3500 - elapsedTime); // Default 3.5 seconds

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-gray-900 border border-gray-800 rounded-2xl p-8 w-full max-w-md"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className={`${currentStage.icon} text-2xl text-red-400 animate-pulse`} />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">
              {stage || currentStage.label}
            </h3>
            <p className="text-gray-400 text-sm">
              {currentStage.description}
            </p>
          </div>

          {/* Progress Bar */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">Progress</span>
              <span className="text-sm text-white font-medium">
                {Math.round(totalProgress)}%
              </span>
            </div>
            <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-red-500 to-red-400"
                initial={{ width: "0%" }}
                animate={{ width: `${totalProgress}%` }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              />
            </div>
          </div>

          {/* Stage Indicators */}
          <div className="flex justify-between mb-6">
            {SUBMISSION_STAGES.map((stageItem, index) => (
              <div
                key={stageItem.id}
                className={`flex flex-col items-center ${index <= currentStageIndex ? 'text-red-400' : 'text-gray-600'
                  }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs mb-1 transition-colors ${index < currentStageIndex
                    ? 'bg-red-500 text-white'
                    : index === currentStageIndex
                      ? 'bg-red-500/20 border-2 border-red-500'
                      : 'bg-gray-800 border border-gray-700'
                    }`}
                >
                  {index < currentStageIndex ? (
                    <i className="ri-check-line" />
                  ) : (
                    <i className={stageItem.icon.replace('-line', '')} />
                  )}
                </div>
                <span className="text-xs font-medium">{stageItem.label}</span>
              </div>
            ))}
          </div>

          {/* Time Information */}
          <div className="flex items-center justify-between text-sm mb-6">
            <div className="text-gray-400">
              <i className="ri-time-line mr-1" />
              Elapsed: {Math.round(elapsedTime / 1000)}s
            </div>
            <div className="text-gray-400">
              <i className="ri-timer-line mr-1" />
              ~{Math.round(remainingTime / 1000)}s remaining
            </div>
          </div>

          {/* Cancel Button (if provided) */}
          {onCancel && (
            <div className="text-center">
              <button
                onClick={onCancel}
                className="px-4 py-2 text-gray-400 hover:text-white text-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Loading Animation */}
          <div className="flex justify-center">
            <div className="flex space-x-1">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="w-2 h-2 bg-red-500 rounded-full"
                  animate={{
                    scale: [1, 1.2, 1],
                    opacity: [0.5, 1, 0.5]
                  }}
                  transition={{
                    duration: 1,
                    repeat: Infinity,
                    delay: i * 0.2
                  }}
                />
              ))}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}