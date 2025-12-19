import { api } from '@/trpc/provider';
import { useDebouncedSearch } from './useDebouncedSearch';
import {  PaymentStatus  } from "@/lib/prisma/generated/client";
import { useEffect, useRef } from 'react';
import { useGymCacheInvalidation } from './useGymCacheInvalidation';
import { useQueryClient } from '@tanstack/react-query';

export interface PaymentFilters {
  searchTerm: string;
  filterStatus: string;
  filterMethod: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  minAmount?: number;
  maxAmount?: number;
}

export function useGymPayments(gymId: string, filters: PaymentFilters, pagination?: { page: number; limit: number }) {
  const debouncedSearchTerm = useDebouncedSearch(filters.searchTerm, 300);
  const abortControllerRef = useRef<AbortController | null>(null);
  
  // Create abort controller for cleanup
  useEffect(() => {
    abortControllerRef.current = new AbortController();
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [gymId, debouncedSearchTerm, filters.filterStatus, filters.filterMethod]);
  
  // Build API filters
  const apiFilters = {
    search: debouncedSearchTerm || undefined,
    status: filters.filterStatus !== 'all' ? [filters.filterStatus as PaymentStatus] : undefined,
    dateRange: filters.dateRange,
    minAmount: filters.minAmount,
    maxAmount: filters.maxAmount,
  };
  
  return api.gym.payments.getPayments.useQuery({
    gymId,
    filters: apiFilters,
    pagination: pagination || { page: 1, limit: 20 },
  }, {
    enabled: !!gymId,
    staleTime: 1 * 60 * 1000, // 1 minute - payments change frequently, shorter than other data
    cacheTime: 5 * 60 * 1000, // 5 minutes - shorter cache time for payment data
    
    // Performance optimizations
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchOnMount: true,
    
    // Retry configuration
    retry: (failureCount, error) => {
      // Don't retry on 4xx errors (client errors)
      const httpStatus = error?.data?.httpStatus;
      if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
        return false;
      }
      // Retry up to 3 times for other errors
      return failureCount < 3;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    
    // Background refetching for real-time updates - more frequent for payments
    refetchInterval: 2 * 60 * 1000, // Refetch every 2 minutes for payment updates
    refetchIntervalInBackground: false, // Don't refetch when tab is not active
    
    // Network mode for better offline handling
    networkMode: 'online',
    
    // Optimize for performance
    notifyOnChangeProps: ['data', 'error', 'isLoading'],
  });
}

export function useGymPaymentStats(gymId: string, days: number = 30) {
  const abortControllerRef = useRef<AbortController | null>(null);
  
  // Create abort controller for cleanup
  useEffect(() => {
    abortControllerRef.current = new AbortController();
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [gymId, days]);
  
  return api.gym.payments.getAnalytics.useQuery({
    gymId,
    days,
  }, {
    enabled: !!gymId,
    staleTime: 1 * 60 * 1000, // 1 minute - shorter for payment analytics
    cacheTime: 5 * 60 * 1000, // 5 minutes - shorter cache time for payment analytics
    
    // Performance optimizations
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchOnMount: true,
    
    // Retry configuration
    retry: (failureCount, error) => {
      // Don't retry on 4xx errors (client errors)
      const httpStatus = error?.data?.httpStatus;
      if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
        return false;
      }
      // Retry up to 3 times for other errors
      return failureCount < 3;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    
    // Background refetching for real-time updates - more frequent for payment analytics
    refetchInterval: 3 * 60 * 1000, // Refetch every 3 minutes for analytics
    refetchIntervalInBackground: false,
    
    // Network mode for better offline handling
    networkMode: 'online',
    
    // Optimize for performance
    notifyOnChangeProps: ['data', 'error', 'isLoading'],
  });
}

export function useProcessRefund(gymId: string) {
  const queryClient = useQueryClient();
  const { invalidatePaymentData } = useGymCacheInvalidation();
  
  return api.gym.payments.processRefund.useMutation({
    // Optimistic update: immediately update the payment status to "REFUNDED"
    onMutate: async ({ paymentId }) => {
      // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
      await queryClient.cancelQueries({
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

      // Snapshot the previous value
      const previousPayments = queryClient.getQueriesData({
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
              key.includes('getPayments')
            )
          );
        },
      });

      // Optimistically update to the new value
      queryClient.setQueriesData(
        {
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
                key.includes('getPayments')
              )
            );
          },
        },
        (old: any) => {
          if (!old?.payments) return old;
          
          return {
            ...old,
            payments: old.payments.map((payment: any) =>
              payment.id === paymentId
                ? { ...payment, status: 'REFUNDED' as PaymentStatus }
                : payment
            ),
          };
        }
      );

      // Return a context object with the snapshotted value
      return { previousPayments };
    },
    
    onSuccess: () => {
      // Invalidate and refetch payment data to get the latest state
      invalidatePaymentData(gymId);
      
      // Also invalidate member data as refunds might affect member subscription status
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
    },
    
    onError: (error, variables, context) => {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Refund processing failed:', error);
      
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousPayments) {
        context.previousPayments.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    
    // Always refetch after error or success to ensure we have the latest data
    onSettled: () => {
      invalidatePaymentData(gymId);
    },
  });
}
