"use client";

import { useNetworkStatus } from "@/components/ui/NetworkStatus";
import { RegistrationErrorHandler, createRetryableFunction } from "@/lib/errors/registration-error-handler";
import { MinimalGymData } from "@/lib/form-state-manager";
import { useRequestDeduplication } from "@/lib/request-deduplication";
import { motion } from "framer-motion";
import { useCallback, useState } from "react";
import { toast } from "sonner";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface RegistrationFormSubmissionProps {
  formData: MinimalGymData;
  onSubmit: (data: MinimalGymData) => Promise<void>;
  isSubmitting: boolean;
  disabled?: boolean;
  className?: string;
}

interface SubmissionState {
  isRetrying: boolean;
  retryCount: number;
  lastError: any;
  submissionId: string;
}

// ============================================================================
// REGISTRATION FORM SUBMISSION COMPONENT
// ============================================================================

export default function RegistrationFormSubmission({
  formData,
  onSubmit,
  isSubmitting,
  disabled = false,
  className = "",
}: RegistrationFormSubmissionProps) {
  const [submissionState, setSubmissionState] = useState<SubmissionState>({
    isRetrying: false,
    retryCount: 0,
    lastError: null,
    submissionId: "",
  });

  const { isOnline } = useNetworkStatus();
  const { mutation } = useRequestDeduplication();

  // Create retryable submission function
  const retryableSubmit = useCallback(
    createRetryableFunction(
      () => onSubmit(formData),
      {
        maxRetries: 3,
        baseDelay: 1000,
        maxDelay: 5000,
        backoffMultiplier: 2,
      }
    ),
    [formData, onSubmit]
  );

  const handleSubmit = useCallback(async (): Promise<void> => {
    // Check network connectivity first
    if (!isOnline) {
      toast.error("No internet connection. Please check your network and try again.", {
        duration: 5000,
      });
      return;
    }

    // Generate unique submission ID for tracking
    const submissionId = `submission_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

    setSubmissionState(prev => ({
      ...prev,
      submissionId,
      isRetrying: false,
      retryCount: 0,
      lastError: null,
    }));

    try {
      // Use request deduplication for form submission
      await mutation(
        `form-submission-${submissionId}`,
        retryableSubmit,
        formData
      );

      // Success - clear any previous errors
      setSubmissionState(prev => ({
        ...prev,
        lastError: null,
        retryCount: 0,
      }));

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Form submission failed:', error);

      setSubmissionState(prev => ({
        ...prev,
        lastError: error,
        retryCount: prev.retryCount + 1,
      }));

      // Handle the error with comprehensive error handling
      await RegistrationErrorHandler.handleSubmissionError(
        error,
        formData,
        () => Promise.resolve() // We'll handle retries separately
      );
    }
  }, [isOnline, mutation, retryableSubmit, formData]);

  const handleRetrySubmission = useCallback(async (): Promise<void> => {
    if (submissionState.retryCount >= 3) {
      toast.error("Maximum retry attempts reached. Please try again later.");
      return;
    }

    setSubmissionState(prev => ({
      ...prev,
      isRetrying: true,
    }));

    try {
      await new Promise(resolve => setTimeout(resolve, 1000)); // Brief delay
      await handleSubmit();
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Retry submission failed:', error);
    } finally {
      setSubmissionState(prev => ({
        ...prev,
        isRetrying: false,
      }));
    }
  }, [submissionState.retryCount, handleSubmit]);

  const isDisabled = disabled || isSubmitting || submissionState.isRetrying || !isOnline;
  const showRetryOption = submissionState.lastError && submissionState.retryCount < 3;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Network Status Warning */}
      {!isOnline && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3 bg-red-900/20 border border-red-700/30 rounded-lg"
        >
          <div className="flex items-center gap-2 text-red-400 text-sm">
            <i className="ri-wifi-off-line"></i>
            <span>No internet connection. Please check your network.</span>
          </div>
        </motion.div>
      )}

      {/* Retry Information */}
      {submissionState.retryCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3 bg-yellow-900/20 border border-yellow-700/30 rounded-lg"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-yellow-400 text-sm">
              <i className="ri-information-line"></i>
              <span>Retry attempt {submissionState.retryCount} of 3</span>
            </div>
            {showRetryOption && (
              <button
                onClick={handleRetrySubmission}
                disabled={submissionState.isRetrying}
                className="px-3 py-1 bg-yellow-600/20 hover:bg-yellow-600/30 border border-yellow-500/30 rounded text-yellow-400 text-xs transition-colors disabled:opacity-50"
              >
                {submissionState.isRetrying ? (
                  <>
                    <i className="ri-loader-4-line animate-spin mr-1"></i>
                    Retrying...
                  </>
                ) : (
                  <>
                    <i className="ri-refresh-line mr-1"></i>
                    Retry Now
                  </>
                )}
              </button>
            )}
          </div>
        </motion.div>
      )}

      {/* Main Submit Button */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="text-sm text-gray-400 flex items-center gap-2">
          <i className="ri-information-line"></i>
          <span>You can complete additional details from your dashboard later</span>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={isDisabled}
          className="px-8 py-4 rounded-xl bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-3 min-w-[200px] justify-center"
        >
          {isSubmitting || submissionState.isRetrying ? (
            <>
              <i className="ri-loader-4-line animate-spin text-lg"></i>
              <span>
                {submissionState.isRetrying ? "Retrying..." : "Registering..."}
              </span>
            </>
          ) : !isOnline ? (
            <>
              <i className="ri-wifi-off-line text-lg"></i>
              <span>No Connection</span>
            </>
          ) : (
            <>
              <i className="ri-building-line text-lg"></i>
              <span>Register Gym</span>
            </>
          )}
        </button>
      </div>

      {/* Submission Progress Indicator */}
      {(isSubmitting || submissionState.isRetrying) && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="w-full bg-gray-800 rounded-full h-1 overflow-hidden"
        >
          <motion.div
            className="h-full bg-gradient-to-r from-red-600 to-red-500"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 3, ease: "easeInOut" }}
          />
        </motion.div>
      )}

      {/* Error Recovery Options */}
      {submissionState.lastError && submissionState.retryCount >= 3 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-red-900/20 border border-red-700/30 rounded-lg"
        >
          <div className="text-center">
            <div className="text-red-400 font-medium mb-2">
              Unable to complete registration
            </div>
            <div className="text-red-300/80 text-sm mb-4">
              We've tried multiple times but couldn't complete your registration.
              Your form data is safely preserved.
            </div>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded text-red-400 text-sm transition-colors"
              >
                <i className="ri-restart-line mr-2"></i>
                Reload Page
              </button>
              <button
                onClick={() => {
                  const subject = encodeURIComponent("Gym Registration Issue");
                  const body = encodeURIComponent(
                    `I'm having trouble completing my gym registration. ` +
                    `Submission ID: ${submissionState.submissionId}\n\n` +
                    `Error: ${submissionState.lastError?.message || 'Unknown error'}\n` +
                    `Time: ${new Date().toISOString()}`
                  );
                  window.open(`mailto:support@repset.com?subject=${subject}&body=${body}`);
                }}
                className="px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 rounded text-blue-400 text-sm transition-colors"
              >
                <i className="ri-customer-service-line mr-2"></i>
                Contact Support
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}