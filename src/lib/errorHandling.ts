export interface ErrorInfo {
  type: 'network' | 'auth' | 'permission' | 'validation' | 'server' | 'unknown';
  message: string;
  userMessage: string;
  canRetry: boolean;
  suggestedAction?: string;
}

export function categorizeError(error: any): ErrorInfo {
  // Handle tRPC errors
  if (error?.data?.httpStatus) {
    const status = error.data.httpStatus;
    
    switch (status) {
      case 401:
        return {
          type: 'auth',
          message: error.message || 'Unauthorized',
          userMessage: "You're not logged in or your session has expired.",
          canRetry: false,
          suggestedAction: 'Please log in again'
        };
        
      case 403:
        return {
          type: 'permission',
          message: error.message || 'Forbidden',
          userMessage: "You don't have permission to access this resource.",
          canRetry: false,
          suggestedAction: 'Contact your administrator for access'
        };
        
      case 404:
        return {
          type: 'validation',
          message: error.message || 'Not Found',
          userMessage: "The requested resource could not be found.",
          canRetry: false,
          suggestedAction: 'Check if the resource still exists'
        };
        
      case 429:
        return {
          type: 'server',
          message: error.message || 'Too Many Requests',
          userMessage: "Too many requests. Please wait a moment before trying again.",
          canRetry: true,
          suggestedAction: 'Wait a few seconds and retry'
        };
        
      case 500:
      case 502:
      case 503:
      case 504:
        return {
          type: 'server',
          message: error.message || 'Server Error',
          userMessage: "Server error. Our team has been notified and is working on a fix.",
          canRetry: true,
          suggestedAction: 'Try again in a few minutes'
        };
        
      default:
        return {
          type: 'server',
          message: error.message || 'HTTP Error',
          userMessage: `Server returned an error (${status}). Please try again.`,
          canRetry: status >= 500,
          suggestedAction: status >= 500 ? 'Try again later' : 'Contact support if this persists'
        };
    }
  }
  
  // Handle network errors
  if (error?.message?.includes('fetch') || error?.message?.includes('network')) {
    return {
      type: 'network',
      message: error.message || 'Network Error',
      userMessage: "Network connection error. Please check your internet connection.",
      canRetry: true,
      suggestedAction: 'Check your internet connection and try again'
    };
  }
  
  // Handle validation errors
  if (error?.message?.includes('validation') || error?.message?.includes('invalid')) {
    return {
      type: 'validation',
      message: error.message || 'Validation Error',
      userMessage: "The provided data is invalid.",
      canRetry: false,
      suggestedAction: 'Please check your input and try again'
    };
  }
  
  // Default unknown error
  return {
    type: 'unknown',
    message: error?.message || 'Unknown Error',
    userMessage: "An unexpected error occurred. Please try again.",
    canRetry: true,
    suggestedAction: 'Try again or contact support if the problem persists'
  };
}

export function shouldRetryError(error: any): boolean {
  const errorInfo = categorizeError(error);
  return errorInfo.canRetry;
}

export function getRetryDelay(attemptIndex: number, baseDelay: number = 1000, maxDelay: number = 30000): number {
  return Math.min(baseDelay * Math.pow(2, attemptIndex), maxDelay);
}

export function logError(error: any, context?: string) {
  const errorInfo = categorizeError(error);
  
  process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`[${errorInfo.type.toUpperCase()}] ${context || 'Error'}:`, {
    message: errorInfo.message,
    userMessage: errorInfo.userMessage,
    canRetry: errorInfo.canRetry,
    originalError: error,
    timestamp: new Date().toISOString()
  });
  
  // In production, you might want to send this to an error tracking service
  if (process.env.NODE_ENV === 'production') {
    // Example: Sentry.captureException(error, { extra: { context, errorInfo } });
  }
}