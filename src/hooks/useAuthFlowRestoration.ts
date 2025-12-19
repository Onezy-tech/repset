/**
 * Custom hook for handling authentication flow restoration
 * 
 * This hook manages the restoration of form data after authentication
 * and handles auth flow state management.
 */

import { AuthFlowHandler, AuthFlowState } from '@/lib/auth-flow-handler';
import { MinimalGymData } from '@/lib/form-state-manager';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export interface UseAuthFlowRestorationOptions {
  onDataRestored?: (data: MinimalGymData) => void;
  onAuthError?: (error: any) => void;
  onAuthSuccess?: () => void;
  autoRedirect?: boolean;
}

export interface UseAuthFlowRestorationReturn {
  authFlowState: AuthFlowState;
  restoredData: MinimalGymData | null;
  isLoading: boolean;
  retryAuth: (formData: MinimalGymData) => Promise<void>;
  clearAuthState: () => void;
}

/**
 * Hook to handle authentication flow restoration
 */
export function useAuthFlowRestoration(
  options: UseAuthFlowRestorationOptions = {}
): UseAuthFlowRestorationReturn {
  const router = useRouter();
  const [authFlowState, setAuthFlowState] = useState<AuthFlowState>({
    isAuthRequired: false,
    hasPreservedData: false,
    returnUrl: null,
    error: null,
  });
  const [restoredData, setRestoredData] = useState<MinimalGymData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const handleAuthFlowRestoration = async () => {
      try {
        setIsLoading(true);
        
        // Get current auth flow state
        const currentState = AuthFlowHandler.getAuthFlowState();
        setAuthFlowState(currentState);

        // Handle successful auth return
        if (currentState.hasPreservedData) {
          const restored = AuthFlowHandler.handleAuthSuccess();
          
          if (restored) {
            setRestoredData(restored);
            options.onDataRestored?.(restored);
            options.onAuthSuccess?.();
          }
        }

        // Handle auth errors
        if (currentState.error) {
          options.onAuthError?.(currentState.error);
        }

        // Handle auto-redirect after auth
        if (options.autoRedirect && AuthFlowHandler.shouldRedirectAfterAuth()) {
          const redirectUrl = AuthFlowHandler.getPostAuthRedirectUrl();
          if (redirectUrl && redirectUrl !== window.location.pathname) {
            router.push(redirectUrl);
            return;
          }
        }

      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error during auth flow restoration:', error);
        options.onAuthError?.(error);
      } finally {
        setIsLoading(false);
      }
    };

    handleAuthFlowRestoration();
  }, [router, options.onDataRestored, options.onAuthError, options.onAuthSuccess, options.autoRedirect]);

  /**
   * Retry authentication flow
   */
  const retryAuth = async (formData: MinimalGymData): Promise<void> => {
    try {
      setIsLoading(true);
      await AuthFlowHandler.retryAuthFlow(formData);
    } catch (error) {
      
      options.onAuthError?.(error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Clear authentication state
   */
  const clearAuthState = (): void => {
    AuthFlowHandler.cleanup();
    setAuthFlowState({
      isAuthRequired: false,
      hasPreservedData: false,
      returnUrl: null,
      error: null,
    });
    setRestoredData(null);
  };

  return {
    authFlowState,
    restoredData,
    isLoading,
    retryAuth,
    clearAuthState,
  };
}

/**
 * Hook specifically for gym registration auth flow
 */
export function useGymRegistrationAuthFlow() {
  return useAuthFlowRestoration({
    autoRedirect: false, // Don't auto-redirect for registration
  });
}
