/**
 * Registration Error Handler
 * 
 * Comprehensive error handling utilities for the streamlined gym registration flow.
 * Provides network error handling, retry mechanisms, and user-friendly error messages.
 */

import { toast } from "sonner";
import { AuthFlowHandler } from "../auth-flow-handler";
import { FormStateManager, MinimalGymData } from "../form-state-manager";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface RegistrationError {
  type: 'NETWORK' | 'VALIDATION' | 'AUTH' | 'SERVER' | 'UNKNOWN';
  code?: string;
  message: string;
  userMessage: string;
  retryable: boolean;
  retryCount?: number;
  timestamp: number;
}

export interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

export interface NetworkErrorContext {
  url?: string;
  method?: string;
  status?: number;
  statusText?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 10000,
  backoffMultiplier: 2,
};

const ERROR_STORAGE_KEY = 'gym_registration_errors';
const NETWORK_CHECK_URL = '/api/health'; // Use internal health check endpoint

// ============================================================================
// REGISTRATION ERROR HANDLER CLASS
// ============================================================================

export class RegistrationErrorHandler {
  private static retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG;

  /**
   * Handle registration form submission errors
   */
  static async handleSubmissionError(
    error: any,
    formData: MinimalGymData,
    retryCallback?: () => Promise<void>
  ): Promise<void> {
    const registrationError = this.categorizeError(error);

    // Store error for analytics/debugging
    this.storeError(registrationError);

    // Handle different error types
    switch (registrationError.type) {
      case 'AUTH':
        await this.handleAuthError(error, formData);
        break;

      case 'NETWORK':
        await this.handleNetworkError(registrationError, retryCallback);
        break;

      case 'VALIDATION':
        this.handleValidationError(registrationError);
        break;

      case 'SERVER':
        await this.handleServerError(registrationError, retryCallback);
        break;

      default:
        this.handleUnknownError(registrationError, retryCallback);
    }
  }

  /**
   * Handle network errors with retry mechanism
   */
  static async handleNetworkError(
    error: RegistrationError,
    retryCallback?: () => Promise<void>
  ): Promise<void> {
    const isOnline = await this.checkNetworkConnectivity();

    if (!isOnline) {
      toast.error(
        "You appear to be offline. Please check your internet connection and try again.",
        {
          duration: 5000,
          action: retryCallback ? {
            label: "Retry",
            onClick: retryCallback,
          } : undefined,
        }
      );
      return;
    }

    if (error.retryable && retryCallback) {
      const retryCount = (error.retryCount || 0) + 1;

      if (retryCount <= this.retryConfig.maxRetries) {
        const delay = this.calculateRetryDelay(retryCount);

        toast.error(
          `Network error occurred. Retrying in ${Math.ceil(delay / 1000)} seconds... (${retryCount}/${this.retryConfig.maxRetries})`,
          {
            duration: delay,
          }
        );

        setTimeout(async () => {
          try {
            await retryCallback();
          } catch (retryError) {
            const updatedError = { ...error, retryCount };
            await this.handleNetworkError(updatedError, retryCallback);
          }
        }, delay);
      } else {
        toast.error(
          "Unable to connect after multiple attempts. Please try again later or contact support if the problem persists.",
          {
            duration: 8000,
            action: {
              label: "Try Again",
              onClick: retryCallback,
            },
          }
        );
      }
    } else {
      toast.error(error.userMessage, {
        duration: 5000,
        action: retryCallback ? {
          label: "Try Again",
          onClick: retryCallback,
        } : undefined,
      });
    }
  }

  /**
   * Handle authentication errors
   */
  static async handleAuthError(error: any, formData: MinimalGymData): Promise<void> {
    try {
      toast.info("Please sign in to register your gym. Your form data will be preserved.", {
        duration: 4000,
      });

      // Use AuthFlowHandler for proper auth flow management
      await AuthFlowHandler.preserveAndRedirectToAuth(formData, {
        returnUrl: window.location.pathname,
      });
    } catch (authError) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to initiate auth flow:', authError);

      // Fallback to manual preservation and redirect
      FormStateManager.preserveForAuth(formData);

      toast.error(
        "Authentication required. Redirecting to sign in page...",
        { duration: 3000 }
      );

      setTimeout(() => {
        window.location.href = "/sign-in";
      }, 2000);
    }
  }

  /**
   * Handle validation errors
   */
  static handleValidationError(error: RegistrationError): void {
    toast.error(error.userMessage, {
      duration: 4000,
      description: "Please check your form data and try again.",
    });
  }

  /**
   * Handle server errors
   */
  static async handleServerError(
    error: RegistrationError,
    retryCallback?: () => Promise<void>
  ): Promise<void> {
    if (error.retryable && retryCallback) {
      toast.error(error.userMessage, {
        duration: 5000,
        action: {
          label: "Retry",
          onClick: retryCallback,
        },
      });
    } else {
      toast.error(error.userMessage, {
        duration: 6000,
        description: "If this problem persists, please contact support.",
      });
    }
  }

  /**
   * Handle unknown errors
   */
  static handleUnknownError(
    error: RegistrationError,
    retryCallback?: () => Promise<void>
  ): void {
    toast.error(error.userMessage, {
      duration: 5000,
      description: "An unexpected error occurred. Please try again.",
      action: retryCallback ? {
        label: "Try Again",
        onClick: retryCallback,
      } : undefined,
    });
  }

  /**
   * Check network connectivity
   */
  static async checkNetworkConnectivity(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(NETWORK_CHECK_URL, {
        method: 'HEAD',
        mode: 'no-cors',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Categorize error into specific types
   */
  static categorizeError(error: any): RegistrationError {
    const timestamp = Date.now();

    // Network errors
    if (this.isNetworkError(error)) {
      return {
        type: 'NETWORK',
        code: error.code || 'NETWORK_ERROR',
        message: error.message || 'Network error occurred',
        userMessage: 'Connection error. Please check your internet and try again.',
        retryable: true,
        timestamp,
      };
    }

    // Authentication errors
    if (this.isAuthError(error)) {
      return {
        type: 'AUTH',
        code: error.code || 'UNAUTHORIZED',
        message: error.message || 'Authentication required',
        userMessage: 'Please sign in to register your gym.',
        retryable: false,
        timestamp,
      };
    }

    // Validation errors
    if (this.isValidationError(error)) {
      return {
        type: 'VALIDATION',
        code: error.code || 'VALIDATION_ERROR',
        message: error.message || 'Validation failed',
        userMessage: this.getValidationErrorMessage(error),
        retryable: false,
        timestamp,
      };
    }

    // Server errors
    if (this.isServerError(error)) {
      return {
        type: 'SERVER',
        code: error.code || 'SERVER_ERROR',
        message: error.message || 'Server error occurred',
        userMessage: 'Server error occurred. Please try again in a moment.',
        retryable: true,
        timestamp,
      };
    }

    // Unknown errors
    return {
      type: 'UNKNOWN',
      code: error.code || 'UNKNOWN_ERROR',
      message: error.message || 'Unknown error occurred',
      userMessage: 'An unexpected error occurred. Please try again.',
      retryable: true,
      timestamp,
    };
  }

  /**
   * Calculate retry delay with exponential backoff
   */
  static calculateRetryDelay(retryCount: number): number {
    const delay = this.retryConfig.baseDelay * Math.pow(this.retryConfig.backoffMultiplier, retryCount - 1);
    return Math.min(delay, this.retryConfig.maxDelay);
  }

  /**
   * Store error for debugging/analytics
   */
  static storeError(error: RegistrationError): void {
    try {
      const errors = this.getStoredErrors();
      errors.push(error);

      // Keep only last 10 errors
      const recentErrors = errors.slice(-10);

      sessionStorage.setItem(ERROR_STORAGE_KEY, JSON.stringify(recentErrors));
    } catch (storageError) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to store error:', storageError);
    }
  }

  /**
   * Get stored errors for debugging
   */
  static getStoredErrors(): RegistrationError[] {
    try {
      const stored = sessionStorage.getItem(ERROR_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  /**
   * Clear stored errors
   */
  static clearStoredErrors(): void {
    try {
      sessionStorage.removeItem(ERROR_STORAGE_KEY);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to clear stored errors:', error);
    }
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  private static isNetworkError(error: any): boolean {
    if (!error) return false;

    const message = error.message?.toLowerCase() || '';
    const code = error.code?.toLowerCase() || '';

    return (
      message.includes('network') ||
      message.includes('fetch') ||
      message.includes('connection') ||
      message.includes('timeout') ||
      code.includes('network') ||
      error.name === 'NetworkError' ||
      error.name === 'TypeError' && message.includes('fetch')
    );
  }

  private static isAuthError(error: any): boolean {
    if (!error) return false;

    const message = error.message?.toLowerCase() || '';
    const code = error.code?.toLowerCase() || '';

    return (
      message.includes('unauthorized') ||
      message.includes('authentication') ||
      message.includes('auth') ||
      code.includes('unauthorized') ||
      code.includes('auth') ||
      error.status === 401
    );
  }

  private static isValidationError(error: any): boolean {
    if (!error) return false;

    const message = error.message?.toLowerCase() || '';
    const code = error.code?.toLowerCase() || '';

    return (
      message.includes('validation') ||
      message.includes('invalid') ||
      message.includes('required') ||
      code.includes('validation') ||
      code.includes('bad_request') ||
      error.status === 400
    );
  }

  private static isServerError(error: any): boolean {
    if (!error) return false;

    const status = error.status || 0;
    return status >= 500 && status < 600;
  }

  private static getValidationErrorMessage(error: any): string {
    const message = error.message || '';

    // Common validation error patterns
    if (message.includes('email')) {
      return 'Please enter a valid email address.';
    }
    if (message.includes('phone')) {
      return 'Please enter a valid phone number.';
    }
    if (message.includes('name')) {
      return 'Please enter a valid gym name.';
    }
    if (message.includes('address')) {
      return 'Please enter a complete address.';
    }
    if (message.includes('coordinates')) {
      return 'Please select your location on the map.';
    }

    return 'Please check your form data and try again.';
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Create a retry function with error handling
 */
export function createRetryableFunction<T>(
  fn: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): () => Promise<T> {
  const retryConfig = { ...DEFAULT_RETRY_CONFIG, ...config };

  return async (): Promise<T> => {
    let lastError: any;

    for (let attempt = 1; attempt <= retryConfig.maxRetries + 1; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;

        if (attempt <= retryConfig.maxRetries) {
          const delay = retryConfig.baseDelay * Math.pow(retryConfig.backoffMultiplier, attempt - 1);
          const actualDelay = Math.min(delay, retryConfig.maxDelay);

          await new Promise(resolve => setTimeout(resolve, actualDelay));
        }
      }
    }

    throw lastError;
  };
}

/**
 * Wrap a function with comprehensive error handling
 */
export function withErrorHandling<T extends any[], R>(
  fn: (...args: T) => Promise<R>,
  formData?: MinimalGymData
) {
  return async (...args: T): Promise<R> => {
    try {
      return await fn(...args);
    } catch (error) {
      if (formData) {
        await RegistrationErrorHandler.handleSubmissionError(
          error,
          formData,
          async () => {
            await fn(...args);
          }
        );
      } else {
        const registrationError = RegistrationErrorHandler.categorizeError(error);
        toast.error(registrationError.userMessage);
      }
      throw error;
    }
  };
}
