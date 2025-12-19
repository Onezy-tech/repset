import { api } from '@/trpc/provider';
import { useDebouncedSearch } from './useDebouncedSearch';
import { useEffect, useRef } from 'react';

export interface MemberFilters {
  searchTerm: string;
  filterStatus: string;
}

export function useGymMembers(gymId: string, filters: MemberFilters) {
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
  }, [gymId, debouncedSearchTerm, filters.filterStatus]);
  
  return api.gym.members.getMembers.useQuery({
    gymId,
    search: debouncedSearchTerm || undefined,
    status: filters.filterStatus !== 'all' ? [filters.filterStatus] : undefined,
    sortBy: 'name',
    sortOrder: 'asc',
    limit: 50,
    offset: 0,
  }, {
    enabled: !!gymId,
    staleTime: 3 * 60 * 1000, // 3 minutes
    cacheTime: 15 * 60 * 1000, // 15 minutes - increased for better performance
    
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
    
    // Background refetching for real-time updates
    refetchInterval: 4 * 60 * 1000, // Refetch every 4 minutes when component is active
    refetchIntervalInBackground: false, // Don't refetch when tab is not active
    
    // Network mode for better offline handling
    networkMode: 'online',
    
    // Optimize for performance
    notifyOnChangeProps: ['data', 'error', 'isLoading'],
  });
}

export function useGymMemberStats(gymId: string) {
  const abortControllerRef = useRef<AbortController | null>(null);
  
  // Create abort controller for cleanup
  useEffect(() => {
    abortControllerRef.current = new AbortController();
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [gymId]);
  
  return api.gym.members.getMemberStats.useQuery({
    gymId,
  }, {
    enabled: !!gymId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
    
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
    
    // Background refetching for real-time updates
    refetchInterval: 3 * 60 * 1000, // Refetch every 3 minutes for stats
    refetchIntervalInBackground: false,
    
    // Network mode for better offline handling
    networkMode: 'online',
    
    // Optimize for performance
    notifyOnChangeProps: ['data', 'error', 'isLoading'],
  });
}
