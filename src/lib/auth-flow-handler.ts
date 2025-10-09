/**
 * Authentication Flow Handler for Streamlined Gym Registration
 * 
 * This module handles the preservation of form data during authentication flows,
 * manages redirects, and provides error recovery mechanisms.
 */

import { FormStateManager, MinimalGymData } from './form-state-manager';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface AuthFlowState {
  isAuthRequired: boolean;
  hasPreservedData: boolean;
  returnUrl: string | null;
  error: AuthFlowError | null;
}

export interface AuthFlowError {
  type: 'AUTH_FAILED' | 'NETWORK_ERROR' | 'SESSION_EXPIRED' | 'UNKNOWN';
  message: string;
  retryable: boolean;
  timestamp: number;
}

export interface AuthRedirectOptions {
  returnUrl?: string;
  preserveFormData?: boolean;
  errorMessage?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const AUTH_ERROR_STORAGE_KEY = 'gym_registration_auth_error';
const AUTH_RETURN_URL_KEY = 'gym_registration_return_url';
const MAX_RETRY_ATTEMPTS = 3;
const RETRY_DELAY_MS = 1000;

// ============================================================================
// AUTH FLOW HANDLER CLASS
// ============================================================================

export class AuthFlowHandler {
  /**
   * Preserve form data and redirect to authentication
   */
  static async preserveAndRedirectToAuth(
    formData: MinimalGymData,
    options: AuthRedirectOptions = {}
  ): Promise<void> {
    try {
      // Preserve form data for restoration after auth
      FormStateManager.preserveForAuth(formData);
      
      // Store return URL
      const returnUrl = options.returnUrl || window.location.pathname;
      AuthFlowHandler.setReturnUrl(returnUrl);
      
      // Clear any previous auth errors
      AuthFlowHandler.clearAuthError();
      
      // Redirect to sign-in page
      const signInUrl = '/sign-in';
      const redirectUrl = options.returnUrl 
        ? `${signInUrl}?redirect_url=${encodeURIComponent(options.returnUrl)}`
        : signInUrl;
        
      window.location.href = redirectUrl;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to preserve data and redirect to auth:', error);
      throw new Error('Failed to initiate authentication flow');
    }
  }

  /**
   * Handle successful authentication and restore form data
   */
  static handleAuthSuccess(): MinimalGymData | null {
    try {
      // Clear any auth errors
      AuthFlowHandler.clearAuthError();
      
      // Restore preserved form data
      const restoredData = FormStateManager.restoreAfterAuth();
      
      // Clear return URL as it's no longer needed
      AuthFlowHandler.clearReturnUrl();
      
      return restoredData;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to handle auth success:', error);
      return null;
    }
  }

  /**
   * Handle authentication failure with error recovery
   */
  static handleAuthFailure(error: any, formData?: MinimalGymData): void {
    try {
      // Preserve form data if provided
      if (formData) {
        FormStateManager.preserveForAuth(formData);
      }
      
      // Create auth error object
      const authError: AuthFlowError = {
        type: AuthFlowHandler.categorizeAuthError(error),
        message: AuthFlowHandler.getErrorMessage(error),
        retryable: AuthFlowHandler.isRetryableError(error),
        timestamp: Date.now(),
      };
      
      // Store auth error for display
      AuthFlowHandler.setAuthError(authError);
      
    } catch (handlingError) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to handle auth failure:', handlingError);
    }
  }

  /**
   * Check if user should be redirected after authentication
   */
  static shouldRedirectAfterAuth(): boolean {
    const returnUrl = AuthFlowHandler.getReturnUrl();
    const hasPreservedData = FormStateManager.hasPreservedData();
    
    return !!(returnUrl && hasPreservedData);
  }

  /**
   * Get the URL to redirect to after successful authentication
   */
  static getPostAuthRedirectUrl(): string | null {
    return AuthFlowHandler.getReturnUrl();
  }

  /**
   * Get current authentication flow state
   */
  static getAuthFlowState(): AuthFlowState {
    return {
      isAuthRequired: false, // This would be determined by the calling component
      hasPreservedData: FormStateManager.hasPreservedData(),
      returnUrl: AuthFlowHandler.getReturnUrl(),
      error: AuthFlowHandler.getAuthError(),
    };
  }

  /**
   * Retry authentication flow with exponential backoff
   */
  static async retryAuthFlow(
    formData: MinimalGymData,
    attempt: number = 1
  ): Promise<void> {
    if (attempt > MAX_RETRY_ATTEMPTS) {
      throw new Error('Maximum retry attempts exceeded');
    }

    try {
      // Wait before retry (exponential backoff)
      if (attempt > 1) {
        await new Promise(resolve => 
          setTimeout(resolve, RETRY_DELAY_MS * Math.pow(2, attempt - 1))
        );
      }

      await AuthFlowHandler.preserveAndRedirectToAuth(formData);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Auth flow retry attempt ${attempt} failed:`, error);
      
      if (attempt < MAX_RETRY_ATTEMPTS) {
        return AuthFlowHandler.retryAuthFlow(formData, attempt + 1);
      } else {
        throw error;
      }
    }
  }

  /**
   * Clean up auth flow state
   */
  static cleanup(): void {
    AuthFlowHandler.clearAuthError();
    AuthFlowHandler.clearReturnUrl();
    FormStateManager.clearFormData();
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  /**
   * Set return URL in session storage
   */
  private static setReturnUrl(url: string): void {
    try {
      sessionStorage.setItem(AUTH_RETURN_URL_KEY, url);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to set return URL:', error);
    }
  }

  /**
   * Get return URL from session storage
   */
  private static getReturnUrl(): string | null {
    try {
      return sessionStorage.getItem(AUTH_RETURN_URL_KEY);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get return URL:', error);
      return null;
    }
  }

  /**
   * Clear return URL from session storage
   */
  private static clearReturnUrl(): void {
    try {
      sessionStorage.removeItem(AUTH_RETURN_URL_KEY);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to clear return URL:', error);
    }
  }

  /**
   * Set authentication error in session storage
   */
  private static setAuthError(error: AuthFlowError): void {
    try {
      sessionStorage.setItem(AUTH_ERROR_STORAGE_KEY, JSON.stringify(error));
    } catch (storageError) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to store auth error:', storageError);
    }
  }

  /**
   * Get authentication error from session storage
   */
  private static getAuthError(): AuthFlowError | null {
    try {
      const stored = sessionStorage.getItem(AUTH_ERROR_STORAGE_KEY);
      if (!stored) return null;

      const error: AuthFlowError = JSON.parse(stored);
      
      // Check if error is too old (older than 1 hour)
      if (Date.now() - error.timestamp > 60 * 60 * 1000) {
        AuthFlowHandler.clearAuthError();
        return null;
      }

      return error;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get auth error:', error);
      return null;
    }
  }

  /**
   * Clear authentication error from session storage
   */
  private static clearAuthError(): void {
    try {
      sessionStorage.removeItem(AUTH_ERROR_STORAGE_KEY);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to clear auth error:', error);
    }
  }

  /**
   * Categorize authentication error type
   */
  private static categorizeAuthError(error: any): AuthFlowError['type'] {
    if (!error) return 'UNKNOWN';

    const errorMessage = error.message?.toLowerCase() || '';
    const errorCode = error.code?.toLowerCase() || '';

    if (errorMessage.includes('unauthorized') || errorCode.includes('auth')) {
      return 'AUTH_FAILED';
    }

    if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
      return 'NETWORK_ERROR';
    }

    if (errorMessage.includes('session') || errorMessage.includes('expired')) {
      return 'SESSION_EXPIRED';
    }

    return 'UNKNOWN';
  }

  /**
   * Get user-friendly error message
   */
  private static getErrorMessage(error: any): string {
    if (!error) return 'An unknown error occurred';

    const errorType = AuthFlowHandler.categorizeAuthError(error);

    switch (errorType) {
      case 'AUTH_FAILED':
        return 'Authentication failed. Please check your credentials and try again.';
      case 'NETWORK_ERROR':
        return 'Network error occurred. Please check your connection and try again.';
      case 'SESSION_EXPIRED':
        return 'Your session has expired. Please sign in again.';
      default:
        return error.message || 'An unexpected error occurred during authentication.';
    }
  }

  /**
   * Check if error is retryable
   */
  private static isRetryableError(error: any): boolean {
    const errorType = AuthFlowHandler.categorizeAuthError(error);
    
    // Network errors and unknown errors are retryable
    // Auth failures and session expired are not retryable
    return errorType === 'NETWORK_ERROR' || errorType === 'UNKNOWN';
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Check if session storage is available for auth flow
 */
export function isAuthFlowStorageAvailable(): boolean {
  try {
    const test = '__auth_flow_test__';
    sessionStorage.setItem(test, test);
    sessionStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

/**
 * Create auth flow error from generic error
 */
export function createAuthFlowError(
  error: any,
  type?: AuthFlowError['type']
): AuthFlowError {
  // Use the same logic as the private methods
  const errorType = type || categorizeAuthError(error);
  
  return {
    type: errorType,
    message: getErrorMessage(error, errorType),
    retryable: isRetryableError(errorType),
    timestamp: Date.now(),
  };
}

// Helper functions for createAuthFlowError (duplicated from private methods)
function categorizeAuthError(error: any): AuthFlowError['type'] {
  if (!error) return 'UNKNOWN';

  const errorMessage = error.message?.toLowerCase() || '';
  const errorCode = error.code?.toLowerCase() || '';

  if (errorMessage.includes('unauthorized') || errorCode.includes('auth')) {
    return 'AUTH_FAILED';
  }

  if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
    return 'NETWORK_ERROR';
  }

  if (errorMessage.includes('session') || errorMessage.includes('expired')) {
    return 'SESSION_EXPIRED';
  }

  return 'UNKNOWN';
}

function getErrorMessage(error: any, errorType: AuthFlowError['type']): string {
  switch (errorType) {
    case 'AUTH_FAILED':
      return 'Authentication failed. Please check your credentials and try again.';
    case 'NETWORK_ERROR':
      return 'Network error occurred. Please check your connection and try again.';
    case 'SESSION_EXPIRED':
      return 'Your session has expired. Please sign in again.';
    default:
      return error?.message || 'An unexpected error occurred during authentication.';
  }
}

function isRetryableError(errorType: AuthFlowError['type']): boolean {
  // Network errors and unknown errors are retryable
  // Auth failures and session expired are not retryable
  return errorType === 'NETWORK_ERROR' || errorType === 'UNKNOWN';
}

/**
 * Check if current page is part of auth flow
 */
export function isAuthFlowPage(): boolean {
  if (typeof window === 'undefined') return false;
  
  const pathname = window.location.pathname;
  const authPages = ['/sign-in', '/sign-up', '/auth'];
  
  return authPages.some(page => pathname.startsWith(page));
}

/**
 * Get auth flow redirect URL with preserved state
 */
export function getAuthFlowRedirectUrl(
  authPage: string = '/sign-in',
  returnUrl?: string
): string {
  const currentReturnUrl = returnUrl || window.location.pathname;
  return `${authPage}?redirect_url=${encodeURIComponent(currentReturnUrl)}`;
}