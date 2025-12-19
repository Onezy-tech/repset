import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useGymCacheInvalidation } from './useGymCacheInvalidation';

interface UsePaymentRealTimeUpdatesOptions {
  gymId: string;
  enabled?: boolean;
  refetchInterval?: number;
}

/**
 * Hook to handle real-time updates for payment data
 * Automatically refetches payment data when certain events occur
 */
export function usePaymentRealTimeUpdates({
  gymId,
  enabled = true,
  refetchInterval = 2 * 60 * 1000, // 2 minutes default
}: UsePaymentRealTimeUpdatesOptions) {
  const queryClient = useQueryClient();
  const { invalidatePaymentData } = useGymCacheInvalidation();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastRefetchRef = useRef<number>(0);

  // Auto-refetch payment data at specified intervals
  useEffect(() => {
    if (!enabled || !gymId) return;

    const refetchPaymentData = () => {
      const now = Date.now();
      // Prevent too frequent refetches (minimum 30 seconds between refetches)
      if (now - lastRefetchRef.current < 30000) return;
      
      lastRefetchRef.current = now;
      invalidatePaymentData(gymId);
    };

    // Set up interval for automatic refetching
    intervalRef.current = setInterval(refetchPaymentData, refetchInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [gymId, enabled, refetchInterval, invalidatePaymentData]);

  // Listen for visibility changes to refetch when tab becomes active
  useEffect(() => {
    if (!enabled || !gymId) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        // Only refetch if it's been more than 1 minute since last refetch
        if (now - lastRefetchRef.current > 60000) {
          lastRefetchRef.current = now;
          invalidatePaymentData(gymId);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [gymId, enabled, invalidatePaymentData]);

  // Listen for online/offline events to refetch when connection is restored
  useEffect(() => {
    if (!enabled || !gymId) return;

    const handleOnline = () => {
      const now = Date.now();
      lastRefetchRef.current = now;
      invalidatePaymentData(gymId);
    };

    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [gymId, enabled, invalidatePaymentData]);

  // Manual refetch function
  const refetchNow = () => {
    if (!gymId) return;
    
    const now = Date.now();
    lastRefetchRef.current = now;
    invalidatePaymentData(gymId);
  };

  // Force refetch function (ignores timing restrictions)
  const forceRefetch = () => {
    if (!gymId) return;
    
    const now = Date.now();
    lastRefetchRef.current = now;
    
    // Force invalidate all payment-related queries
    queryClient.invalidateQueries({
      predicate: (query) => {
        const queryKey = query.queryKey;
        return (
          Array.isArray(queryKey) &&
          queryKey.some((key) => 
            typeof key === 'string' && 
            key.includes('payments')
          )
        );
      },
    });
  };

  return {
    refetchNow,
    forceRefetch,
    lastRefetch: lastRefetchRef.current,
  };
}
