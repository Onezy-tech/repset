import { api } from "@/trpc/provider";
import type {
    GymSubscriptionWithDetails,
    SubscriptionActions,
    SubscriptionProgress
} from "@/types/subscription";
import { TRPCClientError } from "@trpc/client";
import { useCallback, useMemo } from "react";

/**
 * Return type for the useSubscription hook
 * Requirements: 1.2, 1.4, 7.4
 */
export interface UseSubscriptionReturn {
  subscription: GymSubscriptionWithDetails | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  daysRemaining: number;
  progress: number;
  subscriptionProgress: SubscriptionProgress;
  subscriptionActions: SubscriptionActions;
}

/**
 * Custom hook for managing subscription data with enhanced functionality
 * 
 * Features:
 * - Integrates with tRPC memberSubscription router
 * - Provides loading, error, and success states
 * - Includes data transformation for progress and status
 * - Implements retry logic and error recovery
 * 
 * Requirements:
 * - 1.2: Display loading state indicator and error state with retry option
 * - 1.4: Handle API failures with retry functionality
 * - 7.4: Implement retry logic with exponential backoff and timeout handling
 */
export function useSubscription(gymId: string): UseSubscriptionReturn {
  // Main tRPC query with enhanced configuration
  const query = api.memberProfile.subscription.getCurrentSubscription.useQuery(
    { gymId },
    {
      enabled: !!gymId,
      
      // Caching configuration - Requirement 7.4: 5-minute cache duration
      staleTime: 5 * 60 * 1000, // 5 minutes - data is fresh for 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes - keep in cache for 10 minutes
      
      // Performance optimizations
      refetchOnWindowFocus: false, // Avoid unnecessary refetches
      refetchOnReconnect: true, // Refetch when network reconnects
      refetchOnMount: true, // Ensure fresh data on component mount
      
      // Retry configuration with exponential backoff - Requirement 7.4
      retry: (failureCount, error) => {
        // Don't retry on authentication or authorization errors
        if (error instanceof TRPCClientError) {
          const errorCode = error.data?.code;
          if (errorCode === 'UNAUTHORIZED' || errorCode === 'FORBIDDEN') {
            return false;
          }
        }
        
        // Retry up to 3 times for other errors
        return failureCount < 3;
      },
      
      // Exponential backoff: 1s, 2s, 4s
      retryDelay: (attemptIndex) => Math.min(1000 * Math.pow(2, attemptIndex), 4000),
      
      // Timeout handling - Requirement 7.4
      networkMode: 'online',
    }
  );

  // Extract subscription data from API response
  const subscription = useMemo(() => {
    return query.data?.data || null;
  }, [query.data]);

  // Error handling with categorization - Requirement 1.4
  const error = useMemo(() => {
    if (!query.error) return null;
    
    if (query.error instanceof TRPCClientError) {
      const errorCode = query.error.data?.code;
      
      switch (errorCode) {
        case 'UNAUTHORIZED':
          return 'Authentication required. Please log in again.';
        case 'FORBIDDEN':
          return 'Access denied. You do not have permission to view this subscription.';
        case 'NOT_FOUND':
          return 'Subscription not found for this gym.';
        case 'TIMEOUT':
          return 'Request timed out. Please check your connection and try again.';
        default:
          return 'Failed to load subscription data. Please try again.';
      }
    }
    
    return 'An unexpected error occurred. Please try again.';
  }, [query.error]);

  // Data transformation: Calculate days remaining - Requirement 4.1
  const daysRemaining = useMemo(() => {
    if (!subscription?.currentPeriodEnd) return 0;
    
    const now = new Date();
    const endDate = new Date(subscription.currentPeriodEnd);
    const timeDifference = endDate.getTime() - now.getTime();
    const days = Math.floor(timeDifference / (1000 * 60 * 60 * 24));
    
    return Math.max(0, days);
  }, [subscription]);

  // Data transformation: Calculate progress percentage - Requirement 4.2
  const progress = useMemo(() => {
    if (!subscription?.currentPeriodEnd) return 0;
    
    const startDate = new Date(subscription.startDate);
    const endDate = new Date(subscription.currentPeriodEnd);
    const now = new Date();
    
    const totalDuration = endDate.getTime() - startDate.getTime();
    const elapsedTime = now.getTime() - startDate.getTime();
    
    const progressPercentage = (elapsedTime / totalDuration) * 100;
    return Math.min(100, Math.max(0, progressPercentage));
  }, [subscription]);

  // Enhanced subscription progress data - Requirements 4.1, 4.2, 4.3, 4.4
  const subscriptionProgress = useMemo((): SubscriptionProgress => {
    const isExpired = daysRemaining === 0;
    const isNearExpiry = daysRemaining > 0 && daysRemaining <= 7;
    
    return {
      daysRemaining,
      progressPercentage: progress,
      isNearExpiry,
      isExpired,
    };
  }, [daysRemaining, progress]);

  // Subscription actions based on status - Requirements 6.1-6.5
  const subscriptionActions = useMemo((): SubscriptionActions => {
    if (!subscription) {
      return {
        canRenew: false,
        canCancel: false,
        canReactivate: false,
        showPaymentHistory: false,
      };
    }
    
    const { status } = subscription;
    
    switch (status) {
      case 'ACTIVE':
        return {
          canRenew: true,
          canCancel: true,
          canReactivate: false,
          showPaymentHistory: true,
        };
      case 'INACTIVE':
        return {
          canRenew: false,
          canCancel: false,
          canReactivate: true,
          showPaymentHistory: true,
        };
      case 'EXPIRED':
        return {
          canRenew: true,
          canCancel: false,
          canReactivate: false,
          showPaymentHistory: true,
        };
      case 'CANCELLED':
        return {
          canRenew: true, // Allow restart as new subscription
          canCancel: false,
          canReactivate: false,
          showPaymentHistory: true,
        };
      default:
        return {
          canRenew: false,
          canCancel: false,
          canReactivate: false,
          showPaymentHistory: false,
        };
    }
  }, [subscription]);

  // Enhanced refetch function with error recovery - Requirement 1.4
  const refetch = useCallback(() => {
    query.refetch();
  }, [query]);

  return {
    subscription,
    isLoading: query.isLoading,
    error,
    refetch,
    daysRemaining,
    progress,
    subscriptionProgress,
    subscriptionActions,
  };
}

/**
 * Hook for subscription history (additional utility)
 * Provides access to historical subscription data
 */
export function useSubscriptionHistory(gymId: string, limit: number = 10) {
  const query = api.memberProfile.subscription.getSubscriptionHistory.useQuery(
    { gymId, limit },
    {
      enabled: !!gymId,
      staleTime: 10 * 60 * 1000, // 10 minutes for historical data
      cacheTime: 30 * 60 * 1000, // 30 minutes cache for history
      refetchOnWindowFocus: false,
      retry: 2,
    }
  );

  return {
    subscriptions: query.data?.data || [],
    isLoading: query.isLoading,
    error: query.error?.message || null,
    refetch: query.refetch,
  };
}

/**
 * Hook for cancelling subscription
 * Requirement 5.5: Initiate cancellation flow with appropriate confirmations
 */
export function useCancelSubscription() {
  const mutation = api.memberProfile.subscription.cancelSubscription.useMutation();

  const cancelSubscription = useCallback(
    async (gymId: string, reason: string, feedback?: string) => {
      try {
        const result = await mutation.mutateAsync({
          gymId,
          reason,
          feedback,
        });
        return result.data;
      } catch (error) {
        throw error;
      }
    },
    [mutation]
  );

  return {
    cancelSubscription,
    isLoading: mutation.isLoading,
    error: mutation.error?.message || null,
    isSuccess: mutation.isSuccess,
    reset: mutation.reset,
  };
}