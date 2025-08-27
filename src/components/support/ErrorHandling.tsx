"use client";

import { Component, ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw, Home, MessageCircle } from "lucide-react";
import Link from "next/link";

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: any;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: any) => void;
}

export class SupportErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error("Support Error Boundary caught an error:", error, errorInfo);
    
    // Log error to monitoring service
    this.logErrorToService(error, errorInfo);
    
    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    this.setState({
      hasError: true,
      error,
      errorInfo,
    });
  }

  private logErrorToService(error: Error, errorInfo: any) {
    // TODO: Integrate with error monitoring service (e.g., Sentry)
    const errorData = {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
    };

    // For now, just log to console
    console.error("Error logged:", errorData);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <CardTitle className="text-red-900">Something went wrong</CardTitle>
              <CardDescription>
                We encountered an error in the support system. Please try again or contact support if the problem persists.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {process.env.NODE_ENV === "development" && this.state.error && (
                <div className="p-3 bg-gray-100 rounded-md">
                  <p className="text-sm font-medium text-gray-900 mb-1">Error Details:</p>
                  <p className="text-xs text-gray-600 font-mono">{this.state.error.message}</p>
                </div>
              )}
              
              <div className="flex flex-col gap-2">
                <Button onClick={this.handleRetry} className="w-full">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Try Again
                </Button>
                
                <Button onClick={this.handleReload} variant="outline" className="w-full">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Reload Page
                </Button>
                
                <Link href="/" className="w-full">
                  <Button variant="ghost" className="w-full">
                    <Home className="w-4 h-4 mr-2" />
                    Go Home
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

// Specific error components for different scenarios
export function TicketNotFoundError({ ticketId, onRetry }: { ticketId: string; onRetry?: () => void }) {
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center">
          <MessageCircle className="w-6 h-6 text-yellow-600" />
        </div>
        <CardTitle>Ticket Not Found</CardTitle>
        <CardDescription>
          The ticket "{ticketId}" could not be found or you don't have permission to access it.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-2">
          {onRetry && (
            <Button onClick={onRetry} className="w-full">
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          )}
          
          <Link href="/support" className="w-full">
            <Button variant="outline" className="w-full">
              <MessageCircle className="w-4 h-4 mr-2" />
              View All Tickets
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export function ConnectionError({ onRetry }: { onRetry?: () => void }) {
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6 text-red-600" />
        </div>
        <CardTitle>Connection Error</CardTitle>
        <CardDescription>
          Unable to connect to the support system. Please check your internet connection and try again.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-2">
          {onRetry && (
            <Button onClick={onRetry} className="w-full">
              <RefreshCw className="w-4 h-4 mr-2" />
              Retry Connection
            </Button>
          )}
          
          <Button onClick={() => window.location.reload()} variant="outline" className="w-full">
            <RefreshCw className="w-4 h-4 mr-2" />
            Reload Page
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function PermissionError({ message, dashboardContext }: { message?: string; dashboardContext?: string }) {
  const defaultMessage = `You don't have permission to access this ${dashboardContext || 'support'} feature.`;
  
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6 text-orange-600" />
        </div>
        <CardTitle>Access Denied</CardTitle>
        <CardDescription>
          {message || defaultMessage}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-2">
          <Link href="/" className="w-full">
            <Button className="w-full">
              <Home className="w-4 h-4 mr-2" />
              Go to Dashboard
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

// Hook for handling async errors
export function useErrorHandler() {
  const handleError = (error: any, context?: string) => {
    console.error(`Error in ${context || 'component'}:`, error);
    
    // Log to monitoring service
    const errorData = {
      message: error.message || 'Unknown error',
      stack: error.stack,
      context,
      timestamp: new Date().toISOString(),
      url: window.location.href,
    };
    
    // TODO: Send to error monitoring service
    console.error("Error logged:", errorData);
  };

  const handleAsyncError = async (asyncFn: () => Promise<any>, context?: string) => {
    try {
      return await asyncFn();
    } catch (error) {
      handleError(error, context);
      throw error; // Re-throw so component can handle it
    }
  };

  return {
    handleError,
    handleAsyncError,
  };
}

// Retry logic hook
export function useRetry(maxAttempts: number = 3, delay: number = 1000) {
  /**
   * Retry a promise-returning function with exponential backoff.
   * Throws the last error if all attempts fail.
   * Handles both Error and non-Error exceptions.
   */
  let cancelled = false;
  const cancel = () => { cancelled = true; };

  const retry = async <T,>(fn: () => Promise<T>): Promise<T> => {
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (cancelled) throw new Error('Retry cancelled');
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        if (attempt === maxAttempts) {
          if (error instanceof Error) throw error;
          throw new Error(typeof error === 'string' ? error : 'Unknown error');
        }
        const base = delay * Math.pow(2, attempt - 1);
        const jitter = Math.floor(Math.random() * (base / 2));
        const waitTime = base + jitter;
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
    if (lastError instanceof Error) throw lastError;
    throw new Error('Unknown error in retry');
  };

  return { retry, cancel };
}