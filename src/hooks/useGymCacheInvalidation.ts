import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

/**
 * Custom hook for managing cache invalidation strategies for gym-related data
 */
export function useGymCacheInvalidation() {
  const queryClient = useQueryClient();

  // Invalidate all gym staff data
  const invalidateStaffData = useCallback((gymId?: string) => {
    if (gymId) {
      // Invalidate specific gym's staff data
      queryClient.invalidateQueries({
        predicate: (query) => {
          const queryKey = query.queryKey;
          return (
            Array.isArray(queryKey) &&
            queryKey.some((key) => 
              typeof key === 'object' && 
              key !== null && 
              'gymId' in key && 
              key.gymId === gymId
            ) &&
            queryKey.some((key) => 
              typeof key === 'string' && 
              key.includes('staff')
            )
          );
        },
      });
    } else {
      // Invalidate all staff data
      queryClient.invalidateQueries({
        predicate: (query) => {
          const queryKey = query.queryKey;
          return (
            Array.isArray(queryKey) &&
            queryKey.some((key) => 
              typeof key === 'string' && 
              key.includes('staff')
            )
          );
        },
      });
    }
  }, [queryClient]);

  // Invalidate all gym member data
  const invalidateMemberData = useCallback((gymId?: string) => {
    if (gymId) {
      // Invalidate specific gym's member data
      queryClient.invalidateQueries({
        predicate: (query) => {
          const queryKey = query.queryKey;
          return (
            Array.isArray(queryKey) &&
            queryKey.some((key) => 
              typeof key === 'object' && 
              key !== null && 
              'gymId' in key && 
              key.gymId === gymId
            ) &&
            queryKey.some((key) => 
              typeof key === 'string' && 
              key.includes('members')
            )
          );
        },
      });
    } else {
      // Invalidate all member data
      queryClient.invalidateQueries({
        predicate: (query) => {
          const queryKey = query.queryKey;
          return (
            Array.isArray(queryKey) &&
            queryKey.some((key) => 
              typeof key === 'string' && 
              key.includes('members')
            )
          );
        },
      });
    }
  }, [queryClient]);

  // Invalidate all gym plan data
  const invalidatePlanData = useCallback((gymId?: string) => {
    if (gymId) {
      // Invalidate specific gym's plan data
      queryClient.invalidateQueries({
        predicate: (query) => {
          const queryKey = query.queryKey;
          return (
            Array.isArray(queryKey) &&
            queryKey.some((key) => 
              typeof key === 'string' && 
              (key.includes('plans') || key === gymId)
            )
          );
        },
      });
    } else {
      // Invalidate all plan data
      queryClient.invalidateQueries({
        predicate: (query) => {
          const queryKey = query.queryKey;
          return (
            Array.isArray(queryKey) &&
            queryKey.some((key) => 
              typeof key === 'string' && 
              key.includes('plans')
            )
          );
        },
      });
    }
  }, [queryClient]);

  // Invalidate all gym payment data
  const invalidatePaymentData = useCallback((gymId?: string) => {
    if (gymId) {
      // Invalidate specific gym's payment data
      queryClient.invalidateQueries({
        predicate: (query) => {
          const queryKey = query.queryKey;
          return (
            Array.isArray(queryKey) &&
            queryKey.some((key) => 
              typeof key === 'object' && 
              key !== null && 
              'gymId' in key && 
              key.gymId === gymId
            ) &&
            queryKey.some((key) => 
              typeof key === 'string' && 
              key.includes('payments')
            )
          );
        },
      });
    } else {
      // Invalidate all payment data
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
    }
  }, [queryClient]);

  // Invalidate all gym-related data
  const invalidateAllGymData = useCallback((gymId?: string) => {
    invalidateStaffData(gymId);
    invalidateMemberData(gymId);
    invalidatePlanData(gymId);
    invalidatePaymentData(gymId);
  }, [invalidateStaffData, invalidateMemberData, invalidatePlanData, invalidatePaymentData]);

  // Prefetch data for better performance
  // Note: Prefetching is disabled as it requires query functions that are not available in this context
  // The actual queries will be fetched when components mount and use the hooks
  const prefetchStaffData = useCallback((gymId: string, filters?: any) => {
    // Prefetching disabled - queries will be fetched when components use the hooks
    // This prevents "Missing queryFn" errors in React Query
  }, []);

  const prefetchMemberData = useCallback((gymId: string, filters?: any) => {
    // Prefetching disabled - queries will be fetched when components use the hooks
    // This prevents "Missing queryFn" errors in React Query
  }, []);

  const prefetchPlanData = useCallback((gymId: string) => {
    // Prefetching disabled - queries will be fetched when components use the hooks
    // This prevents "Missing queryFn" errors in React Query
  }, []);

  const prefetchPaymentData = useCallback((gymId: string, filters?: any) => {
    // Prefetching disabled - queries will be fetched when components use the hooks
    // This prevents "Missing queryFn" errors in React Query
  }, []);

  // Remove specific queries from cache
  const removeStaffData = useCallback((gymId: string) => {
    queryClient.removeQueries({
      predicate: (query) => {
        const queryKey = query.queryKey;
        return (
          Array.isArray(queryKey) &&
          queryKey.some((key) => 
            typeof key === 'object' && 
            key !== null && 
            'gymId' in key && 
            key.gymId === gymId
          ) &&
          queryKey.some((key) => 
            typeof key === 'string' && 
            key.includes('staff')
          )
        );
      },
    });
  }, [queryClient]);

  const removeMemberData = useCallback((gymId: string) => {
    queryClient.removeQueries({
      predicate: (query) => {
        const queryKey = query.queryKey;
        return (
          Array.isArray(queryKey) &&
          queryKey.some((key) => 
            typeof key === 'object' && 
            key !== null && 
            'gymId' in key && 
            key.gymId === gymId
          ) &&
          queryKey.some((key) => 
            typeof key === 'string' && 
            key.includes('members')
          )
        );
      },
    });
  }, [queryClient]);

  const removePlanData = useCallback((gymId: string) => {
    queryClient.removeQueries({
      predicate: (query) => {
        const queryKey = query.queryKey;
        return (
          Array.isArray(queryKey) &&
          queryKey.some((key) => 
            typeof key === 'string' && 
            (key.includes('plans') || key === gymId)
          )
        );
      },
    });
  }, [queryClient]);

  const removePaymentData = useCallback((gymId: string) => {
    queryClient.removeQueries({
      predicate: (query) => {
        const queryKey = query.queryKey;
        return (
          Array.isArray(queryKey) &&
          queryKey.some((key) => 
            typeof key === 'object' && 
            key !== null && 
            'gymId' in key && 
            key.gymId === gymId
          ) &&
          queryKey.some((key) => 
            typeof key === 'string' && 
            key.includes('payments')
          )
        );
      },
    });
  }, [queryClient]);

  return {
    // Invalidation methods
    invalidateStaffData,
    invalidateMemberData,
    invalidatePlanData,
    invalidatePaymentData,
    invalidateAllGymData,
    
    // Prefetch methods
    prefetchStaffData,
    prefetchMemberData,
    prefetchPlanData,
    prefetchPaymentData,
    
    // Remove methods
    removeStaffData,
    removeMemberData,
    removePlanData,
    removePaymentData,
  };
}
