"use client";

import { Component, ReactNode } from "react";
import { motion } from "framer-motion";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: any) => void;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class GymErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Gym Error Boundary caught an error:", error, errorInfo);
    
    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6"
        >
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-error-warning-line text-red-400 text-2xl"></i>
            </div>
            <h3 className="text-white font-bold text-lg mb-2">Something went wrong</h3>
            <p className="text-gray-400 mb-6">
              We encountered an unexpected error. Please try again or reload the page.
            </p>
            
            {/* Development error details */}
            {process.env.NODE_ENV === "development" && this.state.error && (
              <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 mb-6 text-left">
                <div className="text-red-400 font-medium text-sm mb-2">Error Details:</div>
                <div className="text-gray-300 text-xs font-mono break-all">
                  {this.state.error.message}
                </div>
                {this.state.error.stack && (
                  <details className="mt-2">
                    <summary className="text-gray-400 text-xs cursor-pointer hover:text-gray-300">
                      Stack Trace
                    </summary>
                    <pre className="text-gray-400 text-xs mt-2 whitespace-pre-wrap">
                      {this.state.error.stack}
                    </pre>
                  </details>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={this.handleRetry}
                className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-all duration-200"
              >
                <i className="ri-refresh-line mr-2"></i>
                Try Again
              </button>
              <button
                onClick={this.handleReload}
                className="px-4 py-2 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200"
              >
                <i className="ri-restart-line mr-2"></i>
                Reload Page
              </button>
            </div>
          </div>
        </motion.div>
      );
    }

    return this.props.children;
  }
}

// Functional component wrapper for easier use
export default function GymErrorBoundaryWrapper({ 
  children, 
  fallback,
  onError 
}: { 
  children: ReactNode; 
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: any) => void;
}) {
  return (
    <GymErrorBoundary fallback={fallback} onError={onError}>
      {children}
    </GymErrorBoundary>
  );
}
