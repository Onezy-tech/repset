"use client";

import { RegistrationErrorHandler } from "@/lib/errors/registration-error-handler";
import { FormStateManager, MinimalGymData } from "@/lib/form-state-manager";
import { motion } from "framer-motion";
import { Component, ReactNode } from "react";
import { toast } from "sonner";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: any) => void;
  formData?: MinimalGymData;
  onRetry?: () => void;
  onResetForm?: () => void;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: any;
  retryCount: number;
}

// ============================================================================
// REGISTRATION ERROR BOUNDARY COMPONENT
// ============================================================================

export class RegistrationErrorBoundary extends Component<Props, State> {
  private retryTimeoutId: NodeJS.Timeout | null = null;

  constructor(props: Props) {
    super(props);
    this.state = { 
      hasError: false, 
      retryCount: 0 
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Registration Error Boundary caught an error:", error, errorInfo);
    
    this.setState({
      error,
      errorInfo,
    });

    // Store error for debugging
    RegistrationErrorHandler.storeError(
      RegistrationErrorHandler.categorizeError(error)
    );

    // Preserve form data if available
    if (this.props.formData) {
      FormStateManager.saveFormData(this.props.formData);
      toast.info("Your form data has been preserved.", { duration: 3000 });
    }
    
    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Show user-friendly error notification
    const registrationError = RegistrationErrorHandler.categorizeError(error);
    toast.error(registrationError.userMessage, {
      duration: 5000,
      description: "Don't worry, your form data is safe.",
    });
  }

  componentWillUnmount() {
    if (this.retryTimeoutId) {
      clearTimeout(this.retryTimeoutId);
    }
  }

  handleRetry = () => {
    const newRetryCount = this.state.retryCount + 1;
    
    // Limit retry attempts
    if (newRetryCount > 3) {
      toast.error("Too many retry attempts. Please reload the page or contact support.");
      return;
    }

    this.setState({ 
      hasError: false, 
      error: undefined, 
      errorInfo: undefined,
      retryCount: newRetryCount 
    });

    // Call custom retry handler if provided
    if (this.props.onRetry) {
      this.props.onRetry();
    }

    toast.success("Retrying...", { duration: 2000 });
  };

  handleReload = () => {
    // Preserve form data before reload
    if (this.props.formData) {
      FormStateManager.saveFormData(this.props.formData);
    }
    
    window.location.reload();
  };

  handleResetForm = () => {
    // Clear form data and reset error state
    FormStateManager.clearFormData();
    
    this.setState({ 
      hasError: false, 
      error: undefined, 
      errorInfo: undefined,
      retryCount: 0 
    });

    // Call custom reset handler if provided
    if (this.props.onResetForm) {
      this.props.onResetForm();
    }

    toast.success("Form has been reset.", { duration: 2000 });
  };

  handleContactSupport = () => {
    const errorDetails = {
      error: this.state.error?.message,
      stack: this.state.error?.stack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
    };

    const subject = encodeURIComponent("Gym Registration Error Report");
    const body = encodeURIComponent(
      `I encountered an error during gym registration:\n\n` +
      `Error: ${errorDetails.error}\n` +
      `Time: ${errorDetails.timestamp}\n` +
      `Page: ${errorDetails.url}\n\n` +
      `Please help me resolve this issue.`
    );

    window.open(`mailto:support@repset.com?subject=${subject}&body=${body}`);
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default registration error UI
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900/90 via-gray-900/80 to-gray-900/60 p-6"
        >
          <div className="max-w-lg w-full">
            <div className="bg-black/40 backdrop-blur-xl border border-gray-800/60 rounded-3xl p-8 shadow-2xl shadow-black/50">
              {/* Error Icon */}
              <div className="text-center mb-6">
                <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="ri-error-warning-line text-red-400 text-3xl"></i>
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">
                  Registration Error
                </h2>
                <p className="text-gray-400">
                  We encountered an issue during your gym registration
                </p>
              </div>

              {/* Error Details (Development Only) */}
              {process.env.NODE_ENV === "development" && this.state.error && (
                <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 mb-6">
                  <div className="text-red-400 font-medium text-sm mb-2 flex items-center gap-2">
                    <i className="ri-bug-line"></i>
                    Development Error Details:
                  </div>
                  <div className="text-gray-300 text-xs font-mono break-all mb-2">
                    {this.state.error.message}
                  </div>
                  {this.state.error.stack && (
                    <details className="mt-2">
                      <summary className="text-gray-400 text-xs cursor-pointer hover:text-gray-300">
                        Stack Trace
                      </summary>
                      <pre className="text-gray-400 text-xs mt-2 whitespace-pre-wrap max-h-32 overflow-auto">
                        {this.state.error.stack}
                      </pre>
                    </details>
                  )}
                </div>
              )}

              {/* Form Data Preservation Notice */}
              {this.props.formData && (
                <div className="bg-blue-900/20 border border-blue-700/30 rounded-xl p-4 mb-6">
                  <div className="flex items-center gap-2 text-blue-400 text-sm">
                    <i className="ri-shield-check-line"></i>
                    <span>Your form data has been safely preserved</span>
                  </div>
                </div>
              )}

              {/* Retry Count Warning */}
              {this.state.retryCount > 0 && (
                <div className="bg-yellow-900/20 border border-yellow-700/30 rounded-xl p-4 mb-6">
                  <div className="flex items-center gap-2 text-yellow-400 text-sm">
                    <i className="ri-information-line"></i>
                    <span>Retry attempt {this.state.retryCount} of 3</span>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3">
                {/* Primary Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={this.handleRetry}
                    disabled={this.state.retryCount >= 3}
                    className="px-4 py-3 bg-red-500/20 hover:bg-red-500/30 disabled:bg-gray-700/20 disabled:text-gray-500 text-red-400 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 disabled:cursor-not-allowed"
                  >
                    <i className="ri-refresh-line"></i>
                    {this.state.retryCount >= 3 ? "Max Retries" : "Try Again"}
                  </button>
                  
                  <button
                    onClick={this.handleReload}
                    className="px-4 py-3 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
                  >
                    <i className="ri-restart-line"></i>
                    Reload Page
                  </button>
                </div>

                {/* Secondary Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={this.handleResetForm}
                    className="px-4 py-2 bg-gray-800/50 hover:bg-gray-800 text-gray-400 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 text-sm"
                  >
                    <i className="ri-delete-bin-line"></i>
                    Reset Form
                  </button>
                  
                  <button
                    onClick={this.handleContactSupport}
                    className="px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 text-sm"
                  >
                    <i className="ri-customer-service-line"></i>
                    Contact Support
                  </button>
                </div>
              </div>

              {/* Help Text */}
              <div className="mt-6 text-center">
                <p className="text-xs text-gray-500">
                  If this problem persists, please contact our support team.
                  <br />
                  Your form data is preserved and can be restored.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      );
    }

    return this.props.children;
  }
}

// ============================================================================
// FUNCTIONAL WRAPPER COMPONENT
// ============================================================================

export default function RegistrationErrorBoundaryWrapper({ 
  children, 
  fallback,
  onError,
  formData,
  onRetry,
  onResetForm,
}: { 
  children: ReactNode; 
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: any) => void;
  formData?: MinimalGymData;
  onRetry?: () => void;
  onResetForm?: () => void;
}) {
  return (
    <RegistrationErrorBoundary 
      fallback={fallback} 
      onError={onError}
      formData={formData}
      onRetry={onRetry}
      onResetForm={onResetForm}
    >
      {children}
    </RegistrationErrorBoundary>
  );
}

// ============================================================================
// UTILITY HOOKS
// ============================================================================

/**
 * Hook for handling registration errors in functional components
 */
export function useRegistrationErrorHandler(formData?: MinimalGymData) {
  const handleError = async (error: any, retryCallback?: () => Promise<void>) => {
    await RegistrationErrorHandler.handleSubmissionError(
      error,
      formData || {} as MinimalGymData,
      retryCallback
    );
  };

  const clearErrors = () => {
    RegistrationErrorHandler.clearStoredErrors();
  };

  const getStoredErrors = () => {
    return RegistrationErrorHandler.getStoredErrors();
  };

  return {
    handleError,
    clearErrors,
    getStoredErrors,
  };
}
