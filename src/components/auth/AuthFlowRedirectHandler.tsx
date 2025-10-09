/**
 * Auth Flow Redirect Handler Component
 * 
 * This component handles redirects after successful authentication
 * when users are in the middle of a registration flow.
 */

"use client";

import { AuthFlowHandler } from '@/lib/auth-flow-handler';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { toast } from 'sonner';

export interface AuthFlowRedirectHandlerProps {
  /**
   * Whether to show loading state while handling redirect
   */
  showLoading?: boolean;
  
  /**
   * Custom success message when redirecting
   */
  successMessage?: string;
  
  /**
   * Fallback URL if no return URL is found
   */
  fallbackUrl?: string;
  
  /**
   * Callback when redirect is about to happen
   */
  onRedirect?: (url: string) => void;
}

/**
 * Component to handle auth flow redirects after successful authentication
 */
export function AuthFlowRedirectHandler({
  showLoading = true,
  successMessage = "Authentication successful! Redirecting...",
  fallbackUrl = '/dashboard',
  onRedirect,
}: AuthFlowRedirectHandlerProps) {
  const router = useRouter();

  useEffect(() => {
    const handleAuthRedirect = async () => {
      try {
        // Check if we should redirect after auth
        if (AuthFlowHandler.shouldRedirectAfterAuth()) {
          const redirectUrl = AuthFlowHandler.getPostAuthRedirectUrl();
          
          if (redirectUrl) {
            // Show success message
            toast.success(successMessage);
            
            // Call onRedirect callback if provided
            onRedirect?.(redirectUrl);
            
            // Small delay to show the success message
            setTimeout(() => {
              router.push(redirectUrl);
            }, 1000);
            
            return;
          }
        }
        
        // If no specific redirect is needed, go to fallback
        if (fallbackUrl) {
          router.push(fallbackUrl);
        }
        
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error handling auth redirect:', error);
        toast.error('Authentication successful, but redirect failed. Please navigate manually.');
        
        // Still try to redirect to fallback
        if (fallbackUrl) {
          router.push(fallbackUrl);
        }
      }
    };

    // Small delay to ensure auth state is properly set
    const timeoutId = setTimeout(handleAuthRedirect, 500);
    
    return () => clearTimeout(timeoutId);
  }, [router, successMessage, fallbackUrl, onRedirect]);

  if (!showLoading) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-red-500/30 border-t-red-500 rounded-full animate-spin mx-auto mb-4"></div>
        <h2 className="text-white text-xl font-semibold mb-2">Authentication Successful</h2>
        <p className="text-gray-400">Redirecting you back to your registration...</p>
      </div>
    </div>
  );
}

/**
 * Hook to use auth flow redirect functionality
 */
export function useAuthFlowRedirect() {
  const router = useRouter();

  const handleRedirect = async (
    successMessage?: string,
    fallbackUrl?: string
  ): Promise<boolean> => {
    try {
      if (AuthFlowHandler.shouldRedirectAfterAuth()) {
        const redirectUrl = AuthFlowHandler.getPostAuthRedirectUrl();
        
        if (redirectUrl) {
          if (successMessage) {
            toast.success(successMessage);
          }
          
          router.push(redirectUrl);
          return true;
        }
      }
      
      if (fallbackUrl) {
        router.push(fallbackUrl);
        return true;
      }
      
      return false;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error in auth flow redirect:', error);
      return false;
    }
  };

  const checkShouldRedirect = (): boolean => {
    return AuthFlowHandler.shouldRedirectAfterAuth();
  };

  const getRedirectUrl = (): string | null => {
    return AuthFlowHandler.getPostAuthRedirectUrl();
  };

  return {
    handleRedirect,
    checkShouldRedirect,
    getRedirectUrl,
  };
}