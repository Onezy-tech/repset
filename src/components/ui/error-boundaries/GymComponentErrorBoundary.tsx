"use client";

import { Component, ReactNode } from "react";
import { motion } from "framer-motion";

interface Props {
  children: ReactNode;
  componentName?: string;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: any) => void;
  onRetry?: () => void;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class GymComponentErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`${this.props.componentName || 'Gym Component'} Error:`, error, errorInfo);
    
    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
    
    // Call custom retry handler if provided
    if (this.props.onRetry) {
      this.props.onRetry();
    }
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
          className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center"
        >
          <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ri-error-warning-line text-red-400 text-xl"></i>
          </div>
          <h3 className="text-white font-bold mb-2">
            {this.props.componentName || 'Component'} Error
          </h3>
          <p className="text-gray-400 text-sm mb-4">
            This component encountered an error and couldn't load properly.
          </p>
          
          {/* Development error details */}
          {process.env.NODE_ENV === "development" && this.state.error && (
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-3 mb-4 text-left">
              <div className="text-red-400 font-medium text-xs mb-1">Error:</div>
              <div className="text-gray-300 text-xs font-mono break-all">
                {this.state.error.message}
              </div>
            </div>
          )}

          <button
            onClick={this.handleRetry}
            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-all duration-200 text-sm"
          >
            <i className="ri-refresh-line mr-2"></i>
            Try Again
          </button>
        </motion.div>
      );
    }

    return this.props.children;
  }
}

// Functional component wrapper for easier use
export default function GymComponentErrorBoundaryWrapper({ 
  children, 
  componentName,
  fallback,
  onError,
  onRetry
}: { 
  children: ReactNode; 
  componentName?: string;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: any) => void;
  onRetry?: () => void;
}) {
  return (
    <GymComponentErrorBoundary 
      componentName={componentName}
      fallback={fallback} 
      onError={onError}
      onRetry={onRetry}
    >
      {children}
    </GymComponentErrorBoundary>
  );
}
